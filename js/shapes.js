// Drawings for the workshop fittings. Each stays inside its part's box [x0, x1, y0, y1, z0, z1].
import * as THREE from 'three';
import { mat, box, line } from './util.js';

const ply = mat(0xd3a56b), edge = mat(0xb0824d), black = mat(0x1d2025), steel = mat(0xaeb6c1), dark = mat(0x4a515c);
const red = mat(0xc8262c), yellow = mat(0xf2b52a), teal = mat(0x00848f), orange = mat(0xf26b21), green = mat(0x46d27a);
const stock = mat(0xe3c795);
const TOTES = [0x56606e, 0x3f4a5a, 0x6b7568].map(c => mat(c));
const lid = mat(0x2b3039);

/* Parts of a box by fractions of its size. */
const cut = (g, b) => (m, fx, fy, fz) => box(g, m, ...[fx, fy, fz].map((f, i) => f.map(v => b[2 * i] + v * (b[2 * i + 1] - b[2 * i]))));

function disc(g, m, at, axis, radius, length) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), m);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...at);
  g.add(mesh);
  return mesh;
}

const solid = m => (g, b) => cut(g, b)(m, [0, 1], [0, 1], [0, 1]);

/* A round bar from one point to another. */
function strut(g, from, to, radius) {
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a);
  const bar = disc(g, steel, a.addScaledVector(d, 0.5).toArray(), 'y', radius, d.length());
  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

