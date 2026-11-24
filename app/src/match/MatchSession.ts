// Controller: plays one person's match (GAME-DESIGN §2, §7.1) — rolls, opening the turn when none
// is open; holds and releases a die; writes a box; plays again with a fresh seed — and gives back
// the screen's view. The rules are the engine's: a command they refuse throws, and the selection
// (selection.ts) never sends one.
import { Match, TurnController, freeGame, type ModeRules } from '@yacht/engine';
import { rulesConfig, type RulesName } from '../launch';
import type { SeedSource } from '../seed';
import { matchView, type MatchView } from './matchView';
import type { Command } from './selection';

export interface SessionSetup {
  readonly rules: RulesName;
  readonly seed: number;
  /** Where the seed of the next match comes from. */
  readonly seeds: SeedSource;
  /** Free game by default; a test gives a scripted one. */
  readonly mode?: ModeRules;
}

export class MatchSession {
  readonly rules: RulesName;
  readonly #seeds: SeedSource;
  readonly #mode: ModeRules;
  #seed: number;
  #match: Match;
  #turns: TurnController;

  constructor({ rules, seed, seeds, mode = freeGame }: SessionSetup) {
    this.rules = rules;
    this.#seeds = seeds;
    this.#mode = mode;
    this.#seed = seed;
    this.#match = this.#newMatch();
    this.#turns = new TurnController(this.#match);
  }

  /** The seed of the match being played. */
  get seed(): number {
    return this.#seed;
  }

  get view(): MatchView {
    return matchView(this.#match, this.#turns.turn, this.rules);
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
      case 'write':
        this.#turns.finish(command.box);
        break;
      case 'again':
        this.#seed = this.#seeds();
        this.#match = this.#newMatch();
        this.#turns = new TurnController(this.#match);
        break;
    }
    return this.view;
  }

  #newMatch(): Match {
    return new Match({ rules: rulesConfig(this.rules), mode: this.#mode, lineUp: ['human'], seed: this.#seed });
  }

  #dice() {
    const dice = this.#turns.turn?.dice;
    if (!dice) throw new Error('no dice on the table: hold and release come after a roll');
    return dice;
  }
}
