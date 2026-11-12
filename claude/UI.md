# Interface — sketches v1

*Snapshot: 2026-11-11.*

A first pass at the interface: the player's path from the main menu to scoring, in two
layouts, plus the looks of the seven opponents. Rules and bot logic — `GAME-DESIGN.md`;
adopted and proposed decisions — `DECISIONS.md` (not duplicated here, only referenced).

- Sketch canvas (clickable, Play mode): https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg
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

Everything else in the sketches is proposals P-1…P-6 from `DECISIONS.md`, awaiting
confirmation.

---

## 2. Screens

### 2.1 Phone (portrait, 390×844)

| # | Screen | File | Contents |
|---|--------|------|----------|
| 1 | Main menu | `Main.dc.html` | *Yacht Dice Game* logo; "Continue game" card (Battle vs Lenny All-In, 142 : 128); New game; High scores / Opponents / Rules / Settings; strip of portraits |
| 2 | Mode and rules | `NewGame.dc.html` | Free Play / Battle / Duplicate; Classic (13 boxes) / Color (17 boxes, colored dice). In Free Play — a list of players (up to 4, humans and bots) |
| 3 | Choose opponent | `Opponent.dc.html` | a large card for the selected one: portrait, role, Classic and Color levels (1–7 scale), tags, a line; a grid of all seven with the level for the chosen rules |
| 4 | Match: rolling | `Game.dc.html` | turn N of 13/17; both players' scores and upper section progress (x / 63); the opponent's line; dice tray, hold = tap a die; "You can score" hint (three best boxes); Roll button with rolls left |
| 5 | Scorecard | `Scorecard.dc.html` | table Box / You / opponent by section: Upper, Lower, Color; totals; choose a box and confirm "Score N in X" with the new total |

On the phone, dice and scorecard are separate screens (P-1); switching is via the card icon
in the header and the "Score…" link under the dice.

### 2.2 Full screen (tablet in landscape and PC, 1440×900)

| # | Screen | File | Contents |
|---|--------|------|----------|
| 1 | Main menu | `DeskMenu.dc.html` | logo and menu on the left; on the right — continue game, opponents grid (Classic N · Color N), description of the three modes |
| 2 | New game | `DeskSetup.dc.html` | one screen (P-4): 1 · Mode, 2 · Rules, 3 · Opponent (or Players in Free Play); summary and Start at the bottom |
| 3 | Match | `DeskGame.dc.html` | three columns: players and line \| dice tray \| scorecard, always visible. The sketch is playable: rolling, holding, scoring all 17 boxes, bonus, scoring, turn change. Key hints (P-6) |

### 2.3 Opponents

| File | Contents |
|------|----------|
| `Portraits.dc.html` | gallery: portrait, name, home mode, role, Classic/Color levels, line, weakness (from `GAME-DESIGN.md` §9.2); an empty "New opponent" card — a new opponent = a new parameter profile, no new code |
| `Portrait.dc.html` | reusable portrait component: `who`, `size`, `shape` (circle / square) |

---

## 3. Characters

Names — D-003. Lines are first drafts, written in English (D-001).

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
- A held die is raised, with an orange ring and a "hold" label.
- Scorecard cells: scored — bold; empty with possible points — dashed with "+N" in orange;
  empty with zero — grey dashed; selected — filled #A8441A (P-3).
- Bot level — a 7-segment scale: Classic in dark, Color in orange.

---

## 5. Not in the sketches

- High scores, Rules, Settings screens, end of match, Duplicate mode in play.
- Roll animation, sound, situational bot lines (one static line is shown).
- Widths between phone and full screen; phone in landscape.
- The sketches' rendering has not been checked automatically — review by eye on the canvas.

## 6. Next steps

1. Confirm or adjust P-1…P-6 (`DECISIONS.md`).
2. Decide which version gets the Russian localization.
3. The missing screens from §5 — end of match and Duplicate first.
