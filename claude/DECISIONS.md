# Design Decisions

**Why** things are the way they are: decisions about the product, the interface and the
architecture, and the alternatives rejected. The game itself is `GAME-DESIGN.md`; what we build
and the architecture as it stands is `BUILD-PLAN.md`.

**Conventions.** Newest last, never renumbered. A new decision gets the next number; a superseded
one is not deleted or rewritten but marked "replaced by D-xxx". From D-007 on, an entry states its
context, the decision, what was rejected and why, and the consequence — the part that is expensive
to reconstruct and easy to relitigate. Do not relitigate an adopted entry without new information.

Interface sketches: https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg — described in
`UI.md`, sources in `sketches/`.

---

## Adopted

### D-001 · The game's primary language is English
*2026-11-11*

- All interface text, box names, character names and lines are written in English first.
  Other languages are localizations on top of English.
- Box names are the canonical ones from `GAME-DESIGN.md` §3–5: Aces … Sixes, Three of a Kind,
  Four of a Kind, Full House, Small Straight, Large Straight, Yacht, Chance, Red / Green /
  Blue Flush, Color Full House.
- Interface strings are not hard-coded — from day one they live in a string table, so that
  localization requires no changes to the logic.
- ~~Project documentation (`GAME-DESIGN.md`, this file) stays in Russian.~~ Replaced by D-006.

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

- The box is called **Yacht**, as in the original game (`GAME-DESIGN.md` Appendix C); the
  bonuses are **Yacht bonus** and **Color Yacht**. The word "Yahtzee" is not used anywhere
  in the game.
- The box's rules and score do not change (`GAME-DESIGN.md` §4.2–4.4, §5.1).

### D-006 · Project documentation is in English
*2026-11-11*

- Project documentation (`GAME-DESIGN.md`, this file, `UI.md`, notes on the sketch
  canvas) is written in English.
- Exception: Russian character names and other material for the Russian localization stay
  in Russian.
- `archive/` is kept as is: those are source documents, not working documentation.
- Replaces the last item of D-001.

### D-007 · The working process is taken from Codebase.Net
*2026-11-11*

**Context.** Code is about to start. The Codebase.Net project already runs a process that works:
small steps, each designed and planned in writing before code, with a record that outlives the
chat.

**Decision.** Adopt it. Every step has a goal, a design, a plan, a live execution state and a
closing summary, in `claude/dev/NNN-step-name/` (`DEV_APPROACH.md`). Where Codebase.Net has a
porting plan, we have the game design (`GAME-DESIGN.md`) plus a build plan with a capability
inventory (`BUILD-PLAN.md`); its architecture decisions are this file. Project documents move under
`claude/`: `GAME-DESIGN.md` (was `gamespec.md`), `DECISIONS.md` (was `decisions.md`),
`BUILD-PLAN.md` (was `plan.md`), `UI.md` and `sketches/` (were `design/`). `CLAUDE.md` holds the
standing rules and `STATE.md` says where the project is.

**Adapted, not copied.** The byte-oracle parts of Codebase.Net (corpus generator, golden dumps,
"never hand-write expected bytes") have no counterpart: here `GAME-DESIGN.md` is the authority, so
a value derived by hand from it is a valid expectation. Layer 4 of the test pyramid becomes
acceptance — the simulator's gates and end-to-end runs in real browser engines. The .NET tooling
(xUnit, Moq, crap4csharp, mutate4csharp) becomes Vitest, its mocks, coverage and StrykerJS.

**Rejected — a lighter process** (a task list and commits). The opponents' logic is subtle enough
that a wrong design costs far more than writing it down first, and Duplicate fairness and
determinism are properties that are cheap to design in and expensive to retrofit.

**Consequence.** No source file is opened for a step before its `DESIGN.md` and `PLAN.md` exist.

### D-008 · End-to-end tests run in Chromium and WebKit; Firefox is not tested
*2026-11-11*

**Context.** End-to-end runs cost time per engine. Chromium (Chrome, Edge, Samsung Internet, Opera,
Yandex) is roughly three quarters of all browsing.

**Decision.** Acceptance runs in **Chromium and WebKit**. Firefox is not tested.

**Rejected — Chromium only.** WebKit is not just desktop Safari: every browser on iPhone and iPad
runs on it, Chrome included, and the phone is one of our two layouts. It is also where risk R1
lives — the determinism replay is only meaningful across V8 and JavaScriptCore. Playwright's WebKit
runs on Windows, so the cost is run time, not hardware.

