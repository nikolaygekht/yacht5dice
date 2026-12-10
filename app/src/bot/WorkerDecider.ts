// Controller: decides through a bot worker (step 011). Sends each request under its own id, matches
// the reply by id, and decodes it at the edge against its request (decodeDecision). Once the worker
// fails — no worker at all, an error event, a message it cannot read, a malformed reply, a reply that
// is an error, a request it cannot be sent — every pending and later request goes to the fallback,
// for the rest of the session: no retry, no timeout (D-030). A reply under an id no longer pending
// (a second reply) is dropped. `onFail` is told once, at the fail-over, so the composition root can
// terminate the worker (step 012).
import { decodeDecision, type BotRequest, type Decision } from '@yacht/engine';
import type { Decider } from './Decider';
import { idOf, type RequestMessage } from './protocol';

/** What WorkerDecider needs of a Worker — a real Worker is one. */
export interface BotPort {
  postMessage(message: RequestMessage): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

interface Pending {
  readonly request: BotRequest;
  readonly resolve: (decision: Decision) => void;
  readonly reject: (reason: unknown) => void;
}

export class WorkerDecider implements Decider {
  #port: BotPort | null;
  readonly #fallback: Decider;
  readonly #onFail: () => void;
  readonly #pending = new Map<number, Pending>();
  #next = 0;

  /** `port` null: the worker could not be built — the fallback decides from the start. */
  constructor(port: BotPort | null, fallback: Decider, onFail: () => void = () => {}) {
    this.#port = port;
    this.#fallback = fallback;
    this.#onFail = onFail;
    if (port) {
      port.onmessage = (event) => this.#reply(event.data);
      port.onmessageerror = () => this.#fail();
      port.onerror = () => this.#fail();
    }
  }

  decide(request: BotRequest): Promise<Decision> {
    const port = this.#port;
    if (!port) return this.#fallback.decide(request);
    const id = this.#next++;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { request, resolve, reject });
      try {
        port.postMessage({ id, request });
      } catch {
        this.#fail(); // it cannot be sent: a worker that cannot take our requests has failed
      }
    });
  }

  #reply(data: unknown): void {
    const id = idOf(data);
    if (id === null) return this.#fail();
    const pending = this.#pending.get(id);
    if (!pending) return; // answered already
    let decision: Decision;
    try {
      decision = decodeDecision((data as { decision?: unknown }).decision, pending.request);
    } catch {
      return this.#fail(); // an error reply has no decision: it fails here too
    }
    this.#pending.delete(id);
    pending.resolve(decision);
  }

  #fail(): void {
    const port = this.#port;
    if (!port) return;
    port.onmessage = port.onmessageerror = port.onerror = null;
    this.#port = null;
    this.#onFail();
    const pending = [...this.#pending.values()];
    this.#pending.clear();
    for (const p of pending) this.#fallback.decide(p.request).then(p.resolve, p.reject);
  }
}
