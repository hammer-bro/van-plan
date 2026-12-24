// How a part moves between Drive (t = 0) and Work (t = 1). No three.js, so check.mjs uses the same numbers.
// A part's `work` may hold: steps [{to: [dx, dy, dz], when}], turn {deg, when}, hinge {axis, at, deg, when},
// reach (inches its front grows, a slide saw pulled out, with `when`). `when` is the [start, end] slice of t.

export const smooth = k => k * k * (3 - 2 * k);
/* value moved toward target by at most step. */
export const toward = (value, target, step) => value + Math.sign(target - value) * Math.min(Math.abs(target - value), step);
export const phase = (t, [a, b] = [0, 1]) => smooth(Math.min(1, Math.max(0, (t - a) / (b - a))));

/* Shown at all at t? `show` is 'drive' or 'work'; `from` is where one swaps for the other. */
export const visible = (p, t) => !p.show || (p.show === 'work') === (t >= (p.from ?? 0.5));

/* Offset, rotation about a pivot, and slide reach at t. */
export function pose(p, t) {
  const w = p.work || {}, b = p.box;
  let offset = [0, 0, 0];
  for (const s of w.steps || []) {
    const k = phase(t, s.when);
    offset = offset.map((v, i) => v + (s.to[i] - v) * k);
  }
  const center = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2];
  const r = w.hinge || w.turn;
  return {
    offset,
    pivot: w.hinge ? w.hinge.at.map((v, i) => v ?? center[i]) : center,
    axis: w.hinge ? w.hinge.axis : 'y',
    angle: r ? r.deg * phase(t, r.when) * Math.PI / 180 : 0,
    reach: w.reach ? w.reach.in * phase(t, w.reach.when) : 0,
  };
}

/* One point of the part, carried to where it is in that pose. */
export function carry(point, { offset, pivot, axis, angle }) {
  const [x, y, z] = point.map((v, i) => v - pivot[i]), c = Math.cos(angle), s = Math.sin(angle);
  const out = axis === 'x' ? [x, y * c - z * s, y * s + z * c]
    : axis === 'y' ? [x * c + z * s, y, z * c - x * s]
    : [x * c - y * s, x * s + y * c, z];
  return out.map((v, i) => v + pivot[i] + offset[i]);
}

/* The axis-aligned box around the part at t. */
export function boxAt(p, t) {
  if (!p.work) return p.box;
  const at = pose(p, t), b = p.box, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < 8; i++) {
    const q = carry([b[i & 1], b[2 + (i >> 1 & 1)], b[4 + (i >> 2 & 1)] + (i & 4 ? at.reach : 0)], at);
    q.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
  }
  return [0, 1, 2].flatMap(k => [+lo[k].toFixed(3), +hi[k].toFixed(3)]);
}
