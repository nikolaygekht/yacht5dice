// Entity (rule): a kept match (D-047) — the new game's setup, the match's seed and every action in
// the order it was taken: a roll with the dice kept from the last one (a bit a die), a write with
// its box; the person's and the bots' alike. The engine turns it back into the match (replay.ts).
// What is read back from storage is checked whole, and anything else is refused.
import type { BoxId } from '@yacht/engine';
import { rulesConfig, type RulesName } from '../launch';
import { isOpponent } from '../match/lineUp';
import { NAME_MAX, type Players, type Setup } from '../menu/setup';

export type Act = { readonly kind: 'roll'; readonly keep: number } | { readonly kind: 'write'; readonly box: BoxId };

export interface MatchRecord {
  readonly format: 1;
  readonly setup: Setup;
  readonly seed: number;
  readonly acts: readonly Act[];
}

const MODES = ['freeGame', 'battle', 'duplicate'] as const;
const RULES: readonly RulesName[] = ['classic', 'color'];
const PLAYERS: readonly Players[] = ['solo', 'faceToFace'];
/** A die's bit set: 0 … 30 — all five kept leaves nothing to roll. */
const ALL_KEPT = 31;

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const oneOf = <T extends string>(x: unknown, values: readonly T[]): x is T => typeof x === 'string' && (values as readonly string[]).includes(x);
const name = (x: unknown): x is string => typeof x === 'string' && x.length <= NAME_MAX;

/** `data` as a kept match, or null if any part of it is not one. */
export function parseRecord(data: unknown): MatchRecord | null {
  if (!isRecord(data) || data.format !== 1) return null;
  const { setup, seed, acts } = data;
  if (!isRecord(setup) || !oneOf(setup.mode, MODES) || !oneOf(setup.rules, RULES) || !oneOf(setup.players, PLAYERS)) return null;
  if (typeof setup.opponent !== 'string' || !isOpponent(setup.opponent)) return null;
  const names = setup.names;
  if (!Array.isArray(names) || names.length !== 2 || !name(names[0]) || !name(names[1])) return null;
  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > 0xffff_ffff) return null;
  if (!Array.isArray(acts)) return null;
  const boxes = rulesConfig(setup.rules).boxes as readonly string[];
  const parsed: Act[] = [];
  for (const a of acts as unknown[]) {
    if (!isRecord(a)) return null;
    if (a.kind === 'roll' && typeof a.keep === 'number' && Number.isInteger(a.keep) && a.keep >= 0 && a.keep < ALL_KEPT) parsed.push({ kind: 'roll', keep: a.keep });
    else if (a.kind === 'write' && typeof a.box === 'string' && boxes.includes(a.box)) parsed.push({ kind: 'write', box: a.box as BoxId });
    else return null;
  }
  return {
    format: 1,
    setup: { mode: setup.mode, rules: setup.rules, opponent: setup.opponent, players: setup.players, names: [names[0] as string, names[1] as string] },
    seed,
    acts: parsed,
  };
}
