import { describe, expect, it } from 'vitest';
import { buildSpace } from '../../../src/bot/diceSpace';
import { holdOptions, reachedValues, type HoldOption } from '../../../src/bot/expectation';
import type { Roll } from '../../../src/dice/Die';
import type { BoxId } from '../../../src/rules/boxes';
import { classicRules, colorRules } from '../../../src/rules/config';
import { scoreFor } from '../../../src/scoring/scoring';
import { card } from '../../support/card';
import { roll } from '../../support/dice';

/** E_0 with V = the box's score, over the open boxes of an otherwise empty Classic card. */
const scoreNow = (open: readonly BoxId[]) => {
  const c = card(classicRules);
  return (r: Roll) => Math.max(...open.map((b) => scoreFor(b, r, c, classicRules)));
};

const classic = buildSpace('classic');

/** The Classic search, with E_0 given as a function of the roll and tabled over the space. */
const options = (dice: Roll, rollsLeft: 1 | 2, e0: (r: Roll) => number, risk: number) => {
  const table = new Float64Array(classic.count);
  for (const k of classic.full) table[k] = e0(classic.roll(k));
  return holdOptions(classic, dice, reachedValues(classic, rollsLeft, table, risk), table);
};

/** The faces an option holds, sorted: '' for none, '1 2 6' … */
const held = (dice: Roll, o: HoldOption) =>
  dice
    .filter((_, i) => (o.mask >> i) & 1)
    .map((d) => d.face)
    .sort((a, b) => a - b)
    .join(' ');

/** [faces held, μ, σ] */
type Row = [string, number, number];

function expectOracle(options: HoldOption[], dice: Roll, rows: Row[]) {
  expect(options.map((o) => held(dice, o)).sort()).toEqual(rows.map((r) => r[0]).sort());
  for (const [faces, mu, sigma] of rows) {
    const o = options.find((x) => held(dice, x) === faces);
    expect(o?.mu, `μ holding "${faces}"`).toBeCloseTo(mu, 9);
    expect(o?.sigma, `σ holding "${faces}"`).toBeCloseTo(sigma, 9);
  }
}

describe('B3 — E_r by hand: only the Yacht open (§8.4)', () => {
  const dice = roll('4 4 4 4 6');
  const e0 = scoreNow(['yacht']);
  const holdFour = (o: HoldOption) => o.mask === 0b01111;

  it('one roll left, holding the four fours: μ = 50/6, σ = 50·√5/6', () => {
    const o = options(dice, 1, e0, 0).find(holdFour);
    expect(o?.mu).toBeCloseTo(50 / 6, 12);
    expect(o?.sigma).toBeCloseTo((50 * Math.sqrt(5)) / 6, 12);
  });

  it('two rolls left: μ = 50 × (1/6 + 5/6 · 1/6) = 50 × 11/36', () => {
    expect(options(dice, 2, e0, 0).find(holdFour)?.mu).toBeCloseTo((50 * 11) / 36, 12);
  });

  it('holding all five is scoring now: E_0, no spread', () => {
    const all = options(dice, 2, e0, 0).find((o) => o.mask === 31);
    expect(all).toMatchObject({ mask: 31, mu: 0, sigma: 0 });
  });

  it('values below zero: E_0 = −5 everywhere is worth −5 whatever is held', () => {
    for (const o of options(roll('1 2 3 4 5'), 2, () => -5, 0)) expect(o.mu).toBeCloseTo(-5, 12);
  });

  it('one option per multiset held, the lowest mask standing for it', () => {
    const masks = options(dice, 1, e0, 0).map((o) => o.mask);
    // four equal dice and a six: hold 0…4 fours × with or without the six = 10 options
    expect(masks).toHaveLength(10);
    expect(masks).toEqual([...masks].sort((a, b) => a - b));
    expect(masks).toContain(0b00001); // one four: die 0, not die 1, 2 or 3
    expect(masks).not.toContain(0b00010);
  });
});

