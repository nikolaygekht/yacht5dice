// Controller: decides in the page, through the same Answerer as the worker — the same decisions. The
// worker's fallback (D-030) and the reference in the deciders' contract tests.
import { Answerer, type BotRequest, type Decision } from '@yacht/engine';
import type { Decider } from './Decider';

export class LocalDecider implements Decider {
  readonly #answerer = new Answerer();

  async decide(request: BotRequest): Promise<Decision> {
    return this.#answerer.answer(request);
  }
}
