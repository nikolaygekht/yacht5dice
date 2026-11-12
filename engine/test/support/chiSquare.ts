// Test support: Pearson's χ² statistic of observed counts against equal expected counts.
export function chiSquare(counts: readonly number[]): number {
  const total = counts.reduce((a, b) => a + b, 0);
  const expected = total / counts.length;
  return counts.reduce((x2, c) => x2 + (c - expected) ** 2 / expected, 0);
}

/** 0.1% critical values of the χ² distribution, from standard tables. */
export const CRITICAL_0_1_PERCENT = { df5: 20.515, df17: 40.79, df35: 66.619 } as const;
