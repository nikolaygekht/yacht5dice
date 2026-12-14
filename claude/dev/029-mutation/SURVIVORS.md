# 029-mutation — the run's open mutants, in scope

The full run of 2026-12-14 (StrykerJS, 16 cores, 21 min 28 s; the machine shared with a build, two deploys
and a Playwright check): **90.99%** in all, 3,745 killed, 141 timed out, 360 survived, 25 without
coverage, 66 errors. In scope: the files changed since the last run (009, `65a491d`) and the app's ten (D-054).
Generated from the run's HTML report; line numbers as of `caa7938`.

| File | Open |
|---|---|
| `engine/src/bot/wire.ts` | 126 |
| `sim/src/playDominance.ts` | 60 |
| `engine/src/bot/dominance.ts` | 43 |
| `sim/src/runDominance.ts` | 22 |
| `app/src/menu/rulesText.ts` | 15 |
| `app/src/match/matchView.ts` | 14 |
| `sim/src/dominance.ts` | 14 |
| `app/src/match/MatchSession.ts` | 13 |
| `app/src/save/scoreKeeper.ts` | 12 |
| `engine/src/bot/Bot.ts` | 11 |
| `app/src/match/BotTurnPlayer.ts` | 10 |
| `sim/src/runCheck.ts` | 7 |
| `engine/src/bot/Answerer.ts` | 6 |
| `sim/src/args.ts` | 6 |
| `app/src/navigation.ts` | 6 |
| `sim/src/stats.ts` | 6 |
| `app/src/settings/settings.ts` | 5 |
| `engine/src/random/rng.ts` | 5 |
| `engine/src/bot/BotTurnController.ts` | 4 |
| `engine/src/match/order.ts` | 4 |
| `engine/src/bot/expectation.ts` | 3 |
| `engine/src/match/TurnController.ts` | 3 |
| `sim/src/replaceFile.ts` | 3 |
| `app/src/bot/WorkerDecider.ts` | 2 |
| `sim/src/runner.ts` | 2 |
| `engine/src/bot/scoreNow.ts` | 2 |
| `app/src/save/highScores.ts` | 1 |
| `app/src/save/results.ts` | 1 |
| `sim/src/runDuels.ts` | 1 |
| `sim/src/runReport.ts` | 1 |
| `sim/src/runTables.ts` | 1 |

## `engine/src/bot/wire.ts`

