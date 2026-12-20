# 032-name-fit — summary

**Done 2026-12-20.** Every opponent's name is whole beside a three-digit total (D-062). On a phone a
player's panel has two lines — the portrait and the name, then the status and the total — the
person's panel the same; the scorecard's head names a bot by its short name, without its portrait.
Full screen's panels unchanged. Found in the README's first screenshots, which this step retook.

- **Sketches** `BotTurn`, `Game`, `FaceToFace` (the panels) and `Scorecard`, `DeskGame`,
  `DeskBotTurn`, `DeskEnd`, `DeskEndBest`, `End`, `EndBest` (the card's head); `UI.md` §2; the
  canvas republished.
- **Code**: `OpponentPanel.svelte` and `PlayerPanel.svelte` — a grid of two lines below 960 px, the
  first 28 px high in both (the portrait's), so the totals side by side are in line;
  `ScoreCard.svelte` — the head's bot column a name, its portrait and flex box dropped.
- **Tests**: `layout.spec.ts` — for each of the seven, the total set to "888", the name's ink (a
  `Range`) inside its box and clear of the total, the head's column uncut; at a phone and full
  screen, in Chromium and WebKit; on a phone the two totals in line. Red before the change in the
  panel on a phone for five names (Timmy, Lenny, Frank, Margo, the Magister) and in the head for the
  Magister everywhere and Mrs. P. on a phone.
- **README**: two screenshots of a Battle in Color against the Magister, full screen and phone, in
  `docs/images/`, taken by Playwright from the built site (seed 11, seven turns).

**Gate.** `npm run verify` green: unit 792, integration 328, e2e 176.

**Deviations from the plan.** The person's panel first came out a line lower than the bot's (its
first line one text line, the bot's the portrait's height): "66" about 9 px above "164" in the
retaken picture. Both first lines made 28 px and the test given the totals' line. The plan's list of
heads named `DeskFaceToFace` (it has no bot) and missed `Scorecard`, found by a second sweep.
