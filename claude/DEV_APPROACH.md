# Development approach

How work is *run*, step by step. The other documents answer different questions and this one does
not repeat them:

- [`GAME-DESIGN.md`](GAME-DESIGN.md) — **what the game is**: rules, scoring, modes, opponents.
  Authoritative; if code and the document disagree, the document wins — or it has a bug worth
  fixing.
- [`UI.md`](UI.md) — **what the interface is**, with the sketches in [`sketches/`](sketches/).
- [`BUILD-PLAN.md`](BUILD-PLAN.md) — **what** we build, at what priority, and each capability's status.
- [`DECISIONS.md`](DECISIONS.md) — **why** things are the way they are, and what was rejected.
- [`../STATE.md`](../STATE.md) — **where the project is** right now: ready, last session, next.
- **This file** — how a single step is designed, tested, planned and executed.

The rule that gives everything else its shape: **design and plan are written down before code is
written.** A step that starts with an editor open on a `.ts` or `.svelte` file has skipped the part
that catches mistakes cheaply.

Adapted from Codebase.Net's `DEV_APPROACH.md` (D-007).

---

## 1. The loop

Every step runs the same six phases. Each phase has an output; a phase is not done until its output
exists in the step folder.

| # | Phase | Output | Move on when |
|---|---|---|---|
| 1 | **Frame** — one small, verifiable step | `DESIGN.md` §Goal | The goal names its own verification, in one sentence |
| 2 | **Design** — modules and responsibilities (ECB + SOLID, §3) | `DESIGN.md` | Every module has one sentence of responsibility and an ECB role |
| 3 | **Test pyramid** — what is proved at which layer (§4) | `PLAN.md` §Tests | Each layer names what only *it* can catch, and each test names a promise, not a mechanism |
| 4 | **Seams** — what gets faked or mocked, and where (§5) | `DESIGN.md` §Seams | Every boundary the tests need to control is an interface |
| 5 | **Plan** — ordered sub-steps, each with its own check | `PLAN.md` §Steps | Every sub-step ends in something runnable or assertable |
| 6 | **Execute** | `STATE.md`, then `SUMMARY.md` | The step's gate passes, `SUMMARY.md` is written, and `BUILD-PLAN.md` §4 reflects what the step advanced |

Phases 2–5 are cheap to redo and expensive to skip. Phase 6 is the only one that writes production
code.

### What "small and verifiable" means

A step is the right size when **all** of these hold:

- it has exactly one gate, and that gate is mechanical (a test run, not an opinion);
- `PLAN.md` lists roughly 3–8 sub-steps, not twenty;
- it advances a single capability (`BUILD-PLAN.md` §4);
- the whole diff is reviewable in one sitting.

If any fails, split it. Two small steps with two gates beat one step with a gate that is really a
checklist. Splitting is free before phase 6 and expensive after.

A UI step is held to the same rule. "The screen looks right" is not a gate; "the end-to-end test
plays a Battle to the end in Chromium and WebKit at both reference sizes" is.

---

## 2. Step folders — `claude/dev/NNN-step-name/`

All work is tracked in numbered folders, so any step can be reconstructed later from its own record.

```
claude/dev/
├─ README.md                  index of steps (one line each)
├─ _template/                 copy this to start a step
└─ 001-step-name/
   ├─ DESIGN.md               phases 1, 2, 4 — goal, modules, responsibilities, seams
   ├─ PLAN.md                 phases 3, 5 — test pyramid, ordered sub-steps, gate
   ├─ STATE.md                phase 6 — live: where we are, deviations, blockers
   └─ SUMMARY.md              on completion — what shipped, what deviated
```

Starting a step:

```bash
cp -r claude/dev/_template claude/dev/001-step-name
```

Rules:

- **Numbers are never reused and never renumbered.** An abandoned step keeps its number and gets a
  `SUMMARY.md` saying why — that is information, not clutter. A folder that opens no capability (an
  audit, a spike) still takes the next number.
- **`STATE.md` is per-step and short-lived**; the root `STATE.md` is the project-level one and links
  to the active step. Project-level decisions go up, step mechanics stay down.
- **`SUMMARY.md` is what a future session reads.** Assume nobody re-reads `PLAN.md` after the step
  closes. If a decision matters beyond the step, it belongs in `SUMMARY.md` and, if project-level,
  in `DECISIONS.md`.
- **Commits name their step** (`001-rules-classic: …`), so history and folders line up.

---

## 3. Design rules — ECB and SOLID

### 3.1 Entity / Boundary / Controller

Every module gets exactly one of three roles, named in `DESIGN.md`.

