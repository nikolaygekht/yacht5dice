// Boundary (interface): where the bot's decisions come from — a worker, or the page itself. What the
// match session (step 012) depends on; narrow enough to fake in three lines.
import type { BotRequest, Decision } from '@yacht/engine';

export interface Decider {
  decide(request: BotRequest): Promise<Decision>;
}
