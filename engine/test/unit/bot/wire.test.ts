import { describe, expect, it } from 'vitest';
import { Bot } from '../../../src/bot/Bot';
import type { BotQuestion } from '../../../src/bot/BotTurnController';
import type { Decision } from '../../../src/bot/Decision';
import { lekha, magistr } from '../../../src/bot/roster';
import { decisionSeeds, streamsFrom } from '../../../src/bot/streams';
import { startingTables } from '../../../src/bot/tables';
import { decodeDecision, decodeRequest, encodeRequest, WireError, type BotRequest } from '../../../src/bot/wire';
import type { Roll } from '../../../src/dice/Die';
import { createRng, type Rng } from '../../../src/random/rng';
import { Scorecard } from '../../../src/result/Scorecard';
import { posted } from '../../support/posted';
import { classicRules, colorRules } from '../../../src/rules/config';

const words = (rng: Rng, n = 3) => Array.from({ length: n }, () => rng.nextUint32());

const DICE: Roll = [
  { face: 6, color: 0 },
  { face: 6, color: 2 },
  { face: 3, color: 1 },
  { face: 4, color: 0 },
  { face: 6, color: 0 },
];

/** The bot's own card in round 4 of Color: three boxes written, one Yacht bonus. */
function ownCard(): Scorecard {
  const card = new Scorecard(colorRules);
  card.write('sixes', 24);
  card.write('yacht', 50);
  card.write('redFlush', 0);
  card.addYachtBonus();
  return card;
}

/** An opponent's card with a Color Yacht bonus. */
function opponentCard(): Scorecard {
  const card = new Scorecard(colorRules);
  card.write('aces', 3);
  card.write('blueFlush', 35);
  card.write('fullHouse', 25);
  card.write('chance', 22);
  card.addColorYachtBonus();
  return card;
}

function question(): BotQuestion {
  return {
    view: { rules: colorRules, dice: DICE, rollsUsed: 2, card: ownCard(), turnsLeft: 14, opponents: [opponentCard()] },
    seeds: decisionSeeds(2026, 1, 4, 2),
  };
}

const request = (): BotRequest => posted(encodeRequest(question(), 'lekha', 0xdead_beef));

describe('the wire — a question crosses as plain data and comes back whole (011)', () => {
  it('the request holds the profile, the rules by name, the mood’s and the decision’s seeds, the view — nothing else', () => {
    const r = request();
    expect(Object.keys(r).sort()).toEqual(['moodSeed', 'profile', 'rules', 'seeds', 'view']);
    expect(r.rules).toBe('color');
    expect(Object.keys(r.view).sort()).toEqual(['card', 'dice', 'opponents', 'rollsUsed', 'turnsLeft']);
  });

  it('decoded, the bot’s card has every score written, both bonus counts and the same totals', () => {
    const { view } = decodeRequest(request());
    expect(view.card.score('sixes')).toBe(24);
    expect(view.card.score('yacht')).toBe(50);
    expect(view.card.score('redFlush')).toBe(0);
    expect(view.card.score('aces')).toBeNull();
    expect(view.card.filled).toBe(3);
    expect(view.card.yachtBonuses).toBe(1);
    expect(view.card.colorYachtBonuses).toBe(0);
    expect(view.card.totals).toEqual(ownCard().totals);
  });

  it('decoded, the opponents’ cards come back in order, with their bonuses', () => {
    const { view } = decodeRequest(request());
    expect(view.opponents).toHaveLength(1);
    expect(view.opponents[0]?.score('blueFlush')).toBe(35);
    expect(view.opponents[0]?.colorYachtBonuses).toBe(1);
    expect(view.opponents[0]?.totals).toEqual(opponentCard().totals);
  });

  it('decoded, the rules are the engine’s own config, the dice and the counts as sent, the profile the roster’s', () => {
    const decoded = decodeRequest(request());
    expect(decoded.rules).toBe(colorRules);
    expect(decoded.view.rules).toBe(colorRules);
    expect(decoded.view.dice).toEqual(DICE);
    expect(decoded.view.rollsUsed).toBe(2);
    expect(decoded.view.turnsLeft).toBe(14);
    expect(decoded.profile).toBe(lekha);
  });

  it('the seeds end at the decoder: the bot is handed streams that draw what the seeds’ streams draw (D-029)', () => {
    const decoded = decodeRequest(request());
    const expected = streamsFrom(decisionSeeds(2026, 1, 4, 2));
    expect(Object.keys(decoded).sort()).toEqual(['mood', 'profile', 'rules', 'streams', 'view']);
    expect(words(decoded.streams.choice)).toEqual(words(expected.choice));
    expect(words(decoded.streams.quirk)).toEqual(words(expected.quirk));
    expect(words(decoded.mood)).toEqual(words(createRng(0xdead_beef)));
  });
});

