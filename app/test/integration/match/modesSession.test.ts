// Step 016: the session plays Duplicate and two people face to face (GAME-DESIGN §7.1, §7.3, D-042).
// Duplicate's bot card is the engine's own for the same seed and moves (layer 2); the bot never sees
// the person's turn being played (layer 3). Face to face: the drawn order, the turns alternating, a
// fresh draw on Play again.
import { describe, expect, it } from 'vitest';
import {
  Bot,
  BotTurnController,
  Match,
  ScoringController,
  TurnController,
  classicRules,
  classicTables,
  duplicate,
  firstSeat,
  margo,
  moodStream,
  tablesFromData,
  type BotRequest,
  type DiceSet,
  type ScoreOption,
  type Scorecard,
} from '@yacht/engine';
import type { Decider } from '../../../src/bot/Decider';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import type { LineUp } from '../../../src/match/lineUp';
import { MatchSession } from '../../../src/match/MatchSession';
import { instantPace } from '../../support/paces';
import { dice, scriptedSeats, type Script } from '../../support/scripted';

/** The person's fixed policy: roll once, write the first box open. */
function personPlays(s: MatchSession): void {
  s.run({ kind: 'roll' });
  const open = s.view.sections.flatMap((x) => x.boxes).find((b) => b.state.kind === 'open');
  if (!open) throw new Error('no open box');
  s.run({ kind: 'write', box: open.box });
}

const DUPLICATE: LineUp = { mode: 'duplicate', seats: [{ kind: 'person' }, { kind: 'bot', id: 'margo' }] };
const TWO_PEOPLE: LineUp = { mode: 'freeGame', seats: [{ kind: 'person', name: 'Anna' }, { kind: 'person', name: 'Ben' }] };

function session(lineUp: LineUp, seed: number, decider: Decider = new LocalDecider(), more: Partial<ConstructorParameters<typeof MatchSession>[0]> = {}) {
  return new MatchSession({ rules: 'classic', lineUp, debug: false, seed, seeds: () => seed + 1, decider, pace: instantPace, ...more });
}

/** The same Duplicate played by the engine directly: the same policy for the person, Margo's Bot.step. */
function directBotCard(seed: number): Scorecard {
  const match = new Match({ rules: classicRules, mode: duplicate, lineUp: ['human', 'bot'], seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const bot = new Bot(margo, classicRules, tablesFromData(classicRules, classicTables), moodStream(seed, 1));
  const scoring = new ScoringController(classicRules);
  while (!match.isOver) {
    const roll = turns.begin();
    roll.roll();
    const first = scoring.options((roll.dice as DiceSet).values, match.seats[0]?.card as Scorecard)[0];
    turns.finish((first as ScoreOption).box);
    while (!match.isOver && match.onTurn.kind === 'bot') bots.step(bot);
  }
  return match.seats[1]?.card as Scorecard;
}

describe('a Duplicate session (§7.3)', { timeout: 60_000 }, () => {
  it('plays a whole Duplicate against Margo; her card is the engine’s for the same seed and moves', async () => {
    const SEED = 20261212;
    const s = session(DUPLICATE, SEED);
    expect(s.view.mode).toBe('duplicate');
    while (!s.view.isOver) {
      personPlays(s);
      await s.idle();
    }
    const direct = directBotCard(SEED);
    const margoScores = s.view.sections.flatMap((x) => x.boxes).map((b) => [b.box, b.bySeat[1]]);
    expect(margoScores).toEqual(classicRules.boxes.map((b) => [b, direct.score(b)]));
  });

  it('the bot never sees the person’s turn being played: its question holds the person’s card as at the round’s start (§8.1, layer 3)', async () => {
    const asked: BotRequest[] = [];
    const local = new LocalDecider();
    const watching: Decider = { decide: (r) => (asked.push(r), local.decide(r)) };
    const s = session(DUPLICATE, 7, watching);
    for (let round = 1; round <= 3; round += 1) {
      const before = s.view.seats[0]?.totals.grand;
      personPlays(s); // the person writes this round's box before the bot plays the round
      const after = s.view.seats[0]?.totals.grand;
      await s.idle();
      const ofRound = asked.splice(0);
      expect(ofRound.length).toBeGreaterThan(0);
      for (const request of ofRound) {
        const seen = request.view.opponents[0];
        const seenTotal = (seen?.scores ?? []).reduce((sum, [, score]) => sum + score, 0);
        expect(seen?.scores).toHaveLength(round - 1); // the boxes written before this round only
        if (after !== before) expect(seenTotal).not.toBe(after);
      }
    }
  });
});

describe('face to face (§7.1, D-042)', () => {
  const each = (faces: string): Script => Array.from({ length: 13 }, () => [dice(faces), dice(faces), dice(faces)]);

  it('the seat the engine draws for the seed moves first; the turns alternate to the end', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = session(TWO_PEOPLE, seed, new LocalDecider(), { mode: scriptedSeats(each('33355'), each('12346')) });
      const firstName = firstSeat(seed, 2) === 0 ? 'Anna' : 'Ben';
      const names = () => s.view.seats.map((x) => (x.who.kind === 'person' ? x.who.name : null));
      expect(names()[0]).toBe(firstName);

      const turns: string[] = [];
      while (!s.view.isOver) {
        const me = s.view.seats[s.view.me]?.who;
        turns.push(me?.kind === 'person' ? (me.name ?? '') : '');
        personPlays(s);
      }
      const other = firstName === 'Anna' ? 'Ben' : 'Anna';
      expect(turns).toEqual(Array.from({ length: 26 }, (_, i) => (i % 2 === 0 ? firstName : other)));
    }
  });

  it('Play again draws the order again, from the new seed', () => {
    // seeds() gives seed + 1: find a seed whose next one draws the other seat.
    const seed = [...Array(100).keys()].find((k) => firstSeat(k, 2) !== firstSeat(k + 1, 2)) as number;
    const s = session(TWO_PEOPLE, seed, new LocalDecider(), { mode: scriptedSeats(each('33355'), each('12346')) });
    const first = () => s.view.seats[0]?.who;
    const before = first();
    s.run({ kind: 'again' });
    expect(first()).not.toEqual(before);
  });
});
