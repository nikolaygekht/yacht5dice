# Design Decisions

**Why** things are the way they are: decisions about the product, the interface and the
architecture, and the alternatives rejected. The game itself is `GAME-DESIGN.md`; what we build
and the architecture as it stands is `BUILD-PLAN.md`.

**Conventions.** Newest last, never renumbered. A new decision gets the next number; a superseded
one is not deleted or rewritten but marked "replaced by D-xxx". From D-007 on, an entry states its
context, the decision, what was rejected and why, and the consequence — the part that is expensive
to reconstruct and easy to relitigate. Do not relitigate an adopted entry without new information.

Interface sketches: https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7 — described in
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

### D-012 · Color's second evaluation level is exact; timing in Node first
*2026-11-15*

**Context.** `GAME-DESIGN.md` §8.4 judged an exact `E_2` in Color infeasible (26,334 positions ×
69k outcomes) and offered two approximations, to be chosen by measurement on a phone (R2, D-011:
step 005). Designing step 005 showed a third way: the dice are independent, so the expectation can
be built by adding one die at a time over the kept multisets — 33,649 of them in Color, 18 look-ups
each, the second moment alongside. A throwaway spike: both levels with σ in ≈ 17 ms in Node on a
desktop.

**Decision.** The user's choice: `E_2` in Color is computed **exactly**, by that recursion, and
Classic moves onto the same search — one algorithm, the mode only choosing the dice's faces (6 or
18). Step 005 measures the time in Node; the browser and a phone are measured when the bot runs in
its Web Worker (`APP-MATCH`).

**Rejected.** *Factorizing `E_1`* (value boxes over the 252 value multisets, color boxes over the 21
color multisets, the max of the two) — an upper bound that misjudges exactly the holds where values
and colors trade off, which is what Color adds. *Sampling* the first reroll with a fixed seed —
noisy values, a random stream and a sample size to calibrate, for a decision that needs none.
*Measuring on a phone now* — no screen or worker exists yet to run it in; Node gives the order of
magnitude.

**Consequence.** Supersedes D-011's "the second level chosen by measurement on a phone" for step
005. R2 (`BUILD-PLAN.md` §6) narrows to the phone's timing, checked in `APP-MATCH`.

### D-013 · Mutation testing leaves out the tests that play whole matches in volume
*2026-11-15*

**Context.** In step 005 a whole Color match at horizon 2 takes ≈ 0.45 s, and many seconds under
StrykerJS's instrumentation. The bot tests that play whole matches cover nearly all of the bot's
code, so a mutation run took 24 min and reported 210 mutants as "timed out" — counted as caught,
though nothing says which test would have caught them. The same run on the unit tests alone took
1 min and showed the true survivors.

**Decision.** The user's: tests that play whole matches in volume — bots playing matches, random
play over thousands of matches — go in files named `*.matches.test.ts`, and `npm run mutation` runs
the engine's tests without them (`vitest.mutation.config.ts`). `npm run verify` runs them as before.
A whole match played from a script with totals worked out by hand (002's 414 and 734, 003's M2)
stays in the mutation run: it is milliseconds and asserts exact numbers.

**Rejected.** *Longer timeouts* — hours per run, for tests that assert legality, not which value
is right. *Keeping them and reading timeouts as kills* — a score that cannot be trusted.

**Consequence.** A promise that only a volume test checks shows up as a survivor; it gets a
targeted test, which is what mutation testing is for.

### D-014 · The simulator runs as many matches as the tables' precision needs
*2026-11-15*

**Context.** `GAME-DESIGN.md` §10.1 said "50,000 matches" for the tables. Asked where the figure
came from, we found no derivation anywhere — a round number. With a horizon-2 Color match at
≈ 0.4 s, it would have meant hours per iteration.

**Decision.** The user's: the count follows from the precision the tables need. Matches run in
batches until every often-visited cell is within its target (±1 point for `Reserve`, ±0.05 for
`UpperTable`, at 95%), capped at 50,000; rarely visited cells lean on the rough estimate
(`(Σ + 20 p₀) / (n + 20)`); iterations stop when at most 5% of those cells moved by more than both
the two runs' combined interval and the target (the first Classic runs showed why both: "none beyond
its own half-width" never holds with hundreds of cells, and the upper boxes shift by real fifths of
a point between iterations, below what the tables are held to). The
simulator also runs on every core, and the Color decision is made faster first. `Reserve` is the
points an open box ends the match with, zeros included. Details in §10.1.

**Rejected.** *A fixed 50,000* — unjustified, and for Color hours per iteration. *Fewer Color
matches, fixed* — the same guess, smaller. *Marginal value for `Reserve`* (the score with the box
open minus with it closed now) — needs counterfactual playouts from every position: tens of times
the cost, and noisier.

### D-015 · The simulator's TypeScript runs under tsx
*2026-11-15*

**Context.** `sim` is a Node command line that imports `engine`'s TypeScript as it is (no build,
imports without extensions) and spreads matches over `worker_threads`. Node's own type stripping
does not resolve extensionless imports.

**Decision.** The user's: `tsx` as a dev dependency. `sim` runs as `tsx sim/src/cli.ts …`, and
each worker thread is started with `--import tsx`. Checked before adopting: a worker imports the
engine and builds the Color dice space.

**Rejected.** *A rolldown bundle* (rolldown comes with Vite) — no new dependency, but a build before
every run and a second bundle for the worker. *`tsc` to JavaScript* — `.js` extensions in every
engine import, or a resolver setting, for a tool.

---

### D-016 · How the bot reads the standings
*2026-11-19*

**Context.** `GAME-DESIGN.md` §8.7 left open how far the standings may push risk, what the bot sees
of opponents outside Duplicate, and what "maximum possible" and "guaranteed loss" mean.

**Decision.** The user's: (1) a per-character ceiling `riskMax` (default 0.5) — `λ_eff` stays in
`[−0.5, riskMax]`, and "playing for a miracle" is `riskMax`; (2) the bot sees opponents' cards as
they stand, except in Duplicate, where it sees them as at the start of the round; (3) a player's
maximum possible counts the open boxes and a reachable upper bonus, not future Yacht bonuses;
(4) the simulator plays real bot-against-bot matches, and measures what the standings are worth.
Also corrected: the projection counted the upper bonus twice once it was earned.

**Rejected.** *A fixed cap of ±0.5* — one ceiling for every character, though a cautious one
should stay cautious when behind. *Round-start cards in every mode* — the bot would know less than
a person in its seat. *Yacht bonuses in the maximum* — a looser bound that would almost never let
the bot close out, against a rare miss. *Head-to-head from solo matches* — it cannot show the
standings at all.

---

### D-017 · The standings are for a livelier game, not a stronger bot
*2026-11-20*

**Context.** Step 007 measured §8.7's dynamic risk: the Magister reading the standings beats
himself not reading them in 48.6% ± 1.0% (Classic) and 48.8% ± 1.0% (Color) of duels, about 9
points a match lower — the leader's caution costs more mean than it saves in spread.

**Decision.** The user's: the goal is a game that is interesting for a person, not an unbeatable
opponent; an opponent who gambles when behind and tightens up when ahead is more interesting. The
dynamic risk stays, as §8.7 writes it, for every character that has it. The Magister reads the
standings less — `tableAwareness` 1 → 0.5, a starting value for calibration — and Margo, whose
character is the standings, keeps 1. Calibration (009) measures strength with the standings on.

**Rejected.** *Switching the dynamic risk off* — the strongest bot, and a duller one. *Changing
§8.7 until it adds strength* ("only when behind", "only late") — optimizes the wrong goal; it may
still come back in calibration as a character trait, not a fix.

---

### D-018 · Mutation testing runs periodically, in one pass
*2026-11-20*

**Context.** `DEV_APPROACH.md` ran StrykerJS before every step closed, and steps 005–007 re-ran
the whole set after each round of new tests — a few minutes a run, many runs a step.

**Decision.** The user's: for this project, mutation testing runs periodically — before a
milestone, or after a few steps that change logic — not at every step. A run is worked through in
one pass; after fixes only the touched files are re-run (`--mutate <file>`). `npm run verify` and
the planned breaks stay at every step close: they are the gate.

