// The deciders (step 011): in the page or through a worker, the bot decides as the direct path does
// — the same steps, number for number, over whole matches (layer 2); and a worker that misbehaves is
// replaced by the page for the rest of the session, the decisions unchanged (layer 3, D-030).
import {
  BotTurnController,
  Match,
  TurnController,
  classicRules,
  classicTables,
  colorRules,
  colorTables,
  encodeRequest,
  freeGame,
  lekha,
  magistr,
  margo,
  moodSeed,
  type BotRequest,
  type Decision,
} from '@yacht/engine';
import { describe, expect, it } from 'vitest';
import type { Decider } from '../../../src/bot/Decider';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import type { RequestMessage } from '../../../src/bot/protocol';
import { WorkerDecider, type BotPort } from '../../../src/bot/WorkerDecider';
import { decidedSteps, directSteps } from '../../support/botMatch';
import { InProcessPort } from '../../support/ports';

/** Compile-time: a real Worker is a BotPort, as 012's composition root will hand it over. */
export function realWorkerIsAPort(worker: Worker): BotPort {
  return worker;
}

/** The page, counting what it is asked: the fallback's use is the requirement (D-030). */
class CountingDecider implements Decider {
  readonly #local = new LocalDecider();
  asked = 0;
  decide(request: BotRequest): Promise<Decision> {
    this.asked += 1;
    return this.#local.decide(request);
  }
}

const SEED = 20261203;
const reference = directSteps(classicRules, classicTables, lekha, SEED);

describe('the deciders’ contract: a match decided through them is the direct path’s (layer 2)', { timeout: 60_000 }, () => {
  const deciders: [string, () => Decider][] = [
    ['in the page', () => new LocalDecider()],
    ['through a worker', () => new WorkerDecider(new InProcessPort(), new LocalDecider())],
  ];

  it.each(deciders)('%s: Lenny against Timmy, Classic', async (_name, make) => {
    expect(await decidedSteps(classicRules, lekha, SEED, make())).toEqual(reference);
  });

  it.each(deciders)('%s: Margo against Timmy, Color — the standings, the colour boxes', async (_name, make) => {
    expect(await decidedSteps(colorRules, margo, SEED, make())).toEqual(directSteps(colorRules, colorTables, margo, SEED));
  });

  it('through a worker, two requests at once are each answered with their own decision', async () => {
    const requests = [1, 2].map((seed) => {
      const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed });
      const bots = new BotTurnController(match, new TurnController(match));
      bots.apply(null);
      return encodeRequest(bots.question() ?? fail(), magistr.id, moodSeed(seed, 0));
    });
    const local = new LocalDecider();
    const worker = new WorkerDecider(new InProcessPort(), local);
    const [a, b] = await Promise.all(requests.map((r) => worker.decide(r)));
    expect([a, b]).toEqual(await Promise.all(requests.map((r) => local.decide(r))));
    expect(a).not.toEqual(b);
  });
});

/**
 * A worker that behaves until its `from`-th request, then does `fault` instead of answering;
 * `healthy` is what it would have replied.
 */
/** A healthy reply whose alternatives also offer to write the first box the request's card has written. */
function withWrittenAlternative(m: RequestMessage, reply: unknown): unknown {
  const written = (m.request.view.card.scores[0] ?? fail())[0]; // the fifth request comes after a write
  const r = reply as { id: number; decision: Decision };
  return { ...r, decision: { ...r.decision, alternatives: [{ action: { kind: 'score', box: written }, value: 0 }] } };
}

class FaultyPort extends InProcessPort {
  constructor(
    readonly from: number,
    readonly fault: (port: FaultyPort, message: RequestMessage, healthy: () => unknown) => void,
  ) {
    super();
  }
  protected override respond(n: number, message: RequestMessage): void {
    if (n >= this.from) this.fault(this, message, () => this.served(message));
    else super.respond(n, message);
  }
}

