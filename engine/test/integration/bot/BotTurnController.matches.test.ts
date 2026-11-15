// Whole matches played by bots — seconds, not milliseconds; left out of mutation runs
// (`vitest.mutation.config.ts`, DECISIONS.md D-013): they prove legality and fairness in volume, and
// under instrumentation they time out rather than tell which mutant they caught.
import { describe, expect, it } from 'vitest';
import type { Profile } from '../../../src/bot/profile';
import { magistr, roster, tema } from '../../../src/bot/roster';
import { battle, duplicate, freeGame } from '../../../src/match/modes';
import { classicRules, colorRules } from '../../../src/rules/config';
import { botFor, firstBox, lastBox, play } from '../../support/play';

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

describe('B8 — fairness: in Duplicate the bot plays the same whatever the person does (§8.1)', { timeout: 60_000 }, () => {
  it.each([
    ['Classic, the Magister', classicRules, magistr],
    ['Color, Timmy', colorRules, tema],
    ['Color, the Magister (C5)', colorRules, magistr],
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