**Rejected.** *Every step, re-run until clean* — minutes per run, and most of each re-run confirms
what the last one said.

---

### D-019 · The bots' randomness: our own exp, a truncated-normal mood, one step
*2026-11-20*

**Context.** Step 008 builds §8.8's three randomness layers and §8.9's explanations. Layer 1
weights options by `exp`; `Math.exp` may differ in the last bits between browser engines, which
would let one match play differently in Chrome and Safari (Duplicate's fairness, replays). §8.8 did
not say how the mood is distributed, nor where a horizon-0 bot's randomness lies.

**Decision.** The user's: the engine's own `exp` (range reduction and a polynomial — `+ − × /`
only); the mood normal with σ = amplitude / 2, truncated at the amplitude, drawn as the sum of 12
uniforms (additions only); at horizon 0, layer 1 chooses the target box; the whole of §8.8–8.9 in
one step (008). The bot gets its random streams from its controller, never the match seed.

**Rejected.** *Rounding the weights before the draw* — a value near a rounding edge can still split.
*A uniform mood* — as likely at the edge as at the character. *Splitting 008* (randomness, then
quirks) — the user preferred one step.

### D-020 · Three tiers of strength, per mode; the characters are not levels
*2026-11-20*

**Context.** §10.3 asked each of seven levels to beat the one before in ≥ 60% of duels. At the
spread of a match (σ ≈ 55 in Classic) 60% needs a gap of about 20 points in the mean — 54.3% is
what the measured 8.4 points between Margo and the Magister give — while §10.3's own targets put
Frank, Margo and the Magister within 230–250. The ladder cannot be built as written, and the
characters already differ by how they play, not only by how well.

**Decision.** The user's: three tiers of strength, set **per mode** — *basic*, *strong* and the
Magister (*top*). Classic: basic — Timmy, Mrs. Pemberton, Lenny, Iris; strong — Frank, Margo.
Color: basic — Timmy, Mrs. Pemberton, Frank, Lenny; strong — Iris, Margo. Every strong bot beats
every basic one in ≥ 60% of duels; the Magister beats every strong one by a margin beyond the
noise (the 95% interval above 50%). Within a tier no order is asked for — the characters differ by
style. Frank and Iris's specialization is the tiers: each is strong at home, basic away.

**Rejected.** *Seven levels at ≥ 60%* — impossible within the targets. *Seven levels, each
merely beating the one before* — a step of 52% is not felt in play. *Every tier gap at ≥ 60%* —
there is no room for 20 points between a strong bot and the Magister below the optimum (≈ 254) without
pushing the strong ones down to ≈ 220 and the basic to ≈ 200. *One set of tiers for both modes* —
Frank would have to be pulled up in Color against his "doesn't believe in colors".

### D-021 · Lenny's style: the spread against his mean, the zeros against all but Timmy
*2026-11-20*

**Context.** §10.3 asked Lenny, at home in Color, for the most Yachts, the most zeros and the
largest σ. Calibrating him (009) showed two of these cannot be his: σ grows with the mean, so the
strong bots (Margo 69.7, the Magister 68.4) stay level with a gambler of the basic tier (70.5);
and Timmy writes more zeros than anyone (29.3%) because he does not know better — chasing harder
to pass him makes Lenny stronger in Color (a Color Yacht pays +200), out of his tier.

**Decision.** The user's: Lenny's spread is judged as **σ / mean** (his 0.29, the next 0.22); his
zeros against everyone **but Timmy**.

**Rejected.** *Raw σ* — a tie with the strongest bots, not a style. *Dropping the zeros* — a gambler's
zeros are part of his look. *Zeros against everyone, Timmy too* — only by pushing Lenny out of the
basic tier.

### D-022 · The screens in four steps: the match alone, the bot, the menus, the PWA — 011 split by D-027
*2026-11-24*

**Context.** The bots' mechanics are done (D-011). What remains for a playable, installable game —
`APP-MATCH` and the rest of `APP-SHELL` — is far more than one step can hold under
`DEV_APPROACH.md` §1 (one gate, 3–8 sub-steps, one sitting's diff).

**Decision.** The user's: four steps, in this order.

| Step | Capability | What | Gate |
|---|---|---|---|
| 010-match-screen | `APP-MATCH` | The match screen for one person alone: dice, holding, rolls, the scorecard, scoring, the match's end — Classic and Color, both layouts, the keyboard (D-024), the fonts served from our own files | e2e plays a solo match to the end in both rule sets, Chromium and WebKit, both sizes |
| 011-bot-battle | `APP-MATCH` | The bot in a Web Worker; Battle against one opponent — its turns shown, its line and the reason for its move; R2 timed on a phone | e2e plays a Battle to the end; the bot's moves match Node's for the same seed |
| 012-menu-setup | `APP-MATCH` | Main menu, new game, choosing the opponent with portraits; Free game up to 4 seats, Duplicate | e2e walks from the menu to a match's end in each of the three modes |
| 013-pwa | `APP-SHELL` | Manifest, service worker, install, offline | e2e: after a first visit the game opens and plays offline |

Then `SAVE`. Each step gets its own design; a later one may split or merge when its design shows it
should.

**Rejected.** *The bot in the first screen step* — the screens, the engine's controllers under
Svelte and the test seams would be proved at the same time as the worker, and a failure would not
say which. *The PWA first* — offline on an empty screen proves little and the shell changes as the
screens arrive.

**Consequence.** Until 012 the app opens straight into a match; 010 chooses its rules by a URL
parameter, not a menu.

### D-023 · P-1, P-2 and P-3 adopted
*2026-11-24*

**Context.** The match screen (step 010) is built on three proposals from the sketches.

**Decision.** The user's: adopted as written — P-1 (phone: dice and scorecard are separate screens;
full screen: the scorecard always beside the dice; the breakpoint about 900 px), P-2 (a Color die's
color doubled by a symbol ● ▲ ■), P-3 (empty boxes show what the roll on the table would score;
scoring is choosing a box, then confirming with the new total).

**Rejected.** Nothing was put forward against them; P-4 waits for the menus (012).

### D-024 · The keyboard on full screen — replaced by D-026
*2026-11-24*

**Context.** P-6 proposed Space to roll, 1–5 to hold a die, Enter to score.

**Decision.** The user's, replacing P-6. On full screen: **Space** rolls; **← / →** move the
selection between the dice; **↑** holds the selected die, **↓** releases it; **Enter** goes to the
scorecard, where **↑ / ↓** move between the boxes that can be written and a second **Enter** writes
the chosen box; **Esc** goes back to the dice. On the match's end screen Enter plays again (D-025). A whole match plays without the mouse. Built in step
010.

**Rejected.** *1–5 toggling a die* (P-6) — the user's choice is a selection moved by arrows, with
hold and release as separate keys. *Enter confirming
a box chosen with the mouse* — the keyboard would not play a whole match. *Enter preselecting the
best box* — the game would suggest a move, which is the hint's job, not the keyboard's.

### D-025 · The match's end shows the whole card
*2026-11-24*

**Context.** The sketches had no end of match (`UI.md` §5); step 010 needs one. The first draft
showed the phone a short breakdown — upper, bonuses, lower, total — with the card behind an icon.

**Decision.** The user's: the end screen shows the **whole final scorecard** in both layouts, the
bonuses as rows of their own; on a phone the screen scrolls rather than shortening the card, and
Menu and "Play again" sit at the end of it, **not pinned** — a player studies the card before moving
on. "Play again" starts the same mode, rules and opponent with a fresh seed; **Enter** plays again on
full screen, for good, not only until the menus exist (012).

**Rejected.** *A breakdown only, the card behind an icon* — it shortens what the player wants to
read. *The buttons pinned to the bottom* — they serve a player who skips the card, and the user's
experience is that nobody does.

### D-026 · The keyboard: Space holds, Enter acts, the arrows go down to the card
*2026-11-24*

**Context.** Playing step 010's screen by hand, the user's hand kept reaching for Space to pick up a
die, not to roll. D-024 had Space roll, ↑ hold, ↓ release, Enter go to the card.

**Decision.** The user's, replacing D-024. On full screen, in the dice: **← / →** select a die;
**Space** holds it, or releases it if held — a switch; **Enter** rolls. **↓** goes down to the card
with the first box that can be written chosen; in the card **↓ / ↑** move between such boxes, **↑**
from the first climbs back to the dice (so does **Esc**), and **Enter** writes the chosen box. On
the match's end Enter plays again (D-025). Enter is the main action of where one is — roll, write,
play again. With no roll left Enter does nothing: it never steps into the card by itself, so two
Enters too many cannot write a box. Tab stays the browser's.

**Rejected.** *Tab to switch between the dice and the card* — it takes the browser's own way through
the buttons, which people with a screen reader need. *A letter, S for "Score"* — one has to know it.
*Enter going to the card once no roll is left* — two Enters too many would write the first box.

**Consequence.** Enter means one thing in the dice and another in the card, so where one is must
show: the card's accent shadow and filled row, the confirm reading "Score N in X", the selected
die's frame only while in the dice. Real browser focus following the selection (a roving tabindex,
for screen readers) is left for later (`POLISH`).

