// Whole matches played by bots — seconds, not milliseconds; left out of mutation runs
// (`vitest.mutation.config.ts`, DECISIONS.md D-013): they prove legality and fairness in volume, and
// under instrumentation they time out rather than tell which mutant they caught.
import { describe, expect, it } from 'vitest';
import type { Profile } from '../../../src/bot/profile';
import { magistr, margo, roster, tema } from '../../../src/bot/roster';
import { Bot } from '../../../src/bot/Bot';
import { viewFor } from '../../../src/bot/BotView';
import { DIE_INDEXES } from '../../../src/dice/DiceSet';
import { moodStream } from '../../../src/bot/streams';
import { startingTables } from '../../../src/bot/tables';
import { BotTurnController } from '../../../src/bot/BotTurnController';
import { Match, type TurnPosition } from '../../../src/match/Match';
import { battle, duplicate, freeGame } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { legalBoxes } from '../../../src/scoring/scoring';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { botFor, play } from '../../support/play';

describe('B7 — every profile plays whole matches legally', { timeout: 60_000 }, () => {
  it.each(roster.map((p) => [p.id, p] as const))('%s: Classic solo and in Battle', (_id, profile) => {
    const bot = botFor(profile, classicRules);
    for (const [mode, lineUp] of [
      [freeGame, ['bot']],
      [battle, ['human', 'bot']],
    ] as const) {
      const { match } = play(classicRules, mode, [...lineUp], 20261112, bot);
      expect(match.isOver).toBe(true);
      expect(match.seats.every((s) => s.card.isComplete)).toBe(true);
    }
  });

  // One Color match each: ≈ 0.45 s at horizon 2. Battle only — until step 007 the bot sees no
  // opponent, so solo adds nothing it would play differently.
  it.each(roster.map((p) => [p.id, p] as const))('%s: Color in Battle, at its Color horizon (C5)', (_id, profile) => {
    const { match } = play(colorRules, battle, ['human', 'bot'], 20261115, botFor(profile, colorRules));
    expect(match.isOver).toBe(true);
    expect(match.seats.every((s) => s.card.isComplete)).toBe(true);
  });
});

/** The bot's steps up to and including its box of round `round`. */
const throughRound = (steps: readonly string[], round: number) => {
  let scored = 0;
  return steps.slice(0, steps.findIndex((s) => s.startsWith('scored') && ++scored === round) + 1);
};

/**
 * A Duplicate match whose person plays well — as the Magister would, not reading the standings —
 * so the score stays close and the bot's risk really depends on the person's card; except in round
 * `vary`, where the person takes the last legal box after one roll. Returns the bot's steps.
 */
