# 030-roll-animation — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | `rollMotion`: which dice move (first roll all, held ones not), landing times, the whole landing, reduced motion's; `landing`: the masked view; `Pace.wait(atLeast)` | the timings and the mask as the documents state them |
| 2 Component | jsdom, fake timers, full motion stubbed: a roll sets `data-landing`, drops taps and keys but Escape, hides "+N" and the best boxes, then lands; a rerolled die tumbles though its face is the same; a match continued mid-turn does not tumble; reduced motion withholds nothing; the bot's beat after a roll asks `Pace` for its landing | the wiring of the flag, the id and the input gate |
| 3 Fault injection | Menu mid-tumble: no timer left behind, nothing thrown; Skip mid-tumble lands the bot's dice | the clean-up paths |
| 4 Acceptance | Playwright, Chromium and WebKit, both sizes: every spec under reduced motion as today; one motion spec — Roll → `data-landing` and "Rolling…", Enter and Space ignored, a held die not moving, then landed with "+N"; a second roll moves; the bot's move not shown before its dice land; no scrollbar flash at 960×655 | real CSS animation, real timers, real browsers |

**Expected values.** The timings from `UI.md` §4 / D-059 (0.45 s, 60 ms apart, 0.18 s fade); what
is masked from `DESIGN.md`'s behaviour list; never the module's own output.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | `rollMotion.ts`, `landing.ts`, `motionPreference.ts`; strings | unit tests |
| 2 | `Pace.wait(atLeast)`; `BotTurnPlayer` asks for the landing after each roll | unit + integration (`ManualPace`) |
| 3 | `Die.svelte` tumble / flicker / fade from custom properties; `DiceTray`, `BotTurn` pass the motion | svelte-check; component tests |
| 4 | `MatchScreen` owns the landing (roll id, timers, masked view); `App` drops input while landing | integration (jsdom) |
| 5 | Playwright under reduced motion; the motion spec | `npm run test:e2e` |
| 6 | Review build on https://home.gekht.us/e/yacht/ for the user's hands (the open question shown both ways); then close | `npm run verify`; the user's word |

## Gate

`npm run verify` green, and the user's review by hand (D-046's site; the public one only at their
word).

## Risks

- **Withholding leaks**: a path that shows the result early (the card's "+N" on full screen, the
  phone's best boxes, a keyboard Enter). The component tests list them; the e2e spec checks one.
- **A stuck flag**: a landing never ended (a timer cleared but the flag not). Every timer path ends
  the flag; tests cover Menu and a new roll mid-air.
- **e2e slowed or flaky**: reduced motion everywhere but one spec, asserting on attributes.
