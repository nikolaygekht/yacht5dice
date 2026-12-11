// Controller: one duel judged for dominance (step 013) — played as playDuel plays it, every layer of
// randomness on; at every hold decided with one roll left by a bot that looks ahead (horizon ≥ 1),
// each option's outcome distribution is worked out by the oracle (dominance.ts) over the bot's own
// values — E_0, its best box by its V (§8.3) — and the chosen hold judged against every other
// option: the other holds and scoring now. A decision a quirk made is counted apart, not judged.
import {
  Bot,
  BotTurnController,
  boxValue,
  deriveSeed,
  freeGame,
  legalBoxes,
  Match,
  moodStream,
  PURPOSE,
  streamsFrom,
  tablesFromData,
  TurnController,
  type DieValue,
  type Roll,
  type TurnPosition,
  type ValueContext,
} from '@yacht/engine';
import { judge, rerolled, type Distribution } from './dominance';
import type { DuelJob } from './playDuel';
import { rulesOf } from './playMatch';

/** One hold judged. */
export interface Judged {
  readonly profile: string;
  /** The sign of λ_eff: the profile's risk with its mood, moved by the standings (§8.7). */
  readonly lambda: -1 | 0 | 1;
  /** Who chose it: the criterion (the best by U), layer 1 among near-equals (§8.8), or a quirk. */
  readonly by: 'criterion' | 'layer1' | 'quirk';
  readonly dominated: boolean;
  /** Points in the mean the best dominating option has over it; 0 when none dominates. */
  readonly lost: number;
}

const FACES_CLASSIC: readonly DieValue[] = [1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: 0 }));
const FACES_COLOR: readonly DieValue[] = [0, 1, 2].flatMap((color) =>
  [1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: color as DieValue['color'] })),
);
const ALL_HELD = 31;

export function playDominance(job: DuelJob, index: number): Judged[] {
  const rules = rulesOf(job.mode);
  if (!job.tables) throw new Error('a dominance run reads the measured tables');
  const tables = tablesFromData(rules, job.tables);
  const faces = job.mode === 'color' ? FACES_COLOR : FACES_CLASSIC;
  const first = (index % 2) as 0 | 1;
  const seed = deriveSeed(job.runSeed, PURPOSE.simulation, index);
  const bySeat = [job.profiles[first], job.profiles[1 - first]].map((p, seat) => (p ? new Bot(p, rules, tables, moodStream(seed, seat)) : null));
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
  const bots = new BotTurnController(match, new TurnController(match));
  const judged: Judged[] = [];

  while (!match.isOver) {
    const bot = bySeat[(match.current as TurnPosition).seat] as Bot;
    const q = bots.question();
    if (q === null) {
      bots.apply(null);
      continue;
    }
    const decision = bot.decide(q.view, streamsFrom(q.seeds));
    const { view } = q;
    if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {
      const lambda = bot.params.risk + decision.reason.tableEffect;
      const by = decision.randomness.quirk ? 'quirk' : decision.randomness.regret > 0 ? 'layer1' : 'criterion';
      const base = { profile: bot.id, lambda: Math.sign(lambda) as -1 | 0 | 1, by } as const;
      if (by === 'quirk') judged.push({ ...base, dominated: false, lost: 0 });
      else {
        const ctx: ValueContext = { card: view.card, turnsLeft: view.turnsLeft, params: bot.params, tables: bot.tables };
        const e0 = memo((dice: readonly DieValue[]) => Math.max(...legalBoxes(dice as Roll, view.card, rules).map((box) => boxValue(box, dice as Roll, ctx))));
        const options: { key: string; dist: Distribution }[] = [];
        const seen = new Set<string>();
        for (let mask = 0; mask < ALL_HELD; mask++) {
          const key = `hold ${keyOf(view.dice.filter((_, i) => (mask >> i) & 1))}`;
          if (seen.has(key)) continue;
          seen.add(key);
          options.push({ key, dist: rerolled(view.dice, mask, faces, e0) });
        }
        for (const box of legalBoxes(view.dice, view.card, rules)) options.push({ key: `score ${box}`, dist: { values: [boxValue(box, view.dice, ctx)], probs: [1] } });
        const chosen = `hold ${keyOf(view.dice.filter((_, i) => (decision.action.kind === 'hold' ? (decision.action.mask >> i) & 1 : 0)))}`;
        judged.push({ ...base, ...judge(options, chosen) });
      }
    }
    bots.apply(decision);
  }
  return judged;
}

/** A multiset of dice as a key: order does not matter to any box. */
function keyOf(dice: readonly DieValue[]): string {
  return dice
    .map((d) => d.face * 10 + d.color)
    .sort((a, b) => a - b)
    .join('.');
}

/** E_0 by the multiset of the five dice: every box reads the dice as a multiset. */
function memo(f: (dice: readonly DieValue[]) => number): (dice: readonly DieValue[]) => number {
  const cache = new Map<string, number>();
  return (dice) => {
    const k = keyOf(dice);
    let v = cache.get(k);
    if (v === undefined) {
      v = f(dice);
      cache.set(k, v);
    }
    return v;
  };
}
