# 008-bot-character — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`)  ·  **Commits:** the one commit named
`008-bot-character`
**Capability advanced:** `BOT-CHARACTER` — status in `BUILD-PLAN.md` §4 updated to: done in the
engine (layers 1–3, mood, quirks, explanations, reproducible across engines); calibrating them is
009, showing them is `APP-MATCH`.

## What shipped

- **Arithmetic.** `random/exp.ts` — the engine's own `exp` (range reduction, a degree-13
  polynomial; within 4.5e-16 of `Math.exp`); `random/draw.ts` — `uniform`, `weightedIndex`,
  `truncatedNormal` (Irwin–Hall, redrawn beyond ±2σ). ESLint forbids `Math.exp`, `Math.pow` and `**`
  in `engine/`.
- **Parameters.** `temperature`, `cutoffK`, `endgameT`, `mood` amplitudes, `quirks` (`QUIRK_IDS`,
  each with its p), validated; the roster per §9.1, §9.2.
- **Streams.** `PURPOSE.botChoice / botQuirk / botMood`; `bot/streams.ts` — `moodStream(seed, seat)`
  and `decisionStreams(seed, seat, round, rollsUsed)`. `Match` keeps its seed; the controller derives
  the streams and hands them to the bot, never the seed.
- **Layer 2 — mood** (`bot/mood.ts`): drawn once per seat and match, clamped into the parameters'
  ranges.
- **Layer 1 — choice** (`bot/choose.ts`): the candidates within `cutoffK × T` of the best, weighted
  `exp(ΔU / T)`; T × `endgameT` in the last 3 turns. With rolls left the options are the holds and
  every legal box (D-019); at horizon 0 the choice is the target box. The close-out is exempt.
- **Layer 3 — quirks** (`bot/quirks.ts`): the seven of §9.2 as triggers and effects (a hold, a box,
  or parameters for this decision, re-decided once); never at a close-out.
- **Explanations** (§8.9): `Decision.reason` (`targetBoxes` — `bot/explain.ts`, `bonusEffect`,
  `tableEffect`), `randomness` (`regret`, `quirk`), `mood`. `scoreNow` also returns each five dice's
  best box; `bonusEffectOf` came out of `boxValue`.
- **Simulator.** The tables stay the calm Magister's (T 0, no mood, no quirks); every other run
  plays the profiles with all their randomness.
- **Cross-engine replay.** `e2e/harness/replay.ts` plays 14 fixed matches with every layer on;
  `e2e/tests/replay.spec.ts` bundles it with Vite's build API at test time and checks Chromium and
  WebKit give Node's decisions, number for number.
- Tests R1–R8 (DESIGN.md): unit tests for each module, the bot's layers on scripted draws, every
  profile in whole matches with all layers, the controller's streams, the replay.

Written into the documents: `GAME-DESIGN.md` §8.7–8.9 (layer 1's options, the streams, the
explanation's fields), §9.1; `DECISIONS.md` D-019.

## Deviations from the design

- **The quirk API takes the bot's V of a box**, not "the best V": Mrs. Pemberton's quirk compares
  two boxes.
- **The e2e replay plays against Timmy**, not the Magister: the same coverage at half the time.
- Several test scenarios were wrong before the code was (`STATE.md`, Deviations); the code
  unchanged by them.

## What this step proved

- `exp` agrees with `Math.exp` to the last bits that matter, and the engine uses no other; the same
  seed gives the same decisions in Node, Chromium and WebKit with every layer on (≈ 500 decisions).
- At T = 0, no mood and no quirks the bot plays exactly as in 004–007: every earlier test stands,
  and the calm Magister's Classic tables regenerate byte for byte.
- The choice never leaves the cutoff (a property over many draws); the endgame cools it; the mood
  stays within ±amplitude; no quirk fires at a close-out — each of these reddened its tests when
  broken.
- Every profile plays whole matches with all layers legally, in both modes, and replays.
- Measured with every layer on (`STATE.md`): Classic means 157–239, Color 187–327; the randomness
  costs the Magister ≈ 4 points (§10.3 proposes ≤ 3); decision times unchanged.

## Deferred

- Tuning T, the moods and the quirks' p to §10.3 — 009-calibration, with these reports as its
  starting point: in Classic Mrs. Pemberton is level with Timmy (50.4%), in Color below him
  (35.4%); Frank over Iris 55.9% in Classic (target ≥ 60%).
- Layer 4 (tilt, complacency) — after playtesting (§13 q.5).
- Showing mood, quirks and explanations — `APP-MATCH`.
- Mutation testing (D-018): not run this step; due at 009's close, the end of the bots' mechanics.
  `random/draw.ts` and `random/exp.ts` are now in `stryker.config.json`.

## For the next step

- 009 tunes numbers, not code: `sim report <mode>` gives means, σ and the duels; `sim effect` the
  standings. The Color report takes ≈ 18 minutes.
- The Magister's tables are his calm play; if 009 changes his `temperature` or mood, the tables
  stay as they are.
