// Controller: one bot's turn on screen (step 012, D-028), a beat a step — the first roll; then each
// decision asked of the Decider while a beat of the pace passes, shown, and applied; the write shown
// for a last beat; a beat after a roll lasts until its dice land (D-059). Skip ends the beats for the rest of the turn; cancel — the match left or replaced
// (D-041) — stops it at its next step for good, a decision already asked for answered and dropped. A
// decision refused — a bug — writes the dice in the box that scores most (D-034). It owns its waits,
// so their cancellation is its own; what is shown and what was written go to the screen it is given.
import { BotTurnController, DIE_INDEXES, ScoringController, encodeRequest, moodSeed, type BotStep, type DiceSet, type Match, type Roll, type ScoreOption, type Seat, type TurnController, type TurnPosition, type TurnResult } from '@yacht/engine';
import type { Decider } from '../bot/Decider';
import type { BotShown } from './botTurnView';
import type { Pace } from './Pace';
import { landingMs, rollMotion } from './rollMotion';

/** Where the turn is shown: each step; each roll with the dice it kept, and the write — before the step that shows them. */
export interface BotTurnScreen {
  show(shown: BotShown | null): void;
  rolled(keep: number): void;
  wrote(result: TurnResult): void;
}

export class BotTurnPlayer {
  readonly #decider: Decider;
  readonly #pace: Pace;
  #skipping = false;
  #skipped: () => void = () => {};
  #cancelled = false;

  constructor(decider: Decider, pace: Pace) {
    this.#decider = decider;
    this.#pace = pace;
  }

  /** No more beats in the turn being played. */
  skip(): void {
    this.#skipping = true;
    this.#skipped();
  }

  /** No more steps, for good: the beat waited on ends at once. */
  cancel(): void {
    this.#cancelled = true;
    this.skip();
  }

  /** The bot's turn due in `match`, by the profile `profile`; its result, or null if cancelled. */
  async play(match: Match, turns: TurnController, profile: string, screen: BotTurnScreen): Promise<TurnResult | null> {
    const { round, seat } = match.current as TurnPosition; // a bot's turn is due
    const bots = new BotTurnController(match, turns);
    const empty: BotShown = { round, seat, rollsUsed: 0, dice: null, kept: 0, decision: null, options: [] };
    this.#skipping = false;
    this.#skipped = () => {};

    screen.show(empty);
    let shown = empty;
    /** The landing of the dice just rolled: the next beat lasts at least that long (D-059). */
    let landing = 0;
    for (;;) {
      const question = bots.question();
      if (question === null) {
        await this.#beat();
        if (this.#cancelled) return null;
        shown = { ...empty, rollsUsed: 1, dice: rolled(bots.apply(null)) }; // the first roll: nothing to decide
        screen.rolled(0);
        screen.show(shown);
        // held a beat more than the later rolls, which follow a beat showing what is kept (D-049)
        await this.#beat(landingMs(DIE_INDEXES.length));
        if (this.#cancelled) return null;
        continue;
      }
      const request = encodeRequest(question, profile, moodSeed(match.seed, seat));
      const [decision] = await Promise.all([this.#decider.decide(request).catch(() => null), this.#beat(landing)]);
      if (this.#cancelled) return null;
      const dice = (turns.turn?.dice as DiceSet).values; // a question is asked only after a roll
      const options = new ScoringController(match.rules).options(dice, (match.seats[seat] as Seat).card);
      let result: TurnResult;
      if (decision === null) {
        // D-034: the dumbest legal move — the box that scores most, ties in card order
        result = turns.finish(options.reduce((a, b) => (b.score > a.score ? b : a), options[0] as ScoreOption).box);
        screen.wrote(result);
      } else if (decision.action.kind === 'hold') {
        shown = { ...shown, kept: decision.action.mask, decision, options };
        screen.show(shown);
        await this.#beat();
        if (this.#cancelled) return null;
        shown = { ...shown, rollsUsed: (shown.rollsUsed + 1) as 2 | 3, dice: rolled(bots.apply(decision)) };
        screen.rolled(decision.action.mask);
        screen.show(shown);
        landing = rollMotion(0, decision.action.mask).landed;
        continue;
      } else {
        const step = bots.apply(decision);
        result = (step as Extract<BotStep, { kind: 'scored' }>).result;
        screen.wrote(result);
        screen.show({ ...shown, kept: 0, decision, options });
      }
      await this.#beat();
      if (this.#cancelled) return null;
      screen.show(null);
      return result;
    }
  }

  /** One beat of the pace, no shorter than `atLeast` — none once skip was asked for this turn. */
  #beat(atLeast = 0): Promise<void> {
    if (this.#skipping) return Promise.resolve();
    return Promise.race([this.#pace.wait(atLeast), new Promise<void>((resolve) => (this.#skipped = resolve))]);
  }
}

/** The dice of a step that rolled: the first roll, or a hold and roll. */
function rolled(step: BotStep): Roll {
  if (step.kind !== 'rolled') throw new Error('a roll was asked for and the bot scored');
  return step.dice;
}
