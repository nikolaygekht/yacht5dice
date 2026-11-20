# 008-bot-character — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`) | `exp`, the draws (R1); profile and roster (R2); mood (R3); `choose` (R4); each quirk (R5); `targetBoxes` and the explanation (R6) — on scripted streams | Each layer alone, with draws chosen by hand |
| 2 Integration (`integration`) | `BotTurnController` hands streams, not the seed; a match with every layer on replays from its seed; T = 0 bots play as in 007 (R7) | The streams wired through the controller |
| 3 Fault injection | parameters out of range; an unknown quirk id refused | — |
| 4 Acceptance | e2e: the replay harness in Chromium and WebKit equals Node (R8); `*.matches.test.ts`: every profile with every layer on plays legally; `sim tables` identical; `sim report`, `sim effect` recorded | Cross-engine determinism; legality at scale; what the character costs |

**Expected values.** By hand: `exp` against `Math.exp` (an oracle the code does not use); weights
`exp(ΔU/T)` and the draw a scripted word picks; mood shifts from scripted words; quirk triggers on
hand-built dice. The browser's decisions against Node's — the same code, two engines.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **Arithmetic.** `random/exp.ts`, `random/draw.ts`; ESLint forbids `Math.exp`/`Math.pow` in `engine/` | R1 green; lint |
| 2 | **Parameters.** `temperature`, `cutoffK`, `endgameT`, `mood`, `quirks` in profile and roster | R2 green |
| 3 | **Streams and mood.** `PURPOSE.botChoice/botQuirk/botMood`; `Bot` per seat with its mood; `BotTurnController` hands `BotStreams`; `Decision.mood` | R3 green; every earlier test unchanged |
| 4 | **Layer 1.** Options with each legal box; `choose`; horizon 0's target; regret; the close-out exempt | R4 green; every 004–007 test green at T = 0 |
| 5 | **Layer 3.** `quirks.ts`; `Decision.randomness.quirk` | R5 green |
| 6 | **Explanations.** `scoreNow`'s best boxes, `explain.ts`, `Decision.reason` | R6 green |
| 7 | **Everywhere.** The calm Magister's tables regenerated (identical); every profile's matches with every layer; the e2e replay in Chromium and WebKit; `sim report`, `sim effect` | R7, R8 green; runs recorded |
| 8 | **Breaks and close.** The four breaks; `npm run verify`; whether mutation testing is due (D-018) | every break reddens its tests; the gate green |

## Gate

`npm run verify` exits 0 with every test of `DESIGN.md` §Acceptance among those it runs (R8's e2e
included); the simulator runs in `STATE.md`.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| Our `exp` is slow or inaccurate | Sub-step 1 checks it against `Math.exp` and times a million calls |
| The replay harness cannot be bundled at test time | Try the Vite build API on the engine in sub-step 1's spare minutes, before anything depends on it |
| Randomness makes the bots far weaker than the targets | Measured in sub-step 7 (`sim report`); calibration is 009's — this step only records |
| A quirk's effect is illegal in a corner (the Joker) | Every forced box comes from `legalBoxes`; the whole-match tests check every score |
