# 020-app-lineup — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 646, integration 255, e2e 80 + 24
skipped by design)  ·  **Commits:** the one commit named `020-app-lineup`
**Capability advanced:** `APP-MATCH` — still in progress. The last of D-043's steps for the code
review ([`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) B, C's end, the input
boundaries).

## What shipped

- **Three line-ups, by type.** `LineUp` is one person; two named people; a person and a bot — tuples,
  seat 0 a person in each. `lineUpFor` is gone; the menus' `lineUpOf` is the one way to make one,
  in the tests too. The engine keeps its broader seats for the simulator.
- **The end from the standings.** `matchView.outcome`: solo, a draw, or the seat ahead and by how
  much, from the engine's `standings`; `MatchEnd` says it.
- **Strings off the menus**: `modeName` takes `ModeName`.
- **A name with markup** is shown as text — tested to the end of a match.

## Deviations from the design

None.

## Left for later

021 the PWA (D-043).
