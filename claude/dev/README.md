# Development steps

One folder per step, in order. The method is [`../DEV_APPROACH.md`](../DEV_APPROACH.md); this file is
just the index.

Start a step by copying the template:

```bash
cp -r claude/dev/_template claude/dev/001-step-name
```

**Every folder has its own number, and numbers are never reused.** An abandoned step keeps its folder
and gets a `SUMMARY.md` explaining why — that is a record, not clutter. A folder that opens no
capability (an audit, a spike) still takes the next number.

| Step | Capability | Status | What it did |
|---|---|---|---|
| [001-skeleton](001-skeleton/) | `APP-SHELL` (build and tests) | done | Empty app with build, local run, unit / integration / e2e test projects |
| [002-rules](002-rules/) | `RULES` + the turn of `MATCH` | done | Generator, dice, rolls, scoring, card and totals — engine only, no UI |
| [003-match](003-match/) | `MATCH` | done | Seats, turn order, modes and their dice, standings — engine only |
| [004-bot-core](004-bot-core/) | `BOT-CORE` (part) | done | The bot decides and plays: box value, hold evaluation, horizon, profiles — Classic; Color at horizon 0 |
| [005-bot-color](005-bot-color/) | `BOT-CORE` (part) | done | Color at horizons 1 and 2: one exact search for both modes over the dice space (D-012) |
| [006-sim](006-sim/) | `SIM` (part) | done | The simulator: the Magister's tables by precision (D-014), reports, §12 |
| [007-bot-table](007-bot-table/) | `BOT-CORE` (part) | done | The standings: opponents in view, projection, dynamic risk within `riskMax`, closing out; duels in the simulator (D-016) |
| [008-bot-character](008-bot-character/) | `BOT-CHARACTER` | done | Randomness layers 1–3, mood, quirks, explanations; the cross-engine replay (D-019) |
| [009-calibration](009-calibration/) | `SIM` (calibration) | done | The seven profiles in three tiers per mode (D-020), judged by `sim check` |
| [010-match-screen](010-match-screen/) | `APP-MATCH` (part) | done | The match screen for one person alone: both rule sets, both layouts, the keyboard, the end with the whole card (D-022–D-025) |
| [011-bot-worker](011-bot-worker/) | `APP-MATCH` (part) | done | The bot's turn as question and answer, the wire, the bot deciding in a Web Worker with the page as fallback; R2 measured and closed (D-027–D-031) |
| [012-battle-screen](012-battle-screen/) | `APP-MATCH` (part) | done | Battle against one bot on the match screen: two seats, the opponent's panel and portrait, the bot's turn shown a beat at a time in the app's worker (D-028), the Battle end; D-032–D-036 |
| [013-bot-risk](013-bot-risk/) | `BOT-CORE`, `SIM` | done | No dominated option chosen — by `μ + λσ` or by layer 1 (D-036–D-038); `sim dominance`; Mrs. Pemberton's and Lenny's T recalibrated |
| [014-fluid-layout](014-fluid-layout/) | `APP-MATCH` (part) | done | The full screen scales from 1440 down to 960 px; below it, the phone layout in a centred column (D-039) |
| [015-menus](015-menus/) | `APP-MATCH` (part) | done | The main menu, the new game (P-4), the opponent's choice, leaving a match with a question; a session per match (D-040, D-041) |
| [016-modes](016-modes/) | `APP-MATCH` (part) | done | Duplicate against a bot and two people face to face on one device, chosen in the menus; who moves first drawn (D-042); the review's #2, #3, #9 (`CODEX-REVIEW.md` here) |
| [017-sim-guards](017-sim-guards/) | `SIM` | done | The code review's simulator findings: no run from nothing, one observation not precise, workers positive, the tables written atomically, Yachts by the rules, narrow runners, observations only for the tables (D-043) |
| [018-bot-decide](018-bot-decide/) | `BOT-CORE` | done | `Bot.#decide` split into its steps, the forced-or-drawn choice in one place; a snapshot of every decision with every layer on unchanged (D-043) |
| [019-match-turn](019-match-turn/) | `APP-MATCH` (part) | done | The engine returns a turn's result; the bot's turn its own controller; the heading the shown turn's round; Enter on a keyboard-focused control its own (D-044); the wire checks every alternative and bounds a card (D-043) |
| [020-app-lineup](020-app-lineup/) | `APP-MATCH` (part) | done | The line-up in its three shapes by type, the menus' conversion the only way to make one; the end from the standings; a name with markup shown as text (D-043) |
| [021-pwa](021-pwa/) | `APP-SHELL` | done | Installable and offline: manifest and icons from the logo, the service worker precaching the whole app, Install in the main menu or the iPhone's steps, a new version offered on the menu only (D-045) |
| [022-save](022-save/) | `SAVE` (part) | done | A match kept on the device after every action and played again from its seed; Continue game; leaving asks nothing, a new game asks first (D-047) |
| [023-high-scores](023-high-scores/) | `SAVE` | done | The high scores: six rows, a best Grand total each, the new best marked at the end, cleared after a question (D-048) |
| [033-sonar](033-sonar/) | — (an audit) | done | The code through SonarQube on our own server (D-063): 109 findings, 29 fixed without a change of behaviour, S7767 excluded for the generator, 69 kept with reasons; bugs 0, ratings A |
| [032-name-fit](032-name-fit/) | `APP-MATCH` (part) | done | Every opponent's name whole beside a three-digit total: a phone's panels in two lines, the card's head names a bot without its portrait; the README's screenshots (D-062) |
| [031-menu-credits](031-menu-credits/) | `APP-SHELL` | done | Two cards under the main menu's items: open source on GitHub, supported by Robust Agile, each a link to a new tab; the README too (D-061) |
| [030-roll-animation](030-roll-animation/) | `POLISH` | done | The dice tumble in place and land one after another, a bot's too; the result waits for them; reduced motion waits for nothing (D-059) |
| [029-mutation](029-mutation/) | — (an audit) | done | The periodic mutation run (D-018), the app taken in (D-054); 409 open mutants in scope, each killed by a test or recorded equivalent or cosmetic; tests only |
| [028-free-joker](028-free-joker/) | `RULES`, `BOT-CORE` | done | The Joker free: a second Yacht in any empty box, at full value; the bots play it, not recalibrated (D-053) |
| [027-rules](027-rules/) | `APP-SHELL` | done | The Rules screen: Classic \| Color, every box with an example on dice scored by the engine, the bonuses, the free Joker, the ways to play (D-052) |
| [026-settings](026-settings/) | `APP-SHELL` | done | Settings: the bot's pace, the hints, the key line, your data cleared after a question, About (D-051) |
| [025-opponents](025-opponents/) | `APP-MATCH` (part) | done | The Opponents screen: the seven one at a time, how each plays, your record against each, Battle and Duplicate from the card (D-050) |
| [024-match-feedback](024-match-feedback/) | `APP-MATCH` (part) | done | From the user's play: one button for Roll and Score on full screen, a bot's first roll held two beats, a low window scrolls with the card beside it, the tiers a line each (D-049) |
