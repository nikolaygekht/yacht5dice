# Interface — sketches v1

*Snapshot: 2026-11-11; the match's end and the keyboard added 2026-11-24.*

A first pass at the interface: the player's path from the main menu to scoring, in two
layouts, plus the looks of the seven opponents. Rules and bot logic — `GAME-DESIGN.md`;
adopted and proposed decisions — `DECISIONS.md` (not duplicated here, only referenced).

- Sketch canvas (clickable, Play mode): https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7
  — private, access is granted via Share.
- Canvas sources: `sketches/` (`canvas.json` — canvas layout, `*.dc.html` — screens).

---

## 1. What's done

| Adopted | Where |
|---------|-------|
| Primary language is English | D-001 |
| Two layouts: phone and full screen, one adaptive game | D-002 |
| Own English character names, Russian ones for localization | D-003 |
| Name: Yacht Dice Game | D-004 |
| The "5 of a kind" box is Yacht | D-005 |
| Phone: dice and scorecard on separate screens, full screen: side by side; color doubled by a symbol; empty boxes show the roll's score, scoring = choose + confirm | D-023 (P-1, P-2, P-3) |
| The keyboard on full screen | D-026 (replaces D-024, which replaced P-6) |

P-4 (the new-game screens) still awaits confirmation, in step 015 (D-022, D-027, D-036).

---

## 2. Screens

### 2.1 Phone (portrait, 390×844)

