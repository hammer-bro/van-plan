// Inner wall steel (pillars, rails, pockets, beads), roof bows, and Ford's recommended fixing points.
import * as THREE from 'three';
import { mat, line, stops, quads } from './util.js';
import { wallProfile, COLORS } from './wall.js';

export function buildStructure(d) {
  const shell = new THREE.Group(), fixing = new THREE.Group();
  const { profile, half } = wallProfile(d);
  const S = d.structure, heights = profile.map(p => p[0]);
  const steel = mat(0xb4bcc8, { transparent: true, opacity: 0.55, depthWrite: false });
  const bowSteel = mat(0x9aa3b0);
  const sides = { driver: -1, passenger: 1 };

  // A point on the wall, `inset` inches in from the skin.
  const at = (s, x, y, inset) => [x, y, s * (half(y) - inset)];
  const outline = (s, [x0, x1, y0, y1], inset, color) => {
    const ys = stops(y0, y1, 3, heights);
    const loop = [...ys.map(y => at(s, x0, y, inset)), ...[...ys].reverse().map(y => at(s, x1, y, inset))];
    line(shell, [...loop, loop[0]], color);
  };

  for (const [name, s] of Object.entries(sides)) {
    const side = S[name], raised = quads();
    for (const [x0, x1, y0, y1] of side.members) {
      const ys = stops(y0, y1, 3, heights);
      for (let j = 1; j < ys.length; j++) {
        const lo = ys[j - 1], hi = ys[j];
        raised.add(at(s, x0, lo, S.depth), at(s, x1, lo, S.depth), at(s, x1, hi, S.depth), at(s, x0, hi, S.depth));
        for (const x of [x0, x1]) raised.add(at(s, x, lo, 0), at(s, x, lo, S.depth), at(s, x, hi, S.depth), at(s, x, hi, 0));
      }
      for (const y of [y0, y1]) raised.add(at(s, x0, y, 0), at(s, x1, y, 0), at(s, x1, y, S.depth), at(s, x0, y, S.depth));
      outline(s, [x0, x1, y0, y1], S.depth, 0x6f7987);
    }
    shell.add(raised.mesh(steel));
    for (const p of side.pockets) outline(s, p, 0.2, 0x8d96a4);
    for (const x of side.beads) outline(s, [x - 0.8, x + 0.8, ...S.beadY], 0.4, 0x8d96a4);
  }

  // Roof bows follow the ceiling curve from one roof rail to the other.
  const bows = d.roofBows, curve = profile.filter(p => p[0] >= 66 || p[0] === 65).map(([y, z]) => [z, y]);
  const arc = [...curve.map(([z, y]) => [-z, y]), ...[...curve].reverse().slice(1)];
  const bow = quads();
  for (const x of bows.x) {
    const a = x - bows.width / 2, b = x + bows.width / 2, k = bows.depth;
    for (let i = 1; i < arc.length; i++) {
      const [z0, y0] = arc[i - 1], [z1, y1] = arc[i];
      bow.add([a, y0 - k, z0], [b, y0 - k, z0], [b, y1 - k, z1], [a, y1 - k, z1]);
    }
    for (const e of [a, b]) line(shell, arc.map(([z, y]) => [e, y - k, z]), 0x59626f);
  }
  shell.add(bow.mesh(bowSteel));

  const F = d.fixingPoints, [fw, fh] = F.size, tag = mat(COLORS[F.src]);
  for (const [name, s] of Object.entries(sides)) {
    for (const [row, y] of [['upper', F.upperY], ['lower', F.lowerY]]) {
      for (const x of F[name][row]) {
        const q = quads(), inset = S.depth + 0.15;
        q.add(at(s, x - fw / 2, y - fh / 2, inset), at(s, x + fw / 2, y - fh / 2, inset),
          at(s, x + fw / 2, y + fh / 2, inset), at(s, x - fw / 2, y + fh / 2, inset));
        fixing.add(q.mesh(tag));
      }
    }
  }
  return { shell, fixing };
}
