// Controller: plays a match of the line-up (GAME-DESIGN §2, §7.1–7.2) and gives the screen its view.
// The person's commands as in step 010 — roll, opening the turn when none is open; hold and release a
// die; write a box; play again with a fresh seed. After the person writes, every bot turn due is
// played by a BotTurnPlayer (step 012, D-028; step 019), each step shown and the listeners told; skip
// ends its beats for the rest of that turn. What each write was is the engine's result, a person's
// and a bot's alike. A session closed — the match left (D-041) — plays no step more and tells no one.
// Each match plays the line-up in its own turn order: face to face, who moves first is drawn from
// that match's seed, again on Play again (D-042). The rules are the engine's: a command they refuse
// throws, and the selection never sends one.
import { Match, TurnController, type ModeRules, type ScoreOption, type TurnPosition, type TurnResult } from '@yacht/engine';
import type { Decider } from '../bot/Decider';
import { rulesConfig, type RulesName } from '../launch';
import type { SeedSource } from '../seed';
import { BotTurnPlayer, type BotTurnScreen } from './BotTurnPlayer';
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
  /** Plays this match's bot turns; a new one for each match, the old one cancelled. */
  #player: BotTurnPlayer;
  /** The bots' turns being played, if any. */
  #playing: Promise<void> = Promise.resolve();

  constructor(setup: SessionSetup) {
    this.rules = setup.rules;
    this.#setup = setup;
    this.#seed = setup.seed;
    this.#lineUp = inTurnOrder(setup.lineUp, this.#seed);
    this.#match = this.#newMatch();
    this.#turns = new TurnController(this.#match);
    this.#shown = this.#nothingShown();
    this.#player = new BotTurnPlayer(setup.decider, setup.pace);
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
    this.#listeners.clear();
    this.#player.cancel();
  }

  /** Carries out the command; the listeners are told, and read `view` again. */
  run(command: Command): void {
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
      case 'write':
        this.#wrote(this.#turns.finish(command.box));
        this.#playing = this.#playBots();
        break;
      case 'skip':
        this.#player.skip();
        break;
      case 'again':
        this.#player.cancel();
        this.#player = new BotTurnPlayer(this.#setup.decider, this.#setup.pace);
        this.#seed = this.#setup.seeds();
        this.#lineUp = inTurnOrder(this.#setup.lineUp, this.#seed);
        this.#match = this.#newMatch();
        this.#turns = new TurnController(this.#match);
        this.#shown = this.#nothingShown();
        this.#playing = Promise.resolve();
        break;
    }
    this.#tell();
  }

  /** Every bot turn due, one after another, by this match's player — until it is cancelled. */
  async #playBots(): Promise<void> {
    const [match, turns, player] = [this.#match, this.#turns, this.#player];
    const screen: BotTurnScreen = {
      show: (bot) => {
        this.#shown.bot = bot;
        this.#tell();
      },
      wrote: (result) => this.#wrote(result),
    };
    while (!match.isOver && match.onTurn.kind === 'bot') {
      const seat = (match.current as TurnPosition).seat;
      const who = this.#lineUp.seats[seat];
      if (who?.kind !== 'bot') throw new Error(`seat ${seat} is the engine's bot but not the line-up's`);
      if ((await player.play(match, turns, profileOf(who.id).id, screen)) === null) return;
    }
  }

  /** A turn written: the seat's last write, as the engine says it was. */
  #wrote({ seat, box, score }: TurnResult): void {
    this.#shown.last[seat] = { box, score };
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
