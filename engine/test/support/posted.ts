// Test support: a value as it arrives on the other side of postMessage — structured-cloned, nothing
// shared. Node has structuredClone; the engine's types leave it out on purpose (the engine is pure:
// no browser or Node API), so the tests declare it here and nowhere in src.
declare function structuredClone<T>(value: T): T;

export function posted<T>(value: T): T {
  return structuredClone(value);
}
