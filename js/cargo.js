// The empty cargo area: floor and step well, wheel wells, inner walls and roof, door frames, D-rings.
import * as THREE from 'three';
import { mat, box, line, inRoundRect, stops, quads } from './util.js';
import { wallProfile, wellShape, interp, COLORS } from './wall.js';

export function buildCargo(d) {
  const base = new THREE.Group(), shell = new THREE.Group(), rings = new THREE.Group();
  const L = d.cargo.floorLength.v, belt = d.cargo.beltLength.v;
  const { profile, half } = wallProfile(d);
  const floorHalf = d.cargo.floorWidth.v / 2;
  const door = d.sideDoor, dx0 = door.fromRear.v, dx1 = dx0 + door.width.v;
  const step = d.stepWell, stepZ = floorHalf - step.inset;

  // Floor, notched for the step well inside the sliding door.
  const floorMat = mat(0x8a8f96);
  box(base, floorMat, [0, dx0], [-1.2, 0], [-floorHalf, floorHalf]);
  box(base, floorMat, [dx0, dx1], [-1.2, 0], [-floorHalf, stepZ]);
  box(base, floorMat, [dx1, L], [-1.2, 0], [-floorHalf, floorHalf]);
  box(base, mat(0x6c727b), [dx0, dx1], [-step.drop - 1, -step.drop], [stepZ, floorHalf + 1]);
  box(base, mat(0x6c727b), [dx0, dx1], [-step.drop, -1.2], [stepZ - 0.6, stepZ]);

  // Faint 12 in grid for judging sizes.
  for (let x = 12; x < L; x += 12) line(base, [[x, 0.4, -floorHalf], [x, 0.4, x > dx0 && x < dx1 ? stepZ : floorHalf]], 0x60666f);

  // Stamped floor ribs.
  const ribs = d.floorRibs, ribMat = mat(0x9aa0a8), w = d.wheelWell, inner = w.between.v / 2;
  const x0 = w.fromRear.v, x1 = x0 + w.length.v;
  for (const z of ribs.z) {
    const span = [z - ribs.width / 2, z + ribs.width / 2];
    box(base, ribMat, ribs.x, [0, ribs.height], span);
    box(base, ribMat, [1.5, 6.5], [0, ribs.height], span);
  }

  // Wheel wells: the side profile swept across, with a rounded inboard top corner.
  const shape = wellShape(d);
  const wellMat = mat(0x666d78);
  for (const s of [-1, 1]) {
    const section = x => {
      const h = interp(shape, x), r = Math.min(w.cornerRadius.v, h);
      const arc = [0, 1, 2, 3, 4].map(k => k * Math.PI / 8);
      return [[inner, 0], ...arc.map(a => [inner + r * (1 - Math.cos(a)), h - r + r * Math.sin(a)]), [floorHalf + 0.6, h]]
        .map(([z, y]) => [x, y, s * z]);
    };
    const xs = stops(x0, x1, 1.5, shape.map(p => p[0])), skin = quads();
    for (let i = 1; i < xs.length; i++) {
      const a = section(xs[i - 1]), b = section(xs[i]);
      for (let j = 1; j < a.length; j++) skin.add(a[j - 1], b[j - 1], b[j], a[j]);
    }
    base.add(skin.mesh(wellMat));
    for (const j of [0, 1, 5, 6]) line(base, xs.map(x => section(x)[j]), 0x20252d);
  }

  // Inner walls and ceiling, with the side door opening left out on the passenger side.
  const xs = stops(0, L, 2, [dx0, dx1, belt]);
  const ys = stops(0, d.cargo.height.v, 2, [door.height.v, ...profile.map(p => p[0])]);
  const inDoor = (x, y) => inRoundRect(x, y, [dx0, dx1], [-20, door.height.v], door.cornerRadius.v, 'top');
  const skin = quads();
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const [a, b, lo, hi] = [xs[i - 1], xs[i], ys[j - 1], ys[j]];
    for (const s of [-1, 1]) {
      if (s > 0 && inDoor((a + b) / 2, (lo + hi) / 2)) continue;
      skin.add([a, lo, s * half(lo)], [b, lo, s * half(lo)], [b, hi, s * half(hi)], [a, hi, s * half(hi)]);
    }
  }
  shell.add(skin.mesh(mat(0xc9ced6, { transparent: true, opacity: 0.22, depthWrite: false })));

  // Door frames. These stay visible when the walls are hidden.
  const sideAt = (x, y) => [x, y, half(Math.max(y, 0)) + 0.3];
  const R = door.cornerRadius.v, h = door.height.v;
  const corner = (cx, from) => [0, 1, 2, 3, 4].map(k => from + k * Math.PI / 8).map(a => sideAt(cx + R * Math.cos(a), h - R + R * Math.sin(a)));
  const up = stops(0, h - R, 4);
  line(base, [...up.map(y => sideAt(dx0, y)), ...corner(dx0 + R, Math.PI / 2).reverse(), ...corner(dx1 - R, 0).reverse(), ...up.reverse().map(y => sideAt(dx1, y))], 0xe4e9f0);
  const rw = d.rearDoor.width.v / 2, rh = d.rearDoor.height.v, rr = d.rearDoor.cornerRadius.v, face = d.rearDoor.faceX.v;
  const arch = [[-rw, 0]];
  for (const s of [-1, 1]) for (let k = 0; k <= 4; k++) {
    const a = (s < 0 ? Math.PI - k * Math.PI / 8 : Math.PI / 2 - k * Math.PI / 8);
    arch.push([s * (rw - rr) + rr * Math.cos(a), rh - rr + rr * Math.sin(a)]);
  }
  arch.push([rw, 0]);
  const jamb = quads();
  for (let i = 1; i < arch.length; i++) {
    const [z0, y0] = arch[i - 1], [z1, y1] = arch[i];
    jamb.add([face, y0, z0], [0, y0, z0], [0, y1, z1], [face, y1, z1]);
  }
  jamb.add([face, 0, -rw], [0, 0, -rw], [0, 0, rw], [face, 0, rw]);
  base.add(jamb.mesh(mat(0x7b818b)));
  for (const x of [face, 0]) line(base, [...arch, arch[0]].map(([z, y]) => [x, y, z]), 0xe4e9f0);

  // Factory D-rings on base plates.
  const ringMat = mat(COLORS[d.dRings.src]), plateMat = mat(0x3a404a);
  for (const [x, z] of d.dRings.points) {
    box(rings, plateMat, [x - 1.3, x + 1.3], [0, 0.45], [z - 1.3, z + 1.3]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.35, 8, 20), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.8, z);
    rings.add(ring);
  }
  return { base, shell, rings };
}
