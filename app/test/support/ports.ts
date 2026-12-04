// Test seam: a bot worker in the page's own thread. Messages pass both ways through structuredClone,
// a turn of the event loop later, so anything that would not survive postMessage fails here first;
// the worker's side is the real serve() over a real Answerer. `respond` may be overridden to play a
// worker that misbehaves (DESIGN.md §Seams).
import { Answerer } from '@yacht/engine';
import { serve, type RequestMessage } from '../../src/bot/protocol';
import type { BotPort } from '../../src/bot/WorkerDecider';

export class InProcessPort implements BotPort {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onmessageerror: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  /** Requests received so far. */
  received = 0;
  readonly #answerer = new Answerer();

  postMessage(message: RequestMessage): void {
    const sent = structuredClone(message);
    const n = ++this.received;
    setTimeout(() => this.respond(n, sent), 0);
  }

  /** The worker's side: by default, serve the request and reply. */
  protected respond(_n: number, message: RequestMessage): void {
    this.reply(this.served(message));
  }

  /** What a healthy worker replies to `message`. */
  protected served(message: RequestMessage): unknown {
    return serve(message, this.#answerer);
  }

  reply(data: unknown): void {
    this.onmessage?.(new MessageEvent('message', { data: structuredClone(data) }));
  }

  fail(): void {
    this.onerror?.(new ErrorEvent('error', { message: 'the worker died' }));
  }
}
