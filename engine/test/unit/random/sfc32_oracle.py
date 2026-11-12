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


if __name__ == "__main__":
    for seed in (0, 1, 42, 0xFFFFFFFF):
        g = Sfc32(seed)
        print(f"  [{seed}, [{', '.join(str(g.next()) for _ in range(8))}]],")
