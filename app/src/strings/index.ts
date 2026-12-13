import type { BoxId, RulesConfig, Tier } from '@yacht/engine';
import { rulesConfig } from '../launch';
import type { ModeName, OpponentId, Who } from '../match/lineUp';
import type { NewBest, ScoreRow } from '../save/highScores';
import type { MatchRecord } from '../save/record';
import { en } from './en';

/** A key of the string table. Another language is a table typed `Record<StringKey, string>`. */
export type StringKey = keyof typeof en;

export type Params = Readonly<Record<string, string | number>>;

/** The interface text for a key, `{name}` filled from `params`. The one place a language will be chosen. */
export function t(key: StringKey, params: Params = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole));
}

/** A box's name. Does not compile while any box lacks one. */
export function boxName(box: BoxId): string {
  return t(`box.${box}`);
}

/** An opponent's name, in full or where room is short. Does not compile while any lacks one. */
export function opponentName(id: OpponentId, length: 'full' | 'short' = 'full'): string {
  return length === 'full' ? t(`opponent.${id}`) : t(`opponentShort.${id}`);
}

export function modeName(mode: ModeName): string {
  return t(`mode.${mode}`);
}

/** What an opponent is like, for the menus (D-035: a description, not a line). */
export function roleOf(id: OpponentId): string {
  return t(`role.${id}`);
}

export function tierName(tier: Tier): string {
  return t(`tier.${tier}`);
}

/** What a box asks for, with its points from the rules (GAME-DESIGN §6.2). */
export function boxHint(box: BoxId, rules: RulesConfig): string {
  const p = rules.points;
  switch (box) {
    case 'aces':
    case 'twos':
    case 'threes':
    case 'fours':
    case 'fives':
    case 'sixes':
      return t('hint.upper', { face: UPPER_FACE[box] });
    case 'fullHouse':
      return t('hint.fullHouse', { points: p.fullHouse });
    case 'smallStraight':
      return t('hint.smallStraight', { points: p.smallStraight });
    case 'largeStraight':
      return t('hint.largeStraight', { points: p.largeStraight });
    case 'yacht':
      return t('hint.yacht', { points: p.yacht });
    case 'redFlush':
    case 'greenFlush':
    case 'blueFlush':
      return t(`hint.${box}`, { points: p.flush });
    case 'colorFullHouse':
      return t('hint.colorFullHouse', { points: p.colorFullHouse });
    default:
      return t(`hint.${box}`);
  }
}

const UPPER_FACE = { aces: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 } as const;

/** A seat's name: a person's as typed face to face, else "You"; a bot's, in full or short. */
export function whoName(who: Who, length: 'full' | 'short' = 'full'): string {
  return who.kind === 'bot' ? opponentName(who.id, length) : (who.name ?? t('player.you'));
}

/** The kept match in words (D-047): "Battle vs Margo, turn 8 of 17". */
export function keptMatch(record: MatchRecord): string {
  const { setup, acts } = record;
  const bot = setup.mode !== 'freeGame';
  const seats = bot || setup.players === 'faceToFace' ? 2 : 1;
  const rounds = rulesConfig(setup.rules).boxes.length;
  const writes = acts.filter((a) => a.kind === 'write').length;
  const what = bot
    ? t('kept.vs', { mode: modeName(setup.mode), name: opponentName(setup.opponent) })
    : setup.players === 'faceToFace'
      ? `${modeName('freeGame')} · ${t('match.faceToFace')}`
      : modeName('freeGame');
  return t('kept.turn', { what, turn: Math.min(rounds, Math.floor(writes / seats) + 1), rounds });
}

/** A high-score row's name (D-048): "Battle · Color". */
export function scoreRowName(row: ScoreRow): string {
  const [mode, rules] = row.split('.') as ['solo' | 'battle' | 'duplicate', 'classic' | 'color'];
  return t('scores.row', { mode: mode === 'solo' ? t('newGame.solo') : modeName(mode), rules: t(`rules.${rules}`) });
}

/** A new best in words, under "New high score": "Battle · Color — your best was 301". */
export function newBestLine(best: NewBest): string {
  const row = scoreRowName(best.row);
  return best.previous === null ? t('newBest.first', { row }) : t('newBest.was', { row, score: best.previous });
}