- 60 · Survived · StringLiteral — `this.name = 'WireError';` → `""`
- 64 · RuntimeError · ObjectLiteral — `const RULES: Readonly<Record<RulesMode, RulesConfig>> = { classic: classicRules, color: colorRules };` → `{}`
- 70 · RuntimeError · BlockStatement — `export function encodeRequest(question: BotQuestion, profileId: string, moodSeed: number): BotRequest {` → `{}`
- 72 · RuntimeError · ObjectLiteral — `return {` → `{}`
- 76 · RuntimeError · ObjectLiteral — `seeds: { choice: seeds.choice, quirk: seeds.quirk },` → `{}`
- 77 · RuntimeError · ObjectLiteral — `view: {` → `{}`
- 78 · RuntimeError · ArrowFunction — `dice: view.dice.map(({ face, color }) => ({ face, color })),` → `() => undefined`
- 78 · RuntimeError · ObjectLiteral — `dice: view.dice.map(({ face, color }) => ({ face, color })),` → `{}`
- 87 · RuntimeError · BlockStatement — `function encodeCard(card: CardView): CardData {` → `{}`
- 88 · RuntimeError · ArrayDeclaration — `const scores: [BoxId, number][] = [];` → `["Stryker was here"]`
- 89 · RuntimeError · BlockStatement — `for (const box of card.rules.boxes) {` → `{}`
- 91 · RuntimeError · ConditionalExpression — `if (score !== null) scores.push([box, score]);` → `true`
- 91 · RuntimeError · ConditionalExpression — `if (score !== null) scores.push([box, score]);` → `false`
- 91 · RuntimeError · EqualityOperator — `if (score !== null) scores.push([box, score]);` → `score === null`
- 91 · RuntimeError · ArrayDeclaration — `if (score !== null) scores.push([box, score]);` → `[]`
- 93 · RuntimeError · ObjectLiteral — `return { scores, yachtBonuses: card.yachtBonuses, colorYachtBonuses: card.colorYachtBonuses };` → `{}`
- 96 · RuntimeError · BlockStatement — `export function decodeRequest(data: unknown): DecodedRequest {` → `{}`
- 97 · Survived · StringLiteral — `const r = record(data, 'a request');` → `""`
- 98 · Survived · StringLiteral — `const rules = RULES[oneOf(r.rules, ['classic', 'color'] as const, 'the rules')];` → `""`
- 99 · RuntimeError · ArrowFunction — `const profile = roster.find((p) => p.id === r.profile);` → `() => undefined`
- 99 · RuntimeError · ConditionalExpression — `const profile = roster.find((p) => p.id === r.profile);` → `false`
- 100 · Survived · StringLiteral — `if (!profile) throw new WireError('no profile "${String(r.profile)}"');` → `''`
- 100 · RuntimeError · BooleanLiteral — `if (!profile) throw new WireError('no profile "${String(r.profile)}"');` → `profile`
- 100 · RuntimeError · ConditionalExpression — `if (!profile) throw new WireError('no profile "${String(r.profile)}"');` → `true`
- 101 · Survived · StringLiteral — `const seeds = record(r.seeds, 'the seeds');` → `""`
- 102 · Survived · StringLiteral — `const v = record(r.view, 'the view');` → `""`
- 104 · Survived · StringLiteral — `const turnsLeft = integer(v.turnsLeft, 1, rules.boxes.length, 'the turns left');` → `""`
- 105 · Survived · StringLiteral — `if (turnsLeft !== rules.boxes.length - card.filled) throw new WireError('${turnsLeft} turns left with ${card.filled} boxes written');` → `''`
- 105 · RuntimeError · ConditionalExpression — `if (turnsLeft !== rules.boxes.length - card.filled) throw new WireError('${turnsLeft} turns left with ${card.filled} boxes written');` → `true`
- 105 · RuntimeError · EqualityOperator — `if (turnsLeft !== rules.boxes.length - card.filled) throw new WireError('${turnsLeft} turns left with ${card.filled} boxes written');` → `turnsLeft === rules.boxes.length - card.filled`
- 105 · RuntimeError · ArithmeticOperator — `if (turnsLeft !== rules.boxes.length - card.filled) throw new WireError('${turnsLeft} turns left with ${card.filled} boxes written');` → `rules.boxes.length + card.filled`
- 106 · RuntimeError · ObjectLiteral — `const view: BotView = {` → `{}`
- 112 · Survived · StringLiteral — `opponents: list(v.opponents, MAX_OPPONENTS, 'the opponents').map((c) => decodeCard(c, rules)),` → `""`
- 114 · RuntimeError · ObjectLiteral — `return {` → `{}`
- 118 · Survived · StringLiteral — `mood: createRng(word(r.moodSeed, 'the mood seed')),` → `""`
- 119 · RuntimeError · ObjectLiteral — `streams: streamsFrom({ choice: word(seeds.choice, 'the choice seed'), quirk: word(seeds.quirk, 'the quirk seed') }),` → `{}`
- 119 · Survived · StringLiteral — `streams: streamsFrom({ choice: word(seeds.choice, 'the choice seed'), quirk: word(seeds.quirk, 'the quirk seed') }),` → `""`
- 119 · Survived · StringLiteral — `streams: streamsFrom({ choice: word(seeds.choice, 'the choice seed'), quirk: word(seeds.quirk, 'the quirk seed') }),` → `""`
- 123 · RuntimeError · BlockStatement — `function decodeDice(data: unknown): Roll {` → `{}`
- 124 · Survived · StringLiteral — `if (!Array.isArray(data) || data.length !== 5) throw new WireError('five dice');` → `""`
- 124 · RuntimeError · ConditionalExpression — `if (!Array.isArray(data) || data.length !== 5) throw new WireError('five dice');` → `true`
- 124 · RuntimeError · BooleanLiteral — `if (!Array.isArray(data) || data.length !== 5) throw new WireError('five dice');` → `Array.isArray(data)`
- 124 · RuntimeError · EqualityOperator — `if (!Array.isArray(data) || data.length !== 5) throw new WireError('five dice');` → `data.length === 5`
- 131 · RuntimeError · BlockStatement — `function decodeCard(data: unknown, rules: RulesConfig): CardView {` → `{}`
- 132 · Survived · StringLiteral — `const c = record(data, 'a card');` → `""`
- 134 · NoCoverage · StringLiteral — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `""`
- 134 · RuntimeError · ConditionalExpression — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `true`
- 134 · RuntimeError · BooleanLiteral — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `Array.isArray(c.scores)`
- 134 · RuntimeError · EqualityOperator — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `c.scores.length <= rules.boxes.length`
- 134 · Survived · ConditionalExpression — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `false`
- 134 · Survived · LogicalOperator — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `!Array.isArray(c.scores) && c.scores.length > rules.boxes.length`
- 134 · Survived · ConditionalExpression — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `false`
- 134 · Survived · EqualityOperator — `if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');` → `c.scores.length >= rules.boxes.length`
- 137 · Survived · StringLiteral — `const yachts = integer(c.yachtBonuses, 0, written, 'the Yacht bonuses');` → `""`
- 138 · RuntimeError · ConditionalExpression — `const colorYachts = integer(c.colorYachtBonuses, 0, rules.colorYachtBonus === null ? 0 : written, 'the Color Yacht bonuses');` → `true`
- 138 · RuntimeError · EqualityOperator — `const colorYachts = integer(c.colorYachtBonuses, 0, rules.colorYachtBonus === null ? 0 : written, 'the Color Yacht bonuses');` → `rules.colorYachtBonus !== null`
- 138 · Survived · ConditionalExpression — `const colorYachts = integer(c.colorYachtBonuses, 0, rules.colorYachtBonus === null ? 0 : written, 'the Color Yacht bonuses');` → `false`
- 138 · Survived · StringLiteral — `const colorYachts = integer(c.colorYachtBonuses, 0, rules.colorYachtBonus === null ? 0 : written, 'the Color Yacht bonuses');` → `""`
- 139 · RuntimeError · BlockStatement — `try {` → `{}`
- 140 · RuntimeError · BlockStatement — `for (const entry of c.scores as unknown[]) {` → `{}`
- 141 · NoCoverage · StringLiteral — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `""`
- 141 · RuntimeError · ConditionalExpression — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `true`
- 141 · RuntimeError · BooleanLiteral — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `Array.isArray(entry)`
- 141 · RuntimeError · EqualityOperator — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `entry.length === 2`
- 141 · Survived · ConditionalExpression — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `false`
- 141 · Survived · LogicalOperator — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `!Array.isArray(entry) && entry.length !== 2`
- 141 · Survived · ConditionalExpression — `if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');` → `false`
- 143 · Survived · StringLiteral — `card.write(b, integer(entry[1], 0, maxScoreFor(b, rules), 'a score'));` → `""`
- 147 · Survived · BlockStatement — `} catch (e) {` → `{}`
- 148 · Survived · ConditionalExpression — `if (e instanceof RuleViolation) throw new WireError(e.message);` → `true`
- 158 · Survived · StringLiteral — `const d = record(data, 'a decision');` → `""`
- 162 · Survived · StringLiteral — `if (action.kind === 'score' && !legal.includes(action.box)) throw new WireError('"${action.box}" cannot be written now');` → `''`
- 163 · Survived · StringLiteral — `if (action.kind === 'hold' && view.rollsUsed === 3) throw new WireError('no roll left to hold for');` → `""`
- 163 · Survived · ConditionalExpression — `if (action.kind === 'hold' && view.rollsUsed === 3) throw new WireError('no roll left to hold for');` → `true`
- 167 · Survived · StringLiteral — `const reason = record(d.reason, 'the reason');` → `""`
- 168 · Survived · StringLiteral — `const randomness = record(d.randomness, 'the randomness');` → `""`
- 170 · Survived · StringLiteral — `const quirk = randomness.quirk === undefined ? undefined : oneOf(randomness.quirk, quirks, 'the quirk');` → `""`
- 171 · Survived · StringLiteral — `const regret = finite(randomness.regret, 'the regret');` → `""`
- 174 · Survived · StringLiteral — `value: finite(d.value, 'the value'),` → `""`
- 175 · Survived · StringLiteral — `alternatives: list(d.alternatives, MAX_ALTERNATIVES, 'the alternatives').map((a): Choice => {` → `""`
- 176 · Survived · StringLiteral — `const alt = record(a, 'an alternative');` → `""`
- 177 · Survived · StringLiteral — `return { action: allowed(alt.action), value: finite(alt.value, 'an alternative’s value') };` → `""`
- 180 · Survived · StringLiteral — `targetBoxes: list(reason.targetBoxes, rules.boxes.length, 'the target boxes').map((b) => box(b, rules)),` → `""`
- 181 · Survived · StringLiteral — `bonusEffect: finite(reason.bonusEffect, 'the bonus effect'),` → `""`
- 182 · Survived · StringLiteral — `tableEffect: finite(reason.tableEffect, 'the table effect'),` → `""`
- 184 · Survived · ConditionalExpression — `randomness: quirk === undefined ? { regret } : { regret, quirk: quirk as QuirkId },` → `false`
- 190 · Survived · StringLiteral — `const a = record(data, 'an action');` → `""`
- 191 · Survived · StringLiteral — `if (a.kind === 'hold') return { kind: 'hold', mask: integer(a.mask, 0, ALL_HELD - 1, 'a mask') };` → `""`
- 192 · Survived · ConditionalExpression — `if (a.kind === 'score') return { kind: 'score', box: box(a.box, rules) };` → `true`
- 193 · Survived · StringLiteral — `throw new WireError('no action "${String(a.kind)}"');` → `''`
- 197 · Survived · StringLiteral — `const m = record(data, 'the mood');` → `""`
- 199 · Survived · StringLiteral — `for (const [b, shift] of Object.entries(record(m.boxW, 'the mood’s box weights'))) boxW[box(b, rules)] = finite(shift, 'a box weight’s shift` → `""`
- 199 · Survived · StringLiteral — `for (const [b, shift] of Object.entries(record(m.boxW, 'the mood’s box weights'))) boxW[box(b, rules)] = finite(shift, 'a box weight’s shift` → `""`
- 200 · Survived · StringLiteral — `return { risk: finite(m.risk, 'the mood’s risk'), bonusW: finite(m.bonusW, 'the mood’s bonus weight'), boxW };` → `""`
- 200 · Survived · StringLiteral — `return { risk: finite(m.risk, 'the mood’s risk'), bonusW: finite(m.bonusW, 'the mood’s bonus weight'), boxW };` → `""`
- 203 · RuntimeError · BlockStatement — `function record(data: unknown, what: string): Record<string, unknown> {` → `{}`
- 204 · Survived · StringLiteral — `if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new WireError('${what} is not a record');` → `''`
- 204 · RuntimeError · ConditionalExpression — `if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new WireError('${what} is not a record');` → `true`
- 204 · RuntimeError · EqualityOperator — `if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new WireError('${what} is not a record');` → `typeof data === 'object'`
- 204 · RuntimeError · StringLiteral — `if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new WireError('${what} is not a record');` → `""`
- 204 · RuntimeError · EqualityOperator — `if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new WireError('${what} is not a record');` → `data !== null`
- 208 · RuntimeError · BlockStatement — `function list(data: unknown, max: number, what: string): unknown[] {` → `{}`
- 209 · Survived · StringLiteral — `if (!Array.isArray(data) || data.length > max) throw new WireError('${what}: a list of at most ${max}');` → `''`
- 209 · RuntimeError · ConditionalExpression — `if (!Array.isArray(data) || data.length > max) throw new WireError('${what}: a list of at most ${max}');` → `true`
- 209 · RuntimeError · BooleanLiteral — `if (!Array.isArray(data) || data.length > max) throw new WireError('${what}: a list of at most ${max}');` → `Array.isArray(data)`
- 209 · RuntimeError · EqualityOperator — `if (!Array.isArray(data) || data.length > max) throw new WireError('${what}: a list of at most ${max}');` → `data.length <= max`
- 213 · RuntimeError · BlockStatement — `function integer(data: unknown, min: number, max: number, what: string): number {` → `{}`
- 214 · Survived · StringLiteral — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `''`
- 214 · RuntimeError · ConditionalExpression — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `true`
- 214 · RuntimeError · EqualityOperator — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `typeof data === 'number'`
- 214 · RuntimeError · StringLiteral — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `""`
- 214 · RuntimeError · BooleanLiteral — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `Number.isInteger(data)`
- 214 · RuntimeError · EqualityOperator — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `data <= min`
- 214 · RuntimeError · EqualityOperator — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `data >= min`
- 214 · RuntimeError · EqualityOperator — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `data >= max`
- 214 · RuntimeError · EqualityOperator — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `data <= max`
- 214 · Survived · ConditionalExpression — `if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError('${what}: ${String(data)}');` → `false`
- 219 · RuntimeError · BlockStatement — `function word(data: unknown, what: string): number {` → `{}`
- 224 · Survived · StringLiteral — `if (typeof data !== 'number' || !Number.isFinite(data)) throw new WireError('${what}: ${String(data)}');` → `''`
- 224 · Survived · ConditionalExpression — `if (typeof data !== 'number' || !Number.isFinite(data)) throw new WireError('${what}: ${String(data)}');` → `false`
- 228 · RuntimeError · BlockStatement — `function oneOf<T extends string>(data: unknown, values: readonly T[], what: string): T {` → `{}`
- 229 · Survived · StringLiteral — `if (!values.includes(data as T)) throw new WireError('${what}: ${String(data)}');` → `''`
- 229 · RuntimeError · BooleanLiteral — `if (!values.includes(data as T)) throw new WireError('${what}: ${String(data)}');` → `values.includes(data as T)`
- 229 · RuntimeError · ConditionalExpression — `if (!values.includes(data as T)) throw new WireError('${what}: ${String(data)}');` → `true`
- 233 · RuntimeError · BlockStatement — `function box(data: unknown, rules: RulesConfig): BoxId {` → `{}`
- 234 · Survived · StringLiteral — `return oneOf(data, rules.boxes, 'a box');` → `""`

