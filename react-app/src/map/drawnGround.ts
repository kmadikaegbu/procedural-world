/**
 * The ground as it is DRAWN: the terrain mesh's own triangles, not the height
 * formula. The mesh samples height() on a grid (fine around the island, ~3 units
 * elsewhere), so between grid lines its flat triangles sit above the formula in
 * hollows and below it on crests. Anything that stands on the ground (the animals)
 * stands on this, so it never sinks out of sight or floats.
 */

interface Grid {
  xs: ArrayLike<number>
  zs: ArrayLike<number>
  ys: ArrayLike<number>
}

let grid: Grid | null = null

/** Terrain.tsx hands over its grid each time it rebuilds the mesh. */
export function setDrawnGround(g: Grid | null) {
  grid = g
}

/** The index of the last line at or below v (lines ascending), clamped to a cell. */
function cellOf(lines: ArrayLike<number>, v: number): number {
  let lo = 0
  let hi = lines.length - 2
  if (v <= lines[0]) return 0
  if (v >= lines[hi]) return hi
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (lines[mid] <= v) lo = mid
    else hi = mid - 1
  }
  return lo
}

/**
 * Height of the drawn ground at (x, z), or null before the mesh exists. Matches the
 * mesh's split of each cell into the triangles (a, c, b) and (b, c, d), where a is the
 * cell's (i, j) corner, b (i+1, j), c (i, j+1) and d (i+1, j+1).
 */
export function drawnGroundAt(x: number, z: number): number | null {
  const g = grid
  if (!g) return null
  const nx = g.xs.length
  const i = cellOf(g.xs, x)
  const j = cellOf(g.zs, z)
  const tx = Math.min(1, Math.max(0, (x - g.xs[i]) / (g.xs[i + 1] - g.xs[i])))
  const tz = Math.min(1, Math.max(0, (z - g.zs[j]) / (g.zs[j + 1] - g.zs[j])))
  const a = g.ys[j * nx + i]
  const b = g.ys[j * nx + i + 1]
  const c = g.ys[(j + 1) * nx + i]
  const d = g.ys[(j + 1) * nx + i + 1]
  return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz)
}