describe('the wire refuses a malformed request (parse at the edge)', () => {
  type Mutate = (r: { -readonly [K in keyof BotRequest]: unknown } & Record<string, unknown>) => void;
  const broken = (mutate: Mutate): unknown => {
    const r = request() as unknown as Parameters<Mutate>[0];
    mutate(r);
    return r;
  };
  const view = (r: Parameters<Mutate>[0]) => r.view as Record<string, unknown>;
  const card = (r: Parameters<Mutate>[0]) => view(r).card as Record<string, unknown>;

  // Built inside the test, not when the file loads: a request that cannot be made fails its test
  // rather than the file (step 029).
  it.each<[string, () => unknown]>([
    ['not an object', () => null],
    ['a string', () => 'request'],
    ['an unknown profile', () => broken((r) => (r.profile = 'nobody'))],
    ['unknown rules', () => broken((r) => (r.rules = 'yatzy'))],
    ['a mood seed beyond 32 bits', () => broken((r) => (r.moodSeed = 2 ** 32))],
    ['a fractional decision seed', () => broken((r) => (r.seeds = { choice: 1.5, quirk: 2 }))],
    ['no seeds', () => broken((r) => delete r.seeds)],
    ['four dice', () => broken((r) => (view(r).dice = DICE.slice(0, 4)))],
    ['a face of 7', () => broken((r) => (view(r).dice = [{ face: 7, color: 0 }, ...DICE.slice(1)]))],
    ['a colour of 3', () => broken((r) => (view(r).dice = [{ face: 1, color: 3 }, ...DICE.slice(1)]))],
    ['no roll used', () => broken((r) => (view(r).rollsUsed = 0))],
    ['a fourth roll', () => broken((r) => (view(r).rollsUsed = 4))],
    ['turns left that disagree with the card', () => broken((r) => (view(r).turnsLeft = 13))],
    ['a box the rules do not have', () => broken((r) => (card(r).scores = [['nope', 3]]))],
    ['a box written twice', () => broken((r) => (card(r).scores = [['sixes', 24], ['sixes', 18], ['yacht', 50]]))],
    ['a negative score', () => broken((r) => (card(r).scores = [['sixes', -6], ['yacht', 50], ['redFlush', 0]]))],
    ['a fractional score', () => broken((r) => (card(r).scores = [['sixes', 2.5], ['yacht', 50], ['redFlush', 0]]))],
    ['a negative bonus count', () => broken((r) => (card(r).yachtBonuses = -1))],
    // step 019 (CODEX-REVIEW, worker data): a bonus is earned on a turn that writes a box, so no more
    // of them than boxes written — and a count of a billion is not restored by a billion calls
    ['more Yacht bonuses than boxes written', () => broken((r) => (card(r).yachtBonuses = 4))],
    ['a billion Color Yacht bonuses', () => broken((r) => (card(r).colorYachtBonuses = 1e9))],
    ['a score beyond its box’s most', () => broken((r) => (card(r).scores = [['sixes', 31], ['yacht', 50], ['redFlush', 0]]))],
    ['no opponents', () => broken((r) => delete view(r).opponents)],
    // step 029 (mutation): a card's scores are a list of pairs, and an opponent's card is checked as
    // the bot's own — its box written twice is refused though no turn count stands guard there
    ['scores that are not a list', () => broken((r) => (card(r).scores = 24))],
    ['a written box of three items', () => broken((r) => (card(r).scores = [['sixes', 24, 'x'], ['yacht', 50], ['redFlush', 0]]))],
    ['an opponent’s box written twice', () => broken((r) => ((view(r).opponents as [Record<string, unknown>])[0].scores = [['aces', 3], ['aces', 3]]))],
    ['four opponents', () => broken((r) => (view(r).opponents = [1, 2, 3, 4].map(() => card(r))))],
  ])('%s', (_what, data) => {
    expect(() => decodeRequest(data())).toThrow(WireError);
  });

  it('an opponent’s full card is accepted — the bot’s last turn comes after the person’s (step 029)', () => {
    const q = question();
    const full = new Scorecard(colorRules);
    for (const b of colorRules.boxes) full.write(b, 0);
    const r = posted(encodeRequest({ ...q, view: { ...q.view, opponents: [full] } }, 'lekha', 1));
    expect(decodeRequest(r).view.opponents[0]?.filled).toBe(colorRules.boxes.length);
  });

  it('a Color Yacht bonus in Classic', () => {
    const q = question();
    const classic: BotQuestion = { ...q, view: { ...q.view, rules: classicRules, card: new Scorecard(classicRules), turnsLeft: 13, opponents: [] } };
    const r = posted(encodeRequest(classic, 'magistr', 1)) as unknown as { view: { card: { colorYachtBonuses: number } } };
    expect(() => decodeRequest(r)).not.toThrow();
    r.view.card.colorYachtBonuses = 1;
    expect(() => decodeRequest(r)).toThrow(WireError);
  });
});

