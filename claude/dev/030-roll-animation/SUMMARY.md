# 030-roll-animation — summary

**Outcome:** completed  ·  **Gate:** `npm run verify` (unit 792, integration 327, e2e 144)
·  **Commits:** this step's
**Capability advanced:** `POLISH` — the roll animation; sound, the characters' lines and the Russian
localization not now.

## What shipped

A roll is seen (D-059): the rolled dice tumble in place and land one after another — at 0.45 s,
60 ms apart, ≈ 0.7 s for five — a person's rolls and a bot's alike; held dice stay still.

- **`rollMotion.ts`** — which dice move and when each lands; `landing.ts` — `withheld(view)`, the view
  with the result held back (no Roll, no holds, no box, no hints); `motionPreference.ts` — the
  system's reduced-motion preference, reduced where it cannot be read.
- **`Die.svelte`** — the tumble in CSS (`translate`, `rotate`, `scale`, the hop from `--die-size`,
  two keyframe names so each roll restarts it), the faces flicking every 110 ms, cosmetic and drawn
  in the page; its name "Die rolling" while in the air.
- **`App.svelte`** owns a person's landing: it starts in the same call as the roll command, the
  match screen shows `withheld(view)` and "Rolling…" until the last die lands, and every input but
  Escape is dropped meanwhile.
- **The bot's turn** — `BotTurn` tumbles its dice as its rolls grow; `BotTurnPlayer` asks the pace for
  at least the landing after each roll (`Pace.wait(atLeast)`), so the bot never acts on dice still
  in the air. Skip still ends the turn at once.
- **Reduced motion** — nothing animates and nothing waits; the faces show at once (D-060: the fade
  D-059 had dropped).
- **Tests** — unit (the timings, `withheld`, the pace's `atLeast`), integration in jsdom with fake
  timers and `matchMedia` stubbed (`RollMotion.test.ts`, the bot's beats), and Playwright:
  `roll.spec.ts` with motion on — a roll tumbles and lands with keys ignored, held dice stay still,
  the bot's dice tumble, the 960×655 window keeps its size.

## Deviations from the design

- **The landing is `App.svelte`'s, not `MatchScreen`'s** — the keyboard meets `act` there, and so
  the result never shows for a frame.
- **A roll's id** — a person's: a counter in `App`; the bot's: its rolls counted in `BotTurn` from
  when the tray was shown, so a turn shown again mid-way does not tumble.
- **No fade under reduced motion** (D-060): it slowed WebKit's suite past its timeouts under load.
- **The motion spec in projects of its own** (`*-motion`), run after the rest: real animation in
  WebKit slowed the specs beside it.
- **The bot's beat after a roll** is the longer of the landing and the pace. The user played the
  review build and kept it as built.

## What this step proved

- The result never shows before the dice land, by pointer or by keyboard, in both layouts, in
  Chromium and WebKit; under reduced motion nothing waits.
- The bot's decisions are unchanged — only its beats wait for the dice.

## Deferred

- Sound, the characters' lines (D-035), the Russian localization (D-032) — the rest of `POLISH`.

## For the next step

The e2e suite runs under reduced motion (`playwright.config.ts`); a spec that needs motion takes
`test.use({ reducedMotion: 'no-preference' })` and belongs in the `*-motion` projects.