## `sim/src/playDominance.ts`

- 40 · Survived · ArrayDeclaration — `const FACES_CLASSIC: readonly DieValue[] = [1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: 0 }));` → `[]`
- 40 · Survived · ObjectLiteral — `const FACES_CLASSIC: readonly DieValue[] = [1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: 0 }));` → `{}`
- 41 · Survived · ArrayDeclaration — `const FACES_COLOR: readonly DieValue[] = [0, 1, 2].flatMap((color) =>` → `[]`
- 41 · Survived · ArrowFunction — `const FACES_COLOR: readonly DieValue[] = [0, 1, 2].flatMap((color) =>` → `() => undefined`
- 42 · Survived · ArrayDeclaration — `[1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: color as DieValue['color'] })),` → `[]`
- 42 · Survived · ArrowFunction — `[1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: color as DieValue['color'] })),` → `() => undefined`
- 42 · Survived · ObjectLiteral — `[1, 2, 3, 4, 5, 6].map((face) => ({ face: face as DieValue['face'], color: color as DieValue['color'] })),` → `{}`
- 48 · NoCoverage · StringLiteral — `if (!job.tables) throw new Error('a dominance run reads the measured tables');` → `""`
- 48 · Survived · ConditionalExpression — `if (!job.tables) throw new Error('a dominance run reads the measured tables');` → `false`
- 50 · Survived · ConditionalExpression — `const faces = job.mode === 'color' ? FACES_COLOR : FACES_CLASSIC;` → `false`
- 50 · Survived · StringLiteral — `const faces = job.mode === 'color' ? FACES_COLOR : FACES_CLASSIC;` → `""`
- 56 · Survived · ArrayDeclaration — `const judged: Judged[] = [];` → `["Stryker was here"]`
- 67 · Survived · EqualityOperator — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `decision.action.kind !== 'hold'`
- 67 · Survived · ConditionalExpression — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `true`
- 67 · Survived · ConditionalExpression — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `true`
- 67 · Survived · EqualityOperator — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `bot.params.horizon >= 0`
- 67 · Survived · EqualityOperator — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `view.rollsUsed !== 2`
- 67 · Survived · LogicalOperator — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `decision.action.kind === 'hold' || view.rollsUsed === 2`
- 67 · Survived · ConditionalExpression — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `true`
- 67 · Survived · ConditionalExpression — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `true`
- 67 · Survived · LogicalOperator — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `decision.action.kind === 'hold' && view.rollsUsed === 2 || bot.params.horizon > 0`
- 67 · Survived · ConditionalExpression — `if (decision.action.kind === 'hold' && view.rollsUsed === 2 && bot.params.horizon > 0) {` → `true`
- 68 · Survived · ArithmeticOperator — `const lambda = bot.params.risk + decision.reason.tableEffect;` → `bot.params.risk - decision.reason.tableEffect`
- 69 · Survived · ConditionalExpression — `const by = decision.randomness.quirk ? 'quirk' : decision.randomness.regret > 0 ? 'layer1' : 'criterion';` → `true`
- 69 · Survived · ConditionalExpression — `const by = decision.randomness.quirk ? 'quirk' : decision.randomness.regret > 0 ? 'layer1' : 'criterion';` → `false`
- 69 · Survived · EqualityOperator — `const by = decision.randomness.quirk ? 'quirk' : decision.randomness.regret > 0 ? 'layer1' : 'criterion';` → `decision.randomness.regret >= 0`
- 69 · Survived · EqualityOperator — `const by = decision.randomness.quirk ? 'quirk' : decision.randomness.regret > 0 ? 'layer1' : 'criterion';` → `decision.randomness.regret <= 0`
- 71 · Survived · ConditionalExpression — `if (by === 'quirk') judged.push({ ...base, dominated: false, lost: 0 });` → `true`
- 71 · Survived · EqualityOperator — `if (by === 'quirk') judged.push({ ...base, dominated: false, lost: 0 });` → `by !== 'quirk'`
- 71 · Survived · ConditionalExpression — `if (by === 'quirk') judged.push({ ...base, dominated: false, lost: 0 });` → `false`
- 71 · Survived · StringLiteral — `if (by === 'quirk') judged.push({ ...base, dominated: false, lost: 0 });` → `""`
- 71 · Survived · ObjectLiteral — `if (by === 'quirk') judged.push({ ...base, dominated: false, lost: 0 });` → `{}`
- 74 · Survived · ArrowFunction — `const e0 = memo((dice: readonly DieValue[]) => Math.max(...legalBoxes(dice as Roll, view.card, rules).map((box) => boxValue(box, dice as Rol` → `() => undefined`
- 74 · Survived · MethodExpression — `const e0 = memo((dice: readonly DieValue[]) => Math.max(...legalBoxes(dice as Roll, view.card, rules).map((box) => boxValue(box, dice as Rol` → `Math.min(...legalBoxes(dice as Roll, view.card, rules).map(box => boxValue(box, dice as Roll, ctx)))`
- 74 · Survived · ArrowFunction — `const e0 = memo((dice: readonly DieValue[]) => Math.max(...legalBoxes(dice as Roll, view.card, rules).map((box) => boxValue(box, dice as Rol` → `() => undefined`
- 77 · Survived · EqualityOperator — `for (let mask = 0; mask < ALL_HELD; mask++) {` → `mask <= ALL_HELD`
- 79 · Survived · ConditionalExpression — `if (seen.has(key)) continue;` → `false`
- 80 · Survived · CallExpression — `seen.add(key);` → `;`
- 83 · Survived · StringLiteral — `for (const box of legalBoxes(view.dice, view.card, rules)) options.push({ key: 'score ${box}', dist: { values: [boxValue(box, view.dice, ctx` → `''`
- 83 · Survived · ArrayDeclaration — `for (const box of legalBoxes(view.dice, view.card, rules)) options.push({ key: 'score ${box}', dist: { values: [boxValue(box, view.dice, ctx` → `[]`
- 83 · Survived · ArrayDeclaration — `for (const box of legalBoxes(view.dice, view.card, rules)) options.push({ key: 'score ${box}', dist: { values: [boxValue(box, view.dice, ctx` → `[]`
- 84 · Survived · ConditionalExpression — `const chosen = 'hold ${keyOf(view.dice.filter((_, i) => (decision.action.kind === 'hold' ? (decision.action.mask >> i) & 1 : 0)))}';` → `true`
- 84 · Survived · ArrowFunction — `const chosen = 'hold ${keyOf(view.dice.filter((_, i) => (decision.action.kind === 'hold' ? (decision.action.mask >> i) & 1 : 0)))}';` → `() => undefined`
- 84 · Survived · ConditionalExpression — `const chosen = 'hold ${keyOf(view.dice.filter((_, i) => (decision.action.kind === 'hold' ? (decision.action.mask >> i) & 1 : 0)))}';` → `false`
- 84 · Survived · EqualityOperator — `const chosen = 'hold ${keyOf(view.dice.filter((_, i) => (decision.action.kind === 'hold' ? (decision.action.mask >> i) & 1 : 0)))}';` → `decision.action.kind !== 'hold'`
- 84 · Survived · StringLiteral — `const chosen = 'hold ${keyOf(view.dice.filter((_, i) => (decision.action.kind === 'hold' ? (decision.action.mask >> i) & 1 : 0)))}';` → `""`
- 94 · Survived · BlockStatement — `function keyOf(dice: readonly DieValue[]): string {` → `{}`
- 95 · Survived · MethodExpression — `return dice` → `dice.map(d => d.face * 10 + d.color)`
- 96 · Survived · ArrowFunction — `.map((d) => d.face * 10 + d.color)` → `() => undefined`
- 96 · Survived · ArithmeticOperator — `.map((d) => d.face * 10 + d.color)` → `d.face * 10 - d.color`
- 96 · Survived · ArithmeticOperator — `.map((d) => d.face * 10 + d.color)` → `d.face / 10`
- 97 · Survived · ArrowFunction — `.sort((a, b) => a - b)` → `() => undefined`
- 97 · Survived · ArithmeticOperator — `.sort((a, b) => a - b)` → `a + b`
- 98 · Survived · StringLiteral — `.join('.');` → `""`
- 104 · Survived · BlockStatement — `return (dice) => {` → `{}`
- 107 · Survived · ConditionalExpression — `if (v === undefined) {` → `false`
- 107 · Survived · EqualityOperator — `if (v === undefined) {` → `v !== undefined`
- 107 · Survived · BlockStatement — `if (v === undefined) {` → `{}`
- 107 · Survived · ConditionalExpression — `if (v === undefined) {` → `true`
- 109 · Survived · CallExpression — `cache.set(k, v);` → `;`

