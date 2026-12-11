// Entity (rule): the seven opponents' profiles (GAME-DESIGN §9, §9.1) — data: each one's tier per
// mode (D-020) and the values calibrated to it (§10.3). Where §9.1 lists a tie-break order with "…",
// the boxes named come first and the rest follow in scorecard order (profile.ts). Names and looks live in the string table and UI.md.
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
  temperature: 0.5,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0.1, boxW: 0.1, bonusW: 0.2 },
  quirks: [],
};

const colourBoxes = (w: number) => ({ redFlush: w, greenFlush: w, blueFlush: w, colorFullHouse: w });

/** Timmy — a schoolkid rookie: keeps whatever looks pretty, doesn't think ahead. */
export const tema: Profile = {
  id: 'tema',
  homeMode: 'color',
  tier: { classic: 'basic', color: 'basic' },
  base: {
    ...plain,
    horizon: 0,
    reserveW: 0,
    bonusW: 0,
    impatience: 10,
    stopValue: 20,
    tableAwareness: 0,
    temperature: 4,
    mood: { risk: 0.1, boxW: 0.15, bonusW: 0 },
    quirks: [
      { id: 'tema.colourful', p: 0.3 },
      { id: 'tema.chanceJustInCase', p: 0.4 },
    ],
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
  tier: { classic: 'basic', color: 'basic' },
  base: {
    ...plain,
    horizon: 1,
    reserveW: 0.8,
    bonusW: 1.5,
    risk: -0.4,
    // the upper section first (§10.3: the bonus more often than anyone but the Magister)
    boxW: { yacht: 0.5, largeStraight: 0.8, chance: 1.2, aces: 1.6, twos: 1.6, threes: 1.6, fours: 1.6, fives: 1.6, sixes: 1.6 },
    colorAwareness: 0.3,
    // no impatience: with risk −0.4 it scored after the first roll (009)
    impatience: 0,
    tableAwareness: 0,
    // 2.7 since step 013: her junk keeps gone (D-038), the blur among undominated near-equals keeps
    // her basic — back to her 009 mean in Classic, 208
    temperature: 2.7,
    quirks: [{ id: 'zina.yachtFrivolous', p: 0.5 }],
    tieBreak: ['chance', 'yacht', 'fourOfAKind'],
  },
  // Color: 2 — at 2.7 her blurred zeros outnumbered Lenny's (D-021's style); 260, still basic
  color: { temperature: 2 },
};

/** Lenny All-In — the gambler: Yachts, straights and flushes; lots of zeros. */
export const lekha: Profile = {
  id: 'lekha',
  homeMode: 'color',
  tier: { classic: 'basic', color: 'basic' },
  base: {
    ...plain,
    horizon: 1,
    // no thought for the boxes' future, everything on the Yacht (009: §10.3's style, D-021) — in
    // Color the chase pays (a Color Yacht is +200), so the blur and the quirks keep him basic
    reserveW: 0,
    bonusW: 0.5,
    risk: 0.5,
    boxW: { yacht: 3.5, largeStraight: 1.3, aces: 0.3, twos: 0.3, chance: 0.4, ...colourBoxes(1.3) },
    tableAwareness: 0,
    temperature: 4,
    mood: { risk: 0.2, boxW: 0.15, bonusW: 0.1 },
    quirks: [
      { id: 'lekha.bigOrNothing', p: 1 },
      { id: 'lekha.luckySixes', p: 0.9 },
    ],
    tieBreak: ['aces', 'twos', 'threes', 'chance'],
  },
  // Color: T 5 (§8.6's most) since step 013 — without his junk keeps (D-038) his zeros fell below
  // Mrs. Pemberton's; the blur gives them back, and keeps him basic
  color: { horizon: 2, temperature: 5 },
};

/** Iris — the artist: a Color specialist, average at Classic. */
export const iris: Profile = {
  id: 'iris',
  homeMode: 'color',
  tier: { classic: 'basic', color: 'strong' },
  base: {
    ...plain,
    horizon: 1,
    reserveW: 0.9,
    bonusW: 0.9,
    risk: 0.1,
    boxW: colourBoxes(1.3),
    tableAwareness: 0.3,
    temperature: 1.5,
    quirks: [{ id: 'iris.colourOverNumbers', p: 0.3 }],
  },
  // basic in Classic (D-020): her choices blurrier away from colour
  classic: { temperature: 2 },
  color: { horizon: 2 },
};

/** Old Frank — the veteran: strong at Classic, doesn't believe in colours. */
export const fedor: Profile = {
  id: 'fedor',
  homeMode: 'classic',
  tier: { classic: 'strong', color: 'basic' },
  base: {
    ...plain,
    horizon: 2,
    bonusW: 1.1,
    risk: -0.1,
    colorAwareness: 0.2,
    tableAwareness: 0.3,
    temperature: 1,
    quirks: [{ id: 'fedor.missedFlush', p: 0.5 }],
  },
  // strong at home (D-020)
  classic: { temperature: 0.7 },
  color: { horizon: 1 },
};

/** Margo — the strategist: plays like Frank, with the standings in mind (step 007). */
export const margo: Profile = {
  id: 'margo',
  homeMode: 'classic',
  tier: { classic: 'strong', color: 'strong' },
  base: { ...plain, colorAwareness: 0.9, temperature: 0.6 },
};

/** The Magister — the model at its maximum: the benchmark for calibrating everyone else. */
export const magistr: Profile = {
  id: 'magistr',
  homeMode: null,
  tier: { classic: 'top', color: 'top' },
  // reads the standings, but less than Margo: livelier, at a measured cost in strength (D-017)
  // T 0.3: randomness costs him ≤ 3 points (§10.3; at 0.5 it cost 5)
  base: { ...plain, tableAwareness: 0.5, temperature: 0.3, mood: { risk: 0.05, boxW: 0.05, bonusW: 0.1 } },
};

/** In §9's order; strength is the tiers (D-020), not the place in the list. */
export const roster: readonly Profile[] = [tema, zina, lekha, iris, fedor, margo, magistr];