// From expectation_oracle.py — ordered outcomes, written from §8.4 and §4, not from this code.
const ALL_OPEN: Row[] = [
      ['', 25.266895826188843, 4.158664686976064],
      ['1', 24.109628331713918, 3.6224020354190807],
      ['2', 24.75458289275644, 4.481802479305978],
      ['3', 25.697776158360004, 4.594898535724911],
      ['4', 26.12259706980643, 4.325212511626713],
      ['6', 25.281464334705074, 3.30641450941631],
      ['1 2', 23.732153063557387, 4.22007828119427],
      ['1 3', 24.565336362597165, 4.277221741189016],
      ['1 4', 25.063221593507087, 4.0074339665835055],
      ['1 6', 24.114519032921812, 2.2926644688674767],
      ['2 3', 25.715027720621855, 5.3035945348708955],
      ['2 4', 26.218699988568815, 4.972136329910807],
      ['2 6', 24.4409079218107, 3.2643891618412155],
      ['3 4', 27.82394547325103, 4.582552437180083],
      ['3 6', 25.438528806584365, 3.8463958400806177],
      ['4 6', 25.888245884773664, 3.629294194441377],
      ['1 2 3', 25.061921296296294, 5.741321032348753],
      ['1 2 4', 25.692901234567902, 5.351087200810813],
      ['1 2 6', 23.34837962962963, 2.329146318200682],
      ['1 3 4', 27.309413580246915, 4.730884179781216],
      ['1 3 6', 24.148919753086417, 2.902193682578928],
      ['1 4 6', 24.705632716049383, 2.6856178200410388],
      ['2 3 4', 30.003086419753085, 4.958710596092131],
      ['2 3 6', 24.833333333333332, 4.3528330749597615],
      ['2 4 6', 25.390046296296294, 4.120063938615746],
      ['3 4 6', 27.48611111111111, 4.512212414221681],
      ['1 2 3 4', 33.05555555555556, 3.1056499687497072],
      ['1 2 3 6', 23.858796296296294, 3.63562209054431],
      ['1 2 4 6', 24.54861111111111, 3.331642607482347],
      ['1 3 4 6', 26.537037037037038, 3.6271958960865507],
      ['2 3 4 6', 28.685185185185187, 5.597771700504937],
      ['1 2 3 4 6', 30, 0.0],
];

const FH_SS_CHANCE_RISKY: Row[] = [
      ['', 24.21844477150333, 2.856132480068132],
      ['2', 23.689750514403293, 2.978859143576985],
      ['3', 24.416057003505564, 3.200121976329668],
      ['5', 24.445941215134887, 2.710708248861957],
      ['6', 24.569357519814055, 2.2814507980514445],
      ['2 2', 22.654521033379055, 2.3315171779581187],
      ['2 3', 24.240247770919066, 3.5837069857004233],
      ['2 5', 23.7909164951989, 2.810624648703239],
      ['2 6', 23.77787065614998, 1.9900155875153482],
      ['3 5', 24.896476337448558, 3.2212647157083087],
      ['3 6', 24.490612139917697, 2.6973854087967957],
      ['5 6', 25.328575102880656, 2.159370846296567],
      ['2 2 3', 23.035879629629633, 2.933307643163216],
      ['2 2 5', 22.84375, 2.1856920030132088],
      ['2 2 6', 22.81657235939643, 1.2854975916637568],
      ['2 3 5', 24.538580246913583, 3.7382375986148344],
      ['2 3 6', 23.711419753086417, 2.491771963235347],
      ['2 5 6', 24.42206790123457, 1.6135879142397673],
      ['3 5 6', 25.748456790123456, 2.886854878411941],
      ['2 2 3 5', 23.13888888888889, 3.181778432224586],
      ['2 2 3 6', 22.334104938271604, 1.2115851208196706],
      ['2 2 5 6', 23.546296296296294, 0.7329012241697875],
      ['2 3 5 6', 24.675925925925924, 2.3809983093747764],
      ['2 2 3 5 6', 18, 0.0],
];

