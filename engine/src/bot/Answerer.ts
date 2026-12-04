// Controller: one request in, one decision out — the whole of what a bot deciding apart from the
// page does (a Web Worker, step 011). Decodes the request (wire.ts), builds the profile's bot for
// the rules with the request's mood, and decides with the request's streams. Keeps nothing between
// requests but the tables, built once per rules from the shipped data; a bot per request is cheap —
// its mood is one draw, its dice space the module's (spaceFor).
import { classicTables } from './data/classic';
import { colorTables } from './data/color';
import { Bot } from './Bot';
import type { Decision } from './Decision';
import type { RulesMode } from './profile';
import { modeOf } from './profile';
import { tablesFromData, type BotTables } from './tables';
import { decodeRequest } from './wire';

const DATA = { classic: classicTables, color: colorTables } as const;

export class Answerer {
  readonly #tables = new Map<RulesMode, BotTables>();

  /** Throws a WireError for data that is not a request. */
  answer(data: unknown): Decision {
    const { profile, rules, view, mood, streams } = decodeRequest(data);
    const mode = modeOf(rules);
    let tables = this.#tables.get(mode);
    if (!tables) {
      tables = tablesFromData(rules, DATA[mode]);
      this.#tables.set(mode, tables);
    }
    return new Bot(profile, rules, tables, mood).decide(view, streams);
  }
}