**Rejected — Firefox as well.** About 2–3% of browsing, and it cannot install a PWA. A
Firefox-only defect is unlikely and would be reported by players.

**Consequence.** For what Playwright's WebKit cannot show — real Safari behaviour, adding to the
home screen, iOS storage — a Mac is available over SSH (Safari, iOS Simulator).

### D-009 · Tests live in `test/` beside `src/`, not next to the code
*2026-11-12*

**Context.** Step 001 sets up three test projects: unit, integration and end-to-end. JavaScript
allows either layout — a test file is an ordinary module and imports any other by relative path.
Modern front-end projects mostly put `x.test.ts` next to `x.ts`; Node libraries often keep a
separate `test/` folder.

**Decision.** Each workspace has `src/` with production code only, and `test/unit/` and
`test/integration/` mirroring it. Vitest's `unit` and `integration` projects are selected by
folder. End-to-end tests are their own workspace, `e2e/`.

**Rejected — tests next to the code.** It keeps a module and its test together when renaming or
moving them, and shows an untested module at a glance; but it doubles the files in every source
folder. A clean `src/` that holds only what ships was preferred.

**Rejected — a separate package per test layer**, as in .NET. Nothing in JavaScript requires it;
the split by folder and Vitest project gives the same independent runs without extra packages.

**Consequence.** Test files mirror `src/` paths, so a missing test is found by comparing the two
trees, or by coverage (`DEV_APPROACH.md` §4).

### D-010 · Source folders are by purpose; ECB roles are not folders
*2026-11-12*

**Context.** Step 002 brings the first controllers. ECB (`DEV_APPROACH.md` §3.1) gives every module
a role — entity, boundary or controller — and the first draft of its design put the controllers in
a `controllers/` folder.

**Decision.** Folders group what belongs together by purpose: `dice/` holds the dice, the turn and
`RollController`; `scoring/` the scoring rules and `ScoringController`; `result/` the card and
`ResultController`. A module's ECB role is stated in its step's `DESIGN.md` and in its header
comment.

**Rejected — a folder per role** (`entities/`, `controllers/`, `boundaries/`). It splits every
feature across three folders, so a change to how dice roll touches the far ends of the tree, and
it says nothing a module's header does not already say.

**Consequence.** The rule that keeps roles apart is not the folder but the dependency direction:
entities import no controller and no boundary; boundary code appears only where §3.1 allows it.

### D-011 · The bots' mechanics come before any screen, in six steps
*2026-11-12*

**Context.** After `MATCH` (step 003) the next capability could be `APP-MATCH` (screens, playable by
hand) or the bots. The bots carry the project's value and two of its risks (R2 speed in Color, R1
cross-engine determinism), and calibration (R3) needs them working first.

**Decision.** The user's choice: all of the bots' mechanics first, the interface after. `BOT-CORE`,
`SIM` and `BOT-CHARACTER` are too big for a step each, so they go in this order:

| Step | Capability | What |
|---|---|---|
| 004-bot-core | `BOT-CORE` | The bot decides and plays: box value, hold evaluation, horizon, profile — Classic in full; Color at horizon 0 |
| 005-bot-color | `BOT-CORE` | Color at horizons 1 and 2: the second level chosen by measurement on a phone (R2) |
| 006-sim | `SIM` | The simulator workspace; `Reserve` and `UpperTable` computed by simulating the Magister (`GAME-DESIGN.md` §10.1); reports (§10.2) |
| 007-bot-table | `BOT-CORE` | Standings (§8.7): opponents in `BotView` — in Duplicate as before turn t — projection, dynamic risk, closing out |
| 008-bot-character | `BOT-CHARACTER` | Randomness layers 1–3, mood, quirks, explainability (§8.8–8.9); the cross-engine replay (R1) |
| 009-calibration | `SIM` | The seven profiles calibrated to §10.3 — including the ordering of strengths and horizons |

Each step gets its own design; a later step may split or merge when its design shows it should.
Then `APP-MATCH` and the rest of `APP-SHELL`.

**Rejected — screens first.** Playable by hand sooner, but against no opponent in Battle or
Duplicate, and with the riskiest work still ahead.

**Consequence.** Until 006 the bots read rough starting tables; how strong a profile is, and whether
horizon 2 beats horizon 1, is not asserted before calibration (step 004 measured it: with the rough
tables it does not, with V = the score it does).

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