| Role | What it is here | Rules |
|---|---|---|
| **Entity** | The game's things and its rules: things — a die, the set of five, a scorecard — are objects that guard their own invariants; rules — combinations, scoring, legal boxes, the PRNG, the bot's evaluation, profiles, the rules config — are pure functions over values | A thing's methods change only that thing; a rule is values in, values out. **No DOM, no storage, no clock, no `Math.random`, no ambient state.** Never mocked — construct the real thing. Lives in `engine/` |
| **Boundary** | Everything that touches the outside world: storage (IndexedDB), the seed source (`crypto.getRandomValues`), the clock, the Web Worker channel, the file system in `sim`, and the Svelte components the player sees | Interfaces, thin, no logic worth testing. The **only** place browser and Node APIs appear. This is where test doubles attach |
| **Controller** | One use case each, orchestrating: rolling the dice, committing a turn, the match flow, the Duplicate scenario, the bot driver, saving and restoring, the simulator's runs | Owns no browser handle and no rule, and no state that belongs to a thing (a die's hold is the die's). Takes boundaries via its constructor or arguments. Holds the sequencing worth testing without a browser |

Why this split earns its keep here: the rules and the bots are the risky part, and making them pure
means they can be tested exhaustively at memory speed, in Node, with no browser — and the same code
runs unchanged in the simulator. Svelte components stay a thin boundary: they render state and
forward events to controllers, and hold no rule.

The failure mode to watch for: a component that computes a score, or a controller that reads
`Date.now()`. That is a boundary and an entity fused together, and it can only be tested through
the UI.

**Folders are by purpose, not by role** (D-010). A controller lives next to the entities it drives
(`dice/RollController.ts` beside `dice/turn.ts`), not in a `controllers/` folder. The role is named
in the step's `DESIGN.md` and in the module's header comment.

### 3.2 SOLID, stated concretely

- **SRP** — scoring, flow and persistence are three modules, never one. If a name contains "and",
  split it.
- **OCP / LSP** — rule variants (Classic / Color; Free game / Battle / Duplicate) are resolved
  **once at match start** into a strategy object. Do not scatter `if (mode === 'color')` through the
  code; a new variant is a new implementation, not an edit to fifteen call sites.
- **ISP** — boundary interfaces stay narrow enough to fake by hand in three lines. If a test has to
  stub eight members to exercise one, the interface is too wide.