### D-027 · Step 011 split in two: the bot in a worker, then the Battle screen
*2026-12-03*

**Context.** D-022's step 011 held the bot in a Web Worker and Battle on the screen together. Its
design showed more than one step holds: the engine's bot turn must split into a question and its
answer (`BotTurnController.step` decides synchronously), the question needs a plain form that
survives `postMessage` (the `BotView`'s cards are objects with methods, its streams are generators),
the worker itself; then the session for several seats, the opponent's panel and card column, the
bot's turn on screen, the Battle end.

**Decision.** The user's: two steps. The rest of D-022 moves down by one.

| Step | Capability | What | Gate |
|---|---|---|---|
| 011-bot-worker | `APP-MATCH` | The bot's turn split into question and answer in the engine; the question's plain form; the bot deciding in a Web Worker, falling back to the page if the worker fails; R2 measured | e2e: in Chromium and WebKit every decision of the fixed bot matches, made in a real worker, equals Node's |
| 012-battle-screen | `APP-MATCH` | Battle against one opponent on the match screen: the session for several seats, the opponent's panel, portrait and card column, the bot's turn shown (D-028), the Battle end | e2e plays a Battle to the end; the bot's card equals Node's for the same seed and the same human moves |
| 013-menu-setup | `APP-MATCH` | as D-022's 012 | as D-022's 012 |
| 014-pwa | `APP-SHELL` | as D-022's 013 | as D-022's 013 |

**Rejected.** *One step, as D-022 had it* — about eight sub-steps and a diff no one reviews in one
sitting; and a failure at its gate would not say whether the worker or the screen broke.

### D-028 · The bot's turn shown step by step; its reason in detail; portraits now
*2026-12-03*

**Context.** The sketches show only the outcome of the bot's turn ("Lenny · last turn: 0 in ● Red
Flush"); how the turn unfolds, and how much of `Decision` (§8.9) the player reads, were not settled.

**Decision.** The user's, for step 012-battle-screen:

- **The bot's turn plays in the tray, step by step** — its roll, the dice it holds, its next roll,
  the box it writes — about 0.7 s a step (the pace tuned by hand). A tap or Enter skips to the end of
  its turn; nothing else the person does acts meanwhile.
- **The reason in detail:** what the bot aims at (`targetBoxes`), ~~an in-character mistake when
  one fired (in the character's words), and the alternatives it weighed with their values (the top 3
  of `Decision`). Beside it the character's line — the static one of `UI.md` §3~~; situational lines
  stay `POLISH`. — The alternatives and the quirk are for debugging only (D-033), and the characters
  say nothing for now (D-035).
- **The portraits are ported in 012**, not with the menus: the match screen's opponent panel shows
  one. 013 reuses the component.

The wording and layout are sketched on the canvas before code, as 010 did with its end screen.

**Rejected.** *The outcome only* — the player never sees how the character plays, and the
characters are the game's value. *No skip* — a fast player waits through every turn of a slow
bot. *The outcome and the target only* — the user wants the alternatives too.

### D-029 · The bot's seeds cross to its worker; the worker's decoder holds them, not the bot
*2026-12-03*

**Context.** In a Web Worker (011) the bot cannot be handed its streams: a generator does not
survive `postMessage`. Numbers do — the mood's seed and each decision's seeds, `deriveSeed` of the
match seed (§8.7). But `deriveSeed` is a bijection for a fixed purpose and keys, and those are
known (the purpose a constant, the round from the turns left, the rolls used in the view, the seat
one of four): a decision seed is the match seed in another form, and with it every die to come.

**Decision.** The user's: the line of §8.7 stays around the bot's decision (`Bot.decide`). The
worker's decoder (`decodeRequest`, at the worker's edge) turns the seeds into streams before
anything else reads the request; it is a seed-holder like `BotTurnController` on the page — our code
on the page's side of the line, not the bot's. The bot is handed what it is handed today: a view and
streams. `GAME-DESIGN.md` §8.7 says so.

**Rejected.** *Pre-drawn stream words and the mood as data* — no seed would cross at all, but a
decision draws an unbounded number of words (rejection sampling in `uniformBelow`), and `Bot` would
need a second constructor from a ready mood: complexity for a line the decoder already keeps.

### D-030 · A failed bot worker: the page decides for the rest of the session
*2026-12-03*

**Context.** The bot decides in a Web Worker (011). A worker can fail: refused at construction, an
error event, a malformed reply. No document said what the game does then.

**Decision.** The user's: from the first failure the page decides, through the same code, for the
rest of the session — the requests pending included. The decisions are the same (the same
`Answerer`, the same streams); the player sees at most a page that stalls during the bot's turn,
never a broken match. **No retry** of the worker, and **no timeout**: a slow phone is not a dead
worker, and deciding twice only costs more.

**Rejected.** *One restart of the worker, then the page* — more code and more fault tests for a
case that should not happen twice. *An error shown, the bot's turn stopped* — the failure is
visible, but the match is lost for something the page can do itself.

### D-031 · The bot's time budget is the pace of its turn; phones are measured over https
*2026-12-03*

**Context.** §8.10 proposed ≤ 100 ms per decision. Step 011 measured the worst case — the Magister's
horizon-2 Color decision with two rolls left — in the bot's worker (n = 59; the slowest of 59 bounds
the 95th percentile at 95% confidence). An iPhone 17 Pro first read about 150 ms warm, ten times
desktop WebKit, in the worker and on the page alike, a plain integer loop included; Speedometer over
https on the same phone scored 55 against the desktop's 31. Over https the bench read 6 ms warm,
58 ms cold: iOS Safari had run the page about ten times slower over plain http from a local address.

**Decision.**

- **The budget is the pace of the bot's turn** — the user's, chosen while the iPhone read 150 ms (D-028, about 0.7 s a step): a decision must be ready
  within the step that shows it, so the player waits only for the turn being shown. 100 ms stays the
  target for a warm decision, not a requirement. Measured over https, every device meets both: warm
  medians 4.8–16 ms, the slowest 19 ms (desktop WebKit); cold — a new worker to its first decision —
  medians 52–180 ms, the slowest 239 ms (the Samsung Galaxy S23), once a session.
- **A phone is measured over https**, as the game is served (`BUILD-PLAN.md` §3.4) — never over
  plain http from a local address. Proposed by Claude from the measurement; the user's, adopted.
  The cause rests on one switch (http, then https), not a repeat of http after it.

**Rejected.** *Keeping 100 ms as a requirement* — a cold start on a mid-range phone exceeds it once a
session, and nothing the player sees depends on it. *A lower horizon on slow devices* — it changes a
character's strength, which is calibrated (§10.3).

### D-032 · English only, for now
*2026-12-10*

**Context.** The game is English first, other languages localizations on top (D-001); which
localizations, and from which version, was open (open question 2).

**Decision.** The user's: **no localization for now** — the game ships in English only. The string
table (D-001) stays, so a localization later needs no change to the logic; the Russian names
(D-003) stay in the documents for when one is made.