const FH_SS_CHANCE_SAFE: Row[] = [
      ['', 24.227049317621805, 2.853441165378784],
      ['2', 23.680151891860994, 2.975791551554118],
      ['3', 24.43303231214754, 3.192777431668673],
      ['5', 24.52495570416095, 2.6526741695542437],
      ['6', 24.563518089849108, 2.2934718782759376],
      ['2 2', 22.642389689071788, 2.3193864878488477],
      ['2 3', 24.20494684499314, 3.590915829897943],
      ['2 5', 23.86923439643347, 2.7619481013491076],
      ['2 6', 23.746463477366255, 2.0034467014537616],
      ['3 5', 24.979038065843625, 3.160252688801744],
      ['3 6', 24.473701131687243, 2.703086704588427],
      ['5 6', 25.387602880658438, 2.126328911035791],
      ['2 2 3', 22.993955761316872, 2.9320097221110526],
      ['2 2 5', 22.885673868312757, 2.1517265397172984],
      ['2 2 6', 22.766718106995885, 1.2631737403094712],
      ['2 3 5', 24.619598765432098, 3.693190051156697],
      ['2 3 6', 23.62692901234568, 2.5171189751577994],
      ['2 5 6', 24.479166666666668, 1.6003910460705955],
      ['3 5 6', 25.875, 2.78370894560246],
      ['2 2 3 5', 23.15740740740741, 3.17136050218865],
      ['2 2 3 6', 22.199074074074076, 1.128552875138302],
      ['2 2 5 6', 23.546296296296294, 0.7329012241697875],
      ['2 3 5 6', 24.833333333333332, 2.3326718639130015],
      ['2 2 3 5 6', 18, 0.0],
];

const SIXES_3K_YACHT: Row[] = [
      ['', 7.687114197530864, 6.949329289758394],
      ['1', 6.099537037037037, 5.624993808105112],
      ['2', 6.493827160493828, 6.103780364295442],
      ['6', 11.682098765432098, 6.458140659692142],
      ['1 2', 4.5, 4.594682917363407],
      ['1 6', 9.916666666666666, 4.745612008301283],
      ['2 6', 10.208333333333334, 5.142247401023538],
      ['6 6', 17.59259259259259, 6.697203724160412],
      ['1 2 6', 8.416666666666666, 3.53062002738581],
      ['1 6 6', 15.222222222222221, 4.7848784444743275],
      ['2 6 6', 15.61111111111111, 5.250808285809051],
      ['6 6 6', 25.555555555555557, 4.71077042793335],
      ['1 2 6 6', 13.5, 3.3541019662496847],
      ['1 6 6 6', 22.5, 1.707825127659933],
      ['2 6 6 6', 23.5, 1.707825127659933],
      ['1 2 6 6 6', 21, 0.0],
];

describe('B3, B4 — E_r against the independent oracle', () => {
  const ALL: BoxId[] = [...classicRules.boxes];

  it('every box open, 1 2 3 4 6, two rolls left', () => {
    const dice = roll('1 2 3 4 6');
    expectOracle(options(dice, 2, scoreNow(ALL), 0), dice, ALL_OPEN);
  });

  it('B4 — risk shapes the choices inside the search: λ = +0.5 and λ = −0.4 give different values', () => {
    const dice = roll('2 2 3 5 6');
    const e0 = scoreNow(['fullHouse', 'smallStraight', 'chance']);
    expectOracle(options(dice, 2, e0, 0.5), dice, FH_SS_CHANCE_RISKY);
    expectOracle(options(dice, 2, e0, -0.4), dice, FH_SS_CHANCE_SAFE);
  });

  it('Sixes, Three of a Kind and Yacht open, 6 6 1 2 6, one roll left', () => {
    const dice = roll('6 6 1 2 6');
    expectOracle(options(dice, 1, scoreNow(['sixes', 'threeOfAKind', 'yacht']), 0), dice, SIXES_3K_YACHT);
  });
});

