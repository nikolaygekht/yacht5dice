# Design Decisions

A log of decisions about the game. Rules and opponent logic live in `gamespec.md`; this file
records what has been decided about the product and the interface. A new decision gets the
next number; a superseded one is not deleted but marked "replaced by D-xxx".

Interface sketches: https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg — described in
`design/ui.md`, sources in `design/sketches/`.

---

## Adopted

### D-001 · The game's primary language is English
*2026-11-11*

- All interface text, box names, character names and lines are written in English first.
  Other languages are localizations on top of English.
- Box names are the canonical ones from `gamespec.md` §3–5: Aces … Sixes, Three of a Kind,
  Four of a Kind, Full House, Small Straight, Large Straight, Yacht, Chance, Red / Green /
  Blue Flush, Color Full House.
- Interface strings are not hard-coded — from day one they live in a string table, so that
  localization requires no changes to the logic.
- ~~Project documentation (`gamespec.md`, this file) stays in Russian.~~ Replaced by D-006.

### D-002 · Two layouts: phone and full screen
*2026-11-11*

The interface must work in both:
- **phone**, portrait orientation (reference 390×844);
- **full screen** — tablet in landscape and PC (reference 1440×900).

This is one game with an adaptive layout, not two different interfaces: screens, states and
text are shared, only the arrangement changes.

### D-003 · Character names: separate for each language
*2026-11-11*

Names are not transliterated — English-speaking players get names of their own, made to fit
the character. The Russian names stay in the Russian localization. Internal bot ids do not
depend on language.

| id | English (primary) | Russian localization | Who |
|----|-------------------|----------------------|-----|
| `tema` | Timmy | Тёма | schoolkid rookie |
| `zina` | Mrs. Pemberton (short: Mrs. P.) | Зинаида Павловна | accountant, the bonus at any cost |
| `lekha` | Lenny All-In (short: Lenny) | Лёха Ва-банк | reckless Yacht hunter |
| `iris` | Iris | Ирис | artist, master of color |
| `fedor` | Old Frank (short: Frank) | Фёдор Степаныч | Classic veteran |
| `margo` | Margo | Марго | strategist |
| `magistr` | The Magister | Магистр | the strongest |

Iris, Margo and The Magister sound natural in English and are kept as they are.

### D-004 · The game's name is Yacht Dice Game
*2026-11-11*

- Name: **Yacht Dice Game** — in the logo, headings, documentation and for the store.
- The word "Yahtzee" is not used in the name: it is a Hasbro trademark.
- Replaces the working title *Five Dice* (P-5).

### D-005 · The "5 of a kind" box is Yacht
*2026-11-11*

- The box is called **Yacht**, as in the original game (`gamespec.md` Appendix C); the
  bonuses are **Yacht bonus** and **Color Yacht**. The word "Yahtzee" is not used anywhere
  in the game.
- The box's rules and score do not change (`gamespec.md` §4.2–4.4, §5.1).

### D-006 · Project documentation is in English
*2026-11-11*

- Project documentation (`gamespec.md`, this file, `design/ui.md`, notes on the sketch
  canvas) is written in English.
- Exception: Russian character names and other material for the Russian localization stay
  in Russian.
- `archive/` is kept as is: those are source documents, not working documentation.
- Replaces the last item of D-001.

---

## Proposed (from the sketches, awaiting confirmation)

| # | Proposal |
|---|----------|
| P-1 | Phone: dice and scorecard are separate screens. Full screen: the scorecard is always visible next to the dice. The layout breakpoint is about 900 px wide. |
| P-2 | In Color, a die's color is doubled by a symbol: ● red, ▲ green, ■ blue — distinguishable without color vision. |
| P-3 | Empty scorecard boxes show what the current roll would score; scoring = choose a box + confirm with the new total. |
| P-4 | New game: on full screen, mode, rules and opponent are one screen; on phone, two steps (mode and rules → opponent). |
| P-5 | ~~Working title — *Five Dice*.~~ Replaced by D-004. |
| P-6 | Full screen: keyboard controls — Space to roll, 1–5 to hold a die, Enter to score. |

---

## Open questions

1. ~~Character names in English~~ — resolved, D-003.
2. Which localization languages, and from which version (Russian from the first?).