**Rejected.** *Russian from the first version* — a second language to keep true through every
screen still being built.

### D-033 · The alternatives the bot weighed are for debugging, not for the player
*2026-12-10*

**Context.** D-028 put the bot's alternatives, with their values, in the reason the player reads.
Sketched (012), the values turned out to be the bot's own measure — `E_r` of `V` (§8.3–8.4), points
less the reserve given up, sometimes negative — and needed explaining.

**Decision.** The user's: that is too much for the player. **The player reads the move, what it aims
at, and a quirk in the character's words.** The alternatives with their values are a **debugging**
view, shown only when the address asks for it (`?debug`); there the raw `value` of each is shown,
unexplained, for us. Replaces that part of D-028.

**Rejected.** *The values relabelled for the player* ("worth to him"), *or as a difference from the
best move* — either needs explaining, and the player does not need it to see how the character
plays. *No alternatives at all* — they are how we see why a bot did what it did.

### D-034 · A bot that cannot decide writes the dice it has, in the box that scores most
*2026-12-10*

**Context.** The page decides when the bot's worker fails (D-030), so a decision is refused only on
a bug — a decision the page itself cannot make. No document said what the match does then.

**Decision.** The user's: the bot still moves, the dumbest legal way. **It writes the dice on the
table now, in the open box that scores most for them** (ties: the first in card order; all zero: the
first open box the rules allow), through the match's own `TurnController`, so the Joker and every
rule hold. The game shows no error; the match goes on. Such a turn is not the bot's decision: it is
a bug's trace, and the same seed need not replay it.

**Rejected.** *An error shown, the turn stopped* — the match is lost to a bug the player cannot fix.
*Retrying the decision* — the page already failed it; a second try fails the same way. *A random
legal move* — no simpler, and not reproducible.

### D-035 · The characters play without a word, for now
*2026-12-10*

**Context.** The sketches gave each character a static line (`UI.md` §3) beside the match, and
D-028 a quirk "in the character's words" in the bot's reason. The quirks' lines were still to be
written.

**Decision.** The user's: **no lines for now** — the characters play silently. The match shows the
bot's move, what it aims at, and a summary of its last turn ("Lenny · last turn: 24 in Sixes"); no
speech bubble, no static line, no quirk's words. A quirk that fired is shown only in the debugging
view (`?debug`, D-033), by its id. The lines of `UI.md` §3 stay as drafts for when lines come back
(`POLISH`). Replaces that part of D-028.

**Rejected.** *The quirks' lines written now* — seven more texts to settle before the screen works,
for a part of the character the user puts off.

### D-036 · The bots' risk keeps a dominated hold: a step to fix it before the menus
*2026-12-10*

**Context.** Playing the Battle screen (012), the user saw Margo, on her last turn with only Fives
open and her Yacht at 50, keep sixes. Measured in Node, that turn is most likely by design: with a
Yacht written, any Yacht earns +100 (§4.3–4.4), and behind on her last turn she plays for it — in
3,000 Classic matches against the Magister, 73 of the 112 last turns on which she kept dice of
another face than her one open upper box had her Yacht at 50, 67 of them her best move by the
model; the other 39 were layer 1's choice among near-equals (§8.8). Looking for the cause first
turned up another flaw, real and in positions a match reaches: **leading, her risk drops (λ_eff
down to −0.4, §8.7), and `μ + λσ` (§8.4) prefers keeping more dice** — in Battles against the
e2e's weak policy, 885 of her 8,611 holds kept a strict superset of the dice she keeps with no
standings (55331 three turns from the end: 5 5 3 aiming at Fives, not 5 5; 26252: 2 2 2 6 aiming at
Twos). Mean–variance rewards a smaller spread, and keeping a die the target cannot use rolls fewer
dice: less spread, never more of the target. It does not respect first-order stochastic dominance —
a cautious bot keeps junk, a daring one could throw away a useful die — and every profile with a
risk other than 0 is exposed. A bot that plays wrong is worse than one that plays weak
(`CLAUDE.md`). Not every such superset is dominated (a kept die still counts in a sum box); 013
measures which are.

