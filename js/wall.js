// Shared van math (walls, wheel wells, bulkhead) and the colors for each data source.
// No three.js here, so check.mjs can use it in Node.

export const COLORS = { official: 0xffffff, drawing: 0xff6ad5, third: 0x4fd8ff, est: 0xffb03a };
export const BULKHEAD_X = [142.2, 143.4];

/* Linear interpolation over [[x, value], ...] sorted by x; clamps at the ends. */
export function interp(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x1, v1] = table[i], [x0, v0] = table[i - 1];
    if (x <= x1) return v0 + (v1 - v0) * (x - x0) / (x1 - x0 || 1);
  }
  return table[table.length - 1][1];
}

/* The [height, half width] table of the walls, and the half width of the panels at any height. */
export function wallProfile(d) {
  const profile = d.wallProfile.heightAndHalfWidth.map(p => [...p]);
  // The widest point follows the data file, so editing maxWidth moves the wall.
  for (const p of profile) if (p[0] === d.cargo.maxWidthHeight.v) p[1] = d.cargo.maxWidth.v / 2;
  profile[0][1] = d.cargo.floorWidth.v / 2;
  return { profile, half: y => interp(profile, y) };
}

/* Inner half width at height y to the face of the pillars, where things actually mount. */
export const wallHalf = (d, y) => wallProfile(d).half(y) - d.structure.depth;

/* The wheel well's side profile as [x, height] points. */
export function wellShape(d) {
  const w = d.wheelWell;
  return w.profile.fractionOfLengthAndHeight.map(([fx, fy]) => [w.fromRear.v + fx * w.length.v, fy * w.height.v]);
}

/* Wheel well height at x (0 outside the well). */
export function wellHeight(d, x) {
  const x0 = d.wheelWell.fromRear.v;
  return x <= x0 || x >= x0 + d.wheelWell.length.v ? 0 : interp(wellShape(d), x);
}
