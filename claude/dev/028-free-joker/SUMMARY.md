# 028-free-joker — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify` with 027; `sim check` and `sim dominance`
in both modes)  ·  **Commits:** one named `028-free-joker`
**Capability advanced:** `RULES`, `BOT-CORE` — the Joker free (D-053)

## What shipped

- **The rule** (`GAME-DESIGN.md` §4.4, §5, §6.1–6.2): a Yacht rolled while the Yacht box is filled (50
  or 0) goes in any empty box, at full value — an upper box five of its face (five 4s in Sixes 30, in
  Aces 5), the lower boxes as before. The bonuses unchanged: +100 only while Yacht holds 50, on its own
  row of the card. In the engine: `scoreFor`'s upper boxes, `legalBoxes` the empty boxes;
  `boxNotLegal` gone.
- **The bots** play it at once — they score through `scoreFor` and `legalBoxes` — and are not
  recalibrated (the user's): their tables stay as measured.
- **The snapshots** of 018 and 013 rewritten: 72 of 80 matches moved, each first after the deciding
  bot's Yacht box was filled.

## Deviations from the design

- None.

## What this step proved

- Under the free Joker the bots keep their tiers (`sim check` passes in both modes) and choose no
  dominated hold (`sim dominance`: 0 in both modes).
- Only the Joker moved the bots' decisions: no match changed before a Yacht box was filled.

## Deferred

- Recalibrating the bots' tables under the new rule (`sim tables`) — not asked for.

## For the next step

- A kept match from before still replays: every move the old rule allowed, the new one allows.