describe('a worker that misbehaves: the page decides from then on, the decisions unchanged (layer 3, D-030)', { timeout: 60_000 }, () => {
  const faults: [string, () => BotPort | null][] = [
    ['no worker could be built', () => null],
    ['an error event with a request pending', () => new FaultyPort(5, (port) => port.fail())],
    ['a message it cannot read (messageerror)', () => new FaultyPort(5, (port) => port.onmessageerror?.(new MessageEvent('messageerror')))],
    ['a malformed decision', () => new FaultyPort(5, (port, m) => port.reply({ id: m.id, decision: { action: { kind: 'hold', mask: 31 } } }))],
    ['an error reply', () => new FaultyPort(5, (port, m) => port.reply({ id: m.id, error: 'WireError: no' }))],
    ['a reply without an id', () => new FaultyPort(5, (port) => port.reply({ decision: null }))],
    // CODEX-REVIEW #4: the chosen action legal, an alternative not — once it was accepted, and the
    // screen threw while showing it; now it is refused like any bad reply (step 019)
    ['an alternative writing a box already written', () => new FaultyPort(5, (port, m, healthy) => port.reply(withWrittenAlternative(m, healthy())))],
  ];

  it.each(faults)('%s', async (_name, make) => {
    const page = new CountingDecider();
    const port = make();
    expect(await decidedSteps(classicRules, lekha, SEED, new WorkerDecider(port, page))).toEqual(reference);
    const decisions = reference.filter((s) => s.decision !== null).length;
    // from the fault on, every request was the page's
    expect(page.asked).toBe(port instanceof InProcessPort ? decisions - 4 : decisions);
  });

  it('an error event before any request: the page decides them all', async () => {
    const page = new CountingDecider();
    const port = new InProcessPort();
    const decider = new WorkerDecider(port, page);
    port.fail();
    expect(await decidedSteps(classicRules, lekha, SEED, decider)).toEqual(reference);
    expect(port.received).toBe(0);
  });

  it('a request that cannot be posted: the page takes it, and the rest', async () => {
    const page = new CountingDecider();
    const port = new InProcessPort();
    port.postMessage = () => {
      throw new DOMException('could not be cloned', 'DataCloneError');
    };
    expect(await decidedSteps(classicRules, lekha, SEED, new WorkerDecider(port, page))).toEqual(reference);
    expect(page.asked).toBe(reference.filter((s) => s.decision !== null).length);
  });

  it('a second reply, and a reply under an id never sent, are dropped: the worker keeps deciding', async () => {
    const page = new CountingDecider();
    const port = new FaultyPort(1, (p, _m, healthy) => {
      const reply = healthy();
      p.reply({ id: 999, decision: null });
      p.reply(reply);
      p.reply(reply);
    });
    expect(await decidedSteps(classicRules, lekha, SEED, new WorkerDecider(port, page))).toEqual(reference);
    expect(page.asked).toBe(0);
  });
});

describe('onFail: the composition root learns of the fail-over, to terminate the worker (step 012)', () => {
  it('is called once, at the first failure, however many follow', async () => {
    let failed = 0;
    const port = new InProcessPort();
    const decider = new WorkerDecider(port, new LocalDecider(), () => (failed += 1));
    port.fail();
    port.fail();
    port.onmessageerror?.(new MessageEvent('messageerror'));
    expect(failed).toBe(1);
    expect(await decidedSteps(classicRules, lekha, SEED, decider)).toEqual(reference);
    expect(failed).toBe(1);
  });

  it('is never called while the worker answers, nor when there was no worker to fail', async () => {
    let failed = 0;
    await decidedSteps(classicRules, lekha, SEED, new WorkerDecider(new InProcessPort(), new LocalDecider(), () => (failed += 1)));
    new WorkerDecider(null, new LocalDecider(), () => (failed += 1));
    expect(failed).toBe(0);
  });
});

function fail(): never {
  throw new Error('a rolled turn asks a question');
}
