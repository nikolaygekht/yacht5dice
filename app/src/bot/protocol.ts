// Entity (rule): the bot worker's envelope (step 011) — a request goes in under an id, its decision
// or an error comes back under the same id. serve() is the worker's whole logic, so it is tested in
// Node; bot.worker.ts only wires it to the worker's messages.
import type { Answerer, BotRequest, Decision } from '@yacht/engine';

export interface RequestMessage {
  readonly id: number;
  readonly request: BotRequest;
}

export type ReplyMessage =
  | { readonly id: number; readonly decision: Decision }
  /** id null: the message had no id to answer under. */
  | { readonly id: number | null; readonly error: string };

export function serve(message: unknown, answerer: Answerer): ReplyMessage {
  const id = idOf(message);
  if (id === null) return { id, error: 'a message without an id' };
  try {
    return { id, decision: answerer.answer((message as { request?: unknown }).request) };
  } catch (e) {
    if (e instanceof Error) return { id, error: `${e.name}: ${e.message}` };
    throw e;
  }
}

/** The message's id: a non-negative integer, or null. */
export function idOf(message: unknown): number | null {
  if (typeof message !== 'object' || message === null) return null;
  const { id } = message as { id?: unknown };
  return typeof id === 'number' && Number.isInteger(id) && id >= 0 ? id : null;
}
