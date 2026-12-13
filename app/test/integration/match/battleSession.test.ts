// The session plays a Battle (step 012): after the person writes, the bot's whole turn — asked of a
// Decider, shown a beat at a time, skippable — and the person's turn again. The bot's card is the
// engine's own for the same seed and moves (layer 2); the faults a normal game never makes (layer 3).
import { describe, expect, it } from 'vitest';
import {
  Bot,
  BotTurnController,
  Match,
  ScoringController,
  TurnController,
  battle,
  classicRules,
  classicTables,
  margo,
  moodStream,
  tablesFromData,
  type BotRequest,
  type Decision,
  type DiceSet,
  type ScoreOption,
  type Scorecard,
} from '@yacht/engine';
import type { Decider } from '../../../src/bot/Decider';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import type { MatchSession } from '../../../src/match/MatchSession';
import type { MatchView } from '../../../src/match/matchView';
import { ManualPace, settle } from '../../support/paces';
import { dice, scriptedBattle, type Script } from '../../support/scripted';
import { session } from '../../support/sessions';

/** The person's fixed policy: roll once, write the first box open. */
function personPlays(s: MatchSession): void {
  s.run({ kind: 'roll' });
  const open = s.view.sections.flatMap((x) => x.boxes).find((b) => b.state.kind === 'open');
  if (!open) throw new Error('no open box');
  s.run({ kind: 'write', box: open.box });
}

/** The same match played by the engine directly: the same policy for the person, Margo's Bot.step. */
function directBotCard(seed: number): Scorecard {
  const match = new Match({ rules: classicRules, mode: battle, lineUp: ['human', 'bot'], seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const bot = new Bot(margo, classicRules, tablesFromData(classicRules, classicTables), moodStream(seed, 1));
  const scoring = new ScoringController(classicRules);
  while (!match.isOver) {
    const roll = turns.begin();
    roll.roll();
    // the first box the person may write, in card order — the Joker included (§4.4), as the view offers
    const first = scoring.options((roll.dice as DiceSet).values, match.seats[0]?.card as Scorecard)[0];
    turns.finish((first as ScoreOption).box);
    while (!match.isOver && match.onTurn.kind === 'bot') bots.step(bot);
  }
  return match.seats[1]?.card as Scorecard;
}

const botScores = (view: MatchView) => view.sections.flatMap((x) => x.boxes).map((b) => [b.box, b.bySeat[1]]);

describe('a Battle session (§7.2)', { timeout: 60_000 }, () => {
  it('plays a whole Battle against Margo; her card is the one the engine gives her for the same seed and moves', async () => {
    const SEED = 20261210;
    const s = session({ rules: 'classic', seed: SEED, opponent: 'margo' });
    while (!s.view.isOver) {
      personPlays(s);
      await s.idle();
    }
    const direct = directBotCard(SEED);
    expect(botScores(s.view)).toEqual(classicRules.boxes.map((b) => [b, direct.score(b)]));
    expect(s.view.bot).toBeNull();
    expect(s.view.seats.map((x) => x.totals.grand)).toEqual([s.view.totals.grand, direct.totals.grand]);
  });
});

/** Every round the person rolls 12346; the bot 66666 — it writes its Yacht at once. */
const fives = (faces: string): Script => Array.from({ length: 13 }, () => [dice(faces), dice(faces), dice(faces)]);

function yachtBattle(over: Parameters<typeof session>[0] = { rules: 'classic' }) {
  return session({ ...over, rules: 'classic', opponent: 'margo', mode: scriptedBattle(fives('12346'), fives('66666')) });
}

describe('the bot’s turn, a beat at a time (D-028)', () => {
  it('shows the empty tray, the first roll, the write, then hands the turn back — one step a beat', async () => {
    const pace = new ManualPace();
    const s = yachtBattle({ rules: 'classic', pace });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });

    await settle();
    expect(s.view.bot).toMatchObject({ seat: 1, rollsUsed: 0, dice: null, move: null });
    expect(s.view.seats.map((x) => x.onTurn)).toEqual([false, true]);
    await settle(); // nothing moves without a beat
    expect(s.view.bot?.rollsUsed).toBe(0);

    pace.beat();
    await settle();
    expect(s.view.bot).toMatchObject({ rollsUsed: 1, move: null });
    expect(s.view.bot?.dice?.map((d) => d.face)).toEqual([6, 6, 6, 6, 6]);

    pace.beat(); // the first roll held a second beat (D-049): still nothing decided
    await settle();
    expect(s.view.bot).toMatchObject({ rollsUsed: 1, move: null });

    pace.beat();
    await settle();
    // 66666 with Yacht open: 50 (§4.1) — the write shown, the card written, the turn not yet handed back.
    expect(s.view.bot?.move).toEqual({ kind: 'score', box: 'yacht', score: 50 });
    expect(s.view.sections.flatMap((x) => x.boxes).find((b) => b.box === 'yacht')?.bySeat).toEqual([null, 50]);
    expect(s.view.canRoll).toBe(false);
    // the heading is the round of the turn on screen, not the engine's next one (CODEX-REVIEW #8)
    expect(s.view.round).toBe(1);

    pace.beat();
    await s.idle();
    expect(s.view.bot).toBeNull();
    expect(s.view.seats.map((x) => x.onTurn)).toEqual([true, false]);
    expect(s.view.seats[1]?.last).toEqual({ box: 'yacht', score: 50 });
    expect(s.view).toMatchObject({ round: 2, canRoll: true });
  });

  it('skip ends the beats for the rest of the turn: the turn finishes with no beat passing', async () => {
    const pace = new ManualPace();
    const s = yachtBattle({ rules: 'classic', pace });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await settle();

    s.run({ kind: 'skip' });
    await s.idle();
    expect(s.view.bot).toBeNull();
    expect(s.view.seats[1]?.last).toEqual({ box: 'yacht', score: 50 });

    // The next bot turn is paced again.
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'chance' });
    await settle();
    expect(s.view.bot?.rollsUsed).toBe(0);
  });

  it('tells its listeners after every step, until they unsubscribe', async () => {
    const s = yachtBattle();
    let told = 0;
    const unsubscribe = s.subscribe(() => (told += 1));
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await s.idle();
    // roll, write; the bot's turn shown, its roll, its write, the turn handed back.
    expect(told).toBe(6);

    unsubscribe();
    s.run({ kind: 'roll' });
    await s.idle();
    expect(told).toBe(6);
  });
});

