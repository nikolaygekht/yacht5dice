// Test harness (step 011): a bot worker that serves its first 49 requests, then throws, uncaught, on
// the 50th — a real worker's real error event, for the fallback to take over (D-030). Nothing here
// ships.
import { Answerer } from '@yacht/engine';
import { serve } from '../../app/src/bot/protocol';

const answerer = new Answerer();
let received = 0;
self.onmessage = (event: MessageEvent) => {
  received += 1;
  if (received === 50) throw new Error('the worker dies on its 50th request');
  self.postMessage(serve(event.data, answerer));
};
