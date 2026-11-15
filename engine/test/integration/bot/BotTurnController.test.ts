import { describe, expect, it } from 'vitest';
import { Bot } from '../../../src/bot/Bot';
import { BotTurnController, type BotStep } from '../../../src/bot/BotTurnController';
import { viewFor } from '../../../src/bot/BotView';
import type { Profile } from '../../../src/bot/profile';
import { magistr, roster, tema } from '../../../src/bot/roster';
import { startingTables } from '../../../src/bot/tables';
import { Match } from '../../../src/match/Match';
import { battle, duplicate, freeGame, type ModeRules, type SeatKind } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { legalBoxes } from '../../../src/scoring/scoring';
import { ScoringController } from '../../../src/scoring/ScoringController';
import { text } from '../../support/dice';
import { violation } from '../../support/violation';

/** A step as text: what the bot rolled, held and scored. */
const show = (s: BotStep) =>
  s.kind === 'rolled'
    ? `rolled ${s.dice.map(text).join(' ')}${s.decision ? ` after holding ${s.decision.action.kind === 'hold' ? s.decision.action.mask : '?'}` : ''}`
    : `scored ${s.box} (${s.decision.value.toFixed(6)})`;

/** The person's way to play: one roll, then a box chosen by `pick` among the legal ones. */
type Person = (legal: readonly string[]) => string;
const firstBox: Person = (legal) => legal[0] ?? '';
const lastBox: Person = (legal) => legal[legal.length - 1] ?? '';

/**
 * Plays a whole match: bots by `bot.step`, the person by `person`. Checks, before each box is
 * scored, that it is legal for the dice on the table. Returns the bot's steps, as text.
 */
function play(rules: RulesConfig, mode: ModeRules, lineUp: SeatKind[], seed: number, bot: Bot, person: Person = firstBox) {
  const match = new Match({ rules, mode, lineUp, seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const scoring = new ScoringController(rules);
  const steps: string[] = [];
  while (!match.isOver) {
    if (match.onTurn.kind === 'human') {
      const rolls = turns.begin();
      rolls.roll();
      const dice = rolls.dice?.values;
      if (!dice) throw new Error('no dice');
      turns.finish(person(scoring.options(dice, match.onTurn.card).map((o) => o.box)) as never);
      continue;
    }
    let rolled = 0;
    for (;;) {
      const open = turns.turn;
      const before = open?.dice ? legalBoxes(open.dice.values, match.onTurn.card, rules) : null;
      const s = bots.step(bot);
      steps.push(show(s));
      if (s.kind === 'scored') {
        expect(before).toContain(s.box);
        break;
      }
      rolled++;
      expect(rolled).toBeLessThanOrEqual(3);
    }
  }
  return { match, steps };
}

const tables = (rules: RulesConfig) => startingTables(rules);
const botFor = (profile: Profile, rules: RulesConfig) => new Bot(profile, rules, tables(rules));

describe('BotTurnController — one action per step', () => {
  it('first a roll with nothing decided, then holds and rolls, then a box', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 7 });
    const turns = new TurnController(match);
    const bots = new BotTurnController(match, turns);
    const bot = botFor(magistr, classicRules);
    const first = bots.step(bot);
    expect(first.kind).toBe('rolled');
    expect(first.decision).toBe(null);
    expect(turns.turn?.rollsUsed).toBe(1);
    const steps: BotStep[] = [];
    let s: BotStep;
    do {
      s = bots.step(bot);
      steps.push(s);
    } while (s.kind !== 'scored');
    for (const r of steps.slice(0, -1)) {
      expect(r.kind).toBe('rolled');
      expect(r.decision?.action.kind).toBe('hold');
    }
    expect(turns.turn).toBe(null);
    expect(match.current).toEqual({ round: 2, seat: 0 });
    expect(match.seats[0]?.card.filled).toBe(1);
  });

  it('holds exactly the dice it decided, and rolls the rest', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 11 });
    const turns = new TurnController(match);
    const bots = new BotTurnController(match, turns);
    const bot = botFor(magistr, classicRules);
    for (let n = 0; n < 40 && !match.isOver; n++) {
      const rolls = turns.turn;
      const before = rolls?.dice?.values;
      const s = bots.step(bot);
      if (s.kind === 'rolled' && s.decision?.action.kind === 'hold' && before) {
        const mask = s.decision.action.mask;
        for (let i = 0; i < 5; i++) {
          expect(rolls?.dice?.get(i as 0).held).toBe(((mask >> i) & 1) === 1);
          if ((mask >> i) & 1) expect(s.dice[i]).toEqual(before[i]);
        }
      }
    }
  });

  it('refuses a person’s turn, and any step after the end', () => {
    const match = new Match({ rules: classicRules, mode: battle, lineUp: ['human', 'bot'], seed: 1 });
    const bots = new BotTurnController(match, new TurnController(match));
    expect(violation(() => bots.step(botFor(magistr, classicRules)))).toBe('notBot');
    expect(match.current).toEqual({ round: 1, seat: 0 });
    const { match: over } = play(classicRules, freeGame, ['bot'], 3, botFor(tema, classicRules));
    const after = new BotTurnController(over, new TurnController(over));
    expect(violation(() => after.step(botFor(tema, classicRules)))).toBe('matchOver');
  });
});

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

  it('Timmy in Color, at horizon 0, in Battle', () => {
    const bot = botFor(tema, colorRules);
    for (const seed of [1, 2, 3]) {
      const { match } = play(colorRules, battle, ['human', 'bot'], seed, bot);
      expect(match.seats.every((s) => s.card.isComplete)).toBe(true);
    }
  });
});

describe('B8 — fairness: in Duplicate the bot plays the same whatever the person does (§8.1)', { timeout: 60_000 }, () => {
  it.each([
    ['Classic, the Magister', classicRules, magistr],
    ['Color, Timmy', colorRules, tema],
  ] as const)('%s', (_name, rules, profile) => {
    const bot = botFor(profile, rules);
    const one = play(rules, duplicate, ['human', 'bot'], 42, bot, firstBox);
    const other = play(rules, duplicate, ['human', 'bot'], 42, bot, lastBox);
    // the person's cards differ…
    expect(other.match.seats[0]?.card.totals).not.toEqual(one.match.seats[0]?.card.totals);
    // …the bot's every step does not
    expect(other.steps).toEqual(one.steps);
  });
});

describe('B9 — determinism', { timeout: 60_000 }, () => {
  it('the same view gives the same decision', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 5 });
    const turns = new TurnController(match);
    const rolls = turns.begin();
    rolls.roll();
    const view = viewFor(match, rolls);
    const bot = botFor(magistr, classicRules);
    expect(bot.decide(view)).toEqual(bot.decide(view));
    expect(botFor(magistr, classicRules).decide(view)).toEqual(bot.decide(view));
  });

  it('a bot match replays from its seed; another seed plays differently', () => {
    const bot = botFor(roster[4] as Profile, classicRules);
    const first = play(classicRules, freeGame, ['bot'], 99, bot);
    expect(play(classicRules, freeGame, ['bot'], 99, bot).steps).toEqual(first.steps);
    expect(play(classicRules, freeGame, ['bot'], 100, bot).steps).not.toEqual(first.steps);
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