## `engine/src/bot/dominance.ts`

- 48 · Survived · EqualityOperator — `if (aLow < bLow - EPS || aHigh < bHigh - EPS) return false;` → `aHigh <= bHigh - EPS`
- 48 · Survived · EqualityOperator — `if (aLow < bLow - EPS || aHigh < bHigh - EPS) return false;` → `aLow <= bLow - EPS`
- 49 · Survived · ConditionalExpression — `if (a.kind === 'certain' || b.kind === 'certain') {` → `false`
- 49 · Survived · StringLiteral — `if (a.kind === 'certain' || b.kind === 'certain') {` → `""`
- 52 · Survived · EqualityOperator — `return aLow > bLow + EPS || aHigh > bHigh + EPS;` → `aLow >= bLow + EPS`
- 52 · Survived · EqualityOperator — `return aLow > bLow + EPS || aHigh > bHigh + EPS;` → `aHigh >= bHigh + EPS`
- 59 · Survived · EqualityOperator — `for (let g = pa.length - 1; g >= 0; g--) {` → `g > 0`
- 62 · Survived · EqualityOperator — `if (ta < tb - EPS) return false;` → `ta <= tb - EPS`
- 63 · Survived · EqualityOperator — `if (ta > tb + EPS) strict = true;` → `ta >= tb + EPS`
- 78 · Survived · ConditionalExpression — `if (found) return found;` → `false`
- 85 · Survived · ArrayDeclaration — `const touched: number[] = [];` → `["Stryker was here"]`
- 86 · Survived · EqualityOperator — `for (let i = 0; i < at.length; i++) {` → `i <= at.length`
- 91 · Survived · ConditionalExpression — `if (acc[j] === 0) touched.push(j);` → `true`
- 97 · Survived · EqualityOperator — `for (let i = 0; i < at.length; i++) {` → `i <= at.length`
- 104 · Survived · EqualityOperator — `for (let i = 0; i < at.length; i++) {` → `i <= at.length`
- 108 · Survived · CallExpression — `this.#outcomes.set(held, found);` → `;`
- 113 · Survived · ConditionalExpression — `if (this.#low) return;` → `false`
- 117 · Survived · ArithmeticOperator — `for (let k = space.count - 1; k >= 0; k--) {` → `space.count + 1`
- 139 · Survived · CallExpression — `this.#groupsOf();` → `;`
- 144 · Survived · ConditionalExpression — `if (this.#groups) return this.#groups;` → `false`
- 148 · Survived · ConditionalExpression — `for (const v of sorted) if (values.length === 0 || v - (values[values.length - 1] as number) > EPS) values.push(v);` → `true`
- 148 · Survived · EqualityOperator — `for (const v of sorted) if (values.length === 0 || v - (values[values.length - 1] as number) > EPS) values.push(v);` → `v - (values[values.length - 1] as number) >= EPS`
- 148 · Survived · ArithmeticOperator — `for (const v of sorted) if (values.length === 0 || v - (values[values.length - 1] as number) > EPS) values.push(v);` → `v + (values[values.length - 1] as number)`
- 161 · Survived · ArithmeticOperator — `let hi = values.length - 1;` → `values.length + 1`
- 164 · Survived · EqualityOperator — `if ((values[mid] as number) <= v + EPS) lo = mid;` → `values[mid] as number < v + EPS`
- 189 · Survived · ConditionalExpression — `if (kept.length > 0 && c.u < floor) return [...kept, ...sorted.slice(i)];` → `true`
- 189 · Survived · EqualityOperator — `if (kept.length > 0 && c.u < floor) return [...kept, ...sorted.slice(i)];` → `kept.length >= 0`
- 189 · Survived · EqualityOperator — `if (kept.length > 0 && c.u < floor) return [...kept, ...sorted.slice(i)];` → `c.u <= floor`
- 190 · Survived · ConditionalExpression — `const hold = c.prospect.kind === 'hold';` → `true`
- 190 · Survived · ConditionalExpression — `const hold = c.prospect.kind === 'hold';` → `false`
- 190 · Survived · StringLiteral — `const hold = c.prospect.kind === 'hold';` → `""`
- 190 · Survived · EqualityOperator — `const hold = c.prospect.kind === 'hold';` → `c.prospect.kind !== 'hold'`
- 193 · Survived · ConditionalExpression — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `true`
- 193 · Survived · LogicalOperator — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `o !== c || hold || o.prospect.kind === 'hold'`
- 193 · Survived · ConditionalExpression — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `true`
- 193 · Survived · LogicalOperator — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `o !== c && (hold || o.prospect.kind === 'hold') || o.mu > c.mu + EPS`
- 193 · Survived · ConditionalExpression — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `true`
- 193 · Survived · ConditionalExpression — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `true`
- 193 · Survived · EqualityOperator — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `o.mu >= c.mu + EPS`
- 193 · Survived · ArithmeticOperator — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `c.mu - EPS`
- 193 · Survived · ConditionalExpression — `sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));` → `true`
- 195 · Survived · ConditionalExpression — `if (kept.length === 0) floor = c.u - window;` → `true`
- 195 · Survived · EqualityOperator — `if (kept.length === 0) floor = c.u - window;` → `kept.length !== 0`

