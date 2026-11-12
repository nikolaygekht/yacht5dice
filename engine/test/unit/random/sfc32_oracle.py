"""Independent oracle for engine/src/random/rng.ts — the known-answer vector of rng.test.ts.

Written from the specification in rng.ts's header, not from the TypeScript code. Run:
    python engine/test/unit/random/sfc32_oracle.py
and paste the printed table into rng.test.ts if — and only if — the specification changed.
"""

M = 0xFFFFFFFF


def splitmix32(state):
    """Yields 32-bit outputs: x += 0x9E3779B9; murmur3's fmix32 of x."""
    x = state
    while True:
        x = (x + 0x9E3779B9) & M
        z = x
        z = ((z ^ (z >> 16)) * 0x85EBCA6B) & M
        z = ((z ^ (z >> 13)) * 0xC2B2AE35) & M
        yield z ^ (z >> 16)


class Sfc32:
    def __init__(self, seed):
        expand = splitmix32(seed)
        self.a, self.b, self.c = next(expand), next(expand), next(expand)
        self.d = 1
        for _ in range(15):
            self.next()

    def next(self):
        t = (self.a + self.b + self.d) & M
        self.d = (self.d + 1) & M
        self.a = self.b ^ (self.b >> 9)
        self.b = (self.c + (self.c << 3)) & M
        self.c = ((((self.c << 21) | (self.c >> 11)) & M) + t) & M
        return t


def fmix32(z):
    z = ((z ^ (z >> 16)) * 0x85EBCA6B) & M
    z = ((z ^ (z >> 13)) * 0xC2B2AE35) & M
    return z ^ (z >> 16)


def derive_seed(seed, purpose, *keys):
    """rng.ts's header: h = seed; for each word w: h = fmix32((h + 0x9E3779B9) ^ w)."""
    h = seed
    for w in (purpose, *keys):
        h = fmix32(((h + 0x9E3779B9) & M) ^ w)
    return h


DICE, SCENARIO = 1, 2  # rng.ts's PURPOSE


def die(g):
    """RandomDiceSource.ts: one draw in 0..17 by rejection; face = draw mod 6 + 1, colour = draw // 6."""
    limit = 2**32 - 2**32 % 18
    while True:
        r = g.next()
        if r < limit:
            d = r % 18
            return f"{d % 6 + 1}{'rgb'[d // 6]}"


if __name__ == "__main__":
    print("sfc32, first eight outputs:")
    for seed in (0, 1, 42, 0xFFFFFFFF):
        g = Sfc32(seed)
        print(f"  [{seed}, [{', '.join(str(g.next()) for _ in range(8))}]],")
    print("deriveSeed:")
    for args in ((0, DICE, 0), (0, DICE, 1), (42, DICE, 3), (42, SCENARIO), (0xFFFFFFFF, SCENARIO), (7, 9, 8, 7)):
        print(f"  [{list(args)}, {derive_seed(*args)}],")
    print("Duplicate scenario, turn 1 — S[1][k][0..4] for k = 1, 2, 3:")
    for seed in (42, 20261112):
        g = Sfc32(derive_seed(seed, SCENARIO))
        print(f"  {seed}: " + " | ".join(" ".join(die(g) for _ in range(5)) for _ in range(3)))
    print("Own dice — the first ten dice of seats 0 and 1, match seed 42:")
    for seat in (0, 1):
        g = Sfc32(derive_seed(42, DICE, seat))
        print(f"  seat {seat}: " + " ".join(die(g) for _ in range(10)))
