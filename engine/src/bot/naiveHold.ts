// Entity (rule): the naive hold of horizon 0 (GAME-DESIGN §8.5) — the dice that already contribute
// to the target box. "I've got three fours — I'll keep the fours."
import type { Roll } from '../dice/Die';
import { isUpperBox, UPPER_BOXES, type BoxId } from '../rules/boxes';

/** The dice that contribute to `target`, as a mask (bit i: die i). */
export function contributing(target: BoxId, dice: Roll): number {
  const faces = dice.map((d) => d.face);
  const colours = dice.map((d) => d.color);
  if (isUpperBox(target)) return maskOf(faces, (f) => f === UPPER_BOXES.indexOf(target) + 1);
  switch (target) {
    case 'threeOfAKind':
    case 'fourOfAKind':
    case 'yacht': {
      const face = mostFrequent(faces);
      return maskOf(faces, (f) => f === face);
    }
    case 'fullHouse':
      return threePlusTwo(faces);
    case 'smallStraight':
    case 'largeStraight':
      return longestRun(faces);
    case 'chance':
      return maskOf(faces, (f) => f >= 4);
    case 'redFlush':
      return maskOf(colours, (c) => c === 0);
    case 'greenFlush':
      return maskOf(colours, (c) => c === 1);
    case 'blueFlush':
      return maskOf(colours, (c) => c === 2);
    case 'colorFullHouse':
      return threePlusTwo(colours);
  }
}

function maskOf(values: readonly number[], keep: (v: number) => boolean, limit = 5): number {
  let mask = 0;
  let kept = 0;
  values.forEach((v, i) => {
    if (kept < limit && keep(v)) {
      mask |= 1 << i;
      kept++;
    }
  });
  return mask;
}

const count = (values: readonly number[], v: number) => values.filter((x) => x === v).length;

/** The value seen most often; the higher on a tie. */
function mostFrequent(values: readonly number[]): number {
  return values.reduce((best, v) => {
    const diff = count(values, v) - count(values, best);
    return diff > 0 || (diff === 0 && v > best) ? v : best;
  });
}

/** Triple + pair; only a triple — three of it; only pairs — the pairs; nothing otherwise. */
function threePlusTwo(values: readonly number[]): number {
  const distinct = [...new Set(values)];
  const triple = distinct.find((v) => count(values, v) >= 3);
  const pairs = distinct.filter((v) => v !== triple && count(values, v) >= 2);
  if (triple === undefined) return maskOf(values, (v) => pairs.includes(v));
  // no pair: pairs[0] is undefined and adds no die
  return maskOf(values, (v) => v === triple, 3) | maskOf(values, (v) => v === pairs[0], 2);
}

/** One die for each face of the longest run of consecutive faces; the higher run on a tie. */
function longestRun(faces: readonly number[]): number {
  let best: number[] = [];
  let run: number[] = [];
  for (let f = 1; f <= 6; f++) {
    run = faces.includes(f) ? [...run, f] : [];
    if (run.length >= best.length) best = run;
  }
  let mask = 0;
  for (const f of best) mask |= 1 << faces.indexOf(f);
  return mask;
}