## `sim/src/runDominance.ts`

- 32 · Survived · ArrayDeclaration — `const all: Judged[] = [];` → `["Stryker was here"]`
- 34 · Survived · ConditionalExpression — `if (profile.id === magistr.id) continue;` → `false`
- 39 · Survived · ArrayDeclaration — `const add = (key: string, j: Judged) => groups.set(key, [...(groups.get(key) ?? []), j]);` → `["Stryker was here"]`
- 40 · NoCoverage · StringLiteral — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `""`
- 40 · Survived · ConditionalExpression — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `true`
- 40 · Survived · ArrowFunction — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `() => undefined`
- 40 · Survived · ConditionalExpression — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `false`
- 40 · Survived · EqualityOperator — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `l <= 0`
- 40 · Survived · EqualityOperator — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `l >= 0`
- 40 · Survived · StringLiteral — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `""`
- 40 · Survived · ConditionalExpression — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `true`
- 40 · Survived · EqualityOperator — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `l >= 0`
- 40 · Survived · EqualityOperator — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `l <= 0`
- 40 · Survived · StringLiteral — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `""`
- 40 · Survived · ConditionalExpression — `const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');` → `false`
- 43 · Survived · StringLiteral — `add('${j.profile} ${sign(j.lambda)}', j);` → `''`
- 44 · Survived · StringLiteral — `add('${j.profile} by ${j.by}', j);` → `''`
- 46 · Survived · StringLiteral — `add('all ${sign(j.lambda)}', j);` → `''`
- 49 · Survived · ArrowFunction — `const dominated = js.filter((j) => j.dominated);` → `() => undefined`
- 51 · NoCoverage · ArithmeticOperator — `const lost = dominated.length ? dominated.reduce((s, j) => s + j.lost, 0) / dominated.length : 0;` → `dominated.reduce((s, j) => s + j.lost, 0) * dominated.length`
- 51 · NoCoverage · ArrowFunction — `const lost = dominated.length ? dominated.reduce((s, j) => s + j.lost, 0) / dominated.length : 0;` → `() => undefined`
- 51 · NoCoverage · ArithmeticOperator — `const lost = dominated.length ? dominated.reduce((s, j) => s + j.lost, 0) / dominated.length : 0;` → `s - j.lost`

## `app/src/menu/rulesText.ts`

- 23 · Survived · StringLiteral — `aces: ['11341', 'rgbgr'],` → `""`
- 24 · Survived · StringLiteral — `twos: ['22526', 'bgrrb'],` → `""`
- 25 · Survived · StringLiteral — `threes: ['33316', 'grbrg'],` → `""`
- 26 · Survived · StringLiteral — `fours: ['44244', 'rrgbb'],` → `""`
- 27 · Survived · StringLiteral — `fives: ['55125', 'bgbrr'],` → `""`
- 28 · Survived · StringLiteral — `sixes: ['66631', 'grrgb'],` → `""`
- 29 · Survived · StringLiteral — `threeOfAKind: ['44426', 'rbgbr'],` → `""`
- 30 · Survived · StringLiteral — `fourOfAKind: ['55553', 'grbbr'],` → `""`
- 31 · Survived · StringLiteral — `fullHouse: ['33366', 'rgbgr'],` → `""`
- 32 · Survived · StringLiteral — `smallStraight: ['12346', 'bgrbr'],` → `""`
- 33 · Survived · StringLiteral — `largeStraight: ['23456', 'rgrbg'],` → `""`
- 34 · Survived · StringLiteral — `yacht: ['66666', 'bgrrg'],` → `""`
- 35 · Survived · StringLiteral — `chance: ['13456', 'grbgr'],` → `""`
- 36 · Survived · StringLiteral — `redFlush: ['25163', 'rrrrr'],` → `""`
- 53 · Survived · StringLiteral — `return roll('44444', 'ggggg');` → `""`

## `app/src/match/matchView.ts`

