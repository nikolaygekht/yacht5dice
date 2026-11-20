import { describe, expect, it } from 'vitest';
import { Bot } from '../../../src/bot/Bot';
import { drawMood, withMood } from '../../../src/bot/mood';
import type { ProfileParams } from '../../../src/bot/profile';
import { magistr } from '../../../src/bot/roster';
import { decisionStreams, moodStream } from '../../../src/bot/streams';
import { startingTables } from '../../../src/bot/tables';
import { createRng, type Rng } from '../../../src/random/rng';
import { classicRules } from '../../../src/rules/config';

/** A stream of uniforms given as fractions: each becomes the 32-bit word u × 2³². */
const uniforms = (...us: number[]): Rng => {
  let i = 0;
  return { nextUint32: () => Math.floor((us[i++] ?? 0.5) * 0x1_0000_0000) };
};
/** Twelve uniforms summing to 6 + z: one normal draw of exactly z (|z| ≤ 2 accepted). */
const z = (value: number) => Array.from({ length: 12 }, () => 0.5 + value / 12);

const params = (p: Partial<ProfileParams> = {}): ProfileParams => ({
  horizon: 2,
  reserveW: 1,
  bonusW: 1,
  risk: 0,
  boxW: { chance: 0.8 },
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: 'lowestReserve',
  tableAwareness: 0,
  riskMax: 0.5,
  temperature: 0,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0.2, boxW: 0.1, bonusW: 0.3 },
  quirks: [],
  ...p,
});

describe('R3 — a match’s mood (§8.8 layer 2, D-019)', () => {
  it('each shift a normal with σ = amplitude / 2: risk, then bonusW, then each box in scorecard order', () => {
    // risk z = 1 → +0.1; bonusW z = −1.6 → −0.24; aces z = 0.5 → ×1.025; every other box z = 0
    const draws = [...z(1), ...z(-1.6), ...z(0.5), ...classicRules.boxes.slice(1).flatMap(() => z(0))];
    const mood = drawMood(params(), classicRules, uniforms(...draws));
    expect(mood.risk).toBeCloseTo(0.1, 9);
    expect(mood.bonusW).toBeCloseTo(-0.24, 9);
    expect(mood.boxW.aces).toBeCloseTo(0.025, 9);
    expect(mood.boxW.chance).toBeCloseTo(0, 9);
  });

  it('truncated at ± the amplitude: a draw beyond 2σ is drawn again', () => {
    // z = 3 refused, then z = 1.5 → 0.2 / 2 × 1.5 = 0.15
    const mood = drawMood(params(), classicRules, uniforms(...z(3), ...z(1.5)));
    expect(mood.risk).toBeCloseTo(0.15, 9);
  });

  it('applied: each parameter shifted and kept in its range', () => {
    const mood = { risk: 0.1, bonusW: -0.3, boxW: { aces: 0.025, chance: -0.1 } };
    const p = withMood(params({ risk: 0.45, bonusW: 0.2 }), mood);
    expect(p.risk).toBe(0.5); // 0.55 → riskMax
    expect(p.bonusW).toBe(0); // −0.1 → 0
    expect(p.boxW.aces).toBeCloseTo(1.025, 12);
    expect(p.boxW.chance).toBeCloseTo(0.8 * 0.9, 12);
    expect(withMood(params({ risk: -0.45 }), { risk: -0.1, bonusW: 0, boxW: {} }).risk).toBe(-0.5);
  });

  it('amplitudes 0: no mood', () => {
    const calm = params({ mood: { risk: 0, boxW: 0, bonusW: 0 } });
    const mood = drawMood(calm, classicRules, createRng(1));
    expect(withMood(calm, mood)).toEqual({ ...calm, boxW: Object.fromEntries(classicRules.boxes.map((b) => [b, calm.boxW[b] ?? 1])) });
  });

  it('a bot made with a mood stream plays the match in that mood; the same stream, the same mood; none, none', () => {
    const tables = startingTables(classicRules);
    const a = new Bot(magistr, classicRules, tables, moodStream(2026, 1));
    const b = new Bot(magistr, classicRules, tables, moodStream(2026, 1));
    const other = new Bot(magistr, classicRules, tables, moodStream(2026, 0));
    expect(a.mood).toEqual(b.mood);
    expect(a.mood).not.toEqual(other.mood);
    expect(a.params.risk).toBeCloseTo(magistr.base.risk + a.mood.risk, 12);
    expect(new Bot(magistr, classicRules, tables).mood).toEqual({ risk: 0, bonusW: 0, boxW: {} });
  });
});

describe('R3 — the bot’s streams: from the seed, keyed by seat, round and rolls used (§8.7)', () => {
  it('each decision its own; the choice and quirk streams apart', () => {
    const first = (r: Rng) => Array.from({ length: 4 }, () => r.nextUint32());
    const s = decisionStreams(9, 1, 3, 2);
    expect(Object.keys(s).sort()).toEqual(['choice', 'quirk']);
    expect(first(decisionStreams(9, 1, 3, 2).choice)).toEqual(first(s.choice));
    expect(first(decisionStreams(9, 1, 3, 1).choice)).not.toEqual(first(decisionStreams(9, 1, 3, 2).choice));
    expect(first(decisionStreams(9, 0, 3, 2).choice)).not.toEqual(first(decisionStreams(9, 1, 3, 2).choice));
    expect(first(decisionStreams(9, 1, 3, 2).quirk)).not.toEqual(first(decisionStreams(9, 1, 3, 2).choice));
  });
});
