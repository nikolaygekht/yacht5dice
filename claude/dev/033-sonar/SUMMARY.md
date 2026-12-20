# 033-sonar — summary

**Done 2026-12-20.** The code through SonarQube once, on our own server (D-063), and its findings
worked through: [`FINDINGS.md`](FINDINGS.md) has every rule with its verdict.

- **First analysis**: quality gate passed; 109 issues — 3 "bugs", 106 code smells; vulnerabilities,
  hotspots and duplication none; coverage 89.2 %.
- **Fixed, 29** — none changes behaviour: `toBeNull()` for `toBe(null)` (16, engine tests);
  `.at(-1)` (4); the memo in `scoreNow.ts` and `diceSpace.ts` written out (3); `reduce` from the
  first element (3 — `BotTurnPlayer`, `quirks`, `runCheck`; the user's choice: the same pick, ties
  included, no sentinel that would hide an empty array); an optional chain, a `Set` for the
  simulator's modes, `except` typed as it is used (1 each).
- **Excluded, 11**: S7767 (`| 0` → `Math.trunc`) on `engine/src/random/` in
  `sonar-project.properties` — `| 0` wraps to 32 bits, which the seeds rely on; `Math.trunc` would
  break them.
- **Kept, 69**, each rule's reason in `FINDINGS.md`: `await` in the simulator's and the bench's
  loops (sequential on purpose), skips with their reasons, `force` on the radio cards, flat
  dispatchers' complexity, hex grouped by four, the roll's sampled wait, and the rest.
- **Second analysis**: quality gate passed; bugs 0, reliability, security and maintainability A;
  69 issues, all kept; coverage 89.3 %.
- **Secrets**: the server's address and both tokens in `.sonar.env`, gitignored with `.scannerwork/`;
  `sonar-project.properties` has none.

**Gate.** `npm run verify` green: unit 792, integration 328, e2e 176; the second analysis as above.

**Deviations from the plan.** The three `reduce` findings were first judged noise; the user asked
what an initial value would cost — nothing — so they were fixed with the first element.