- 127 · Survived · ConditionalExpression — `const me = onTurn !== null && setup.lineUp.seats[onTurn]?.kind === 'person' ? onTurn : 0;` → `true`
- 127 · Survived · OptionalChaining — `const me = onTurn !== null && setup.lineUp.seats[onTurn]?.kind === 'person' ? onTurn : 0;` → `setup.lineUp.seats[onTurn].kind`
- 131 · Survived · ArrayDeclaration — `const options = roll ? new ScoringController(match.rules).options(roll.values, card) : [];` → `["Stryker was here"]`
- 138 · Survived · LogicalOperator — `if (score === undefined || !roll) return { kind: 'closed' };` → `score === undefined && !roll`
- 138 · Survived · ConditionalExpression — `if (score === undefined || !roll) return { kind: 'closed' };` → `false`
- 150 · Survived · MethodExpression — `const best = options` → `options`
- 151 · Survived · ConditionalExpression — `.filter((o) => o.score > 0)` → `true`
- 151 · Survived · EqualityOperator — `.filter((o) => o.score > 0)` → `o.score >= 0`
- 153 · Survived · ArithmeticOperator — `.sort((a, b) => b.o.score - a.o.score || a.i - b.i)` → `a.i + b.i`
- 198 · NoCoverage · StringLiteral — `if (who?.kind !== 'bot') throw new Error('seat ${seat} is not a bot's: no bot's turn to show there');` → `''`
- 198 · Survived · ConditionalExpression — `if (who?.kind !== 'bot') throw new Error('seat ${seat} is not a bot's: no bot's turn to show there');` → `false`
- 198 · Survived · OptionalChaining — `if (who?.kind !== 'bot') throw new Error('seat ${seat} is not a bot's: no bot's turn to show there');` → `who.kind`
- 204 · NoCoverage · StringLiteral — `if (!found) throw new Error('the match has no seat ${seat}');` → `''`
- 204 · Survived · ConditionalExpression — `if (!found) throw new Error('the match has no seat ${seat}');` → `false`

## `sim/src/dominance.ts`

- 40 · Survived · ArrayDeclaration — `walk(0, k, []);` → `["Stryker was here"]`
- 46 · Survived · MethodExpression — `const xs = [...new Set([...a.values, ...b.values])].sort((x, y) => x - y);` → `[...new Set([...a.values, ...b.values])]`
- 46 · Survived · ArrowFunction — `const xs = [...new Set([...a.values, ...b.values])].sort((x, y) => x - y);` → `() => undefined`
- 46 · Survived · ArithmeticOperator — `const xs = [...new Set([...a.values, ...b.values])].sort((x, y) => x - y);` → `x + y`
- 51 · Survived · EqualityOperator — `if (pa < pb - EPS) return false;` → `pa <= pb - EPS`
- 52 · Survived · EqualityOperator — `if (pa > pb + EPS) strict = true;` → `pa >= pb + EPS`
- 64 · Survived · ConditionalExpression — `const mine = options.find((o) => o.key === chosen);` → `true`
- 65 · NoCoverage · StringLiteral — `if (!mine) throw new Error('no option ${chosen}');` → `''`
- 65 · Survived · ConditionalExpression — `if (!mine) throw new Error('no option ${chosen}');` → `false`
- 69 · Survived · ConditionalExpression — `if (o.key === chosen || !dominates(o.dist, mine.dist)) continue;` → `false`
- 83 · Survived · EqualityOperator — `if (v >= x - EPS) p += d.probs[i] as number;` → `v > x - EPS`
- 83 · Survived · ArithmeticOperator — `if (v >= x - EPS) p += d.probs[i] as number;` → `x + EPS`
- 94 · Survived · ConditionalExpression — `if (last >= 0 && Math.abs((values[last] as number) - v) <= EPS) probs[last] = (probs[last] as number) + p;` → `true`
- 94 · Survived · EqualityOperator — `if (last >= 0 && Math.abs((values[last] as number) - v) <= EPS) probs[last] = (probs[last] as number) + p;` → `Math.abs((values[last] as number) - v) < EPS`

## `app/src/match/MatchSession.ts`

- 70 · Survived · BooleanLiteral — `for (const result of replay(this.#turns, setup.acts)) this.#wrote(result, false);` → `true`
- 108 · Survived · CallExpression — `this.#listeners.clear();` → `;`
- 136 · Survived · CallExpression — `this.#player.cancel();` → `;`
- 144 · Survived · ArrayDeclaration — `this.#acts = [];` → `["Stryker was here"]`
- 158 · Survived · StringLiteral — `rolled: (keep) => this.#acts.push({ kind: 'roll', keep }),` → `""`
- 164 · NoCoverage · StringLiteral — `if (who?.kind !== 'bot') throw new Error('seat ${seat} is the engine's bot but not the line-up's');` → `''`
- 164 · Survived · ConditionalExpression — `if (who?.kind !== 'bot') throw new Error('seat ${seat} is the engine's bot but not the line-up's');` → `false`
- 164 · Survived · OptionalChaining — `if (who?.kind !== 'bot') throw new Error('seat ${seat} is the engine's bot but not the line-up's');` → `who.kind`
- 172 · Survived · ConditionalExpression — `if (record) this.#acts.push({ kind: 'write', box });` → `true`
- 180 · Survived · ArrowFunction — `return { bot: null, last: this.#lineUp.seats.map(() => null) };` → `() => undefined`
- 189 · Survived · OptionalChaining — `const dice = this.#turns.turn?.dice;` → `this.#turns.turn.dice`
- 190 · NoCoverage · StringLiteral — `if (!dice) throw new Error('no dice on the table: hold and release come after a roll');` → `""`
- 190 · Survived · ConditionalExpression — `if (!dice) throw new Error('no dice on the table: hold and release come after a roll');` → `false`

## `app/src/save/scoreKeeper.ts`

- 86 · Survived · ConditionalExpression — `if (counted || (row === null && against === null)) return;` → `true`
- 86 · Survived · EqualityOperator — `if (counted || (row === null && against === null)) return;` → `against !== null`
- 86 · Survived · ConditionalExpression — `if (counted || (row === null && against === null)) return;` → `false`
- 90 · Survived · ConditionalExpression — `const me = view.seats.findIndex((seat) => seat.who.kind === 'person');` → `true`
- 91 · Survived · OptionalChaining — `const total = view.seats[me]?.totals.grand;` → `view.seats[me].totals`
- 92 · Survived · ConditionalExpression — `if (total === undefined) return onbest(null);` → `false`
- 94 · NoCoverage · StringLiteral — `const outcome: MatchOutcome = view.outcome.kind === 'win' ? (view.outcome.seat === me ? 'won' : 'lost') : 'drawn';` → `""`
- 94 · Survived · StringLiteral — `const outcome: MatchOutcome = view.outcome.kind === 'win' ? (view.outcome.seat === me ? 'won' : 'lost') : 'drawn';` → `""`
- 94 · Survived · ConditionalExpression — `const outcome: MatchOutcome = view.outcome.kind === 'win' ? (view.outcome.seat === me ? 'won' : 'lost') : 'drawn';` → `false`
- 94 · Survived · ConditionalExpression — `const outcome: MatchOutcome = view.outcome.kind === 'win' ? (view.outcome.seat === me ? 'won' : 'lost') : 'drawn';` → `true`
- 97 · Survived · ConditionalExpression — `onbest(row === null ? null : book.record(row, total));` → `false`
- 99 · Survived · CallExpression — `tell();` → `;`

