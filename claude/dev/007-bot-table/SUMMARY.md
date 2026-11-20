# 007-bot-table — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`)  ·  **Commits:** the one commit named
`007-bot-table`
**Capability advanced:** `BOT-CORE` — status in `BUILD-PLAN.md` §4 updated to: done (the decision in
both modes, horizons, standings); randomness and character are `BOT-CHARACTER` (008).

## What shipped

- **Engine.** The profile's `tableAwareness` and `riskMax` (`risk ≤ riskMax ≤ 0.5`), the roster's
  values (§9.1; the Magister 0.5, D-017). `maxScoreFor` (scoring), `Scorecard.copy()`. Each mode
  says how a seat sees the others (`opponentsAtRoundStart`: Duplicate); `Match.opponentsOf(seat)`
  with round-start copies; `BotView.opponents`. `bot/standings.ts`: `projection` (the bonus once),
  `maxPossible` (no future Yacht bonuses), `totalAfter`, `deficit`, `effectiveRisk`
  (`clamp(λ + tA × clamp(D/40, −1, 1) × 0.4, −0.5, riskMax)`), `winningBoxes`, `lossCertain`.
  `Bot` uses λ_eff throughout and, on its last turn, scores a winning box at once or plays for a
  miracle at `riskMax`.
- **Simulator.** Real duels: `playDuel` (Free game, two bots, the first seat alternating),
  `runDuels` (until the win share's half-width), duels through the worker pool, `winShare`; the
  report's head-to-heads as duels (±2%); `npm run sim -- effect <mode>` (the Magister reading the
  standings against himself not, ±1%).
- Tests: T1–T7 — the standings by hand, the bot's close-out and λ_eff, what each mode shows, the
  Duplicate fairness test restated and strengthened, every profile in two- and three-bot matches.

Written into the documents: `GAME-DESIGN.md` §8.6 (`riskMax`), §8.7 (what the bot sees, the
projection corrected, the clamp, exact close-out bounds, "livelier, not stronger"), §9.1;
`DECISIONS.md` D-016 (the standings' rules), D-017 (for a livelier game), D-018 (mutation testing
periodically, one pass).

## Deviations from the design

- **The measured effect turned out negative, and the user re-framed the goal** (D-017): §8.7's
  dynamic risk costs the Magister about 9 points and 1.3 points of win share at
  `tableAwareness` 1; it stays because it makes the bots more interesting, the Magister at 0.5
  (about 5 points, 49.3% / 49.9%).
- **The Duplicate fairness test was restated, then strengthened**: the bot rightly sees the
  person's earlier rounds now, so the promise is "the person's current turn changes nothing"; and
  its person plays well, so a leak would show (the break proved it).
- **Mutation testing moved to "periodically"** mid-close (D-018).
- Several test scenarios were wrong before the code was (`STATE.md`, Deviations); one real gap was
  found while writing: `winningBoxes` with no opponent returned every box.

## What this step proved

- §8.7's formulas give hand-worked values; the bot closes out only on its last turn, only with
  `tableAwareness > 0`; a tie is neither a win nor a loss.
- In Duplicate the bot's play through round t does not depend on the person's play in round t —
  against a person who keeps the score close, so the test can fail (it did, under the break).
- Every profile plays whole matches against the Magister, two and three bots, legally; a two-bot
  match replays from its seed.
- Measured: the standings make the Magister livelier, not stronger (`STATE.md`); duels between the
  profiles in both modes (Iris over Frank in Color 63.5%; Frank over Iris in Classic 53%).

## Deferred

- Per-character `riskMax`, `tableAwareness`, and every strength target — calibration (009), with
  the standings on (D-017).
- Randomness, mood, quirks, explanations — 008.

## For the next step

- A decision now depends on the opponents' cards; 008's randomness draws its own stream
  (`rng = hash(matchSeed, playerId, turn, rollsUsed, purpose)`, §8.7) — add the purpose to `PURPOSE`.
- `sim effect` and `sim report` are the measuring tools for 008–009; duels are the head-to-heads.
