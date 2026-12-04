import { Answerer, BotTurnController, Match, TurnController, classicRules, encodeRequest, freeGame, magistr, moodSeed, type BotRequest } from '@yacht/engine';
import { describe, expect, it } from 'vitest';
import { serve } from '../../../src/bot/protocol';

/** The Magister's first decision of a solo Classic match. */
function firstRequest(): BotRequest {
  const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 42 });
  const bots = new BotTurnController(match, new TurnController(match));
  bots.apply(null);
  const q = bots.question();
  if (!q) throw new Error('a rolled turn asks a question');
  return encodeRequest(q, magistr.id, moodSeed(42, 0));
}

describe('the worker’s envelope (011)', () => {
  it('a request is answered with its decision, under its id', () => {
    const request = firstRequest();
    const reply = serve({ id: 7, request }, new Answerer());
    expect(reply).toEqual({ id: 7, decision: new Answerer().answer(request) });
  });

  it('a malformed request is answered with an error, under its id', () => {
    const reply = serve({ id: 3, request: { ...firstRequest(), profile: 'nobody' } }, new Answerer());
    expect(reply).toMatchObject({ id: 3, error: expect.stringMatching(/^WireError: /) });
  });

  it.each([null, 'hello', {}, { id: -1 }, { id: 1.5 }, { id: '1' }])('a message without a readable id (%j) gets an error without one', (message) => {
    expect(serve(message, new Answerer())).toMatchObject({ id: null, error: expect.any(String) });
  });
});