// ---- Color (step 005) ----

const color = buildSpace('color');

/** The Color search, E_0 = the best score over the open boxes of an otherwise empty Color card. */
const colorOptions = (dice: Roll, rollsLeft: 1 | 2, open: readonly BoxId[], risk: number) => {
  const c = card(colorRules);
  const table = new Float64Array(color.count);
  for (const k of color.full) {
    const r = color.roll(k);
    table[k] = Math.max(...open.map((b) => scoreFor(b, r, c, colorRules)));
  }
  return holdOptions(color, dice, reachedValues(color, rollsLeft, table, risk), table);
};

/** The dice an option holds, by face then red, green, blue: '2r 5g 6b'. */
const heldColor = (dice: Roll, o: HoldOption) =>
  dice
    .filter((_, i) => (o.mask >> i) & 1)
    .sort((a, b) => a.face - b.face || a.color - b.color)
    .map((d) => `${d.face}${'rgb'[d.color]}`)
    .join(' ');

/** Each oracle row matches the option holding the same dice; `all` — and there are no others. */
function expectColorOracle(options: HoldOption[], dice: Roll, rows: Row[], all: boolean) {
  if (all) expect(options.map((o) => heldColor(dice, o)).sort()).toEqual(rows.map((r) => r[0]).sort());
  for (const [held, mu, sigma] of rows) {
    const o = options.find((x) => heldColor(dice, x) === held);
    expect(o?.mu, `μ holding "${held}"`).toBeCloseTo(mu, 9);
    expect(o?.sigma, `σ holding "${held}"`).toBeCloseTo(sigma, 9);
  }
}

describe('C3 — E_r in Color by hand: only Red Flush open (§5, §8.4)', () => {
  // four reds held, one die rerolled: red with probability 1/3
  const dice = roll('1r 2r 3r 4r 5g');
  const fourReds = (o: HoldOption) => o.mask === 0b01111;

  it('one roll left: μ = 35/3, σ = 35·√2/3', () => {
    const o = colorOptions(dice, 1, ['redFlush'], 0).find(fourReds);
    expect(o?.mu).toBeCloseTo(35 / 3, 12);
    expect(o?.sigma).toBeCloseTo((35 * Math.SQRT2) / 3, 12);
  });

  it('two rolls left: μ = 35 × (1/3 + 2/3 · 1/3) = 35 × 5/9', () => {
    expect(colorOptions(dice, 2, ['redFlush'], 0).find(fourReds)?.mu).toBeCloseTo((35 * 5) / 9, 12);
  });

  it('a colour counts: holding the green die instead of a red one is worth less', () => {
    const opts = colorOptions(dice, 1, ['redFlush'], 0);
    const threeRedsAndGreen = opts.find((o) => o.mask === 0b10111);
    // three reds and the green held: the green can never become red — no flush
    expect(threeRedsAndGreen?.mu).toBe(0);
  });
});