- **DIP** — controllers depend on boundary interfaces. Concrete IndexedDB storage, the real worker
  and the real seed source are constructed only at the composition root (the app's entry, the
  simulator's CLI), nowhere else.

### 3.3 What design does not get to decide

`GAME-DESIGN.md` already settled the rules, the point values, the opponents' model and their
parameters; `UI.md` and `DECISIONS.md` settled the interface. Design decides *module shape*, not
rules. If a design seems to need a rule the document does not state, that is a gap in
`GAME-DESIGN.md` to fill — not a judgement call to make in code.

### 3.4 Shape rules

- **Redesign, do not bolt on.** When a new requirement does not fit the design, ask what would have
  been built had it been known from the start, design that, and deliver it in steps.
- **Subtract before you add.** Take complexity out before putting any in.
- **Make the illegal state impossible to write.** Prefer a type that cannot hold a wrong value to a
  check that rejects it later — a die value of type `1 | 2 | 3 | 4 | 5 | 6`, a box id as a union, not
  a `string`. Code that is already clear and local stays as it is.
- **Parse once, where the data enters.** Outside data — a saved match, a worker message, a URL
  parameter — is checked at the edge, by the entity that decodes it; inside, it is trusted.
- **Do not silence the compiler.** `strict` TypeScript, lint warnings are errors, and none is
  suppressed: no `@ts-ignore`, no `as any`, no non-null `!` to make one go away. Fix the cause.
- **Make operations idempotent.** Saving twice, or again after a crash halfway through, ends in the
  same state.
- **Separate before serializing shared state.** The UI thread and the bot's worker share nothing
  mutable: the worker gets a `BotView` and returns a `Decision`.

---

## 4. The test pyramid

Four layers. The top one is the gate — but it is deliberately **not** the whole suite.

| Layer | Runs against | Catches what nothing below it can | Speed |
|---|---|---|---|
| **1. Unit** (most tests) | Entities in `engine/`: combinations, scoring, legal boxes, Joker, totals, the PRNG, the bot's values and hold evaluation | Every branch and edge of the rules, exhaustively | µs |
| **2. Component** | Controllers over in-memory fakes; Svelte components rendered in isolation | Sequencing and state-machine bugs — turn order, rolls used, Duplicate's per-turn order, restore after save — without a browser | ms |
| **3. Fault injection** | Hostile input: corrupt or outdated saves, storage that refuses or throws, a worker that dies or answers late, illegal actions (hold before the first roll, score twice) | What a normal game never produces, because every normal game is legal | ms |
| **4. Acceptance** | The simulator's gates (`GAME-DESIGN.md` §10.3) for the bots; end-to-end runs in Chromium and WebKit for the app (D-008) | Whether the bots are as strong and as distinct as designed, and whether the real app works — installed, offline, in every engine, deterministic across them | s–min |

### The two rules that make this work

**Every claim about the bots ends at layer 4.** A profile is not "done" until the simulator shows
its level, its spread and its style against the acceptance criteria. Layers 1–3 can all pass on a
bot that is consistent and still plays at the wrong strength.

**Layer 4 must not be the only thing standing.** The simulator and end-to-end runs are slow and say
*that* something is wrong, rarely *where*. So:

- when a defect is found at layer 4, add the regression test at **the lowest layer that can catch
  it**, and keep the layer 4 check too;
- a step whose tests live only at layer 4 has an untestable design — go back to phase 2.

### Tests assert the contract, not the implementation

**A test states what a unit promises its caller, and asserts only that** — the input it accepts,
the value or state it produces, the invariants it keeps, the errors it is documented to raise.
Which helper it calls, in what order, what it stores privately — that is *how*, and belongs to
nobody but the code.

The check: **if a rewrite that keeps the promise breaks the test, the test was wrong.**

The converse check: **if the test would still pass with every function under it returning nothing —
`undefined`, an empty array, a no-op — throw it out.**

| Assert this | Not this |
|---|---|
| `scoreFor(FullHouse, [3,3,3,5,5])` is 25 | that `scoreFor` called `isFullHouse` |
| a Yacht with Yacht = 50 adds 100 to the bonus | that `commit` read the Yacht box before writing |
| after a restore the match is on the same turn with the same card | that `restore` called `storage.get` once |
| in Duplicate the bot's decision is the same whatever the player did this turn | that the bot was never passed the player's dice |

Three habits that quietly turn a contract test into an implementation test:

- **Re-deriving the expected value with the code under test's own logic.** If the test computes the
  upper total with the same reduce the code uses, it asserts that the code agrees with itself.
  Write the number down.
- **Reaching past the public surface.** Export for *seams*, not to assert on private state. If a
  fact matters enough to test, it is observable.
- **Spying as a substitute for an assertion.** Verify an interaction only when the interaction *is*
  the requirement — "the save is written after every scoring", "the bot is never given the
  scenario". Say so in the test's name.

**Name the promise, not the function.** `fullHouse_withYachtAndJoker_scores25` survives a refactor;
`scoring test 3` does not even describe one.

### Expected values: where they may come from

- **Numbers derived by hand from `GAME-DESIGN.md`.** We own the rules, so the document is the
  authority — a score worked out on paper from §4–6 is a valid expectation. Cite the section.
- **Invariants:** bounds (Classic maximum 375 without bonuses, Color 495), totals equal to the sum
  of their parts, a legal-box set never empty while the card has an empty box, round trips
  (`restore(save(m))` equals `m`).
- **An independent oracle**, written separately from the code under test — a brute-force
  enumeration of all 6⁵ rolls for a probability, a naive simulation for an expected value.
- **Not allowed:** an expectation produced by running the code under test and pasting its output.
  The one exception is a **regression snapshot** — fixed positions with the decisions the bots made
  when calibrated — and it is labelled as such: it guards against *unintended change*, it never
  proves *correctness*.

### Test first, in execution

In phase 6, each sub-step starts from a test:

- write the failing test before changing the code;
- see it fail **for the reason you expect** — a compile error or a missing module proves nothing yet;
- make the smallest change that makes it pass.

If an honest test is impractical, do not write a bad one: record the gap in the step's `STATE.md`.

### Proving a gate: break the code and watch it fail

A gate that has never failed is a gate nobody has checked. Before a step closes, break the code the
gate protects — score a Full House for 26, let the bot see one die of the scenario, skip the Joker
check — and confirm that **exactly the intended tests go red**, then restore. A break that reddens
nothing means the gate is decorative; a break that reddens the whole suite means it is not
localised enough to say what it proves.

**Never restore by `git checkout <file>` while the step is uncommitted.** That discards the step's
own uncommitted work along with the deliberate break. Either copy the file aside first, restore
from the copy and check it with `md5sum`, or run the break-the-code checks after the step is
committed. **Copy aside the file you are about to break, and restore that same file** — the trap is
a break in a different file from the one being restored.

### Measuring it

- **After each sub-step — coverage** (Vitest, v8) on the files the sub-step changed. A function the
  sub-step added that shows 0% has no test at its own level: write it while the sub-step is open,
  or record the gap in `STATE.md`.
- **Periodically — mutation testing** (StrykerJS), not at every step (D-018): before a milestone,
  or after a few steps that change logic. It runs without the tests that play whole matches in
  volume — bots playing matches, random play — which live in `*.matches.test.ts` (D-013): a mutant
  must be caught by a test that says where, not timed out by one that plays for seconds. A
  surviving mutant is a break the tests did not notice: kill it with a test, or record in
  `STATE.md` why it stays. **One full run, the survivors worked through in one pass**; after fixes,
  re-run only the files touched (`npx stryker run --mutate <file>`), not the whole set again.
- The numbers go into the step's `STATE.md`; `SUMMARY.md` confirms the final run was made.

Neither number is a gate yet: a gap or a surviving mutant is a finding to explain, not a failure
that stops the step from closing. Once a few steps have recorded numbers, they decide whether either
becomes one.

### Mechanics

- Layers 1–3 run under Vitest, in two projects: **`unit`** (layer 1, in Node with no DOM) and
  **`integration`** (layers 2 and 3, in jsdom). Their tests live in each workspace's `test/unit/`
  and `test/integration/`, mirroring `src/`, which holds only what ships (D-009). Layer 4 has its
  own commands: the simulator's gate, and the end-to-end suite — Playwright, in the `e2e`
  workspace.
- The fast layers run alone during development; layer 4 runs before a step closes.

---

## 5. Test doubles

Vitest's own `vi.fn()` / `vi.spyOn()` are the mocking tools; no other library is needed.

### What to fake

| Fake it | Do not fake it |
|---|---|
| Boundaries we own: storage, the seed source, the clock, the worker channel | Entities — construct the real scorecard and the real PRNG with a fixed seed; they are pure and cheap |
| Types we own that wrap something we don't (IndexedDB, `crypto`, `Worker`) | The rules or the bot's evaluation — faking those fakes the thing under test |
| Failure behaviour: storage that throws or is full, a worker that never answers | |

### Fake vs mock

Prefer a **hand-written in-memory fake** when the test needs *data* — an in-memory storage over a
`Map` is clearer than a mock with ten stubbed calls, and it does not break when an unrelated call is
added.

**A hand-written fake needs a contract test.** A fake is a second implementation written from
memory, and nothing makes it agree with the real one. Write the promises **once**, as a shared test
suite, and run **both** the fake and the real implementation through it (the real IndexedDB storage
under `fake-indexeddb` in Node, and in a browser at layer 4).

Reach for a **mock** when the test needs *behaviour that is hard to produce for real*: a quota error
mid-save, a worker that answers twice, a sequence of calls that must happen in order. That is
layer 3.

- Assert **outcomes**, not call counts. A spy's call check is for interactions that *are* the
  requirement.
- No mock appears in a layer 4 test.

---

## 6. When execution contradicts the plan

It will. The rule is that the documents stay true, not that the plan was right.

1. Update `DESIGN.md` / `PLAN.md` **in place** — they describe what we are doing, not what we once
   intended.
2. Note the change and its reason in the step's `STATE.md` while it is live.
3. List it under **Deviations** in `SUMMARY.md` when the step closes.
4. If it is a project-level decision, add it to `DECISIONS.md` so the next session does not
   relitigate it. If it changes the game, it changes `GAME-DESIGN.md`.

A deviation that is written down is a finding. A deviation that is not is a trap for whoever reads
the code next.

**Fix the cause, not the symptom.** Reproduce the failure with a test, then fix what produced it.

**Attack the premise.** When two fixes that rest on the same assumption fail the same gate, stop.
Write the assumption down in one sentence, test it directly, and find where the design holds it.
Do not try a third fix until that is done.

---

## 7. Traceability

- One step → one folder → one commit, or a short series of commits all naming that step.
- Each commit message says why, what changed, and how it was proved.
- The root `STATE.md` names the active step folder; the active step's `STATE.md` names the current
  sub-step.
- `claude/dev/README.md` is the index: one line per step, newest last, with its status.
- Closing a step updates the capability's status in `BUILD-PLAN.md` §4 — that table, not this
  folder, is the project's answer to "what is done".
- Nothing that matters is recorded only in a chat transcript.
