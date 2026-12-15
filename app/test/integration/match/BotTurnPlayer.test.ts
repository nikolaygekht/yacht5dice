// The bot's turn as a controller of its own (step 019, CODEX-REVIEW A): it returns what the engine
// says the turn wrote, and null when cancelled; the session's tests (battleSession) hold its beats.
import { Match, ScoringController, TurnController, battle, classicRules, type Decision, type DiceSet, type Seat, type TurnResult } from '@yacht/engine';
import { describe, expect, it } from 'vitest';
import type { Decider } from '../../../src/bot/Decider';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import { BotTurnPlayer, type BotTurnScreen } from '../../../src/match/BotTurnPlayer';
import type { BotShown } from '../../../src/match/botTurnView';
import { ManualPace, instantPace, settle } from '../../support/paces';

/** A Battle whose person has written round 1: Margo's turn is due. */
function botsTurn(seed = 7) {
  const match = new Match({ rules: classicRules, mode: battle, lineUp: ['human', 'bot'], seed });
  const turns = new TurnController(match);
  turns.begin().roll();
  turns.finish('chance');
  return { match, turns };
}

function recording(): BotTurnScreen & { shown: (BotShown | null)[]; kept: number[]; written: TurnResult[] } {
  const shown: (BotShown | null)[] = [];
  const kept: number[] = [];
  const written: TurnResult[] = [];
  return { shown, kept, written, show: (s) => shown.push(s), rolled: (k) => kept.push(k), wrote: (r) => written.push(r) };
}

