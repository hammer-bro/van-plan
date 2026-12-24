// Turns layout.json into a flat list of boxes. No three.js here, so check.mjs can use it in Node.
// A box is [x0, x1, y0, y1, z0, z1] in van.json's inches. Parts with the same `owner` may touch and cross.
import { wallHalf, wellHeight, BULKHEAD_X } from './wall.js';

const POST = 1.5, PLY = 0.75, LIP = 1.5;

function shelving(d, u, n) {
  const out = [], s = u.side === 'driver' ? -1 : 1, owner = `shelving${n}`;
  const back = u.back, front = back - u.depth, top = Math.max(...u.levels) + PLY + LIP;
  const z = (a, b) => s < 0 ? [-b, -a] : [a, b];
  const put = (kind, x, y, zz) => out.push({ kind, owner, box: [...x, ...y, ...zz] });
  for (const at of u.uprights) {
    const x = [Math.max(u.x[0], at - POST / 2), Math.min(u.x[1], at + POST / 2)];
    // A back post over a wheel well stands on the well, not on the floor.
    const onWell = back > d.wheelWell.between.v / 2 ? Math.max(wellHeight(d, x[0]), wellHeight(d, x[1])) : 0;
    put('post', x, [onWell, top], z(back - POST, back));
    put('post', x, [0, top], z(front, front + POST));
  }
  for (const y of u.levels) {
    put('shelf', u.x, [y, y + PLY], z(front, back));
    put('lip', u.x, [y + PLY, y + PLY + LIP], z(front, front + 0.5));
  }
  // Ties to Ford's lower fixing points, which carry load.
  const y = d.fixingPoints.lowerY;
  for (const at of d.fixingPoints[u.side].lower) {
    if (at >= u.x[0] && at <= u.x[1] && y < top) put('anchor', [at - 1.5, at + 1.5], [y - 0.6, y + 0.6], z(back, wallHalf(d, y + 0.6)));
  }
  return out;
}

// A real product: its box comes from its true size and which way it faces.
function product(products, b) {
  const p = products[b.product], [x, y, z] = b.at, { width, depth, height } = p.size;
  const [dx, dz] = (b.face || '+z')[1] === 'x' ? [depth, width] : [width, depth];
  const work = b.work?.reach ? { ...b.work, reach: { ...b.work.reach, in: p.inUse.frontReach } } : b.work;
  return { ...b, work, cutHeight: p.cutHeight, name: p.name, size: p.size, at: [x, x + dx, y, y + height, z, z + dz] };
}

export function expand(d, layout, products) {
  const parts = layout.shelving.flatMap((u, n) => shelving(d, u, n));
  layout.boxes.map(b => b.product ? product(products, b) : b).forEach((b, i) => parts.push({ ...b, kind: b.kind || 'tool', owner: b.owner || `box${i}`, box: b.at }));
  parts.push({ kind: 'bulkhead', owner: 'bulkhead', box: [...BULKHEAD_X, 0, 62, -30, 30] });
  return parts;
}