**Decision.** The user's: finish 012 first — the screen does not depend on it — then a step of its
own, **013-bot-risk**: a risk criterion that never prefers a dominated option (proposed: the
certainty equivalent of an exponential utility with the same λ, through the engine's own `exp`),
`GAME-DESIGN.md` §8.4 rewritten, the seven profiles recalibrated and judged again by `sim check`
(§10.3, D-020). The menus become **014**, the PWA **015** (D-027's 013 and 014 move down by one).

**Rejected.** *Stopping 012 to fix the bot first* — the screen is nearly done and does not depend
on how the bot weighs risk. *Recording it as a known issue for later* — every match with a leader
shows it.

### D-037 · The bots keep `μ + λσ` and never choose a dominated option
*2026-12-10*

**Context.** D-036: `μ + λσ` (§8.4) can rank a dominated option first — a hold that another option
beats in every outcome (first-order stochastic dominance over the bot's own values). Two fixes
were measured on real positions (step 013, its `STATE.md`): **A**, the certainty equivalent of an
exponential utility with the same λ (`a = −2λ / σ_ref`, σ_ref 7.4 in Classic, 8.1 in Color — the
median σ of the Magister's holds with one roll left), and **B**, the same criterion over the
undominated options only. Both fix D-036's position (5 5, not 3 5 5). But A's value runs away on
skewed holds: at λ = +0.5 it puts a Yacht chase at 104 points against a mean of 10.8 — a rare +100
inside an exponential — so every risk-seeking bot (Lenny; anyone behind, up to riskMax 0.5) would
chase long shots over any sure score, and 009's calibration would have to be redone.

**Decision.** The user's: **B**. The bots keep `μ + λσ`, its λ, the profiles and the calibration;
before ranking, every option another option dominates is dropped. Only the choices that were
dominated change; at λ = 0 the best by μ is never dominated, so a calm bot's decisions — and the
Magister's tables — are unchanged. `GAME-DESIGN.md` §8.4 says so.

**Rejected.** *A, exponential utility* — consistent by construction, but it re-weighs every skewed
hold, changes the characters and voids the calibration. *Changing nothing* — a bot that plays
wrong is worse than one that plays weak.

### D-038 · Layer 1 never chooses a dominated hold either
*2026-12-10*

**Context.** Measured in Classic (step 013, `baseline/dominance-classic.txt`; 500 duels of every
profile against the Magister, the holds with one roll left judged): the criterion chose a
dominated hold in 332 of 47,165 holds (0.7%; Mrs. Pemberton 5.2%, λ = −0.4) — but layer 1, choosing
among near-equals (§8.8), in 5,718 of 13,108 (43.6%), about 2 points each: Lenny ≈ 3.5 times a
match, ≈ 9.5 points; Iris ≈ 6.7; Mrs. Pemberton ≈ 3.2; the strong ≈ 1–1.6. These are the junk keeps
a player sees.

**Decision.** The user's: **layer 1's candidates are undominated too** — the bots get a little
stronger, and that is accepted. Precisely: a **hold** is dropped when any option dominates it; a
**score now** is dropped when a hold dominates it (5 5 and a reroll over 10 in Fives now); scores
are not compared with one another — two certain values always order, and choosing among boxes of
near-equal value is what layer 1 is for. A quirk's choice stays the quirk's (§9.2: in-character
mistakes). If `sim check` fails, the profiles that grew are recalibrated (D-020's tiers stand).

**Rejected.** *Layer 1 as it was* — the criterion fixed, the junk keeps would stay. *Filtering the
scores among themselves* — it would end every choice among boxes, not a mistake but the blur §8.8
asks for.

### D-039 · Full screen from 960 px, scaling down from 1440
*2026-12-11*

**Context.** The full-screen match was built to its reference size, 1440×900, in fixed columns.
In a window of about 978×655 the user saw the dice squashed into dashed strips and the middle
column's texts broken word by word. The columns need 1440 px, and no width between 900 and 1440 was
designed.

**Decision.** The user's: **the full screen scales between 960 and 1440 px. Below 960 the phone
layout takes over in a centred column up to 560 px wide.** The breakpoint, about 900 in D-023,
becomes 960. Precisely:
- the columns are proportional with floors, `minmax(210px, 290fr) minmax(0, 592fr)
  minmax(350px, 470fr)`. At 1440 they are exactly today's 290, 592 and 470. At 960 the side and the
  card are at their floors and the middle is 312;
- the middle column scales as one picture: a die is 92/592 of that column and the dice's gaps and
  the tray's padding 22/592, capped at 92 and 22 px. That is 92 and 22 at 1440, 51 and 12 in the
  user's 978 window, and 48.5 and 11.6 at 960. The held ring and the selection frame scale with the
  die, and so do the Battle end's figures and breakdown columns. With `?debug`, below 480 px the
  bot's options go under its move;
- 960 keeps the user's window and an iPad in landscape (1024 and wider) on full screen, as D-002
  asks. Narrower, the dice would fall under about 48 px;
- below 960 the phone's column is centred and at most 560 px wide, so a mid-size window does not
  stretch the tray and the buttons to its full width;
- height is unchanged: below 900 px the card scrolls inside its column.

**Rejected.** *1000 px*: dice of at least 55 px, but the user's own window would get the phone
layout. *The breakpoint at 1440*: tablets and small windows would lose the card beside the dice.
*Scaling the whole 1440×900 screen*: at 1000×700 every text would shrink to about 70%, the hints to
9–10 px. *Bounded columns around a `1fr` middle*: grid fills the bounded ones first, and the middle
would get about 150 px at 1000, which is the bug itself. *The phone layout at full width below the
breakpoint*: on a 978 px window the tray would be about 950 px wide.

### D-040 · The menus split from the modes: 015 the menus, 016 Duplicate and Free game for many
*2026-12-11*

**Context.** D-022's menu step also held Free game for up to four seats (people on one device and
bots) and Duplicate. The match screen plays only the solo Free game and Battle. Neither of the
other two has been sketched in play, and both need the session and the screen to grow.

**Decision.** The user's: two steps.

| Step | Capability | What | Gate |
|---|---|---|---|
| 015-menus | `APP-MATCH` | The main menu, the new game (P-4) and the opponent's choice, wired to the solo Free game and Battle; leaving a match | e2e walks from the menu to a match's end, solo and in Battle |
| 016-modes | `APP-MATCH` | Duplicate, and Free game for up to four seats, on the match screen; sketched first | e2e walks from the menu to a match's end in each of the three modes |
| 017-pwa | `APP-SHELL` | as D-022's 013 | as D-022's 013 |

**Rejected.** *Menus and Duplicate together*, or *all of D-022 at once*: two modes that have never
been sketched in play would be designed alongside the screens that choose them, and one step would
grow past eight sub-steps.

### D-041 · The menus: P-4, every item shown, tiers, leaving with a question
*2026-12-11*

**Context.** Step 015 builds the menus from the sketches (`UI.md` §2). Some of what the sketches
show has nothing behind it yet, and some of it disagrees with decisions taken since.

**Decision.** The user's, where it says so; the rest follows from the documents.
- **P-4 adopted** (the user's). On full screen, mode, rules and opponent are one screen with Start.
  On a phone there are two steps: mode and rules, then the opponent.
- **Every item of the sketched menu is shown** (the user's), and the ones with nothing behind them
  are disabled and marked "soon": Continue game, High scores, Opponents, Rules, Settings. Continue
  game is an item like the others, not a card with a made-up match. Quit is dropped: a web page has
  nothing to quit to. In the new game, Duplicate and adding players (Free game for several, 016)
  are disabled the same way. An opponent on the main menu opens the new game with that opponent
  chosen for a Battle.
- **Leaving a match asks first** (the user's): "Leave the match? It won't be saved." with Stay and
  Leave. Stay has the focus, so a stray Enter keeps the match, and Esc stays too. Menu sits in the
  match's header, and at the end it goes back without asking. On full screen Esc opens the question
  from the dice and from a bot's turn; in the card Esc still goes back to the dice (D-026).
- **The opponents show their tier** per rules: basic, strong, top (`GAME-DESIGN.md` §9, D-020),
  taken from the engine's roster. They do not show the sketches' 1–7 levels, which the design
  replaced. They show the character's description, not a line (D-035). The mode is called "Free
  game", as in `GAME-DESIGN.md` §7.1, not "Free Play".
- **The address still starts a match directly** when it names one: with `rules`, `seed` or
  `opponent` the page opens into that match, as since 010. A bare address opens the main menu.
  `debug` alone opens the menu, and every match started from it shows the bot's options.
- **The menus' keyboard is the browser's own**: Tab between controls, the arrows within a group
  of choices, Enter and Space on the focused control. D-026's keys act on the match screen only.

**Rejected.** *Only what works in the menu*: the user wants the menu's final shape visible.
*Leaving without a question*: with no saving yet, one stray key would lose a match.
*The 1–7 levels of the sketches*: the design has three tiers, and a scale would claim more
precision than calibration measures.

### D-042 · Free game is one person or two face to face; never more than two players
*2026-12-11*

**Context.** D-040 left Free game for up to four seats, people and bots in any mix, to step 016,
with Duplicate. Four seats would need the match screen, the card and the panels redrawn for three
and four columns, and a players' editor in the new game.

**Decision.** The user's: **every match has at most two players.** Free game is one person alone
(solo, for a high score) or **two people on one device**, face to face, handing it over turn by
turn; it has no bots — a bot is played in Battle or Duplicate. Face to face: the two names are typed
in the new game ("Player 1", "Player 2" until changed; not saved); who moves first is drawn at
random from the match seed and shown at the start (as `GAME-DESIGN.md` §7.2 had it for a
challenge); the next turn opens as soon as the last one writes, marked as that player's, with no
pass screen. Step 016 is Duplicate and face to face, sketched first; this replaces D-040's "Free
game for up to four seats". `GAME-DESIGN.md` §7.1 rewritten.

**Rejected.** *Up to four, any mix* (D-040): three and four columns on a phone's card and panels,
for a mix nobody has asked to play. *Dropping solo*: it is the high-score game. *A pass screen
between turns*: both see the whole card anyway, so there is nothing to hide. *Player 1 always
first*: the draw is what the design already said for two people.

### D-043 · The code review is fixed in full, in four steps before the PWA
*2026-12-12*

**Context.** A code review ([`016-modes/CODEX-REVIEW.md`](dev/016-modes/CODEX-REVIEW.md), 2026-12-12, over the working tree with 016
uncommitted) reproduced nine findings and made five maintainability recommendations (A–E), with
notes on performance and security. Three findings were 016's own and were fixed in it (#2, #3, #9).

**Decision.** The user's: **the whole review is done before moving on** — every finding, A–E, the
performance notes and the security notes. By `DEV_APPROACH.md` §1 (one capability, 3–8 sub-steps,
one gate) it is four steps. The two that touch none of 016's files come first, so they run while 016
waits to be played by hand; the app's two follow 016's commit, since they change the files it
changes. This replaces D-040's row for the PWA: it is now 021.

| Step | Capability | What | Gate |
|---|---|---|---|
| 017-sim-guards | `SIM` | #1 (no empty run writes the tables; the write atomic), #6 (fewer than two observations are not precise), #7 (workers positive), C's Yacht count from the rules, E (narrow runner interfaces), observations only for the tables and the check keeping only what it compares | layers 1–2 for each; the tables' text the same at 1 and 4 workers |
| 018-bot-decide | `BOT-CORE` | D: `Bot.#decide` split without a change in any decision | every regression snapshot and the cross-engine replay unchanged |
| 019-match-turn | `APP-MATCH` | A (the engine returns a turn's result; the bot's turn its own controller), #8, #5, #4 with `decodeCard`'s bounds, the session's command returning nothing | e2e and integration for each finding |
| 020-app-lineup | `APP-MATCH` | B (a playable line-up only in the three shapes, `lineUpFor` gone, strings off `setup`), C's `MatchEnd` from the standings, a name with markup shown as text | layers 1–3; 015–016's tests unchanged |
| 021-pwa | `APP-SHELL` | as D-022's 013 | as D-022's 013 |

**Rejected.** *One step 017 for all of it*: three capabilities, some fifteen sub-steps, no single
gate. *The app's steps first*: their diffs would mix with 016's, uncommitted, in the same files.

### D-044 · Enter and Space on a control the keyboard focused are the control's
*2026-12-12*

**Context.** D-026 takes the match's keys from the whole window and prevents their default, so Tab
stays the browser's but Enter does not: a keyboard user who tabs to Menu and presses Enter rolls the
dice and opens nothing ([`016-modes/CODEX-REVIEW.md`](dev/016-modes/CODEX-REVIEW.md) #5).

**Decision.** Following D-026's "Tab stays the browser's": when a button or a field has the focus
**and the browser shows it as keyboard focus** (`:focus-visible`), Enter and Space are that
control's — Menu opens its question, a die toggles, Roll rolls. Everywhere else, and after a
pointer's tap (which leaves no `:focus-visible`), they are D-026's game keys, so tapping a die and
pressing Enter still rolls. The arrows and Esc stay the game's.

**Rejected.** *No window keys while any control has focus*: a tap leaves the focus on what was
tapped, and the keys would stop working after every tap. *Menu alone exempt*: the same fault on every
other control reached by Tab.


### D-045 · The PWA in one step, its screens included; the icon from the logo
*2026-12-12*

**Context.** Step 021 is the PWA (D-043). `BUILD-PLAN.md` §3.3 asks for more than the manifest and
offline: an Install item through `beforeinstallprompt`, a picture of the steps on an iPhone, and a
new version offered only between matches. None of these screens is sketched, and there is no icon.

**Decision.** The user's: **all of it in 021**, the screens sketched first. **The icon is drawn from
the logo** — its coloured dice on the paper background (the user's). Following §3.3: the Install
item is in the main menu and only where it can do something — the browser's own prompt where there
is one, the iPhone's steps on an iPhone or iPad Safari, nothing once installed; a new version is
offered on the main menu only, so never mid-turn.

**Rejected.** *Two steps, offline first and the screens after*: the user's choice was one. *An
install banner over the match*: it would cover the game; the menu is where one goes between games.
*Reloading for a new version without asking*: a reload mid-match loses the match until `SAVE`.


### D-046 · The game on our website: home.gekht.us/e/yacht/, copied by hand
*2026-12-12*

**Context.** `BUILD-PLAN.md` §7 left the game's path open, and how a build gets there. The PWA (021)
needs https, which our home server's nginx already has for `home.gekht.us`; its `/e/` serves the
host's `/var/www/html/e/` straight from disk, where R2's bench was put (011).

**Decision.** The user's: **https://home.gekht.us/e/yacht/**, the folder `/var/www/html/e/yacht/` on
`app-server` (192.168.1.13), owned by our user, so a build is copied without sudo or a restart:
`npm run build`, then `tar -cf - -C app/dist . | ssh 192.168.1.13 'tar -xf - -C
/var/www/html/e/yacht'`. The build stays path-free (021), so the path could change — at the cost of
installing it again.

**The headers** (`BUILD-PLAN.md` §3.4). The nginx there served `manifest.webmanifest` as
`application/octet-stream` and `sw.js` with no `Cache-Control`. Its config is
`/docker/nginx/src/nginx.conf` on the server, built into the container's image: two exact locations
were added to the `home.gekht.us` block — `/e/yacht/sw.js` and `/e/yacht/manifest.webmanifest`
with `Cache-Control: no-cache`, the manifest as `application/manifest+json`, HSTS repeated (an
`add_header` there replaces the server's). Tested first with the same `nginx:1.31.6` image (`nginx
-t`; the old config and the new side by side); the user rebuilt and restarted the container. The old
config is beside it, `nginx.conf.bak-20261212`.

**Rejected.** *`/e/yacht-bench/game/`*: no sudo needed, but an address a player keeps. *Replacing the
bench*: it may be wanted again for R2.


### D-047 · A match is kept: leaving needs no question, a new game asks
*2026-12-12*

**Context.** `SAVE` (`BUILD-PLAN.md` §3.3): a closed match should reopen where it was. Leaving a
match asked first (D-041) only because nothing was kept: "one stray key would lose a match".

**Decision.** The user's, where it says so.
- **One match is kept**, on the device (IndexedDB), after every action — each roll with the dice it
  kept, each write — the person's and the bot's alike, so closing the page at any moment reopens at
  the same roll. The record is the match's seed and its setup and that list of actions; the match is
  rebuilt by playing them again through the engine, which gives the same dice and the same bot moves.
  A finished match is not kept (its result is for High scores, a later step — the user's).
- **Leaving asks nothing** (the user's): Menu, and Esc on full screen, go straight to the main menu;
  the match is kept. This replaces D-041's question.
- **Continue game** in the main menu is a plain item, enabled when a match is kept (the user's);
  otherwise disabled, without "soon".
- **A new game asks when a match is kept** (the user's): at its Start, "Start a new game? Your match
  in progress — Battle vs Margo, turn 8 of 13 — will be lost." — Start and Cancel, Cancel focused,
  Esc cancels. Opening
  a match by its address (D-041) replaces the kept one without asking: it is the tests' and the
  bench's way in.
- **A record that no longer plays** — a build whose rules or dice changed — is dropped and the menu
  says so once, rather than showing a different match.

**Rejected.** *Keeping several matches, one per mode or opponent*: a list to manage for one player.
*Saving only after each write* (`BUILD-PLAN.md` §3.3's wording): a page closed mid-turn would reopen
at the turn's start, its rolls gone. *Storing the engine's state*: the actions are a few hundred bytes
and the engine already turns them into the state.

### D-048 · High scores: the best score in each of six rows, clearable
*2026-12-13*

**Context.** `SAVE`'s other half. `GAME-DESIGN.md` §7.1 said only "a high-score table is kept per
rules mode"; D-047 left a finished match's result to this step.

**Decision.** The user's.
- **Six rows**: Solo, Battle and Duplicate, each in Classic and in Color. Duplicate is split by rules
  like the others: Color's scores run far higher, one row would be Color's alone.
- **A row is its mode and its best score** — not a list of the ten best.
- **Every finished match counts** in Battle and Duplicate, won or lost.
- **A new best is marked at the match's end**, with the previous best beside it.
- **The table can be cleared**, after a question.
- Face to face is not in the table — the user named the six rows without it.

**Rejected.** *A ten-best list per rules mode*: more to show than one player needs. *One Duplicate
row*: Color would always hold it. *Only won matches in Battle and Duplicate*: a strong game lost to
the Magister is still a person's best. *Clearing without a question*: one tap would lose them all.

### D-049 · One button for Roll and Score on full screen; a bot's first roll held; a low window; tiers a line each
*2026-12-13*

**Context.** The user's play of 023 on a PC. Several times a box was chosen and Roll pressed again,
the confirm being a second button under the tray (D-023's P-3). A bot's first roll flashed by: the
later rolls follow a beat showing what it keeps, the first has nothing before it. In a window 315
CSS px high, and a little higher, the middle column did not fit: the confirm lay on Roll and on the
dice, and the card stopped short of the page. On the full-screen menu an opponent's tiers, "Classic:
basic · Color: strong" on one line, did not fit beside the portrait and broke anywhere.

**Decision.** The user's.
- **One button on full screen**: Roll while no box is chosen; "Score N in X", with the total it
  leaves, while one is; with no rolls left and none chosen, "Pick a box to score", disabled. The
  confirm under the tray goes. A box is unchosen by tapping it again, or by holding or releasing a
  die. The phone keeps its two panes (P-1): Roll on the dice, the confirm under the card. P-3's
  "choose, then confirm" stands; only where the confirm is changes.
- **A bot's first roll stays two beats** before it marks what it keeps (D-028's pace otherwise).
- **A low full-screen window** (D-039): the grid's rows grow to the middle column's content and the
  page scrolls; the card spans them to the bottom.
- **An opponent's tiers a line each** on the menu: "Classic: basic", then "Color: strong".

**Rejected.** *Scoring by tapping a box, no confirm*: a mis-tap writes a box for good. *The phone's
two panes merged into one button*: Roll and the confirm are never on the same pane there.

### D-050 · The Opponents screen: who they are, how they play, your record against each
*2026-12-13*

**Context.** The main menu's Opponents item and its full-screen line "Your record against each" were
"soon" (D-041). The user asked what the screen should hold; asked to proceed with the proposal.

**Decision.** The user's, on the proposal.
- **One screen**: the seven, one chosen at a time — a phone shows the chosen one's card above a grid
  of the seven, full screen the grid on the left and the card on the right. The card: portrait,
  name, role, tiers in Classic and in Color, how they play (a few lines from `GAME-DESIGN.md` §9.2's
  "how they differ"), your record against them, and Battle and Duplicate to start a new game
  against them.
- **Your record** (`GAME-DESIGN.md` §7.5): Battle and Duplicate, each in Classic and in Color — won,
  lost, drawn, and your best total against them. Every finished match against a bot counts.
- **No quirk named**: what fires a quirk stays the debugging view's (D-033, D-035); the player finds
  a character out by playing.
- The menu's Opponents item opens it; on full screen "Your record against each" does too.

**Rejected.** *A screen per opponent*: seven screens to step through for what fits on one. *Every
match listed*: a record is its sums.

### D-051 · Settings: the bot's pace, the hints, the key line, the data, About
*2026-12-13*

**Context.** The main menu's Settings was "soon" (D-041). Asked what it should hold, the user took the
whole proposal.

**Decision.** The user's. Each setting acts at once — no Save — and is kept on the device.
- **The bot's turn**: Slow, Normal, Fast — a beat of 1.1 s, 0.7 s (D-028's, the default), 0.35 s; the
  first roll's two beats (D-049) scale with it.
- **Hints**, each on by default: what each empty box would score ("+N" on the card, D-023's P-3) —
  off, an open box shows no number until it is chosen, and the button still says what it writes; the
  three best boxes under the dice ("You can score").
- **The key line** on full screen (D-026), on by default.
- **Your data**, each after a question (Cancel focused): clear the high scores, clear your record
  against each opponent, forget the saved match.
- **About**: the version and the day it was built, the fonts and their licence (SIL Open Font
  License).

**Rejected.** *Sound, animation, language*: there is none yet to set (`POLISH`, D-032). *A Save
button*: a setting that waits to be saved is one more thing to forget.

### D-052 · The Rules screen: one per rule set, switched; its numbers from the rules
*2026-12-13*

**Context.** The main menu's Rules was the last "soon" (D-041).

**Decision.** The user's.
- **A Classic | Color switch** at the top; Classic shown first. Below it: a turn; the scorecard, every
  box with what it asks and **an example on dice** — five dice that fit it and what they score
  (the user's: rules are learnt from examples); the bonuses; the Joker; the ways to play. Color adds
  its dice's colors, its four boxes and the Color Yacht bonus; there the examples' dice have colors.
- **Every number from the rules config** (`GAME-DESIGN.md` §6.2) — the box hints the card already
  shows, the bonuses' points and threshold, the turns — never written into the text. An example's
  score is the engine's scoring of its dice, not a number beside them.
- A phone: one column; full screen: the turn, the bonuses, the Joker and the ways to play on the
  left, the scorecard on the right.

**Rejected.** *One page, Classic then "what Color adds"*: the user chose the switch. *The hints
alone, no dice* (the first sketch): the user wanted the combinations shown.

### D-053 · The Joker is free: any empty box, at full value
*2026-12-13*

**Context.** Reading the Rules screen's sketch (027), the user found the Joker (`GAME-DESIGN.md`
§4.4) illogical: a second Yacht forced into its upper box, else a lower one, else 0 in an upper box.

**Decision.** The user's: a Yacht rolled while the Yacht box is filled (50 or 0) may go in **any
empty box**, at **full value** — an upper box as five of its face (five 4s in Sixes 30), the lower
boxes as before (Full House 25, the straights, a Flush 35, Color Full House 15; Three/Four of a Kind
and Chance the dice's sum). The bonuses are unchanged: +100 only while Yacht holds 50.
- **A departure from the reference game's scoring model** (§0.1, §11): its forced order is gone.
- **The bots are not recalibrated** (the user's: a second Yacht is rare): they play the new rule at
  once, since they score through the engine's `scoreFor` and `legalBoxes`; their tables stay as
  measured. The measured figures in the documents (§9, §10, §12; D-020's tiers; 013's dominance)
  were taken under the old Joker. `sim check` and `sim dominance` are run again as a measurement, not
  a calibration.
- A kept match (D-047) still replays: every move the old rule allowed, the new one allows.

**Rejected.** *Free choice, an upper box counting only its own face* (five 4s in Sixes 0): the user
chose the full joker. *The Joker only while Yacht holds 50*: the user kept it for 0 too.

### D-054 · Mutation testing takes in the app's logic, with the app's tests
*2026-12-14*

**Context.** The periodic run (D-018) of 2026-12-14 was to take in ten files of `app/src` — the bot's
worker, the match's session and view, navigation, the high scores, the record, the settings, the
rules' text. StrykerJS mutated only `engine` and `sim`, and ran only their tests (D-013).

**Decision.** `stryker.config.json` names those ten files one by one (not `app/src/**`: the screens
are e2e's). `vitest.mutation.config.ts` runs every workspace's unit tests and the app's integration
tests in jsdom, still without `*.matches.test.ts`. Testing Library's cleanup comes from our own
`app/test/support/cleanup.ts`: the plugin's path to its own is not found inside StrykerJS's sandbox.

**Rejected.** *The whole of `app/src`*: the Svelte components are what e2e is for, and their
mutants would mostly be markup. *The app's unit tests only*: `WorkerDecider`, `scoreKeeper` and
`BotTurnPlayer` are tested only in integration.

### D-055 · A README and `docs/` for players, beside the design documents
*2026-12-14*

**Context.** Before the version is published (the repository opened, a release marked), the
repository had no README, and everything about the game was in `claude/` — written for building it,
not for playing it.

**Decision.** The user's: a human-readable `README.md` and a `docs/` folder — how to play, the ways
to play, the opponents, using the app. In English (D-006), for players: what the game offers, not
what the engine allows (two players at most, D-042); the opponents by character and tier, without
their parameters or measured figures. The README links the design documents as the record of how
the game was made (D-057); `docs/` stands on its own. `GAME-DESIGN.md` stays the source of truth: `docs/` retells it, and a change of a rule
or an opponent updates `GAME-DESIGN.md` first, then `docs/` (`CLAUDE.md`'s housekeeping).

**Rejected.** *Pointing players at `GAME-DESIGN.md`*: a specification, with formulas and the bots'
internals, is not something to learn the game from. *The rules generated from the rules config*: the
game's Rules screen already is; for a handful of Markdown pages it would be machinery for its own
sake.

### D-056 · The game's public address: robustagile.com/yacht
*2026-12-14*

**Context.** The game is at https://home.gekht.us/e/yacht/ (D-046), our home server.

**Decision.** The user's: the game is to be played at **https://robustagile.com/yacht/**; the README
and `docs/` name that address. The move is not made yet: until it is, D-046's address is where the
game runs. The build is path-free (021), so it needs no change of its own; the new host needs the
same headers as D-046's (the manifest's MIME type, `no-cache` for `sw.js`). A device's saved match,
high scores, record and settings belong to the address they were made at and do not follow the game
to the new one.

**Rejected.** None put forward.

### D-057 · Published under the GPL, with the whole record of how it was made
*2026-12-14*

**Context.** The version is to be published as it is (`STATE.md` §3): the repository opened. It had
no licence, and `claude/` — the design, the decisions, every step's record — was written for the
work, not for readers.

**Decision.** The user's:
- **GNU GPL, version 3 or any later version** (`GPL-3.0-or-later`) — the full GPL, not the LGPL. The
  text in `LICENSE` (gnu.org's, unchanged), the notice in the README, `"license"` in every
  `package.json`. The bundled fonts stay under the SIL Open Font License; the other dependencies
  shipped (Svelte, Workbox) are MIT — both compatible.
- **`claude/` goes public with the code**, with `CLAUDE.md` and `STATE.md`: the user will show it as
  a worked example of the whole process, from the design to a release. The README points to it.

**Rejected.** *The LGPL*: the user's — the full GPL. *GPL-3.0-only*: the user chose "or later".
*Keeping `claude/` private*: it is the example the user wants to show.

### D-058 · Deploying by a local script, kept out of git
*2026-12-14*

**Context.** The game is to move to its public address (D-056). D-046's copy was a command typed by
hand; the new host also takes a key over ssh.

**Decision.** The user's: a script builds the game, copies `app/dist/` to the server and checks the
headers a PWA needs (D-046) — `node scripts/deploy.mjs`. Deploy scripts are **local only**:
`scripts/deploy*` is gitignored, since they name our servers and the repository is public. ESLint
still lints them on the machine that has them (`scripts/**` with Node's globals).

**The first deploy** (2026-12-14) found two things. The site's nginx served the manifest and
`sw.js` as D-046's had; the user added the same two exact locations there (`expires -1`, which keeps
the server's own headers, where an `add_header` would drop them). And robustagile.com's
Content-Security-Policy allows fonts from `'self'` only, while Vite inlined the smallest font
subsets as `data:` URLs: the build now emits fonts as files always (`app/vite.config.ts`), so the
game runs under a strict CSP without the site loosening it.

**Rejected.** *An `npm run deploy` in the repository*: it would point at a file a clone does not
have. *The host in an environment variable, the script committed*: the user's — no deploy scripts in
git.


### D-059 · The roll: the dice tumble in place, and the result waits for them
*2026-12-14*

**Context.** `POLISH` (`BUILD-PLAN.md` §4): the roll animation first, the rest of `POLISH` not now
(the user's, 2026-12-14). A roll changed the dice at once.

**Decision.** The user's, from the sketch (`UI.md` §2.5, §4): the rolled dice **tumble in place** —
a hop, a wobble, two smaller bounces, a squash on landing, their faces flicking — and land one after
another, ≈ 0.7 s for five; held dice stay still. **A bot's rolls the same way**, within its beat. The
length was reviewed on the sketch and kept. Mine, told the user: **the result waits for the dice** —
until the last lands no die can be held, nothing rolls or scores, the card shows no "+N" (otherwise
the card tells the roll first); and **under reduced motion nothing waits**: no hop, wobble or flicker,
the result at once, the new faces fading in.

**Rejected.** *A throw across the tray*: more motion, a tray too small on a phone (the user chose the
tumble). *Instant bot rolls*: the user's — the same tumble. *A tap on the tray lands the dice at
once*: the user's — not obvious, and easy to tap by accident.

### D-060 · Under reduced motion the new faces show at once, without a fade
*2026-12-14*

**Context.** D-059 had the new faces fade in over 0.18 s under reduced motion. Built (030), the end-
to-end suite runs under reduced motion; with the fade, WebKit — drawing in software on Windows —
slowed under the full parallel run until a long match played by pointer passed its timeout, in one
spec or another in each of three runs; without it, three runs of 144 of 144.

**Decision.** Mine, for the user's review: under reduced motion nothing animates — the new faces
show at once, as before step 030; still nothing withheld. D-059 stands otherwise.

**Rejected.** *Keeping the fade and turning it off for the tests*: a switch that exists for the tests
alone, and the fade is motion a person who asked for less does not need. *Longer timeouts*: they
would hide the slowness, not remove it.

### D-061 · The main menu says the game is open source and who supports it
*2026-12-15*

**Context.** The game is published under the GPL with its whole record (D-057) at robustagile.com
(D-056); neither the game nor the README said where its source is or who stands behind it.

**Decision.** The user's: under the main menu's items, two cards in their style, a size down —
*Open source* on GitHub and Supported by *Robust Agile* — each a link, to
https://github.com/nikolaygekht/yacht5dice and https://robustagile.com/, opening in a new tab, so
the game is never navigated away from. The same place on a phone and on full screen. The README says
it is supported by Robust Agile, with the link. Step 031.

**Rejected.** *A quiet line at the foot of the menu*: built first; the user could hardly find it.
*In Settings → About only*: the user asked for the main menu. *Beside the logo*: it would compete
with the title and New game. *Buttons*: they leave the game, and a link says so.


### D-062 · A phone's panel in two lines; the card's head names a bot without its portrait
*2026-12-20*

**Context.** The README's screenshots (the user's request) showed two names that did not fit. On a
phone the opponent's panel, about 170 px wide, left ~35 px for the name beside the portrait and a
three-digit total: the name ran under the total — Timmy, Lenny, Frank, Margo and the Magister all
did. In the scorecard's head the bot's column (72 px, 64 on a phone) cut "Magiste" mid-letter. The
sketches were drawn with "Lenny" and a narrow total.

**Decision.** On a phone a player's panel has two lines: the portrait (a bot's) and the name, the
panel's whole width; then the status and the total. The person's panel the same, so the two side by
side match. A name too long even so is cut with an ellipsis, whole in its title (D-042). The
scorecard's head names a bot by its short name alone, as a person; its portrait is on its panel.
Full screen's panels unchanged. Step 032.

**Rejected.** *The sketch's smaller type*: measured, "Magister" still short at 390 px, most names at
360. *No portrait on a phone's panel*: the character is the value, and still short at 360. *An
ellipsis alone*: "Ma…" is not a name. *Wider columns in the card*: every row's grid moves and the box
names lose room at 960. *The portrait above the name in the head*: the full screen's head is 36 px
high and cut it. *Letting the head overflow its column*: fits by pixels in one engine, not a rule.

### D-063 · SonarQube by hand, on our own server; its secrets out of git
*2026-12-20*

**Context.** The user asked for the code to go through SonarQube, on our own server in Docker on the
LAN (not SonarQube Cloud, not only `eslint-plugin-sonarjs`).

**Decision.** An analysis is run by hand, when asked — not part of `verify`, not in CI. The
scanner is `npx @sonar/scan` on this machine (the TypeScript analysis needs Node beside it), with
`sonar-project.properties` committed and free of secrets; the server's address and its two tokens
(analysis, read) live in `.sonar.env`, gitignored. `.svelte` files and the bots' generated tables
are left out (no Svelte analyzer). S7767 is excluded for `engine/src/random/`: its fix would break
the 32-bit arithmetic the seeds rely on. Findings are triaged as the mutants were (029): fix, or
keep with the reason. Step 033.

**Rejected.** *A gate in `verify` or CI*: `verify` already holds types, lint, tests and coverage,
and the server is on the LAN. *The scanner's Docker image*: no Node for the TypeScript analysis.
*Tokens in the properties or in a command's text*: the repository is public (D-057).

---

## Proposed (from the sketches, awaiting confirmation)

| # | Proposal |
|---|----------|
| P-1 | ~~Phone: dice and scorecard are separate screens. Full screen: the scorecard is always visible next to the dice. The layout breakpoint is about 900 px wide.~~ Adopted, D-023. |
| P-2 | ~~In Color, a die's color is doubled by a symbol: ● red, ▲ green, ■ blue — distinguishable without color vision.~~ Adopted, D-023. |
| P-3 | ~~Empty scorecard boxes show what the current roll would score; scoring = choose a box + confirm with the new total.~~ Adopted, D-023. |
| P-4 | ~~New game: on full screen, mode, rules and opponent are one screen; on phone, two steps (mode and rules → opponent).~~ Adopted, D-041. |
| P-5 | ~~Working title — *Five Dice*.~~ Replaced by D-004. |
| P-6 | ~~Full screen: keyboard controls — Space to roll, 1–5 to hold a die, Enter to score.~~ Replaced by D-024. |

---

## Open questions

1. ~~Character names in English~~ — resolved, D-003.
2. ~~Which localization languages, and from which version~~ — none for now, D-032.
