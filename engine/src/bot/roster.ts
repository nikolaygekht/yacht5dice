// Entity (rule): the seven opponents' starting profiles (GAME-DESIGN §9, §9.1) — data, before
// calibration (§10). Where §9.1 lists a tie-break order with "…", the boxes named come first and the
// rest follow in scorecard order (profile.ts). Names and looks live in the string table and UI.md.
import type { Profile, ProfileParams } from './profile';

/** §9.1 defaults: every weight 1, full colour and table awareness, no impatience, no stop value. */
const plain: ProfileParams = {
  horizon: 2,
  reserveW: 1,
  bonusW: 1,
  risk: 0,
  boxW: {},
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: 'lowestReserve',
  tableAwareness: 1,
  riskMax: 0.5,
};

const colourBoxes = (w: number) => ({ redFlush: w, greenFlush: w, blueFlush: w, colorFullHouse: w });

/** Timmy — a schoolkid rookie: keeps whatever looks pretty, doesn't think ahead. */
export const tema: Profile = {
  id: 'tema',
  homeMode: 'color',
  base: {
    ...plain,
    horizon: 0,
    reserveW: 0,
    bonusW: 0,
    impatience: 10,
    stopValue: 20,
    tableAwareness: 0,
    tieBreak: [
      'sixes', 'fives', 'fours', 'threes', 'twos', 'aces',
      'threeOfAKind', 'fourOfAKind', 'fullHouse', 'smallStraight', 'largeStraight', 'yacht', 'chance',
    ],
  },
};

/** Mrs. Pemberton — the accountant: the upper section, the bonus, no risk; colours are silly. */
export const zina: Profile = {
  id: 'zina',
  homeMode: 'classic',
  base: {
    ...plain,
    horizon: 1,
    reserveW: 0.8,
    bonusW: 1.5,
    risk: -0.4,
    boxW: { yacht: 0.5, largeStraight: 0.8, aces: 1.3, twos: 1.3, chance: 1.2 },
    colorAwareness: 0.3,
    impatience: 3,
    tableAwareness: 0,
    tieBreak: ['chance', 'yacht', 'fourOfAKind'],
  },
};

/** Lenny All-In — the gambler: Yachts, straights and flushes; lots of zeros. */
export const lekha: Profile = {
  id: 'lekha',
  homeMode: 'color',
  base: {
    ...plain,
    horizon: 1,
    reserveW: 0.4,
    bonusW: 0.5,
    risk: 0.5,
    boxW: { yacht: 1.6, largeStraight: 1.3, aces: 0.6, twos: 0.6, chance: 0.7, ...colourBoxes(1.3) },
    tableAwareness: 0,
    tieBreak: ['aces', 'twos', 'threes', 'chance'],
  },
  color: { horizon: 2 },
};

/** Iris — the artist: a Color specialist, average at Classic. */
export const iris: Profile = {
  id: 'iris',
  homeMode: 'color',
  base: { ...plain, horizon: 1, reserveW: 0.9, bonusW: 0.9, risk: 0.1, boxW: colourBoxes(1.3), tableAwareness: 0.3 },
  color: { horizon: 2 },
};

/** Old Frank — the veteran: strong at Classic, doesn't believe in colours. */
export const fedor: Profile = {
  id: 'fedor',
  homeMode: 'classic',
  base: { ...plain, horizon: 2, bonusW: 1.1, risk: -0.1, colorAwareness: 0.2, tableAwareness: 0.3 },
  color: { horizon: 1 },
};

/** Margo — the strategist: plays like Frank, with the standings in mind (step 007). */
export const margo: Profile = {
  id: 'margo',
  homeMode: 'classic',
  base: { ...plain, colorAwareness: 0.9 },
};

/** The Magister — the model at its maximum: the benchmark for calibrating everyone else. */
export const magistr: Profile = {
  id: 'magistr',
  homeMode: null,
  // reads the standings, but less than Margo: livelier, at a measured cost in strength (D-017)
  base: { ...plain, tableAwareness: 0.5 },
};

/** In order of level, weakest first (§9). */
export const roster: readonly Profile[] = [tema, zina, lekha, iris, fedor, margo, magistr];
