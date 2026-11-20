// Entity (rule): e^x from + − × / only (GAME-DESIGN §8.8, D-019). Math.exp may differ in its last
// bits between browser engines; these four operations are exactly rounded by IEEE 754 everywhere,
// so this gives the same bits in V8, JavaScriptCore and SpiderMonkey — and layer 1's choices with it.
//
//   x = k·ln2 + r,  k = round(x / ln2),  |r| ≤ ln2/2   (ln2 split in two so r is exact enough)
//   e^r by its Taylor series to r¹³/13! — the next term is below 10⁻¹⁷ for |r| ≤ 0.35
//   e^x = e^r · 2^k, the power of two built by doubling or halving (exact)

const LN2_HI = 0.6931471803691238; // ln 2's leading bits; k · LN2_HI is exact for |k| < 2²⁰
const LN2_LO = 1.9082149292705877e-10; // the rest
const INV_LN2 = 1.4426950408889634;
const TERMS = 13;

export function exp(x: number): number {
  if (x > 709.78) return Number.POSITIVE_INFINITY;
  if (x < -745.2) return 0;
  const k = Math.round(x * INV_LN2);
  const r = x - k * LN2_HI - k * LN2_LO;
  // Horner: 1 + r(1 + r/2(1 + r/3(…)))
  let p = 1;
  for (let n = TERMS; n >= 1; n--) p = 1 + (r * p) / n;
  return scaleByPowerOfTwo(p, k);
}

/** y · 2^k, one exact doubling or halving at a time. */
function scaleByPowerOfTwo(y: number, k: number): number {
  let v = y;
  for (let i = 0; i < k; i++) v *= 2;
  for (let i = 0; i > k; i--) v /= 2;
  return v;
}
