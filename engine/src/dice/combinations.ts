// Entity (rule): the canonical combination definitions of GAME-DESIGN §3, over a Roll's values.
import type { DieColor, Face, Roll } from './Die';

const FACES: readonly Face[] = [1, 2, 3, 4, 5, 6];

export function faceCount(roll: Roll, face: Face): number {
  return roll.filter((d) => d.face === face).length;
}

export function maxFaceCount(roll: Roll): number {
  return Math.max(...faceCounts(roll));
}

export function colorCount(roll: Roll, color: DieColor): number {
  return roll.filter((d) => d.color === color).length;
}

export function sum(roll: Roll): number {
  return roll.reduce((total, d) => total + d.face, 0);
}

/** The length of the longest sequence of consecutive faces among the dice. */
export function longestRun(roll: Roll): number {
  const present = new Set(roll.map((d) => d.face));
  let best = 0;
  let run = 0;
  for (const face of FACES) {
    run = present.has(face) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function isYacht(roll: Roll): boolean {
  return maxFaceCount(roll) === 5;
}

/** Exactly three of one face and two of another. */
export function isFullHouse(roll: Roll): boolean {
  return isThreeAndTwo(faceCounts(roll));
}

export function isFlush(roll: Roll, color: DieColor): boolean {
  return colorCount(roll, color) === 5;
}

/** Exactly three dice of one colour and two of another; values do not matter. */
export function isColorFullHouse(roll: Roll): boolean {
  return isThreeAndTwo([colorCount(roll, 0), colorCount(roll, 1), colorCount(roll, 2)]);
}

export function isColorYacht(roll: Roll): boolean {
  return isYacht(roll) && isFlush(roll, roll[0].color);
}

function faceCounts(roll: Roll): number[] {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const d of roll) counts[d.face - 1]++;
  return counts;
}

function isThreeAndTwo(counts: readonly number[]): boolean {
  return counts.includes(3) && counts.includes(2);
}
