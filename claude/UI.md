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
| The keyboard on full screen | D-026 (replaces D-024, which replaced P-6); Enter and Space on a control the keyboard focused are its own, D-044 |

P-4 (the new-game screens) is adopted, with the menus' other rules, in D-041 (step 015).

---

## 2. Screens

### 2.1 Phone (portrait, 390×844)

| # | Screen | File | Contents |
|---|--------|------|----------|
| 1 | Main menu | `Main.dc.html` | *Yacht Dice Game* logo; Continue game, disabled "soon"; New game; High scores (enabled since step 023, D-048) / Opponents (step 025, D-050) / Settings (step 026, D-051) / Rules (step 027, D-052) — none "soon" any more (D-041); under the items two cards, *Open source* on GitHub and Supported by *Robust Agile*, each a link opening in a new tab (step 031, D-061); a strip of portraits — one opens the new game as a Battle against them |
| 1b | Main menu: install, a new version | `MainInstall.dc.html` | step 021, D-045. "Install the game — plays offline, opens like an app" under the other items: only where it can do something (the browser's own prompt, or the iPhone's steps), gone once installed. "A new version is ready" with Restart at the top — on the main menu only, never in a match |
| 1c | Install on iPhone or iPad | `InstallSteps.dc.html` | step 021, D-045. A modal over the menu: tap Share in Safari's toolbar, choose Add to Home Screen, tap Add — with a picture of the toolbar, Share ringed; Got it has the focus, Esc closes |
| 1d | Main menu: a match kept | `MainContinue.dc.html` | step 022, D-047. Continue game enabled — a plain item — when a match is kept; with none, disabled without "soon". A kept match that no longer plays (a new build changed the game) is dropped, and the menu says so once under Continue |
| 1e | High scores | `HighScores.dc.html` | step 023, D-048. Back; one line on what counts; six rows — Solo, Battle, Duplicate, each Classic and Color — a row its mode's badge, its name, its rules with their dice and its best Grand total; a row with no game yet dashed, "—", "no game yet"; Clear high scores at the bottom, disabled while every row is empty. Tweaks → variant: scores / empty / ask |
| 1f | High scores: clear? | `HighScoresClear.dc.html` | step 023, D-048. Clear asks: "Clear high scores? Your best score in every mode will be lost." Clear / Cancel, Cancel focused, Esc cancels |
| 1j | Rules: Classic | `RulesScreen.dc.html` | step 027, D-052. Back; Classic \| Color; a turn (up to three rolls, holding, one box a turn, 0 if the dice do not fit, the turns, the winner and ties); the scorecard — every box, what it asks and an example on five drawn dice with what it scores; the bonuses; the Joker; the ways to play. Every number from the rules config. Scrolls |
| 1k | Rules: Color | `RulesColor.dc.html` | step 027, D-052. As 1j with Color: the dice's colors (● ▲ ■) — the examples' dice colored, a symbol under each — the four color boxes, the Color Yacht bonus, the Joker reaching the color boxes |
| 1h | Settings | `SettingsScreen.dc.html` | step 026, D-051. Back; the bot's turn — Slow / Normal / Fast, and how long a step is; hints — switches for what each box would score ("+N"), the best boxes ("You can score"), the key line (full screen); your data — clear the high scores, clear your record against each, forget the saved match, each asking first; About — the version, the build's day, the fonts and their licence. Each acts at once |
| 1i | Settings: clear your record? | `SettingsAsk.dc.html` | step 026, D-051. "Clear your record? Your wins, losses and best scores against every opponent will be lost." Clear / Cancel, Cancel focused — the high scores' and the saved match's questions the same, in their words |
| 1g | Opponents | `OpponentsScreen.dc.html` | step 025, D-050. Back; the chosen opponent's card — portrait, name, role, tiers in Classic and Color, how they play, your record (Battle and Duplicate × Classic and Color: won–lost[–drawn] and your best, or "no game yet"), Battle → and Duplicate → to a new game against them; the seven below, a tap chooses one |
| 2 | Mode and rules | `NewGame.dc.html` | Free game / Battle / Duplicate; Classic (13 boxes) / Color (17 boxes, colored dice). In Free game — the players: Solo, or Face to face with two names typed ("Player 1", "Player 2" if left empty; D-042) |
| 3 | Choose opponent | `Opponent.dc.html` | a large card for the selected one: portrait, name, description, tier in Classic and in Color (basic / strong / top, the rules chosen marked — D-041); a grid of all seven with the tier for the chosen rules; Start battle (Start duplicate for a Duplicate) |
| 2b | New game: a match kept | `NewGameAsk.dc.html` | step 022, D-047. Start, while a match is kept, asks: "Start a new game? Your match in progress — Battle vs Margo, turn 8 of 13 — will be lost." Start / Cancel, Cancel focused, Esc cancels |
| 4 | Match: rolling | `Game.dc.html` | turn N of 13/17; both players' scores and upper section progress (x / 63); the opponent's line; dice tray, hold = tap a die; "You can score" hint (three best boxes); Roll button with rolls left |
| 4b | Match: the bot's turn | `BotTurn.dc.html` | step 012, D-028. The bot's turn in the tray, step by step: its roll, the dice it keeps (raised, "keeps"), the next roll, the box it writes. Under the tray the reason: the move and what it aims at. The quirk and the options it weighed, with their raw values, only with `?debug` (D-033, D-035; Tweaks → debug). The Roll and "Score…" buttons give way to "Skip to the end of Lenny's turn"; its panel says "playing". No speech (D-035): afterwards one line under the panels gives the last turn's summary. "Next step (demo)" walks the turn |
| 4c | ~~Leave the match?~~ | `Leave.dc.html` | **Superseded by D-047: leaving asks nothing, the match is kept.** Step 015, D-041. Menu mid-match (the header's, or Esc) asks first: "Leave the match? It won't be saved." — Leave / Stay, Stay focused; Esc stays. At the end Menu goes straight back |
| 4d | Face to face | `FaceToFace.dc.html` | step 016, D-042. Two named people on one device: a panel each, the one to play marked, a long name cut with an ellipsis so the total keeps its room; on the first turn "Ben moves first — drawn at the start"; the tray names whose turn it is. The card has a column per person, "+N" in the column of the one to play. The end as in a Battle: "Anna wins", both totals, by how much |
| 5 | Scorecard | `Scorecard.dc.html` | table Box / You / opponent by section: Upper, Lower, Color; totals; choose a box and confirm "Score N in X" with the new total |
| 6 | Match over | `End.dc.html` | replaces the dice screen: the result (solo — your total; Battle — who won, both totals, by how much, the opponent's line); then the whole final scorecard, read only, with the bonuses as their own rows — upper bonus, Yacht bonus, Color Yacht bonus (Color only) — the screen scrolls rather than shortening the card; Menu and "Play again" (same mode, rules and opponent, a fresh seed) at the bottom. Tweaks → variant: solo / battle |
| 6b | Match over: a new high score | `EndBest.dc.html` | step 023, D-048. Under the result, "New high score" with the row and the previous best ("Battle · Color — your best was 301"), or "your first in this row"; only for a new best — in a Battle lost too, every finished match counting. Tweaks → variant: battle (lost) / solo / first |

On the phone, dice and scorecard are separate screens (D-023); switching is via the card icon
in the header and the "Score…" link under the dice.

A player's panel on the phone has two lines (D-062): the portrait (a bot's) and the name, the whole
width of the panel; then the status — "your turn", "up next", "playing" — and the total. Beside a
three-digit total there is no room for a name on one line. The scorecard's head, on the phone and on
full screen, names each column by name alone, a bot by its short name; the portrait is on the
panel.

### 2.2 Full screen (tablet in landscape and PC, 1440×900)

The sketches are drawn at 1440×900. The screen scales down to 960 px wide: the side column and the
card shrink to their floors, and the dice tray shrinks as one picture. Below 960 px the phone layout
is used, in a centred column up to 560 px wide (D-039).

| # | Screen | File | Contents |
|---|--------|------|----------|
| 1 | Main menu | `DeskMenu.dc.html` | logo, New game, High scores (step 023) and the disabled items ("soon") on the left; on the right — Continue game ("soon"), the opponents with their tiers, a line each — Classic, then Color (D-049), each opening a Battle against them, the three modes. No Quit (D-041). Under the items, two cards, *Open source* on GitHub and Supported by *Robust Agile*, each a link opening in a new tab (step 031, D-061) |
| 1b | Main menu: install, a new version | `DeskMenuInstall.dc.html` | step 021, D-045. "Install the game — plays offline, in its own window" under the left column's items (Chrome, Edge: the browser's own prompt); "A new version is ready" with Restart above the logo |
| 1c | Main menu: a match kept | `DeskMenuContinue.dc.html` | step 022, D-047. Continue game enabled on the right, as on the phone |
| 1d | High scores | `DeskHighScores.dc.html` | step 023, D-048. As the menu: on the left Menu, the title, what counts and Clear high scores; on the right the six rows, as on the phone. Tweaks → variant: scores / empty / ask |
| 1e | High scores: clear? | `DeskHighScoresClear.dc.html` | step 023, D-048. The question over the screen, as on the phone |
| 1h | Rules | `DeskRules.dc.html` | step 027, D-052. Menu and the title; the switch, a turn, the bonuses, the Joker and the ways to play on the left; the scorecard on the right |
| 1g | Settings | `DeskSettings.dc.html` | step 026, D-051. Menu and the title; the bot's turn and the hints on the left, your data and About on the right |
| 1f | Opponents | `DeskOpponents.dc.html` | step 025, D-050. Menu and the title; the seven on the left, two columns, each with its tiers; the chosen one's card on the right, as on the phone. The menu's Opponents item and "Your record against each" open it |
| 2 | New game | `DeskSetup.dc.html` | one screen (P-4, D-041): 1 · Mode, 2 · Rules, 3 · Opponent (Battle, Duplicate) or Players (Free game: solo or face to face with two names, D-042); summary and Start at the bottom |
| 2b | New game: a match kept | `DeskNewGameAsk.dc.html` | step 022, D-047. The same question over the new game |
| 3 | Match | `DeskGame.dc.html` | three columns: players and line \| dice tray \| scorecard, always visible. The sketch is playable: rolling, holding, scoring all 17 boxes, bonus, scoring, turn change. Key hints and the selected die's dashed frame (D-026). One button under the dice (D-049): Roll; "Score N in X" with the new total while a box is chosen (a box tapped again, or a die held, unchooses it); "Pick a box to score", disabled, with no rolls left — no confirm under the tray. A window too low for the middle column scrolls the page, the card beside it to the bottom |
| 3b | Match: the bot's turn | `DeskBotTurn.dc.html` | step 012, D-028. The same three columns: the bot's panel "playing" and its last turn's summary \| the tray with its dice and, beneath, the reason (the move, the aim; the quirk and the options weighed with their values only with `?debug`, D-033, D-035) and "Skip to the end" (Enter) \| the card, the box it has just written marked in its column |
| 3c | ~~Leave the match?~~ | `DeskLeave.dc.html` | **Superseded by D-047.** Step 015, D-041. The question over the match, as on the phone; Enter and Esc stay, Shift+Tab then Enter leaves |
| 3d | Face to face | `DeskFaceToFace.dc.html` | step 016, D-042. The three columns with two people: their panels and the last turn's summary \| the tray of the one to play \| the card with a column each |
| 4 | Match over | `DeskEnd.dc.html` | the same three columns: players with final places \| the tray becomes the result — verdict, breakdown, Menu and "Play again" \| the final scorecard, read only. Enter plays again. Tweaks → variant: solo / battle |
| 4b | Match over: a new high score | `DeskEndBest.dc.html` | step 023, D-048. In the middle column, under the verdict, "New high score" with the row and the previous best, or the first in its row. Tweaks → variant: solo / battle (lost) / first |

