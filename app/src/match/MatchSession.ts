// Controller: plays a match of the line-up (GAME-DESIGN §2, §7.1–7.2) and gives back the screen's
// view. The person's commands as in step 010 — roll, opening the turn when none is open; hold and
// release a die; write a box; play again with a fresh seed. After the person writes, every bot turn
// due is played (step 012, D-028): its question goes to the Decider, the answer and a beat of the pace
// are awaited together, the step is shown, and the listeners told; skip ends the beats for the rest of
// that turn. A decision refused — a bug — writes the dice in the box that scores most (D-034). A
// session closed — the match left (D-041) — plays no step more and tells no one. Each match plays the
// line-up in its own turn order: face to face, who moves first is drawn from that match's seed, again
// on Play again (D-042). The rules are the engine's: a command they refuse throws, and the selection
// never sends one.
import {
  BotTurnController,
  Match,
  ScoringController,
  TurnController,
  encodeRequest,
  moodSeed,
  type BotStep,
  type DiceSet,
  type Roll,
  type ModeRules,
  type ScoreOption,
  type Seat,
  type TurnPosition,
} from '@yacht/engine';
import type { Decider } from '../bot/Decider';
import { rulesConfig, type RulesName } from '../launch';
import type { SeedSource } from '../seed';
import type { BotShown } from './botTurnView';
import { inTurnOrder, modeRules, profileOf, seatKinds, type LineUp } from './lineUp';
import { matchView, type MatchView, type Shown } from './matchView';
import type { Pace } from './Pace';
import type { Command } from './selection';

export interface SessionSetup {
  readonly rules: RulesName;
  /** As set up; each match puts it in turn order. */
  readonly lineUp: LineUp;
  readonly debug: boolean;
  readonly seed: number;
  /** Where the seed of the next match comes from. */
  readonly seeds: SeedSource;
  /** Where the bots' decisions come from: a worker, or the page. */
  readonly decider: Decider;
  readonly pace: Pace;
  /** The line-up's mode by default; a test gives a scripted one. */
  readonly mode?: ModeRules;
}

export class MatchSession {
  readonly rules: RulesName;
  readonly #setup: SessionSetup;
  readonly #listeners = new Set<() => void>();
  #seed: number;
  /** The line-up in the turn order of the match being played. */
  #lineUp: LineUp;
  #match: Match;
  #turns: TurnController;
  #shown: { bot: BotShown | null; last: (ScoreOption | null)[] };
  /** The bots' turns being played, if any. */
  #playing: Promise<void> = Promise.resolve();
  #skipping = false;
  #skipped: () => void = () => {};
  #closed = false;

  constructor(setup: SessionSetup) {
    this.rules = setup.rules;
    this.#setup = setup;
    this.#seed = setup.seed;
    this.#lineUp = inTurnOrder(setup.lineUp, this.#seed);
    this.#match = this.#newMatch();
    this.#turns = new TurnController(this.#match);
    this.#shown = this.#nothingShown();
  }

  /** The seed of the match being played. */
  get seed(): number {
    return this.#seed;
  }

