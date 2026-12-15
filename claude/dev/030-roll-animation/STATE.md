# 030-roll-animation — state

## Steps

- [x] 1 — `rollMotion.ts` (the timings, which dice move), `landing.ts` (`withheld`),
  `motionPreference.ts`; strings "Rolling…", "Die rolling" — unit tests
- [x] 2 — `Pace.wait(atLeast)`, `timerPace(beat, moving)`; `BotTurnPlayer` asks the beat after each
  roll for its landing (690 ms after the first roll, the rolled dice's after a hold)
- [x] 3 — `Die.svelte`: the tumble (two keyframes, `--lands`, the hop from `--die-size`), the
  flicker every 110 ms, the fade under reduced motion; `DiceTray`, `BotTurn` pass each die's motion
- [x] 4 — `App.svelte` owns the landing; `MatchScreen` shows `withheld(view)` while it lasts —
  `RollMotion.test.ts` (jsdom, fake timers, `matchMedia` stubbed)
- [x] 5 — Playwright under reduced motion; `roll.spec.ts` with motion on (16 of 16)
- [x] 5b — the e2e suite under load: WebKit's long pointer matches timed out, one a run. Two causes,
  two fixes: the motion spec runs after the rest in projects of its own (`-motion`); the fade under
  reduced motion dropped (D-060) — three runs, 144 of 144
- [x] 6 — `npm run verify` green (unit 792, integration 327, e2e 144); the review build on
  https://home.gekht.us/e/yacht/ (2026-12-14); the user played it: "looks fine"; closed

## Deviations from the design

- **The landing is `App.svelte`'s, not `MatchScreen`'s**: the keyboard meets `act` in `App`, and a
  roll's command passes there — the landing starts in the same call as the roll, so the result never
  shows for a frame. `MatchScreen` takes `roll` and `landing` and shows `withheld(view)`.
- **A roll's id**: the person's — a counter in `App`, one a roll command; the bot's — its count of
  rolls growing in `BotTurn`, from what it was when the tray was shown (a turn shown again mid-way
  does not tumble). Not the session's roll acts: the view does not carry them, and these suffice.
- **The fade under reduced motion dropped** (D-060): it slowed WebKit's suite past its timeouts.
- **The motion spec in its own projects**, run after the rest (`playwright.config.ts`).
- **Under reduced motion a die is never "in the air"**: its name is its face at once (the first
  test run showed "Die rolling" for an instant).
- **The bot's beat after a roll**: whichever is longer, the landing or the pace — `timerPace` takes
  `max(beat, landing)`. The other way (the pace counted from the landing) was offered; the user
  played the review build and kept it as built.
