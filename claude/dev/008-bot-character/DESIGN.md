# 008-bot-character — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The bots get their character's randomness (`GAME-DESIGN.md` §8.8): they choose among near-equal
moves, play each match in a mood, and make the slips §9.2 gives them — and every decision says why
(§8.9). All of it reproducible from the match seed, the same in Node, Chromium and WebKit (R1). We
know it works when each layer gives hand-worked results on fixed streams, a bot at temperature 0
with no mood and no quirks plays exactly as before, every move stays legal, a match replays from
its seed — and the same matches give the same decisions in a browser as in Node — under
`npm run verify`, plus the recorded simulator runs.

**Capability:** `BOT-CHARACTER` (`BUILD-PLAN.md` §4).  ·  **Governing sections:** `GAME-DESIGN.md`
§8.7 (reproducibility), §8.8, §8.9, §9.1, §9.2; D-019.

## Not in this step

| Deferred | To |
|---|---|
| Layer 4 (tilt, complacency) | after playtesting (§13 q.5) |
| Calibrating T, moods, quirks' p to §10.3 | 009-calibration |
| Showing mood, quirks and explanations to the player | `APP-MATCH` |

## Modules

### `engine`

| Module | Role | Responsibility |
|---|---|---|
| `random/exp.ts` (new) | Entity (rule) | `exp(x)` from `+ − × /` only: `x = k·ln2 + r`, `|r| ≤ ln2/2`, a degree-13 Taylor polynomial in `r`, scaled by `2^k` built by doubling — the same bits in every engine |
| `random/draw.ts` (new) | Entity (rule) | From an `Rng`: a uniform in [0, 1) (`nextUint32 / 2³²`); a weighted index; a normal with σ, truncated at ±2σ (Irwin–Hall: 12 uniforms − 6, redrawn beyond ±2) |
| `random/rng.ts` (changed) | Entity (rule) | `PURPOSE.botChoice`, `botQuirk`, `botMood` |
| `bot/profile.ts`, `roster.ts` (changed) | Entity (rule, data) | `temperature` 0…5, `cutoffK` (> 0, default 3), `endgameT` 0…1, `mood {risk 0…0.2, boxW 0…0.15, bonusW 0…0.3}`, `quirks [{ id, p }]`; the roster's values (§9.1, §9.2) |
| `bot/mood.ts` (new) | Entity (rule) | A match's mood from the mood stream: the shifts, and the parameters they give (each in its range) |
| `bot/choose.ts` (new) | Entity (rule) | Layer 1: options with `U` → the chosen one and its regret; T = 0 or one candidate → the best, no draw |
| `bot/quirks.ts` (new) | Entity (rule) | Layer 3: the seven quirks of §9.2 by id — when each fires (trigger) and what it does to this decision (effect) |
| `bot/explain.ts` (new) | Entity (rule) | `targetBoxes` of a hold: the best boxes one roll from it, by probability (≥ 20%) |
| `bot/scoreNow.ts` (changed) | Entity (rule) | Also the best box of each five dice (for `targetBoxes`) |
| `bot/Decision.ts` (changed) | Entity (rule) | `reason {targetBoxes, bonusEffect, tableEffect}`, `randomness {regret, quirk?}`, `mood` |
| `bot/Bot.ts` (changed) | Entity (thing) | Made for one seat of one match, with its mood stream; `decide(view, streams?)` — no streams: the deterministic best, as before |
| `bot/BotTurnController.ts` (changed) | Controller | Hands the bot its streams for this decision — derived from the match seed, seat, round, rolls used — never the seed |

### The quirks, made exact

`§9.2` states them in words; here as the code reads them. Each fires only if its trigger holds,
the decision is not a close-out, and a draw from the quirk stream is below `p`. A forced action is
always legal (a box from `legalBoxes`; a hold is any mask but all five).

| id | Trigger | Effect on this decision |
|---|---|---|
| `tema.colourful` | Color; ≥ 3 dice of one colour; rolls left | hold the dice of that colour (the lowest index on a tie, §3) |
| `tema.chanceJustInCase` | the best `V` < 15; Chance legal | score in Chance |
| `zina.yachtFrivolous` | after roll 2; four or five of a face; Yacht empty | score now in the better by `V` of that face's upper box and Four of a Kind, whichever are legal |
| `lekha.bigOrNothing` | a run of 4 (Small Straight made) but not 5; Large Straight empty; rolls left | hold one die of each face of the run, roll for the fifth |
| `lekha.luckySixes` | after roll 1; two or more sixes | hold the sixes |
| `iris.colourOverNumbers` | Color; ≥ 3 of one colour and ≥ 3 of one face; rolls left | hold the dice of that colour |
| `fedor.missedFlush` | Color; ≥ 4 of one colour | decide with `colorAwareness` 0 |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the bot's randomness | `BotStreams { choice: Rng; quirk: Rng }`, a mood `Rng` | an `Rng` returning scripted words | each layer on hand-picked draws |
| the match seed | — | — (the controller derives; the bot never sees it) | structural: `BotStreams` holds generators only |

## Decisions

- **No streams, no randomness.** `decide(view)` without streams is the deterministic best — every
  test of 004–007 stands; the controller always passes streams, so matches are random and
  reproducible.
- **The simulator's tables stay the calm Magister's** (§10.1: T = 0, no mood, no quirks) — run
  with a calm copy of the profile; regenerating them must give the same files byte for byte.
- **Options with rolls left are the holds plus each legal box** (§8.8, D-019): at T = 0 the best is
  what 004–007 chose (score-now first on a tie, as before).
- **Cross-engine replay** (R1): an e2e test bundles a small harness with the engine (Vite's build
  API, at test time — nothing ships), runs fixed matches in Chromium and WebKit, and compares every
  decision with the same matches played in Node.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| R1 | Deterministic arithmetic | `exp` within 2 ulp of `Math.exp` on [−50, 0] and a grid; the engine uses no `Math.exp`/`Math.pow` (ESLint); the normal's mean, σ and truncation over a fixed stream |
| R2 | Parameters | the new ranges; the roster as §9.1, §9.2 |
| R3 | Mood | shifts by hand on scripted draws; each parameter clamped; amplitude 0 — no change; the same mood for a seat all match |
| R4 | Layer 1 | candidates within `cutoffK × T`; weights `exp(ΔU/T)` on scripted draws; endgame T × `endgameT`; T = 0 the best; never beyond the cutoff (property over many draws); horizon 0 chooses the target |
| R5 | Layer 3 | each quirk: fires on its trigger with its p, not off it; its effect legal; never at a close-out |
| R6 | Explanations | `targetBoxes` by hand (one box open), `bonusEffect`, `tableEffect`, `regret`, `quirk`, `mood` |
| R7 | Unchanged where it should be | every 004–007 test; the calm Magister's tables regenerated identical |
| R8 | Reproducible everywhere | a match with every layer on replays from its seed; Chromium and WebKit give Node's decisions |

`Math.exp` and `Math.pow` join `Math.random` among the engine's forbidden properties in ESLint's
purity rule — the cross-engine guard that does not depend on a browser being run.

Breaks before close: the cutoff ignored (`choose.ts`); the endgame's `endgameT` not applied
(`choose.ts`); the mood not truncated (`mood.ts`); a quirk at a close-out (`Bot.ts`).

## Open questions

None — answered by the user (D-019).
