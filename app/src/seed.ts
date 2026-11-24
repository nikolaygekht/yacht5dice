// Boundary: a fresh seed for a match nobody asked to replay — the only place `crypto` appears.
export type SeedSource = () => number;

export const cryptoSeed: SeedSource = () => {
  const words = new Uint32Array(1);
  crypto.getRandomValues(words);
  return words[0] ?? 0;
};