### 2.3 Opponents

| File | Contents |
|------|----------|
| `Portraits.dc.html` | gallery: portrait, name, home mode, role, Classic/Color levels, line, weakness (from `GAME-DESIGN.md` §9.2); an empty "New opponent" card — a new opponent = a new parameter profile, no new code |
| `Portrait.dc.html` | reusable portrait component: `who`, `size`, `shape` (circle / square) |

---

### 2.4 App icon

| File | Contents |
|------|----------|
| `AppIcon.dc.html` | step 021, D-045: the logo's red, green and blue dice, five pips each (a Yacht), the ink outline and its offset shadow, on the paper. Any (512, 192, rounded on its own); maskable (512, full bleed, the dice in the middle 80%), also the iPhone's 180, opaque; the tab's favicon at 32 and 16; the short name under it, "Yacht Dice" |

### 2.5 The roll

| File | Contents |
|------|----------|
| `Roll.dc.html` | step 030, D-059: the dice tumbling in place, playable — a phone's tray, hold, Roll, a bot's roll (demo). Tweaks → Classic \| Color, reduced motion. The motion is §4's |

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
- **The roll** (step 030, D-059): every die that is rolled tumbles in place — a hop of about
  a third of its size and a wobble of up to 18°, two smaller bounces, a slight squash as it lands —
  its face flicking through random faces (and, in Color, colours) about nine times a second; they
  land one after another, the first at 0.45 s, 60 ms apart (≈ 0.7 s for five). Held dice stay
  still. Until the last die lands: Roll waits ("Rolling…"), no die can be held, the card shows no
  "+N" and "You can score" nothing — the result is not shown before the dice. A bot's rolls tumble
  the same way within its beat. Reduced motion: nothing moves and nothing is withheld — the new
  faces show at once (D-060).
- A held die is raised, with an orange ring and a "hold" label. The die the keyboard has selected
  has a dashed light frame while the keyboard is in the dice (D-026).
- Scorecard cells: scored — bold; empty with possible points — dashed with "+N" in orange;
  empty with zero — grey dashed; selected — filled #A8441A (P-3). The bonuses — upper, Yacht,
  Color Yacht — are rows of their own, during play as at the end (D-025).
- What has nothing behind it yet (D-041): a dashed outline, grey text, a small "soon" pill —
  `--off`, `--off-line`, `--soon` in `app.css`.
- A bot's strength is its tier per rules: basic, strong, top (`GAME-DESIGN.md` §9, D-020, D-041). The
  sketches' 7-segment scale is replaced.

---

## 5. Not in the sketches

- Duplicate mode in play.
- Sound, situational bot lines (one static line is shown). The roll animation is §2.5's sketch.
- Phone in landscape. Widths between phone and full screen are set by D-039, not drawn.
- The sketches' rendering has not been checked automatically — review by eye on the canvas.

## 6. Next steps

1. ~~Confirm or adjust P-4~~ — adopted, D-041.
2. ~~Decide which version gets the Russian localization~~ — English only for now (D-032).
3. The missing screens from §5 — Duplicate first.