// From expectation_oracle.py, "color" — E_1 by ordered outcomes, E_2 by outcome multisets.
const RF_CFH_CHANCE_FH_3K: Row[] = [
  ['', 18.00138444342834, 3.9359663536698046],
  ['2r', 16.85051821368694, 4.044432870129082],
  ['5r', 19.42691662856272, 3.85058950752524],
  ['5g', 19.231672001219327, 3.4567980281687976],
  ['6b', 20.13357338820302, 3.431334061311438],
  ['2r 2r', 16.608710562414267, 5.189830549806479],
  ['2r 5r', 18.444787379972563, 4.426123921194103],
  ['2r 5g', 17.78034979423868, 3.1022699576261363],
  ['2r 6b', 18.674897119341562, 3.0640064095039703],
  ['5r 5g', 20.91975308641975, 3.061062502259205],
  ['5r 6b', 21.50102880658436, 2.9556041090403062],
  ['5g 6b', 21.50102880658436, 2.9556041090403062],
  ['2r 2r 5r', 18.827160493827158, 6.5211718318613165],
  ['2r 2r 5g', 16.85185185185185, 3.282430261634902],
  ['2r 2r 6b', 17.564814814814813, 3.0890282187245908],
  ['2r 5r 5g', 19.59259259259259, 2.8546162647901365],
  ['2r 5r 6b', 20.0, 2.41522945769824],
  ['2r 5g 6b', 20.0, 2.41522945769824],
  ['5r 5g 6b', 23.0, 2.41522945769824],
  ['2r 2r 5r 5g', 20.0, 3.8297084310253524],
  ['2r 2r 5r 6b', 18.5, 1.707825127659933],
  ['2r 2r 5g 6b', 18.5, 1.707825127659933],
  ['2r 5r 5g 6b', 21.5, 1.707825127659933],
  ['2r 2r 5r 5g 6b', 20, 0.0],
];
const GF_YACHT_CHANCE_SIXES_RISKY: Row[] = [
  ['2g 6r 6g', 24.10133744855967, 1.720662557512959],
  ['2g 6r 6b', 24.091049382716047, 1.6939883069063288],
  ['2g 6g 6g', 26.139919812359224, 3.479996144303179],
  ['2g 6g 6b', 24.10133744855967, 1.720662557512959],
  ['6r 6g 6g', 27.811728395061724, 4.417581066752377],
  ['6r 6g 6b', 27.768518518518515, 4.427678639471335],
  ['6g 6g 6b', 27.811728395061724, 4.417581066752377],
  ['2g 6r 6g 6g', 26.459876543209873, 1.9876854724957098],
  ['2g 6r 6g 6b', 26.435185185185183, 1.9669116468748153],
  ['2g 6g 6g 6b', 26.459876543209873, 1.9876854724957098],
  ['6r 6g 6g 6b', 34.02777777777777, 7.142994928124328],
];

describe('C3 — E_r in Color against the independent oracle', () => {
  it('Red Flush, Color Full House, Chance, Full House, Three of a Kind open, 2r 2r 5r 5g 6b, one roll left', () => {
    const dice = roll('2r 2r 5r 5g 6b');
    const open: BoxId[] = ['redFlush', 'colorFullHouse', 'chance', 'fullHouse', 'threeOfAKind'];
    expectColorOracle(colorOptions(dice, 1, open, 0), dice, RF_CFH_CHANCE_FH_3K, true);
  });

  it('Green Flush, Yacht, Chance, Sixes open, 6g 6g 6r 2g 6b, two rolls left, λ = +0.4 — the holds of three and four dice', () => {
    const dice = roll('6g 6g 6r 2g 6b');
    const open: BoxId[] = ['greenFlush', 'yacht', 'chance', 'sixes'];
    expectColorOracle(colorOptions(dice, 2, open, 0.4), dice, GF_YACHT_CHANCE_SIXES_RISKY, false);
  });
});

describe('C3 — colour-blind: with no colour box open, Color is Classic', () => {
  it('every box but the colour ones open, 1r 2g 3b 4r 6g, two rolls left: the oracle’s Classic values', () => {
    const dice = roll('1r 2g 3b 4r 6g');
    const open = classicRules.boxes;
    const colour = colorOptions(dice, 2, open, 0);
    const plain = options(roll('1 2 3 4 6'), 2, scoreNow(open), 0);
    expect(colour.map((o) => o.mask)).toEqual(plain.map((o) => o.mask));
    colour.forEach((o, i) => {
      expect(o.mu).toBeCloseTo(plain[i]?.mu ?? Number.NaN, 9);
      expect(o.sigma).toBeCloseTo(plain[i]?.sigma ?? Number.NaN, 9);
    });
    expectOracle(colour, dice, ALL_OPEN);
  });
});
