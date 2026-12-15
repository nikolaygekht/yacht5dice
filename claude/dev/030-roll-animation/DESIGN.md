# 030-roll-animation — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code. The
sketch was reviewed on 2026-12-14 (`UI.md` §2.5, §4; D-059).

## Goal

A roll is seen: the dice that are rolled tumble in place and land one after another, a person's
rolls and a bot's alike, and the result shows only when the last die lands. Verified in jsdom (the
states a roll passes through, the result withheld, input dropped meanwhile) and in Chromium and
WebKit (a real roll moves and lands; with reduced motion nothing waits).

**Capability:** `POLISH` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `UI.md` §2.5, §4; D-028,
D-049, D-059

## Not in this step

Sound; the characters' lines (D-035); a setting to turn the motion off (the system's reduced-motion
preference is the switch); a tap on the tray to land the dice (rejected, D-059).

## The behaviour

- The rolled dice tumble, landing at 0.45 s, 60 ms apart (≈ 0.7 s for five); held dice stay still.
  `translate`, `rotate`, `scale` only; the hop scales with `--die-size`. The faces flick about nine
  times a second — cosmetic faces, drawn in the page, never from the match's streams.
- **The result is the engine's at once**; only its showing waits. While dice are in the air
  ("landing"): every input but Escape and Menu is dropped — taps, Roll, Score…, the keyboard's
  Enter, Space and arrows; the view shown is masked: no roll possible, no die holdable, every open
  box closed (no "+N"), no best boxes and no "Nothing fits" (the block hidden), the tray's hint
  empty; the button says "Rolling…"; a rolling die's accessible name says so.
- **A roll is an id** — the count of roll acts the session has recorded. The motion starts only when
  it grows: a die rerolled to the same face still tumbles; a match continued mid-turn, or a pane
  mounted again, does not.
- **A bot's roll** tumbles the same way; the beat after it waits for its dice to land (`Pace.wait`
  takes the landing time; see the open question). Skip lands them at once.
- **Reduced motion**: no hop, wobble or flicker, nothing withheld; the new faces at once (D-060 —
  the 0.18 s fade of D-059 dropped).
- Timers are the truth, not `animationend` (it never fires without an animation); each is cleared on
  a new roll, at the end of a bot's turn and when the screen goes (Menu mid-tumble).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/match/rollMotion.ts` (new) | Entity | The roll's timings: which dice move, when each lands, the whole landing — for full or reduced motion | pure; every number once |
| `app/src/match/landing.ts` (new) | Entity | The view while dice are in the air: masked (no roll, no hold, boxes closed, no best) | pure |
| `app/src/match/motionPreference.ts` (new) | Boundary | Whether the system asks for reduced motion | `matchMedia`; none (jsdom, Node) → reduced |
| `app/src/match/Die.svelte` | Boundary | A die in the air: tumbles with its landing time, its face flicking; or fades | CSS custom properties from `rollMotion` |
| `app/src/match/DiceTray.svelte`, `BotTurn.svelte` | Boundary | Pass each die its motion for the roll id | |
| `app/src/match/MatchScreen.svelte` | Boundary | Owns the landing flag: starts it on a new roll id, ends it by timer; renders the masked view | |
| `app/src/App.svelte` | Boundary | Drops input but Escape and Menu while landing | where the keyboard meets `act` |
| `app/src/match/Pace.ts` | Boundary | `wait(atLeast?)`: the beat, no shorter than `atLeast` | `timerPace` applies it |
| `app/src/match/BotTurnPlayer.ts` | Controller | The beat after a roll waits for its landing | |
| `app/src/strings/en.ts` | — | "Rolling…", a rolling die's name | |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| time | the timers the landing waits on | Vitest fake timers | the states a roll passes through |
| motion preference | `motionPreference` | reduced by default where there is no `matchMedia`; a stub for full motion | the masked view, the fade path |
| the flicker's faces | a face source | a fixed sequence | that the match is not touched |
| the bot's beat | `Pace.wait(atLeast)` | `ManualPace` records `atLeast`; `instantPace` ignores it | the beat after a roll asks for the landing |

## Decisions

- D-059 (the user's, from the sketch; mine, told the user: the result waits, reduced motion waits
  for nothing).
- **e2e runs with reduced motion** except one motion spec, which asserts on a state attribute
  (`data-landing`), not on sleeps.

## Open questions

- **The bot's beat after a roll**: the landing *or* the pace, whichever is longer (Fast's 350 ms is
  shorter than a tumble; Normal's 700 leaves about 10 ms after the last die), or the pace counted
  *from* the landing. Both shown on the review build; Settings' "a step every N s" must stay true.
