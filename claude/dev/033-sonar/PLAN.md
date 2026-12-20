# 033-sonar — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | the existing ones; a new one only where a finding is a bug | a fix that changes behaviour |
| 2 Component | the existing ones | the same, in the app |
| 3 Fault injection | — | nothing new |
| 4 Acceptance | the existing end-to-end tests | a fix that breaks a screen |

The second analysis is this step's own check: the findings fixed are gone, the rest each have a
verdict.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | `.sonar.env` gitignored (with `.scannerwork/`); `sonar-project.properties` | `git check-ignore`; `git status` shows no secret |
| 2 | Coverage as `lcov`; the first analysis | the server shows the project with its measures |
| 3 | The findings read through the API (the read token) into a list by rule | `FINDINGS.md` here |
| 4 | Triage with the user: what to fix | the user's word |
| 5 | The fixes | `npm run verify`; the second analysis |
| 6 | The summary, the index, `STATE.md` | read through |

## Gate

`npm run verify`, and the second analysis.

## Risks

- **A secret in git**: the tokens only in `.sonar.env`, read into the environment by the shell; never
  echoed. Checked with `git status` and `git diff --cached` before any commit.
- **Many findings of one rule** (complexity, duplication in tests): judged as one, by the rule.