const DRAW = {
  // Storage tote: tapered look from a base and body, overhanging lid, handle slots and latches at the front.
  tote(g, b, p) {
    const part = cut(g, b), body = TOTES[(p.tint || 0) % TOTES.length];
    const front = (b[4] + b[5]) / 2 < 0 ? [0.95, 1] : [0, 0.05], inner = front[0] ? [0.05, 0.95] : [0.05, 0.95];
    part(body, [0.04, 0.96], [0, 0.82], inner);
    part(lid, [0, 1], [0.82, 1], [0.02, 0.98]);
    part(black, [0.38, 0.62], [0.55, 0.68], front);
    for (const u of [0.14, 0.8]) part(yellow, [u, u + 0.06], [0.68, 0.9], front);
  },
  // Plywood work surfaces, framing and cleats, and drawer slide rails.
  panel: solid(ply), ledger: solid(edge), rail: solid(steel),
  latch(g, b) {
    const part = cut(g, b);
    part(steel, [0, 1], [0, 1], [0, 0.6]);
    part(red, [0.25, 0.75], [0.2, 0.8], [0.6, 1]);
  },
  strap(g, b) {
    const part = cut(g, b);
    part(orange, [0, 1], [0, 1], [0, 1]);
    part(steel, [0.7, 0.76], [0, 1], [0, 1]);
  },
  // Triangle support arm under a deployed leaf, in the plane of its two long sides.
  bracket(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b, flat = x1 - x0 > z1 - z0;
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const pts = flat ? [[x0, y1, z], [x1, y1, z], [x0, y0, z], [x0, y1, z]] : [[x, y1, z0], [x, y1, z1], [x, y0, z0], [x, y1, z0]];
    for (let i = 1; i < pts.length; i++) strut(g, pts[i - 1], pts[i], 0.45);
  },
  // Wet/dry vac: casters, drum, motor head, handle and the hose port.
  vac(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) / 2, h = y1 - y0;
    for (const u of [-1, 1]) for (const w of [-1, 1]) disc(g, black, [x + u * (r - 2), y0 + 1.2, z + w * (r - 2)], 'x', 1.2, 1);
    disc(g, yellow, [x, y0 + h * 0.4, z], 'y', r - 0.4, h * 0.62);
    disc(g, black, [x, y0 + h * 0.75, z], 'y', r, h * 0.08);
    disc(g, black, [x, y0 + h * 0.86, z], 'y', r - 2, h * 0.14);
    box(g, black, [x - 4, x + 4], [y1 - h * 0.07, y1], [z - 1, z + 1]);
    disc(g, black, [x, y0 + h * 0.3, z1 - 0.5], 'z', 2, 1);
  },
  // Chargers on a shelf, each with a battery seated on it.
  chargers(g, b) {
    const part = cut(g, b);
    for (let i = 0; i < 4; i++) {
      const u = i / 4 + 0.02;
      part(black, [u, u + 0.2], [0, 0.3], [0.1, 0.9]);
      part(dark, [u + 0.04, u + 0.16], [0.3, 0.8], [0.3, 0.8]);
      part(i % 2 ? red : teal, [u + 0.04, u + 0.16], [0.8, 1], [0.3, 0.8]);
      part(green, [u + 0.08, u + 0.12], [0.1, 0.2], [0.9, 0.93]);
    }
  },
  outlets(g, b) {
    const part = cut(g, b);
    part(yellow, [0, 1], [0, 1], [0, 0.7]);
    for (let i = 0; i < 6; i++) part(black, [0.06 + i * 0.155, 0.13 + i * 0.155], [0.25, 0.75], [0.7, 1]);
  },
  powerbox(g, b) {
    const part = cut(g, b);
    part(dark, [0, 1], [0, 0.9], [0, 0.95]);
    part(black, [0.1, 0.9], [0.9, 1], [0.1, 0.85]);
    for (const u of [0.15, 0.55]) part(yellow, [u, u + 0.3], [0.3, 0.6], [0.95, 1]);
  },
  inlet(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b, at = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    disc(g, steel, at, 'z', (x1 - x0) / 2, z1 - z0);
    disc(g, black, [at[0], at[1], z0 - 0.1], 'z', (x1 - x0) / 3, 0.3);
    box(g, dark, [x0, x1], [y1 - 0.4, y1], [z0 - 0.3, z0 + 0.3]);
  },
  cordreel(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b, x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2, r = Math.min(y1 - y0, z1 - z0) / 2;
    for (const u of [x0 + 0.4, x1 - 0.4]) disc(g, black, [u, y, z], 'x', r, 0.8);
    disc(g, orange, [x, y, z], 'x', r - 1.5, x1 - x0 - 1.6);
  },
  // Air hose reel on the bulkhead: two flanges, wound hose, center hub.
  reel(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b, y = (y0 + y1) / 2, z = (z0 + z1) / 2, r = Math.min(y1 - y0, z1 - z0) / 2;
    disc(g, dark, [x1 - 0.4, y, z], 'x', r, 0.8);
    disc(g, red, [x0 + 0.4, y, z], 'x', r, 0.8);
    disc(g, teal, [(x0 + x1) / 2, y, z], 'x', r - 1.5, x1 - x0 - 1.6);
    disc(g, steel, [x0, y, z], 'x', 1.5, 0.6);
  },
  extinguisher(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) / 2;
    disc(g, red, [x, y0 + (y1 - y0) * 0.42, z], 'y', r - 0.2, (y1 - y0) * 0.84);
    box(g, black, [x - 1, x + 1], [y1 - (y1 - y0) * 0.16, y1], [z - 0.6, z + 0.6]);
  },
  // Folding saw stand, folded: two leg frames and the top rails, flat.
  folded(g, b) {
    const part = cut(g, b);
    for (const u of [0, 0.7]) {
      for (const w of [0, 0.93]) part(steel, [u, u + 0.3], [0, 1], [w, w + 0.07]);
      part(steel, [u, u + 0.3], [0.93, 1], [0, 1]);
    }
    part(orange, [0, 1], [0.45, 0.52], [0, 1]);
  },
  // The same stand set up: four splayed legs under a top frame.
  stand(g, b) {
    const [x0, x1, y0, y1, z0, z1] = b;
    for (const [x, fx] of [[x0, 1], [x1, -1]]) for (const [z, fz] of [[z0, 1], [z1, -1]]) {
      strut(g, [x + fx * 0.8, y0, z + fz * 0.8], [x + fx * 3.5, y1 - 1, z + fz * 3.5], 0.7);
    }
    for (const z of [z0 + 3, z1 - 4]) box(g, black, [x0 + 2, x1 - 2], [y1 - 1.5, y1], [z, z + 1]);
    for (const x of [x0 + 2, x1 - 3]) box(g, black, [x, x + 1], [y1 - 1.5, y1], [z0 + 3, z1 - 3]);
  },
  lumber(g, b) {
    const part = cut(g, b);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) part(stock, [0, 1 - (i % 3) * 0.03], [j / 2, j / 2 + 0.42], [i / 4, i / 4 + 0.21]);
  },
  // Pegboard with hooks: hand saw, hammer, speed square, level, tape, and bar clamps. `side` is the wall it is on.
  toolboard(g, b, p) {
    const [x0, x1, y0, y1, z0, z1] = b, s = (z0 + z1) / 2 < 0 ? 1 : -1;
    const back = s > 0 ? z0 : z1, z = (a, c) => [back + s * a, back + s * c].sort((m, n) => m - n);
    box(g, edge, [x0, x1], [y0, y1], z(0, 0.3));
    for (let x = x0 + 3; x < x1; x += 4) for (let y = y0 + 3; y < y1; y += 4) box(g, black, [x, x + 0.3], [y, y + 0.3], z(0.3, 0.4), false);
    const top = y1 - 2, hook = x => box(g, steel, [x - 0.25, x + 0.25], [top, top + 0.5], z(0.3, 1));
    const step = (x1 - x0) / (p.tools.length + 0.3);
    p.tools.forEach((tool, i) => {
      const x = x0 + step * (i + 0.65), at = (m, du, dv, deep = [0.3, 0.8]) => box(g, m, [x + du[0], x + du[1]], [top + dv[0], top + dv[1]], z(...deep));
      hook(x);
      if (tool === 'hammer') { at(edge, [-0.5, 0.5], [-10, 0]); at(black, [-2.5, 2.5], [-1.5, 0], [0.3, 1]); }
      if (tool === 'saw') { at(steel, [-1.6, 1.6], [-13, -3]); at(black, [-2.5, 2.5], [-3, 0], [0.3, 1]); }
      if (tool === 'square') { at(red, [-3, -1.8], [-8, 0]); at(red, [-3, 3], [-8, -6.8]); }
      if (tool === 'level') { at(yellow, [-1, 1], [-13, 0], [0.3, 1]); at(green, [-0.5, 0.5], [-7.5, -5.5], [1, 1.1]); }
      if (tool === 'tape') { at(yellow, [-2, 2], [-4.5, -0.5], [0.3, 1]); at(black, [-0.8, 0.8], [-3.3, -1.7], [1, 1.1]); }
      if (tool === 'clamp') { at(steel, [-0.3, 0.3], [-14, 0]); for (const v of [-1.6, -11]) at(red, [-0.6, 2.6], [v, v + 1.6], [0.3, 1]); at(black, [1.4, 2.2], [-14, -11], [0.3, 1]); }
      if (tool === 'ears') { at(black, [-2.8, 2.8], [-1, 0]); for (const u of [-3.4, 1.4]) at(orange, [u, u + 2], [-5, -1], [0.3, 1]); }
    });
  },
};

export function drawShape(g, p) {
  if (!DRAW[p.shape]) return false;
  DRAW[p.shape](g, p.box, p);
  return true;
}