  get view(): MatchView {
    const { rules, debug } = this.#setup;
    const shown: Shown = { bot: this.#shown.bot, last: this.#shown.last };
    return matchView(this.#match, this.#turns.turn, { rules, lineUp: this.#lineUp, debug }, shown);
  }

  /** `listener` is called after every change the session makes on its own; returns the unsubscribe. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Resolves once no bot turn is being played. */
  idle(): Promise<void> {
    return this.#playing;
  }

  /**
   * The match is left (D-041): a bot turn under way stops at its next step — a decision already asked
   * for is answered and dropped, no other is asked — and no listener is told again.
   */
  close(): void {
    this.#closed = true;
    this.#listeners.clear();
    this.#skipping = true;
    this.#skipped();
  }

  run(command: Command): MatchView {
    switch (command.kind) {
      case 'roll':
        (this.#turns.turn ?? this.#turns.begin()).roll();
        break;
      case 'hold':
        this.#dice().get(command.die).hold();
        break;
      case 'release':
        this.#dice().get(command.die).release();
        break;
      case 'write': {
        const seat = (this.#match.current as TurnPosition).seat; // a write needs an open turn
        this.#turns.finish(command.box);
        this.#shown.last[seat] = { box: command.box, score: this.#match.seats[seat]?.card.score(command.box) ?? 0 };
        this.#playing = this.#playBots(this.#match);
        break;
      }
      case 'skip':
        this.#skipping = true;
        this.#skipped();
        break;
      case 'again':
        this.#seed = this.#setup.seeds();
        this.#lineUp = inTurnOrder(this.#setup.lineUp, this.#seed);
        this.#match = this.#newMatch();
        this.#turns = new TurnController(this.#match);
        this.#shown = this.#nothingShown();
        this.#endSkip();
        this.#playing = Promise.resolve();
        break;
    }
    this.#tell();
    return this.view;
  }

  /** Every bot turn due in `match`, one after another, while it is still the match played. */
  async #playBots(match: Match): Promise<void> {
    while (!match.isOver && match.onTurn.kind === 'bot') {
      if (!(await this.#playBotTurn(match))) return;
    }
  }

  /** One bot turn, a beat a step; false if the match was replaced meanwhile. */
  async #playBotTurn(match: Match): Promise<boolean> {
    const live = () => !this.#closed && this.#match === match;
    const seat = (match.current as TurnPosition).seat;
    const who = this.#lineUp.seats[seat];
    if (who?.kind !== 'bot') throw new Error(`seat ${seat} is the engine's bot but not the line-up's`);
    const profile = profileOf(who.id);
    const bots = new BotTurnController(match, this.#turns);
    const show = (bot: BotShown | null) => {
      this.#shown.bot = bot;
      this.#tell();
    };
    const empty: BotShown = { seat, rollsUsed: 0, dice: null, kept: 0, decision: null, options: [] };

    this.#endSkip();
    show(empty);
    let shown = empty;
    for (;;) {
      const question = bots.question();
      if (question === null) {
        await this.#beat();
        if (!live()) return false;
        const step = bots.apply(null); // the first roll: nothing to decide
        shown = { ...empty, rollsUsed: 1, dice: rolled(step) };
        show(shown);
        continue;
      }
      const request = encodeRequest(question, profile.id, moodSeed(match.seed, seat));
      const [decision] = await Promise.all([this.#setup.decider.decide(request).catch(() => null), this.#beat()]);
      if (!live()) return false;
      const dice = (this.#turns.turn?.dice as DiceSet).values; // a question is asked only after a roll
      const options = new ScoringController(match.rules).options(dice, (match.seats[seat] as Seat).card);
      if (decision === null) {
        // D-034: the dumbest legal move — the box that scores most, ties in card order
        const best = options.reduce((a, b) => (b.score > a.score ? b : a));
        this.#turns.finish(best.box);
        this.#shown.last[seat] = best;
      } else if (decision.action.kind === 'hold') {
        shown = { ...shown, kept: decision.action.mask, decision, options };
        show(shown);
        await this.#beat();
        if (!live()) return false;
        const step = bots.apply(decision);
        shown = { ...shown, rollsUsed: (shown.rollsUsed + 1) as 2 | 3, dice: rolled(step) };
        show(shown);
        continue;
      } else {
        bots.apply(decision);
        this.#shown.last[seat] = { box: decision.action.box, score: match.seats[seat]?.card.score(decision.action.box) ?? 0 };
        show({ ...shown, kept: 0, decision, options });
      }
      await this.#beat();
      if (!live()) return false;
      show(null);
      return true;
    }
  }

  /** One beat of the pace — none once skip was asked for this turn. */
  #beat(): Promise<void> {
    if (this.#skipping) return Promise.resolve();
    return Promise.race([this.#setup.pace.wait(), new Promise<void>((resolve) => (this.#skipped = resolve))]);
  }

  #endSkip(): void {
    this.#skipping = false;
    this.#skipped = () => {};
  }

  #tell(): void {
    for (const listener of this.#listeners) listener();
  }

  #nothingShown(): { bot: BotShown | null; last: (ScoreOption | null)[] } {
    return { bot: null, last: this.#lineUp.seats.map(() => null) };
  }

  #newMatch(): Match {
    const { rules, mode } = this.#setup;
    return new Match({ rules: rulesConfig(rules), mode: mode ?? modeRules(this.#lineUp.mode), lineUp: seatKinds(this.#lineUp), seed: this.#seed });
  }

  #dice() {
    const dice = this.#turns.turn?.dice;
    if (!dice) throw new Error('no dice on the table: hold and release come after a roll');
    return dice;
  }
}

/** The dice of a step that rolled: the first roll, or a hold and roll. */
function rolled(step: BotStep): Roll {
  if (step.kind !== 'rolled') throw new Error('a roll was asked for and the bot scored');
  return step.dice;
}
