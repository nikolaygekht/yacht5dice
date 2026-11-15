// Entity (rule): the tables from a tally (GAME-DESIGN §10.1). A cell is the blend of what the
// matches saw and the rough estimate, (Σ + k × prior) / (count + k): the estimate counts as k
// observations, so a cell seen often is the data's and one seen rarely stays near the estimate.
// UpperTable is then made non-decreasing in the upper total for each set of open boxes.
import type { BotTables, BoxId, RulesConfig, TableData } from '@yacht/engine';
import type { Cell, Tally, Targets } from './tally';

const MASKS = 64;

export function estimate(rules: RulesConfig, tally: Tally, prior: BotTables, k: number): TableData {
  const turns = rules.boxes.length;
  const blend = (count: number, sum: number, p: number) => (sum + k * p) / (count + k);

  const reserve = Object.fromEntries(
    rules.boxes.map((box) => {
      const row: number[] = [0, 0];
      for (let n = 2; n <= turns; n++) {
        const c = tally.reserve(box, n);
        row.push(blend(c.count, c.sum, prior.reserve(box, n)));
      }
      return [box, row];
    }),
  );

  const upper: number[][] = [];
  for (let mask = 0; mask < MASKS; mask++) {
    const row: number[] = [];
    let floor = 0;
    for (let total = 0; total < rules.upperBonus.threshold; total++) {
      const c = tally.upper(mask, total);
      floor = Math.max(floor, blend(c.count, c.sum, prior.pBonus(mask, total)));
      row.push(floor);
    }
    upper.push(row);
  }
  return { reserve, upper };
}

/** One run's tables and the tally they came from. */
export interface RunTables {
  readonly data: TableData;
  readonly tally: Tally;
}

/**
 * Whether two runs' tables agree: of the cells seen in at least `share` of the matches, no more than
 * `allowed` (a share) moved by more than both the two runs' combined 95% interval √(h₁² + h₂²) and
 * the precision asked for (`targets`). Beyond the noise alone is not enough: the Magister plays a
 * little differently with each run's tables, and a tight cell (an upper box: ±0.05 points) catches
 * shifts far below what changes a decision. Each cell is a separate comparison, hence a share.
 */
export function settled(before: RunTables, after: RunTables, share: number, allowed: number, targets: Targets): boolean {
  let often = 0;
  let beyond = 0;
  const compare = (a: Cell, b: Cell, moved: number, target: number) => {
    if (b.count === 0 || b.count < share * after.tally.matches) return;
    often++;
    if (moved > Math.max(target, Math.sqrt(a.halfWidth * a.halfWidth + b.halfWidth * b.halfWidth))) beyond++;
  };
  for (const [box, row] of Object.entries(after.data.reserve) as [BoxId, readonly number[]][]) {
    for (let n = 0; n < row.length; n++) {
      const moved = Math.abs((row[n] as number) - (before.data.reserve[box]?.[n] as number));
      compare(before.tally.reserve(box, n), after.tally.reserve(box, n), moved, targets.reserve);
    }
  }
  after.data.upper.forEach((row, mask) => {
    row.forEach((p, total) => {
      const moved = Math.abs(p - (before.data.upper[mask]?.[total] as number));
      compare(before.tally.upper(mask, total), after.tally.upper(mask, total), moved, targets.upper);
    });
  });
  return beyond <= allowed * often;
}
