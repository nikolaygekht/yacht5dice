// Boundary: whether the system asks for reduced motion (D-059) — read at each roll, so a change in
// the system's settings counts from the next one. Where there is no matchMedia (jsdom, Node) the
// answer is "reduced": nothing moves and nothing waits.
export function reducedMotion(win: { matchMedia?: (query: string) => { matches: boolean } } = globalThis as never): boolean {
  return typeof win.matchMedia !== 'function' || win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