function duplicateAgainstAPlayer(rules: RulesConfig, seed: number, bot: Bot, vary: number | null): string[] {
  const player = botFor({ ...magistr, base: { ...magistr.base, tableAwareness: 0 } }, rules);
  const match = new Match({ rules, mode: duplicate, lineUp: ['human', 'bot'], seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const steps: string[] = [];
  while (!match.isOver) {
    if (match.onTurn.kind === 'bot') {
      const s = bots.step(bot);
      steps.push(s.kind === 'scored' ? `scored ${s.box}` : `rolled ${s.dice.map((d) => `${d.face}${d.color}`).join('')}`);
      continue;
    }
    const rolls = turns.begin();
    rolls.roll();
    if ((match.current as TurnPosition).round === vary) {
      turns.finish(legalBoxes((rolls.dice as NonNullable<typeof rolls.dice>).values, match.onTurn.card, rules).at(-1) as never);
      continue;
    }
    for (;;) {
      const d = player.decide(viewFor(match, rolls));
      if (d.action.kind === 'score') {
        turns.finish(d.action.box);
        break;
      }
      const mask = d.action.mask;
      for (const i of DIE_INDEXES) {
        const die = (rolls.dice as NonNullable<typeof rolls.dice>).get(i);
        if ((mask >> i) & 1) die.hold();
        else die.release();
      }
      rolls.roll();
    }
  }
  return steps;
}

describe('B8 / T2 — fairness: in Duplicate the bot does not see how the person played its dice (§8.1, §8.7)', { timeout: 60_000 }, () => {
  // The person plays round 7 differently, and only round 7. The bot sees the person's earlier
  // rounds (the standings, §8.7), so its play up to round 7 must be the same — round 7 included.
  it.each([
    ['Classic, the Magister', classicRules, magistr],
    ['Classic, Margo (tableAwareness 1)', classicRules, margo],
    ['Color, Timmy', colorRules, tema],
  ] as const)('%s', (_name, rules, profile) => {
    const bot = botFor(profile, rules);
    for (const seed of [42, 43, 44]) {
      const same = duplicateAgainstAPlayer(rules, seed, bot, null);
      const differs = duplicateAgainstAPlayer(rules, seed, bot, 7);
      expect(throughRound(differs, 7)).toEqual(throughRound(same, 7));
      expect(throughRound(same, 7).filter((s) => s.startsWith('scored'))).toHaveLength(7);
    }
  });

  it('…and the test is not vacuous: against this player the bot’s play does follow the standings', () => {
    // after round 7 the person's different box is visible, and Margo's play changes somewhere
    const bot = botFor(margo, classicRules);
    const changed = [42, 43, 44].some(
      (seed) => duplicateAgainstAPlayer(classicRules, seed, bot, 7).join() !== duplicateAgainstAPlayer(classicRules, seed, bot, null).join(),
    );
    expect(changed).toBe(true);
  });
});

describe('B9 — determinism: whole matches replay', { timeout: 60_000 }, () => {
  it('a bot match replays from its seed; another seed plays differently', () => {
    const bot = botFor(roster[4] as Profile, classicRules);
    const first = play(classicRules, freeGame, ['bot'], 99, bot);
    expect(play(classicRules, freeGame, ['bot'], 99, bot).steps).toEqual(first.steps);
    expect(play(classicRules, freeGame, ['bot'], 100, bot).steps).not.toEqual(first.steps);
  });

  it('a Color match at horizon 2 replays from its seed (C5)', () => {
    const bot = botFor(roster[3] as Profile, colorRules); // Iris: horizon 2 in Color
    expect(bot.params.horizon).toBe(2);
    const first = play(colorRules, freeGame, ['bot'], 77, bot);
    expect(play(colorRules, freeGame, ['bot'], 77, bot).steps).toEqual(first.steps);
  });
});

// Whole matches: seconds under mutation testing's instrumentation, hence the longer timeouts.
describe('B10 — sense: the model bot beats the rookie', { timeout: 60_000 }, () => {
  // Horizon 2 against horizon 1 is measured, not asserted here: with the rough starting tables the
  // deeper search is no better (STATE.md). The ordering of strengths is calibration's (§10.3).
  it('the Magister at horizon 1 averages more than Timmy over the same 50 seeds', () => {
    const mean = (profile: Profile) => {
      const bot = botFor(profile, classicRules);
      let total = 0;
      for (let seed = 0; seed < 50; seed++) {
        total += play(classicRules, freeGame, ['bot'], seed, bot).match.seats[0]?.card.totals.grand ?? 0;
      }
      return total / 50;
    };
    const magisterH1: Profile = { ...magistr, base: { ...magistr.base, horizon: 1 } };
    expect(mean(magisterH1)).toBeGreaterThan(mean(tema) + 30);
  });
});

/** A Free game of bots, one per seat; checks every box against the legal ones. Returns the match and its steps. */
function playBots(rules: RulesConfig, seed: number, bots: readonly Bot[]) {
  const match = new Match({ rules, mode: freeGame, lineUp: bots.map(() => 'bot' as const), seed });
  const turns = new TurnController(match);
  const controller = new BotTurnController(match, turns);
  const steps: string[] = [];
  while (!match.isOver) {
    const seat = (match.current as TurnPosition).seat;
    const before = turns.turn?.dice ? legalBoxes(turns.turn.dice.values, match.onTurn.card, rules) : null;
    const s = controller.step(bots[seat] as Bot);
    steps.push(`${seat}:${s.kind === 'scored' ? s.box : s.dice.map((d) => d.face).join('')}`);
    if (s.kind === 'scored') expect(before).toContain(s.box);
  }
  return { match, steps };
}

describe('T6 — every profile plays whole matches against the Magister, both reading the standings', { timeout: 60_000 }, () => {
  it.each(roster.map((p) => [p.id, p] as const))('%s: Classic, a Free game of two bots', (_id, profile) => {
    const { match } = playBots(classicRules, 2026, [botFor(profile, classicRules), botFor(magistr, classicRules)]);
    expect(match.seats.every((s) => s.card.isComplete)).toBe(true);
  });

  it('a two-bot match replays from its seed; three bots play too', () => {
    const bots = [botFor(magistr, classicRules), botFor(roster[4] as Profile, classicRules)];
    expect(playBots(classicRules, 9, bots).steps).toEqual(playBots(classicRules, 9, bots).steps);
    const three = playBots(classicRules, 9, [...bots, botFor(roster[5] as Profile, classicRules)]);
    expect(three.match.seats.every((s) => s.card.isComplete)).toBe(true);
  });
});

describe('R8 — every profile with every layer on (mood, choice, quirks): legal, and replayed from its seed', { timeout: 120_000 }, () => {
  /** A two-bot Free game, each bot in its own mood from the match seed. */
  const characterMatch = (rules: RulesConfig, seed: number, a: Profile, b: Profile) =>
    playBots(rules, seed, [a, b].map((p, seat) => new Bot(p, rules, startingTables(rules), moodStream(seed, seat))));

  it.each(roster.map((p) => [p.id, p] as const))('%s against the Magister, Classic and Color', (_id, profile) => {
    for (const rules of [classicRules, colorRules]) {
      const one = characterMatch(rules, 2026, profile, magistr);
      expect(one.match.seats.every((s) => s.card.isComplete)).toBe(true);
      expect(characterMatch(rules, 2026, profile, magistr).steps).toEqual(one.steps);
    }
  });

  it('the randomness shows: two seeds, different matches; a calm copy plays otherwise than the character', () => {
    const calm = { ...tema, base: { ...tema.base, temperature: 0, mood: { risk: 0, boxW: 0, bonusW: 0 }, quirks: [] } };
    const lively = characterMatch(classicRules, 5, tema, magistr).steps;
    expect(characterMatch(classicRules, 5, calm, magistr).steps).not.toEqual(lively);
  });
});

describe('K6 — configurability (§10.3): Full House = 30 needs no change of logic', { timeout: 120_000 }, () => {
  const thirty = (rules: RulesConfig): RulesConfig => ({ ...rules, points: { ...rules.points, fullHouse: 30 } });

  it('the tables are computed from the rules: a Full House is worth more open', () => {
    for (const rules of [classicRules, colorRules]) {
      expect(startingTables(thirty(rules)).reserve('fullHouse', 13)).toBeGreaterThan(startingTables(rules).reserve('fullHouse', 13));
    }
  });

  it('every profile, every layer on, plays a legal match against the Magister — and a Full House scores 30', () => {
    const scored: number[] = [];
    for (const rules of [thirty(classicRules), thirty(colorRules)]) {
      for (const profile of roster) {
        const bots = [profile, magistr].map((p, seat) => new Bot(p, rules, startingTables(rules), moodStream(2026, seat)));
        const { match } = playBots(rules, 2026, bots);
        expect(match.seats.every((s) => s.card.isComplete)).toBe(true);
        scored.push(...match.seats.map((s) => s.card.score('fullHouse') as number));
      }
    }
    expect(scored.every((x) => x === 0 || x === 30)).toBe(true);
    expect(scored).toContain(30);
  });
});
