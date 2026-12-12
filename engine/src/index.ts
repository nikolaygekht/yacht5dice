export { version } from './version';

// Rules
export {
  COLOR_BOXES,
  LOWER_BOXES,
  UPPER_BOXES,
  isUpperBox,
  upperBoxFor,
  type BoxId,
  type ColorBox,
  type LowerBox,
  type UpperBox,
} from './rules/boxes';
export { classicRules, colorRules, type RulesConfig } from './rules/config';
export { RuleViolation, type RuleCode } from './rules/RuleViolation';

// Chance
export { PURPOSE, createRng, deriveSeed, uniformBelow, type Rng } from './random/rng';
export { RandomDiceSource } from './random/RandomDiceSource';

// Dice and rolls
export { Die, type DieColor, type DieValue, type Face, type Roll } from './dice/Die';
export { DIE_INDEXES, DiceSet, type DieIndex } from './dice/DiceSet';
export type { DiceSource, RollNumber } from './dice/DiceSource';
export * from './dice/combinations';
export { RollController } from './dice/RollController';

// Scoring
export { bonusesFor, legalBoxes, scoreFor, type Bonuses } from './scoring/scoring';
export { ScoringController, type ScoreOption } from './scoring/ScoringController';

// Result
export type { CardView } from './result/CardView';
export { Scorecard, type Totals } from './result/Scorecard';
export { ResultController } from './result/ResultController';

// Match
export { battle, duplicate, freeGame, type ModeRules, type SeatKind } from './match/modes';
export type { DiceSupply } from './match/DiceSupply';
export { OwnDice } from './match/OwnDice';
export { DuplicateScenario } from './match/DuplicateScenario';
export { standings, type Standing } from './match/standings';
export { Match, type MatchSetup, type Seat, type TurnPosition } from './match/Match';
export { TurnController, type TurnResult } from './match/TurnController';
export { firstSeat } from './match/order';

// Bots
export { checkParams, checkProfile, GROSS_REGRET, modeOf, resolve, type Horizon, type Profile, type ProfileParams, type RulesMode, type Tier } from './bot/profile';
export { fedor, iris, lekha, magistr, margo, roster, tema, zina } from './bot/roster';
export { startingTables, tablesFromData, type BotTables, type TableData } from './bot/tables';
export { classicTables } from './bot/data/classic';
export { colorTables } from './bot/data/color';
export { viewFor, type BotView } from './bot/BotView';
export { contributing } from './bot/naiveHold';
export { decisionSeeds, decisionStreams, moodSeed, moodStream, streamsFrom, type BotStreams, type DecisionSeeds } from './bot/streams';
export type { Mood } from './bot/mood';
export type { Reason, Randomness } from './bot/Decision';
export type { QuirkId } from './bot/profile';
export type { Action, Choice, Decision } from './bot/Decision';
export { Bot } from './bot/Bot';
export { BotTurnController, type BotQuestion, type BotStep } from './bot/BotTurnController';
export { decodeDecision, decodeRequest, encodeRequest, WireError, type BotRequest, type CardData, type DecodedRequest } from './bot/wire';
export { Answerer } from './bot/Answerer';
// The bot's own value of a box (§8.3) — for the simulator's measurements (step 013), not for play.
export { boxValue, type ValueContext } from './bot/value';
