// Boundary: the bot's Web Worker (step 011) — every message is a request, answered by serve(). The
// only place a worker's own scope appears.
import { Answerer } from '@yacht/engine';
import { serve } from './protocol';

const answerer = new Answerer();
self.onmessage = (event: MessageEvent) => self.postMessage(serve(event.data, answerer));
