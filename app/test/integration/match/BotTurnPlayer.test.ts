// The bot's turn as a controller of its own (step 019, CODEX-REVIEW A): it returns what the engine
// says the turn wrote, and null when cancelled; the session's tests (battleSession) hold its beats.
import { Match, TurnController, battle, classicRules, type Decision, type TurnResult } from '@yacht/engine';
import { describe, expect, it } from 'vitest';
import type { Decider } from '../../../src/bot/Decider';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import { BotTurnPlayer, type BotTurnScreen } from '../../../src/match/BotTurnPlayer';
import type { BotShown } from '../../../src/match/botTurnView';
import { instantPace, settle } from '../../support/paces';

/** A Battle whose person has written round 1: Margo's turn is due. */
function botsTurn() {
  const match = new Match({ rules: classicRules, mode: battle, lineUp: ['human', 'bot'], seed: 7 });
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
});