## `engine/src/bot/Bot.ts`

- 57 · Survived · StringLiteral — `if (view.rules !== this.rules) throw new RangeError('bot "${this.id}" plays other rules than this view's');` → `''`
- 75 · Survived · ConditionalExpression — `const win = rollsLeft > 0 ? this.#closeOut(view, params, boxes) : undefined;` → `true`
- 75 · Survived · EqualityOperator — `const win = rollsLeft > 0 ? this.#closeOut(view, params, boxes) : undefined;` → `rollsLeft >= 0`
- 114 · Survived · EqualityOperator — `if (params.tableAwareness <= 0) return params.risk;` → `params.tableAwareness < 0`
- 114 · Survived · ConditionalExpression — `if (params.tableAwareness <= 0) return params.risk;` → `false`
- 155 · Survived · ArrowFunction — `const choosable = undominated(sorted, params.cutoffK * turn.t, judge, (c) => forced !== null && this.#same(view, c.choice.action, forced));` → `() => undefined`
- 155 · Survived · ConditionalExpression — `const choosable = undominated(sorted, params.cutoffK * turn.t, judge, (c) => forced !== null && this.#same(view, c.choice.action, forced));` → `false`
- 175 · Survived · ConditionalExpression — `? b.kind === 'score' && a.box === b.box` → `true`
- 187 · Survived · ConditionalExpression — `bonusEffect: action.kind === 'score' ? bonusEffectOf(action.box, turn.view.dice, turn.ctx) : 0,` → `true`
- 238 · NoCoverage · ArrayDeclaration — `const NONE = (): BoxId[] => [];` → `["Stryker was here"]`
- 238 · Survived · ArrowFunction — `const NONE = (): BoxId[] => [];` → `() => undefined`

## `app/src/match/BotTurnPlayer.ts`

- 22 · Survived · BooleanLiteral — `#skipping = false;` → `true`
- 47 · Survived · ArrayDeclaration — `const empty: BotShown = { round, seat, rollsUsed: 0, dice: null, kept: 0, decision: null, options: [] };` → `["Stryker was here"]`
- 63 · Survived · ConditionalExpression — `if (this.#cancelled) return null;` → `false`
- 74 · Survived · EqualityOperator — `result = turns.finish(options.reduce((a, b) => (b.score > a.score ? b : a)).box);` → `b.score >= a.score`
- 78 · Survived · CallExpression — `screen.show(shown);` → `;`
- 80 · Survived · ConditionalExpression — `if (this.#cancelled) return null;` → `false`
- 83 · Survived · CallExpression — `screen.show(shown);` → `;`
- 92 · Survived · ConditionalExpression — `if (this.#cancelled) return null;` → `false`
- 107 · NoCoverage · StringLiteral — `if (step.kind !== 'rolled') throw new Error('a roll was asked for and the bot scored');` → `""`
- 107 · Survived · ConditionalExpression — `if (step.kind !== 'rolled') throw new Error('a roll was asked for and the bot scored');` → `false`

## `sim/src/runCheck.ts`

- 76 · Survived · ConditionalExpression — `if (tier(profile) === 'top') tops.set(profile.id, r.results.map((m) => m.grand));` → `true`
- 88 · Survived · EqualityOperator — `const pass = strict ? r.share - r.halfWidth > threshold : r.share >= threshold;` → `r.share - r.halfWidth >= threshold`
- 97 · NoCoverage · ArrayDeclaration — `const character = [...(tops.get(top.id) ?? [])];` → `["Stryker was here"]`
- 99 · Survived · BooleanLiteral — `const job = { mode: o.mode, profile: calm(top), tables, runSeed: o.runSeed, observe: false };` → `true`
- 113 · Survived · OptionalChaining — `matches += d.n + d.n - (tops.get(top.id)?.length ?? 0);` → `tops.get(top.id).length`
- 130 · Survived · StringLiteral — `criterion: '${style.id} has ${style.what}${style.except.length > 0 ? ' but the ${style.except.join(', ')}' : ''}',` → `""`
- 131 · NoCoverage · StringLiteral — `measured: '${style.show(mine)}; next ${best ? '${best.id} ${style.show(theirs)}' : 'none'}',` → `""`

## `engine/src/bot/Answerer.ts`

- 21 · NoCoverage · BlockStatement — `answer(data: unknown): Decision {` → `{}`
- 25 · NoCoverage · BooleanLiteral — `if (!tables) {` → `tables`
- 25 · NoCoverage · ConditionalExpression — `if (!tables) {` → `true`
- 25 · NoCoverage · ConditionalExpression — `if (!tables) {` → `false`
- 25 · NoCoverage · BlockStatement — `if (!tables) {` → `{}`
- 27 · NoCoverage · CallExpression — `this.#tables.set(mode, tables);` → `;`

## `sim/src/args.ts`

- 95 · Survived · LogicalOperator — `throw new Error('a command is needed: tables <mode>, report <mode>, effect <mode>, check <mode>, dominance <mode> or combos — not "${command` → `command && ''`
- 95 · Survived · StringLiteral — `throw new Error('a command is needed: tables <mode>, report <mode>, effect <mode>, check <mode>, dominance <mode> or combos — not "${command` → `"Stryker was here!"`
- 98 · NoCoverage · StringLiteral — `if (!MODES.includes(mode as RulesMode)) throw new Error('a mode is needed: classic or color — not "${mode ?? ''}"');` → `"Stryker was here!"`
- 98 · Survived · LogicalOperator — `if (!MODES.includes(mode as RulesMode)) throw new Error('a mode is needed: classic or color — not "${mode ?? ''}"');` → `mode && ''`
- 134 · Survived · StringLiteral — `return { command, mode: m, workers, runSeed, batch: flags.get('--batch') ?? 1000, cap: flags.get('--cap') ?? 50_000, halfWidth: 0.01 };` → `""`
- 158 · Survived · StringLiteral — `if (!FLAGS.includes(flag as Flag)) throw new Error('unknown flag ${flag}; flags: ${FLAGS.join(', ')}');` → `""`

## `app/src/navigation.ts`

- 69 · Survived · ConditionalExpression — `if (screen.kind !== 'newGame' || screen.step !== 'modeRules' || !againstBot(screen.setup.mode)) return screen;` → `false`
- 110 · Survived · ConditionalExpression — `return screen.kind === 'settings' && screen.asking !== null ? { kind: 'settings', asking: null } : screen;` → `true`
- 125 · Survived · LogicalOperator — `return screen.kind === 'scores' && screen.asking ? { kind: 'scores', asking: false } : screen;` → `screen.kind === 'scores' || screen.asking`
- 125 · Survived · ConditionalExpression — `return screen.kind === 'scores' && screen.asking ? { kind: 'scores', asking: false } : screen;` → `true`
- 144 · Survived · LogicalOperator — `return screen.kind === 'newGame' && screen.asking ? { ...screen, asking: false } : screen;` → `screen.kind === 'newGame' || screen.asking`
- 144 · Survived · ConditionalExpression — `return screen.kind === 'newGame' && screen.asking ? { ...screen, asking: false } : screen;` → `true`

## `sim/src/stats.ts`

