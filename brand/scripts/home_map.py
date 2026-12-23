"""Draws the dotted map of Bangladesh on the home page ("Made for how Bangladesh works").

Run from the repo root:  python brand/scripts/home_map.py
Reads the district shapes of the Futels Climate map (src/lib/climate/map-paths.ts) and writes
public/media/home/bangladesh.svg. The dots take the Futels mark's three colours in the mark's own places:
amber on the left, red at the top right, green below it, mixing where they meet.
The shapes come from geoBoundaries (CC BY 3.0 IGO), so the page has to name geoBoundaries near the map.
"""
import random
import re
from pathlib import Path

SOURCE = Path("src/lib/climate/map-paths.ts")
OUT = Path("public/media/home/bangladesh.svg")
W, H = 600, 826  # the size of the climate map (MAP in map-paths.ts)
STEP, DOT = 11, 7  # distance between dots, and a dot's width
AMBER = ["#e2a253", "#d98f33", "#c97a22"]
RED = ["#e1512b", "#ea6a45", "#cb4420"]
GREEN = ["#5c7c6e", "#6f9483", "#86a797"]


def district_rings():
    """Every outline of every district, as lists of points."""
    text = SOURCE.read_text(encoding="utf-8")
    paths = re.findall(r'^\s*"?[a-z]+"?\s*:\s*"(M[^"]+)"', text, re.M)
    assert len(paths) == 64, f"expected 64 districts, found {len(paths)}"
    return [
        [tuple(map(float, xy.split())) for xy in re.findall(r"-?\d+\.?\d* -?\d+\.?\d*", part)]
        for path in paths
        for part in re.findall(r"M[^M]+", path)
    ]


def inside(x, y, ring):
    hit = False
    for (xi, yi), (xj, yj) in zip(ring, ring[-1:] + ring[:-1]):
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
    return hit


def colour(x, y, rnd):
    u, v = x / W, y / H
    weights = [
        max(0.0, 1.05 - 1.75 * u) ** 2.2,
        max(0.0, 0.35 + u - 1.25 * v) ** 2.2,
        max(0.0, 0.75 * u + 0.75 * v - 0.4) ** 2.2,
    ]
    return rnd.choice(rnd.choices([AMBER, RED, GREEN], weights)[0])


def main():
    rings = district_rings()
    boxes = [(min(x for x, _ in r), max(x for x, _ in r), min(y for _, y in r), max(y for _, y in r), r) for r in rings]
    rnd = random.Random(5)  # always the same picture
    dots, row, y = {}, 0, 5.0
    while y < H:
        x = 5.0 + (STEP / 2 if row % 2 else 0)
        while x < W:
            if any(x0 <= x <= x1 and y0 <= y <= y1 and inside(x, y, ring) for x0, x1, y0, y1, ring in boxes):
                dots.setdefault(colour(x, y, rnd), []).append(f"M{round(x)} {round(y)}h0")
            x += STEP
        y += STEP * 0.866
        row += 1
    # A dot is a line of no length with round ends: far shorter than a circle for each.
    body = "".join(f'<path stroke="{c}" d="{"".join(d)}"/>' for c, d in sorted(dots.items()))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 {W + 8} {H + 8}" width="{W + 8}" height="{H + 8}">'
        "<!-- brand/scripts/home_map.py. Map borders: geoBoundaries, CC BY 3.0 IGO -->"
        f'<g fill="none" stroke-width="{DOT}" stroke-linecap="round">{body}</g></svg>\n',
        encoding="utf-8",
    )
    print(f"{OUT}: {sum(map(len, dots.values()))} dots, {OUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