describe('the wire checks a reply — the whole decision — against its request', () => {
  const real = (): Decision => {
    const { view, streams, mood } = decodeRequest(request());
    return new Bot(lekha, colorRules, startingTables(colorRules), mood).decide(view, streams);
  };

  it('a real decision, posted, decodes to itself', () => {
    const decision = real();
    expect(decodeDecision(posted(decision), request())).toEqual(decision);
  });

  it('a hold and a score that fit the request are accepted', () => {
    const d = real();
    expect(decodeDecision({ ...d, action: { kind: 'hold', mask: 30 } }, request()).action).toEqual({ kind: 'hold', mask: 30 });
    expect(decodeDecision({ ...d, action: { kind: 'score', box: 'chance' } }, request()).action).toEqual({ kind: 'score', box: 'chance' });
  });

  const with_ = (patch: Record<string, unknown>): unknown => ({ ...real(), ...patch });
  it.each<[string, () => unknown]>([
    ['not an object', () => undefined],
    ['all five held', () => with_({ action: { kind: 'hold', mask: 31 } })],
    ['a mask of 32', () => with_({ action: { kind: 'hold', mask: 32 } })],
    ['a negative mask', () => with_({ action: { kind: 'hold', mask: -1 } })],
    ['a fractional mask', () => with_({ action: { kind: 'hold', mask: 1.5 } })],
    ['a box of the other rules', () => with_({ action: { kind: 'score', box: 'nope' } })],
    ['a box already written', () => with_({ action: { kind: 'score', box: 'sixes' } })],
    ['an unknown kind', () => with_({ action: { kind: 'pass' } })],
    ['a value that is not a number', () => with_({ value: '12' })],
    ['an infinite value', () => with_({ value: Infinity })],
    ['a malformed alternative', () => with_({ alternatives: [{ action: { kind: 'hold', mask: 31 }, value: 1 }] })],
    ['four alternatives', () => with_({ alternatives: [1, 2, 3, 4].map(() => ({ action: { kind: 'hold', mask: 1 }, value: 1 })) })],
    // step 019 (CODEX-REVIEW #4): an alternative is checked as the chosen action is
    ['an alternative scoring a box already written', () => with_({ alternatives: [{ action: { kind: 'score', box: 'sixes' }, value: 1 }] })],
    ['a target that is not a box', () => with_({ reason: { targetBoxes: ['nope'], bonusEffect: 0, tableEffect: 0 } })],
    ['a quirk that is not the profile’s', () => with_({ randomness: { regret: 0, quirk: 'zina.yachtFrivolous' } })],
    ['a mood weight of an unknown box', () => with_({ mood: { risk: 0, bonusW: 0, boxW: { nope: 0.1 } } })],
  ])('%s is refused', (_what, data) => {
    expect(() => decodeDecision(data(), request())).toThrow(WireError);
  });

  it('a hold after the third roll is refused', () => {
    const r = request() as unknown as { view: { rollsUsed: number } };
    r.view.rollsUsed = 3;
    expect(() => decodeDecision(with_({ action: { kind: 'hold', mask: 1 } }), r as unknown as BotRequest)).toThrow(WireError);
  });

  it('a score after the third roll is accepted (step 029)', () => {
    const r = request() as unknown as { view: { rollsUsed: number } };
    r.view.rollsUsed = 3;
    const d = decodeDecision(with_({ action: { kind: 'score', box: 'chance' }, alternatives: [] }), r as unknown as BotRequest);
    expect(d.action).toEqual({ kind: 'score', box: 'chance' });
  });

  it('an alternative holding after the third roll is refused, as the chosen action would be (CODEX-REVIEW #4)', () => {
    const r = request() as unknown as { view: { rollsUsed: number } };
    r.view.rollsUsed = 3;
    const alternatives = [{ action: { kind: 'hold', mask: 1 }, value: 1 }];
    expect(() => decodeDecision(with_({ action: { kind: 'score', box: 'chance' }, alternatives }), r as unknown as BotRequest)).toThrow(WireError);
  });

  it('the profile’s own quirk is accepted', () => {
    const d = decodeDecision(with_({ randomness: { regret: 1, quirk: 'lekha.luckySixes' } }), request());
    expect(d.randomness).toEqual({ regret: 1, quirk: 'lekha.luckySixes' });
  });

  it('the Magister has no quirk to name', () => {
    const r = posted(encodeRequest(question(), 'magistr', 1));
    expect(() => decodeDecision(with_({ randomness: { regret: 0, quirk: 'lekha.luckySixes' } }), r)).toThrow(WireError);
    expect(magistr.base.quirks).toEqual([]);
  });
});
