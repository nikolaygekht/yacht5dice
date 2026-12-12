// Test harness (step 012's gate): a Battle played by the engine directly, in Node — the person by the
// e2e's fixed policy (roll once, write the first box the rules allow, in card order), the bot by
// BotTurnController.step, the path the simulator calibrated. The bot's card, box by box in card
// order, is what the app's worker must have given it. Bundled with the engine at test time; nothing
// here ships.
import {
  Bot,
  BotTurnController,
  Match,
  ScoringController,
  TurnController,
  battle,
  classicRules,
  duplicate,
  classicTables,
  colorRules,
  colorTables,
  moodStream,
  roster,
  tablesFromData,
  type DiceSet,
  type Profile,
  type Scorecard,
} from '@yacht/engine';

const RULES = { classic: [classicRules, classicTables], color: [colorRules, colorTables] } as const;

/** The bot's score in every box, in card order, at the match's end — a Battle, or a Duplicate (016). */
export function botCard(rules: 'classic' | 'color', opponent: string, seed: number, mode: 'battle' | 'duplicate' = 'battle'): (number | null)[] {
  const [config, data] = RULES[rules];
  const profile = roster.find((p) => p.id === opponent) as Profile;
  const match = new Match({ rules: config, mode: mode === 'duplicate' ? duplicate : battle, lineUp: ['human', 'bot'], seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const bot = new Bot(profile, config, tablesFromData(config, data), moodStream(seed, 1));
  const scoring = new ScoringController(config);
  while (!match.isOver) {
    const roll = turns.begin();
    roll.roll();
    const [first] = scoring.options((roll.dice as DiceSet).values, match.seats[0]?.card as Scorecard);
    turns.finish((first as { box: (typeof config.boxes)[number] }).box);
    while (!match.isOver && match.onTurn.kind === 'bot') bots.step(bot);
  }
  const card = match.seats[1]?.card as Scorecard;
  return config.boxes.map((box) => card.score(box));
}