| # | Screen | File | Contents |
|---|--------|------|----------|
| 1 | Main menu | `Main.dc.html` | *Yacht Dice Game* logo; "Continue game" card (Battle vs Lenny All-In, 142 : 128); New game; High scores / Opponents / Rules / Settings; strip of portraits |
| 2 | Mode and rules | `NewGame.dc.html` | Free Play / Battle / Duplicate; Classic (13 boxes) / Color (17 boxes, colored dice). In Free Play — a list of players (up to 4, humans and bots) |
| 3 | Choose opponent | `Opponent.dc.html` | a large card for the selected one: portrait, role, Classic and Color levels (1–7 scale), tags, a line; a grid of all seven with the level for the chosen rules |
| 4 | Match: rolling | `Game.dc.html` | turn N of 13/17; both players' scores and upper section progress (x / 63); the opponent's line; dice tray, hold = tap a die; "You can score" hint (three best boxes); Roll button with rolls left |
| 4b | Match: the bot's turn | `BotTurn.dc.html` | step 012, D-028. The bot's turn in the tray, step by step: its roll, the dice it keeps (raised, "keeps"), the next roll, the box it writes. Under the tray the reason: the move and what it aims at. The quirk and the options it weighed, with their raw values, only with `?debug` (D-033, D-035; Tweaks → debug). The Roll and "Score…" buttons give way to "Skip to the end of Lenny's turn"; its panel says "playing". No speech (D-035): afterwards one line under the panels gives the last turn's summary. "Next step (demo)" walks the turn |
| 5 | Scorecard | `Scorecard.dc.html` | table Box / You / opponent by section: Upper, Lower, Color; totals; choose a box and confirm "Score N in X" with the new total |
| 6 | Match over | `End.dc.html` | replaces the dice screen: the result (solo — your total; Battle — who won, both totals, by how much, the opponent's line); then the whole final scorecard, read only, with the bonuses as their own rows — upper bonus, Yacht bonus, Color Yacht bonus (Color only) — the screen scrolls rather than shortening the card; Menu and "Play again" (same mode, rules and opponent, a fresh seed) at the bottom. Tweaks → variant: solo / battle |

On the phone, dice and scorecard are separate screens (D-023); switching is via the card icon
in the header and the "Score…" link under the dice.

### 2.2 Full screen (tablet in landscape and PC, 1440×900)

The sketches are drawn at 1440×900. The screen scales down to 960 px wide: the side column and the
card shrink to their floors, and the dice tray shrinks as one picture. Below 960 px the phone layout
is used, in a centred column up to 560 px wide (D-039).

| # | Screen | File | Contents |
|---|--------|------|----------|
| 1 | Main menu | `DeskMenu.dc.html` | logo and menu on the left; on the right — continue game, opponents grid (Classic N · Color N), description of the three modes |
| 2 | New game | `DeskSetup.dc.html` | one screen (P-4): 1 · Mode, 2 · Rules, 3 · Opponent (or Players in Free Play); summary and Start at the bottom |
| 3 | Match | `DeskGame.dc.html` | three columns: players and line \| dice tray \| scorecard, always visible. The sketch is playable: rolling, holding, scoring all 17 boxes, bonus, scoring, turn change. Key hints and the selected die's dashed frame (D-026) |
| 3b | Match: the bot's turn | `DeskBotTurn.dc.html` | step 012, D-028. The same three columns: the bot's panel "playing" and its last turn's summary \| the tray with its dice and, beneath, the reason (the move, the aim; the quirk and the options weighed with their values only with `?debug`, D-033, D-035) and "Skip to the end" (Enter) \| the card, the box it has just written marked in its column |
| 4 | Match over | `DeskEnd.dc.html` | the same three columns: players with final places \| the tray becomes the result — verdict, breakdown, Menu and "Play again" \| the final scorecard, read only. Enter plays again. Tweaks → variant: solo / battle |

### 2.3 Opponents

| File | Contents |
|------|----------|
| `Portraits.dc.html` | gallery: portrait, name, home mode, role, Classic/Color levels, line, weakness (from `GAME-DESIGN.md` §9.2); an empty "New opponent" card — a new opponent = a new parameter profile, no new code |
| `Portrait.dc.html` | reusable portrait component: `who`, `size`, `shape` (circle / square) |

---

## 3. Characters

Names — D-003. Lines are first drafts, written in English (D-001); the game shows none for now (D-035).

| id | Name | Portrait | Background | Line |
|----|------|----------|------------|------|
| `tema` | Timmy | hoodie, red cap, freckles, ear-to-ear grin | #FFC94A | “Ooh, all blue! That’s good, right?” |
| `zina` | Mrs. Pemberton | bun, glasses on a chain, pencil | #B8D8C8 | “Bonus first. The rest is nonsense.” |
| `lekha` | Lenny All-In | slicked-back hair, sunglasses pushed up on the forehead, winking, chain, toothpick | #E8704A | “A pair of sixes is a lucky sign. All in!” |
| `iris` | Iris | red beret, teal streak, paint spots, triangle earring | #CDB9EA | “Color beats numbers.” |
| `fedor` | Old Frank | flat cap, grey mustache, bushy eyebrows | #B7C2CF | “In my day, dice were white.” |
| `margo` | Margo | black bob, navy blazer, raised eyebrow, red lips | #F2B5A7 | “Down by thirty? Then we take risks.” |
| `magistr` | The Magister | bald, rectangular glasses, turtleneck, goatee | #9FB3C8 | “Expected value: 23.4. Keeping the fours.” |

The portraits are our own flat vector art; nothing in common with the reference game.

---

## 4. Visual language

"Paper and ink": warm paper, dark navy outlines, a hard shadow with no blur.

| Role | Color |
|------|-------|
| background | #F4EFE6 |
| cards | #FFFDF8 |
| ink (text, outlines) | #1F2A44 |
| secondary text | #5A6175 |
| accent | #E0662B |
| dark accent (selection, pressed) | #A8441A |
| dice tray | #22314F |

- Fonts: **Unbounded** for headings and the logo, **Inter** for everything else.
- Color dice: red #C8392F ●, green #2E7D4F ▲, blue #2C5BB8 ■ — the symbol doubles the
  color (P-2).
- A held die is raised, with an orange ring and a "hold" label. The die the keyboard has selected
  has a dashed light frame while the keyboard is in the dice (D-026).
- Scorecard cells: scored — bold; empty with possible points — dashed with "+N" in orange;
  empty with zero — grey dashed; selected — filled #A8441A (P-3). The bonuses — upper, Yacht,
  Color Yacht — are rows of their own, during play as at the end (D-025).
- Bot level — a 7-segment scale: Classic in dark, Color in orange.

---

## 5. Not in the sketches

- High scores, Rules, Settings screens, Duplicate mode in play.
- Roll animation, sound, situational bot lines (one static line is shown).
- Widths between phone and full screen; phone in landscape.
- The sketches' rendering has not been checked automatically — review by eye on the canvas.

## 6. Next steps

1. Confirm or adjust P-4 (`DECISIONS.md`) — with the menus, step 015 (D-036).
2. ~~Decide which version gets the Russian localization~~ — English only for now (D-032).
3. The missing screens from §5 — Duplicate first.
