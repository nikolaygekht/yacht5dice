# Yacht Dice Game

A dice game in the Yacht family: five dice, up to three rolls a turn, a scorecard of combinations
to fill. Play it alone for a high score, against a friend on the same device, or against one of
seven computer opponents, each with a character of their own.

**Play:** https://robustagile.com/yacht/ — in the browser, on a phone or a computer. Install it
from the menu and it opens like an app and plays offline.

Open source under the GPL ([License](#license)), supported by [Robust Agile](https://robustagile.com/).

<p align="center">
  <img src="docs/images/match-desktop.png" width="70%" alt="A Battle in the Color rules against the Magister on a computer screen: five colored dice, the players' scores, the scorecard with the boxes you can score highlighted">
  <img src="docs/images/match-phone.png" width="20%" alt="The same match on a phone held upright: the dice, the scores and the boxes you can score">
</p>
<p align="center"><em>Turn 8 of 17 in Color: four green dice, a Green Flush in the making — and the Magister already far ahead.</em></p>

<p align="center">
  <a href="https://www.youtube.com/shorts/Q_4lm21qbN8"><img src="docs/images/promo.jpg" width="240" alt="The promo's cover: Can you beat the Magister? The Magister's portrait with three dice, the six other opponents below"></a><br>
  <a href="https://www.youtube.com/shorts/Q_4lm21qbN8">▶ Watch the 23-second promo on YouTube</a>
</p>

## What is in it

- **Two rule sets.** *Classic* — the familiar 13-box card. *Color* — every die also has a color, and
  four more boxes reward a hand of one color or a full house by color: 17 boxes.
- **Three ways to play.**
  - *Free game* — solo for a high score, or two people face to face on one device.
  - *Battle* — you against one opponent, each rolling their own dice.
  - *Duplicate* — you and your opponent get exactly the same rolls, so the better player wins, not
    the luckier one.
- **Seven opponents.** From Timmy, a schoolkid who keeps whatever looks pretty, to the Magister, who
  weighs every roll to the end of the match. Each plays in a style you can recognise, and their
  strength is measured by simulating many thousands of matches, not guessed.
- **High scores** for every mode and rule set, and **your record against each opponent** — kept on
  your device, nowhere else.
- **Phone and full screen.** A layout for a phone held upright and one for a computer screen, with
  full keyboard control.
- **No account, no server, no ads.** Everything runs in your browser.

## Documentation

- [How to play](docs/rules.md) — a turn, the scorecards, the bonuses, the Joker.
- [Ways to play](docs/modes.md) — Free game, Battle, Duplicate, high scores, your record.
- [The opponents](docs/opponents.md) — the seven characters and how each of them plays.
- [Using the app](docs/playing.md) — installing, playing offline, the keyboard, the settings, your
  data.

## Building from source

The game is a static web site: TypeScript and Svelte, built with Vite, shipped as a progressive web
app. You need Node.js 22 or later.

```sh
npm ci
npx playwright install chromium webkit   # browsers for the end-to-end tests
npm run dev                              # a development server with hot reload
npm run build                            # the static site, in app/dist/
npm run verify                           # type checks, lint and every test
```

The repository is split into workspaces:

| Folder | What it holds |
|---|---|
| `engine/` | The rules, the scoring and the opponents' logic — plain TypeScript with no browser or Node API, so the same code runs in the page, in a Web Worker and in the simulator. |
| `app/` | The interface (Svelte) and the installable, offline shell. The opponent thinks in a Web Worker. |
| `sim/` | A command-line simulator that plays the opponents against each other to measure and calibrate them. |
| `e2e/` | End-to-end tests (Playwright, in Chromium and WebKit, at phone and full-screen sizes). |

Every match is played from a seed with the game's own random number generator, so the same seed and
the same moves give the same opponent's decisions in every browser.

## How it was made

The game was designed and built step by step, each step designed, planned and tested before it
closed. The whole record is published with the code, as a worked example of that process:

- [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md) — the game's specification: the rules, the
  opponents' model, the seven profiles, how they were calibrated.
- [`claude/UI.md`](claude/UI.md) — the interface and its sketches.
- [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md) — what was built, in what order, on what
  architecture.
- [`claude/DECISIONS.md`](claude/DECISIONS.md) — every decision, with the alternatives rejected and
  why.
- [`claude/DEV_APPROACH.md`](claude/DEV_APPROACH.md) — how a step is run.
- [`claude/dev/`](claude/dev/README.md) — each step's design, plan, progress and summary, from the
  skeleton on.
- [`CLAUDE.md`](CLAUDE.md) and [`STATE.md`](STATE.md) — the working rules and where the work stands.

## License

Copyright (C) 2026 Nikolay Gekht.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU
General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without
even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU
General Public License for more details. You should have received a copy of the GNU General Public
License along with this program — see [`LICENSE`](LICENSE). If not, see
<https://www.gnu.org/licenses/>.

The fonts Inter and Unbounded, served with the game, are under the SIL Open Font License 1.1.
