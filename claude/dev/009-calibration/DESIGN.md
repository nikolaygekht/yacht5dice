# 009-calibration — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The seven profiles play at the strengths D-020 sets: in each mode, three tiers — basic, strong,
the Magister — with every strong bot beating every basic one in ≥ 60% of duels and the Magister
beating every strong one beyond the noise, each character keeping its style, all with every layer
of randomness on (§10.1). We know it works when `npm run sim -- check <mode>` measures every
criterion of §10.3 and passes them in both modes, the values are in `GAME-DESIGN.md` §9.1, and
`npm run verify` passes.

**Capability:** `SIM` (`BUILD-PLAN.md` §4) — its calibration.  ·  **Governing sections:**
`GAME-DESIGN.md` §9, §10.3; D-017, D-020.

## Not in this step

| Deferred | To |
|---|---|
| Whether the bots are too weak for a person; difficulty levels | playtesting, once there are screens (`STATE.md`, open questions) |
| Decision time on a phone, in the Web Worker | `APP-MATCH` (§8.10) |
| Layer 4 (tilt, complacency) | after playtesting (§13 q.5) |
| New mechanics for a character that cannot be calibrated | a new question to the user, not this step |

## What the measurements show

From 008's reports (every layer on), and a probe of Mrs. Pemberton (Classic, 2,000 matches each):

| Classic | mean | | Color | mean |
|---|---|---|---|---|
| Timmy | 157.4 | | Mrs. Pemberton | 186.8 |
| Mrs. Pemberton | 158.7 | | Timmy | 207.8 |
| Lenny | 198.4 | | Frank | 250.5 |
| Iris | 214.1 | | Lenny | 264.7 |
| Frank | 223.0 | | Iris | 285.2 |
| Margo | 230.2 | | Margo | 313.1 |
| the Magister | 238.6 | | the Magister | 326.7 |

- **Mrs. Pemberton is broken, not weak**: `impatience` 3 with `risk` −0.4 makes her score after the
  first roll almost always — 158 and the upper bonus in 18% of matches without randomness;
  `impatience` 0 alone gives 218 and 59%, `risk` 0 alone 206 and 55%. Her randomness costs nothing.
- **Classic's tiers need a gap**: Iris (basic) at 214 is 9 points from Frank (strong) at 223; 60%
  needs ≈ 20.
- **Color's tiers nearly stand**: the strong begin at Iris 285, the basic end at Lenny 265 (Iris
  over Lenny 61.6% ± 1.9%); the Magister over Margo 55.6% ± 1.9%.
- **The Magister** loses ≈ 5 points to randomness in Classic (243.6 calm, 238.6); §10.3 allows 3.
- **Styles**: Lenny has neither the most Yachts (0.21 a match; the Magister 0.29) nor the most
  zeros, nor the largest σ; Mrs. Pemberton's bonus is the rarest after Timmy's.

## Modules

### `engine`

| Module | Role | Responsibility |
|---|---|---|
| `bot/profile.ts` (changed) | Entity (rule) | `Tier = 'basic' \| 'strong' \| 'top'`; a profile's `tier` per mode |
| `bot/roster.ts` (changed) | Entity (data) | The tiers of D-020; the calibrated values |

### `sim`

| Module | Role | Responsibility |
|---|---|---|
| `runDuels.ts` (changed) | Controller | Also stops once the win share's 95% interval lies wholly on one side of a threshold — a pair far from it is decided in a few hundred duels, a close one runs to the half-width |
| `stats.ts` (changed) | Entity (rule) | The mean of paired differences and its 95% half-width (the same match seeds, two profiles) |
| `runCheck.ts` (new) | Controller | §10.3 for a mode, as verdicts: each profile solo; every strong against every basic (≥ 60%); the Magister against every strong (above 50%); the Magister's randomness cost (paired against his calm self, ≤ 3 points); the styles; decision time against §8.10's budget |
| `args.ts`, `cli.ts` (changed) | Boundary | `npm run sim -- check <classic\|color>`: the measurements and a verdict per criterion |

## How the values are found

Per profile, one or two knobs that fit its character, searched with probe scripts (solo means, a
few thousand matches each), then confirmed by `sim check`. The probes live in `sim/probe/` during
the step and are deleted before it closes — what stays is the values and the check.

| Profile | Knobs | Aim |
|---|---|---|
| Mrs. Pemberton | `impatience` | her "methodical 63": the bonus more often than anyone but the Magister |
| Lenny | `boxW` Yacht, `risk` | the most Yachts, zeros and σ, his mean in the basic tier |
| Iris | Classic: `temperature` or `horizon` | basic in Classic (≈ 20 points below Frank), strong in Color |
| Frank | `temperature` | strong in Classic; stays basic in Color |
| Margo | `temperature` | strong in both modes |
| the Magister | `temperature`, mood | randomness costs ≤ 3 points; beats Margo beyond the noise |
| Timmy | — | as he is, unless a check needs him |

The guides that follow from 60% ≈ 20 points: Classic — basic ≤ ≈ 205, strong ≥ ≈ 225, the Magister
≥ 240; Color — basic ≤ ≈ 265, strong ≥ ≈ 285.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the matches | `MatchRunner` (006) | scripted `MatchResult`s and duel results | `runDuels`'s threshold, `runCheck`'s verdicts, without playing a match |

## Decisions

- **The check judges a ≥ 60% pair** by its estimate once the 95% interval clears 60% or reaches
  ±1%; the Magister's pairs pass only with the interval above 50%; the randomness cost by the
  paired mean once its interval clears 3 or reaches ±0.5 point. Precision where the verdict
  needs it, not a fixed count (D-014's way; the user's "justify the numbers").
- **The styles are judged in each character's home mode** (§9: Mrs. Pemberton — Classic; Lenny —
  Color): Mrs. Pemberton's upper bonus more often than anyone's but the Magister's; Lenny the most
  Yachts, the most zeros and the largest σ. Away from home the tier is the promise.
- **The Magister's tables stay as they are**: only his `temperature` and mood may change, and the
  tables are his calm play (§10.1).
- **"No gross errors"** (§10.3: no decision of a strong or top bot with `regret` > 10 without a
  quirk) holds by construction while `cutoffK × T ≤ 10` — layer 1 never goes beyond the cutoff
  (008, R4) — so it is a test on the roster, not a measurement.
- **Legality over 100,000 matches** holds by construction too: every simulated move goes through
  `ScoringController`, which refuses an illegal one; the check reports the matches it played.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| K1 | The tiers | the roster: each profile's tier per mode as D-020; one top |
| K2 | No gross errors | the roster: `cutoffK × T ≤ 10` for strong and top, in each mode |
| K3 | Duels decided where they can be | `runDuels` on scripted duels: stops when the interval clears the threshold, on either side; else at the half-width or the cap |
| K4 | Paired differences | the mean and half-width by hand |
| K5 | The verdicts | `runCheck` on a fake runner: each criterion passes and fails on hand-made results |
| K6 | Configurability (§10.3) | Full House = 30: every profile plays a legal match with tables computed from those rules |
| K7 | Calibrated | `sim check classic` and `sim check color` pass every criterion; recorded |
| K8 | Unchanged where it should be | the Magister's tables untouched; every earlier test green (roster values updated where tests pin them) |

Breaks before close: a basic bot left out of the tier pairs (`runCheck.ts`); the Magister judged by
his estimate, not the interval (`runCheck.ts`); the threshold stop on one side only
(`runDuels.ts`); the paired half-width from unpaired variances (`stats.ts`).

## Open questions

None — answered by the user (D-020). If a character cannot reach its tier or style with the knobs
that fit it, that comes back to the user.