- 30 · Survived · ArithmeticOperator — `const sigma = Math.sqrt(results.reduce((s, r) => s + (r.grand - mean) * (r.grand - mean), 0) / (n - 1));` → `r.grand + mean`
- 30 · Survived · ArithmeticOperator — `const sigma = Math.sqrt(results.reduce((s, r) => s + (r.grand - mean) * (r.grand - mean), 0) / (n - 1));` → `r.grand + mean`
- 66 · Survived · ArithmeticOperator — `const variance = outcome.reduce((s, x) => s + (x - share) * (x - share), 0) / (n - 1);` → `x + share`
- 66 · Survived · ArithmeticOperator — `const variance = outcome.reduce((s, x) => s + (x - share) * (x - share), 0) / (n - 1);` → `x + share`
- 89 · Survived · ArithmeticOperator — `const variance = d.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (n - 1);` → `x + mean`
- 89 · Survived · ArithmeticOperator — `const variance = d.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (n - 1);` → `x + mean`

## `app/src/settings/settings.ts`

- 43 · Survived · ConditionalExpression — `if (typeof pace !== 'string' || !(PACES as readonly string[]).includes(pace)) return null;` → `false`
- 44 · Survived · ConditionalExpression — `if (typeof boxHints !== 'boolean' || typeof bestHints !== 'boolean' || typeof keys !== 'boolean') return null;` → `false`
- 44 · Survived · LogicalOperator — `if (typeof boxHints !== 'boolean' || typeof bestHints !== 'boolean' || typeof keys !== 'boolean') return null;` → `typeof boxHints !== 'boolean' && typeof bestHints !== 'boolean'`
- 44 · Survived · ConditionalExpression — `if (typeof boxHints !== 'boolean' || typeof bestHints !== 'boolean' || typeof keys !== 'boolean') return null;` → `false`
- 44 · Survived · ConditionalExpression — `if (typeof boxHints !== 'boolean' || typeof bestHints !== 'boolean' || typeof keys !== 'boolean') return null;` → `false`

## `engine/src/random/rng.ts`

- 35 · Survived · StringLiteral — `throw new RangeError('${what} is an integer in 0 … 2^32 − 1, not ${word}');` → `''`
- 48 · Survived · StringLiteral — `checkWord(seed, 'a seed');` → `""`
- 77 · Survived · StringLiteral — `if (!Number.isInteger(n) || n < 1 || n > TWO_POW_32) throw new RangeError('the bound must be an integer 1 … 2³², not ${n}');` → `''`
- 90 · Survived · StringLiteral — `checkWord(seed, 'a seed');` → `""`
- 93 · Survived · StringLiteral — `checkWord(word, 'a purpose or key');` → `""`

## `engine/src/bot/BotTurnController.ts`

- 50 · Survived · StringLiteral — `if (rolls.dice) throw new RuleViolation('decisionDue', 'the turn has rolled: the bot is to decide');` → `""`
- 53 · Survived · StringLiteral — `if (!rolls.dice) throw new RuleViolation('notRolled', 'the bot decides after the first roll');` → `""`
- 53 · Survived · ConditionalExpression — `if (!rolls.dice) throw new RuleViolation('notRolled', 'the bot decides after the first roll');` → `false`
- 73 · Survived · StringLiteral — `if (this.#match.onTurn.kind !== 'bot') throw new RuleViolation('notBot', 'the seat on turn is a person');` → `""`

## `engine/src/match/order.ts`

- 8 · Survived · StringLiteral — `if (!Number.isInteger(seats) || seats < 1) throw new RangeError('seats must be a positive integer, not ${seats}');` → `''`
- 8 · Survived · ConditionalExpression — `if (!Number.isInteger(seats) || seats < 1) throw new RangeError('seats must be a positive integer, not ${seats}');` → `false`
- 8 · Survived · LogicalOperator — `if (!Number.isInteger(seats) || seats < 1) throw new RangeError('seats must be a positive integer, not ${seats}');` → `!Number.isInteger(seats) && seats < 1`
- 8 · Survived · ConditionalExpression — `if (!Number.isInteger(seats) || seats < 1) throw new RangeError('seats must be a positive integer, not ${seats}');` → `false`

## `engine/src/bot/expectation.ts`

- 37 · Survived · EqualityOperator — `for (let mask = 0; mask < 32; mask++) {` → `mask <= 32`
- 62 · Survived · ArithmeticOperator — `for (let k = space.count - 1; k >= 0; k--) {` → `space.count + 1`
- 90 · Survived · EqualityOperator — `if (u > best.u) best = { mu, u };` → `u >= best.u`

## `engine/src/match/TurnController.ts`

- 42 · Survived · StringLiteral — `if (this.#turn) throw new RuleViolation('turnOpen', 'a turn is already open');` → `""`
- 53 · Survived · StringLiteral — `if (!turn) throw new RuleViolation('noTurn', 'no turn is open');` → `""`
- 54 · Survived · StringLiteral — `if (!turn.dice) throw new RuleViolation('notRolled', 'a turn is scored after its first roll');` → `""`

## `sim/src/replaceFile.ts`

- 18 · Survived · ObjectLiteral — `remove: (path) => rmSync(path, { force: true }),` → `{}`
- 18 · Survived · BooleanLiteral — `remove: (path) => rmSync(path, { force: true }),` → `false`
- 25 · Survived · StringLiteral — `if (io.read(sibling) !== text) throw new Error('${sibling} did not read back as written');` → `''`

## `app/src/bot/WorkerDecider.ts`

- 76 · Survived · ConditionalExpression — `if (!port) return;` → `false`
- 81 · Survived · CallExpression — `this.#pending.clear();` → `;`

## `sim/src/runner.ts`

- 40 · Survived · ArrayDeclaration — `const results: Judged[][] = [];` → `["Stryker was here"]`
- 41 · Survived · EqualityOperator — `for (let i = from; i < to; i++) results.push(playDominance(job, i));` → `i <= to`

## `engine/src/bot/scoreNow.ts`

- 50 · Survived · ConditionalExpression — `if (v === undefined) byFaces.set(space.faces(k), (v = bestOf(valueBoxes, space.roll(k))));` → `true`
- 52 · Survived · ConditionalExpression — `if (c === undefined) byColours.set(space.colours(k), (c = bestOf(colourBoxes, space.roll(k))));` → `true`

## `app/src/save/highScores.ts`

- 53 · Survived · ConditionalExpression — `if (!isRow(row) || typeof score !== 'number' || !Number.isSafeInteger(score) || score < 0) return null;` → `false`

## `app/src/save/results.ts`

- 50 · Survived · ConditionalExpression — `const count = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;` → `true`

## `sim/src/runDuels.ts`

- 37 · Survived · ConditionalExpression — `const clears = (r: WinShare, threshold: number | undefined) => threshold !== undefined && Math.abs(r.share - threshold) > r.halfWidth;` → `true`

## `sim/src/runReport.ts`

- 50 · Survived · BooleanLiteral — `results.push(...(await runner.run({ mode: o.mode, profile: o.profile, tables, runSeed: o.runSeed, observe: false }, from, Math.min(from + o.` → `true`

## `sim/src/runTables.ts`

- 84 · Survived · ArithmeticOperator — `if (tally.matches === 0) throw new Error('iteration ${iterations.length + 1} played no match (batch ${o.batch}, cap ${o.cap}): no tables fro` → `iterations.length - 1`