describe('BotTurnPlayer', () => {
  it('plays the turn and returns the engine’s result: the round, the seat, the box and its score', async () => {
    const { match, turns } = botsTurn();
    const screen = recording();
    const result = await new BotTurnPlayer(new LocalDecider(), instantPace).play(match, turns, 'margo', screen);
    expect(result).not.toBeNull();
    expect(result).toMatchObject({ round: 1, seat: 1 });
    expect(match.seats[1]?.card.score(result?.box ?? 'chance')).toBe(result?.score);
    expect(screen.written).toEqual([result]);
    // each roll told with the dice it kept: the first keeps none (D-047's record)
    expect(screen.kept[0]).toBe(0);
    expect(screen.kept.length).toBeGreaterThanOrEqual(1);
    expect(screen.shown.at(-1)).toBeNull(); // the turn handed back
    expect(screen.shown.slice(0, -1).every((s) => s?.round === 1)).toBe(true);
  });

  it('cancelled while a decision is pending: null, the answer dropped, nothing written', async () => {
    const { match, turns } = botsTurn();
    let answer: ((d: Decision) => void) | undefined;
    const held: Decider = { decide: () => new Promise((resolve) => (answer = resolve)) };
    const player = new BotTurnPlayer(held, instantPace);
    const screen = recording();
    const playing = player.play(match, turns, 'margo', screen);
    await settle();
    expect(answer).toBeDefined();
    player.cancel();
    answer?.({} as Decision);
    expect(await playing).toBeNull();
    expect(screen.written).toEqual([]);
    expect(match.current).toEqual({ round: 1, seat: 1 });
  });

  // step 029: the beats, as the session sees them (D-028, D-049), and cancelling between them
  const hold = (mask: number): Decision =>
    ({ action: { kind: 'hold', mask }, value: 0, alternatives: [], reason: { targetBoxes: [], bonusEffect: 0, tableEffect: 0 }, randomness: { regret: 0 }, mood: { risk: 0, bonusW: 0, boxW: {} } }) as Decision;

  it('a beat before each step, from the first: the turn waits on the pace, shown a step at a time', async () => {
    const { match, turns } = botsTurn();
    const pace = new ManualPace();
    const screen = recording();
    const player = new BotTurnPlayer({ decide: () => Promise.resolve(hold(0b00011)) }, pace);
    const playing = player.play(match, turns, 'margo', screen);
    await settle();
    expect(pace.pending).toBe(1); // nothing rolled before the first beat
    expect(screen.shown).toHaveLength(1);
    expect(screen.shown[0]).toEqual({ round: 1, seat: 1, rollsUsed: 0, dice: null, kept: 0, decision: null, options: [] }); // the empty tray
    pace.beat();
    await settle();
    expect(screen.shown.at(-1)).toMatchObject({ rollsUsed: 1, kept: 0 }); // the first roll, shown
    pace.beat(); // the first roll held a beat more (D-049)
    await settle();
    pace.beat(); // the decision's beat
    await settle();
    expect(screen.shown.at(-1)).toMatchObject({ rollsUsed: 1, kept: 0b00011 }); // what it keeps, before the roll
    pace.beat();
    await settle();
    expect(screen.shown.at(-1)).toMatchObject({ rollsUsed: 2, kept: 0b00011 }); // and the roll it made
    expect(screen.kept).toEqual([0, 0b00011]);
    await settle();
    // the beat after each roll asks for its dice's landing (D-059): the first roll's five, 690 ms;
    // keeping two, the three rolled, 570 ms — the others ask for none
    expect(pace.asked).toEqual([0, 690, 0, 0, 570]);
    player.cancel();
    expect(await playing).toBeNull();
  });

  it.each<[string, number]>([
    ['during the first beat: nothing rolled', 0],
    ['during the first roll’s second beat: no decision asked', 1],
    ['while what it keeps is shown: no second roll', 3],
  ])('cancelled %s', async (_what, beats) => {
    const { match, turns } = botsTurn();
    const pace = new ManualPace();
    const screen = recording();
    let asked = 0;
    const player = new BotTurnPlayer({ decide: () => (asked++, Promise.resolve(hold(0b00011))) }, pace);
    const playing = player.play(match, turns, 'margo', screen);
    for (let i = 0; i < beats; i++) {
      await settle();
      pace.beat();
    }
    await settle();
    const shown = screen.shown.length;
    player.cancel();
    expect(await playing).toBeNull();
    expect(screen.shown).toHaveLength(shown); // nothing shown after it
    expect(screen.kept).toEqual(beats === 0 ? [] : [0]);
    expect(asked).toBe(beats < 2 ? 0 : 1);
    expect(screen.written).toEqual([]);
  });

  it('cancelled in the beat after its write: null, the tray not handed back', async () => {
    const { match, turns } = botsTurn();
    const pace = new ManualPace();
    const screen = recording();
    const score = { ...hold(0), action: { kind: 'score', box: 'chance' } } as Decision;
    const player = new BotTurnPlayer({ decide: () => Promise.resolve(score) }, pace);
    const playing = player.play(match, turns, 'margo', screen);
    for (let i = 0; i < 3; i++) {
      await settle();
      pace.beat();
    }
    await settle();
    expect(screen.written).toHaveLength(1); // written, its beat waited on
    player.cancel();
    expect(await playing).toBeNull();
    expect(screen.shown.at(-1)).not.toBeNull();
  });

  it('a bot that cannot decide writes the box that scores most, ties in card order (D-034)', async () => {
    /** The bot's first roll in the match of `seed`, and the first of the boxes that score most on it. */
    const firstOfMost = (seed: number) => {
      const { match, turns } = botsTurn(seed);
      const rolls = turns.begin();
      rolls.roll();
      const options = new ScoringController(match.rules).options((rolls.dice as DiceSet).values, (match.seats[1] as Seat).card);
      const most = Math.max(...options.map((o) => o.score));
      const best = options.filter((o) => o.score === most);
      return { tie: best.length > 1, box: best[0]?.box }; // options come in card order
    };
    const seed = [...Array(500).keys()].find((s) => firstOfMost(s).tie) ?? -1; // e.g. Three of a Kind and Chance, both the sum
    expect(seed).toBeGreaterThanOrEqual(0);
    const { match, turns } = botsTurn(seed);
    const failing: Decider = { decide: () => Promise.reject(new Error('no bot')) };
    const result = await new BotTurnPlayer(failing, instantPace).play(match, turns, 'margo', recording());
    expect(result?.box).toBe(firstOfMost(seed).box);
  });
});
