"""Independent oracle for engine/src/bot/expectation.ts — the E_r values of expectation.test.ts.

Written from GAME-DESIGN.md §8.4 and the Classic scoring of §4, not from the TypeScript code. It
enumerates rerolls as ORDERED outcomes (6^k equally likely sequences), where the engine enumerates
multisets with multinomial probabilities, so a wrong multiset probability cannot agree with it.

Positions: Classic, V = the box's score (weights 1, no reserve, no bonus effect), the legal boxes =
the empty boxes (no Yacht written, so no Joker). Inside the search a position is worth the mean mu of
the option chosen there by mu + risk * sigma (§8.4); "hold all five" is worth E_0 with sigma 0.

Run:  python engine/test/unit/bot/expectation_oracle.py          (Classic)
      python engine/test/unit/bot/expectation_oracle.py color    (Color, step 005; about a minute)
and paste the printed tables into expectation.test.ts if — and only if — §8.4 changed.
"""
import sys
from functools import lru_cache
from itertools import combinations_with_replacement, product
from math import factorial, sqrt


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

# --- Color (step 005) -------------------------------------------------------------------------
# A die is (face, colour), colour 0 red, 1 green, 2 blue: 18 equally likely faces (§1). Value boxes
# read faces only, colour boxes colours only (§5). E_1 enumerates ORDERED outcomes (18^k); E_2 — too
# slow that way in Python — enumerates outcome MULTISETS with multinomial probabilities, and only for
# the holds that reroll one or two dice. Neither is the engine's one-die-at-a-time recursion.

FACES18 = [(f, c) for f in range(1, 7) for c in range(3)]


def color_score(box, dice):
    colours = [c for _, c in dice]
    counts = sorted(colours.count(c) for c in range(3))
    flushes = {"redFlush": 0, "greenFlush": 1, "blueFlush": 2}
    if box in flushes:
        return 35 if colours.count(flushes[box]) == 5 else 0
    if box == "colorFullHouse":
        return 15 if counts == [0, 2, 3] else 0
    return score(box, [f for f, _ in dice])


def color_search(open_boxes, risk):
    @lru_cache(maxsize=None)
    def e0(dice):  # a sorted tuple of (face, colour)
        return max(color_score(b, list(dice)) for b in open_boxes)

    def holds(dice):
        return sorted({tuple(sorted(dice[i] for i in range(5) if mask >> i & 1)) for mask in range(32)})

    def moments(pairs):
        mu = sum(p * v for p, v in pairs)
        return mu, sqrt(max(0.0, sum(p * (v - mu) ** 2 for p, v in pairs)))

    def options_ordered(dice):
        """One roll left: {held: (mu, sigma)} over 18^k ordered outcomes."""
        result = {}
        for held in holds(dice):
            if len(held) == 5:
                result[held] = (e0(held), 0.0)
                continue
            seqs = list(product(FACES18, repeat=5 - len(held)))
            result[held] = moments([(1 / len(seqs), e0(tuple(sorted(held + s)))) for s in seqs])
        return result

    @lru_cache(maxsize=None)
    def multisets(k):
        out = []
        for combo in combinations_with_replacement(FACES18, k):
            ways = factorial(k)
            for face in set(combo):
                ways //= factorial(combo.count(face))
            out.append((ways / 18 ** k, combo))
        return out

    @lru_cache(maxsize=None)
    def e1(dice):
        """The mu of the hold chosen by mu + risk * sigma, one roll left, by multisets."""
        best = None
        for held in holds(dice):
            if len(held) == 5:
                ms = (e0(held), 0.0)
            else:
                ms = moments([(p, e0(tuple(sorted(held + o)))) for p, o in multisets(5 - len(held))])
            if best is None or ms[0] + risk * ms[1] > best[0] + risk * best[1]:
                best = ms
        return best[0]

    def options_two_rolls(dice):
        """Two rolls left, the holds that reroll one or two dice: {held: (mu, sigma)}."""
        return {held: moments([(p, e1(tuple(sorted(held + o)))) for p, o in multisets(5 - len(held))])
                for held in holds(dice) if 3 <= len(held) <= 4}

    return options_ordered, options_two_rolls


COLOR_POSITIONS = [
    ("Color: Red Flush, Color FH, Chance, Full House, 3K open, 2r 2r 5r 5g 6b, one roll",
     ((2, 0), (2, 0), (5, 0), (5, 1), (6, 2)), 1, 0.0,
     ["redFlush", "colorFullHouse", "chance", "fullHouse", "threeOfAKind"]),
    ("Color: Green Flush, Yacht, Chance, Sixes open, 6g 6g 6r 2g 6b, two rolls, risk +0.4",
     ((6, 1), (6, 1), (6, 0), (2, 1), (6, 2)), 2, 0.4,
     ["greenFlush", "yacht", "chance", "sixes"]),
]


def held_text(held):
    return " ".join(f"{f}{'rgb'[c]}" for f, c in held)


if __name__ == "__main__" and "color" in sys.argv[1:]:
    for name, dice, rolls_left, risk, open_boxes in COLOR_POSITIONS:
        ordered, two = color_search(open_boxes, risk)
        opts = ordered(dice) if rolls_left == 1 else two(dice)
        print(f"// {name}")
        for held, (mu, sigma) in sorted(opts.items(), key=lambda kv: (len(kv[0]), kv[0])):
            print(f"  ['{held_text(held)}', {mu!r}, {sigma!r}],")
    sys.exit(0)

if __name__ == "__main__":
    for name, dice, rolls_left, risk, open_boxes in POSITIONS:
        opts = search(open_boxes, risk)(dice, rolls_left)
        print(f"// {name}")
        for held, (mu, sigma) in sorted(opts.items(), key=lambda kv: (len(kv[0]), kv[0])):
            print(f"  ['{' '.join(map(str, held))}', {mu!r}, {sigma!r}],")