describe('the bot’s turn — faults (layer 3)', () => {
  it('a decider that refuses: the bot writes the dice in the box that scores most, no error (D-034)', async () => {
    const refusing: Decider = { decide: () => Promise.reject(new Error('a bug')) };
    // The bot rolls 33355: Full House 25 is the most (§4.1), over Chance and Three of a Kind 19.
    const s = session({ rules: 'classic', opponent: 'margo', decider: refusing, mode: scriptedBattle(fives('12346'), fives('33355')) });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await s.idle();

    expect(s.view.seats[1]?.last).toEqual({ box: 'fullHouse', score: 25 });
    expect(s.view).toMatchObject({ bot: null, round: 2, canRoll: true });
  });

  it('a decider that never answers: the turn stays where it is; skip changes nothing and throws nothing', async () => {
    const silent: Decider = { decide: () => new Promise<Decision>(() => {}) };
    const s = session({ rules: 'classic', opponent: 'margo', decider: silent, mode: scriptedBattle(fives('12346'), fives('12345')) });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await settle();
    await settle();

    expect(s.view.bot).toMatchObject({ rollsUsed: 1, move: null });
    expect(() => s.run({ kind: 'skip' })).not.toThrow();
    await settle();
    expect(s.view.bot).toMatchObject({ rollsUsed: 1, move: null });
  });

  it('a decision that arrives after the match was replaced is dropped', async () => {
    let answer: ((d: Decision) => void) | undefined;
    const local = new LocalDecider();
    let request: BotRequest | undefined;
    const held: Decider = {
      decide: (r) => {
        request = r;
        return new Promise((resolve) => (answer = resolve));
      },
    };
    const s = session({ rules: 'classic', opponent: 'margo', decider: held, mode: scriptedBattle(fives('12346'), fives('12345')) });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await settle();
    await settle();
    expect(answer).toBeDefined();

    s.run({ kind: 'again' });
    answer?.(await local.decide(request as BotRequest));
    await s.idle();

    expect(s.view).toMatchObject({ round: 1, bot: null, canRoll: true });
    expect(s.view.seats.map((x) => x.totals.grand)).toEqual([0, 0]);
  });
});

describe('a session closed — the match left (D-041, layer 3)', () => {
  it('left while a decision is pending: the answer is dropped, nothing more is asked, no one is told', async () => {
    let asked = 0;
    let answer: ((d: Decision) => void) | undefined;
    let request: BotRequest | undefined;
    const held: Decider = {
      decide: (r) => {
        asked += 1;
        request = r;
        return new Promise((resolve) => (answer = resolve));
      },
    };
    const s = session({ rules: 'classic', opponent: 'margo', decider: held, mode: scriptedBattle(fives('12346'), fives('12345')) });
    let told = 0;
    s.subscribe(() => (told += 1));
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await settle();
    await settle();
    expect(asked).toBe(1);
    const before = s.view;

    s.close();
    const toldAtClose = told;
    answer?.(await new LocalDecider().decide(request as BotRequest));
    await s.idle();

    expect(asked).toBe(1);
    expect(told).toBe(toldAtClose);
    expect(s.view.bot).toEqual(before.bot);
    expect(s.view.seats[1]?.last).toBeNull();
  });

  it('left mid-beat: the beat waited on ends at once and the turn stops', async () => {
    const pace = new ManualPace();
    const s = yachtBattle({ rules: 'classic', pace });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await settle();
    expect(pace.pending).toBe(1);

    s.close();
    await s.idle(); // resolves with no beat passed
    expect(s.view.bot?.rollsUsed).toBe(0);
  });

  it('a new match started right after plays its own bot on the same decider', async () => {
    const decider = new LocalDecider();
    const pace = new ManualPace();
    const left = yachtBattle({ rules: 'classic', pace, decider });
    left.run({ kind: 'roll' });
    left.run({ kind: 'write', box: 'smallStraight' });
    await settle();
    left.close();

    const s = yachtBattle({ rules: 'classic', decider });
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'smallStraight' });
    await s.idle();
    expect(s.view.seats[1]?.last).toEqual({ box: 'yacht', score: 50 });
    expect(left.view.seats[1]?.last).toBeNull();
  });
});
