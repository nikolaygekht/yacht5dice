# 020-app-lineup — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — `LineUp` as three tuple shapes; `lineUpFor` gone; `againstBot` a type guard, so
  `lineUpOf` builds them; the test support through `lineUpOf`; `modeName(mode: ModeName)`, `strings`
  no longer imports `setup`. Four shapes refused by `tsc` (`@ts-expect-error`)
- [x] step 2 — `matchView.outcome` from `standings` (layer 1 red first: both seats ahead, a draw,
  solo); `MatchEnd` reads it; "me" falls back to seat 0, `firstPerson` gone
- [x] step 3 — names `<b>Anna</b>` and `<img src=x>` face to face, played to the end: shown as their
  characters, no `b` or `img` element
- [x] step 4 — `npm run verify` green (unit 646, integration 255, e2e 80 + 24 skipped by design)
