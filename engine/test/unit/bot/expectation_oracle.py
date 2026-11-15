"""Independent oracle for engine/src/bot/expectation.ts — the E_r values of expectation.test.ts.

Written from GAME-DESIGN.md §8.4 and the Classic scoring of §4, not from the TypeScript code. It
enumerates rerolls as ORDERED outcomes (6^k equally likely sequences), where the engine enumerates
multisets with multinomial probabilities, so a wrong multiset probability cannot agree with it.

Positions: Classic, V = the box's score (weights 1, no reserve, no bonus effect), the legal boxes =
the empty boxes (no Yacht written, so no Joker). Inside the search a position is worth the mean mu of
the option chosen there by mu + risk * sigma (§8.4); "hold all five" is worth E_0 with sigma 0.

Run:  python engine/test/unit/bot/expectation_oracle.py
and paste the printed tables into expectation.test.ts if — and only if — §8.4 changed.
"""
from functools import lru_cache
from itertools import product
from math import sqrt


def score(box, dice):
    counts = [dice.count(f) for f in range(1, 7)]
    faces = set(dice)
    total = sum(dice)
    upper = {"aces": 1, "twos": 2, "threes": 3, "fours": 4, "fives": 5, "sixes": 6}
    if box in upper:
        return upper[box] * dice.count(upper[box])
    if box == "threeOfAKind":
        return total if max(counts) >= 3 else 0
    if box == "fourOfAKind":
        return total if max(counts) >= 4 else 0
    if box == "fullHouse":
        return 25 if sorted(c for c in counts if c) == [2, 3] else 0
    if box == "smallStraight":
        return 30 if any(set(r) <= faces for r in ((1, 2, 3, 4), (2, 3, 4, 5), (3, 4, 5, 6))) else 0
    if box == "largeStraight":
        return 40 if faces in ({1, 2, 3, 4, 5}, {2, 3, 4, 5, 6}) else 0
    if box == "yacht":
        return 50 if max(counts) == 5 else 0
    if box == "chance":
        return total
    raise ValueError(box)


def search(open_boxes, risk):
    @lru_cache(maxsize=None)
    def e0(dice):  # dice: a sorted tuple
        return max(score(b, list(dice)) for b in open_boxes)

    def options(dice, rolls_left):
        """{held (sorted tuple): (mu, sigma)} over all 32 masks of `dice` (a tuple, any order)."""
        result = {}
        for mask in range(32):
            held = tuple(sorted(dice[i] for i in range(5) if mask >> i & 1))
            if held in result:
                continue
            if len(held) == 5:
                result[held] = (e0(held), 0.0)
                continue
            values = [value(tuple(sorted(held + rolled)), rolls_left - 1)
                      for rolled in product(range(1, 7), repeat=5 - len(held))]
            mu = sum(values) / len(values)
            sigma = sqrt(sum((v - mu) ** 2 for v in values) / len(values))
            result[held] = (mu, sigma)
        return result

    @lru_cache(maxsize=None)
    def value(dice, rolls_left):
        if rolls_left == 0:
            return e0(dice)
        opts = options(dice, rolls_left)
        best = max(opts.values(), key=lambda ms: ms[0] + risk * ms[1])
        return best[0]

    return options


POSITIONS = [
    ("all open, 1 2 3 4 6, two rolls", (1, 2, 3, 4, 6), 2, 0.0,
     ["aces", "twos", "threes", "fours", "fives", "sixes", "threeOfAKind", "fourOfAKind",
      "fullHouse", "smallStraight", "largeStraight", "yacht", "chance"]),
    ("FH, SS, Chance open, 2 2 3 5 6, two rolls, risk +0.5", (2, 2, 3, 5, 6), 2, 0.5,
     ["fullHouse", "smallStraight", "chance"]),
    ("FH, SS, Chance open, 2 2 3 5 6, two rolls, risk -0.4", (2, 2, 3, 5, 6), 2, -0.4,
     ["fullHouse", "smallStraight", "chance"]),
    ("Sixes, 3K, Yacht open, 6 6 1 2 6, one roll", (6, 6, 1, 2, 6), 1, 0.0,
     ["sixes", "threeOfAKind", "yacht"]),
]

if __name__ == "__main__":
    for name, dice, rolls_left, risk, open_boxes in POSITIONS:
        opts = search(open_boxes, risk)(dice, rolls_left)
        print(f"// {name}")
        for held, (mu, sigma) in sorted(opts.items(), key=lambda kv: (len(kv[0]), kv[0])):
            print(f"  ['{' '.join(map(str, held))}', {mu!r}, {sigma!r}],")
