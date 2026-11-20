// Entity (rule): a match's mood (GAME-DESIGN §8.8 layer 2, D-019) — each parameter shifted once, at
// the start of the match, by a normal draw with σ = its amplitude / 2, truncated at ± the amplitude:
// λ, then bonusW, then every box's weight in scorecard order. Applied, each stays in its range.
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { truncatedNormal } from '../random/draw';
import type { Rng } from '../random/rng';
import type { ProfileParams } from './profile';

/** The shifts: λ and bonusW added; each box weight multiplied by (1 + its shift). */
export interface Mood {
  readonly risk: number;
  readonly bonusW: number;
  readonly boxW: Readonly<Partial<Record<BoxId, number>>>;
}

export const NO_MOOD: Mood = { risk: 0, bonusW: 0, boxW: {} };

export function drawMood(params: ProfileParams, rules: RulesConfig, rng: Rng): Mood {
  const { mood } = params;
  const risk = truncatedNormal(rng, mood.risk / 2);
  const bonusW = truncatedNormal(rng, mood.bonusW / 2);
  const boxW = Object.fromEntries(rules.boxes.map((box) => [box, truncatedNormal(rng, mood.boxW / 2)]));
  return { risk, bonusW, boxW };
}

export function withMood(params: ProfileParams, mood: Mood): ProfileParams {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const boxW = { ...params.boxW };
  for (const [box, shift] of Object.entries(mood.boxW) as [BoxId, number][]) boxW[box] = (params.boxW[box] ?? 1) * (1 + shift);
  return {
    ...params,
    risk: clamp(params.risk + mood.risk, -0.5, params.riskMax),
    bonusW: clamp(params.bonusW + mood.bonusW, 0, 1.5),
    boxW,
  };
}
