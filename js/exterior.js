// Simple exterior: lofted body panels, glass, wheels, seats, mirrors. Recognizable, not exact.
import * as THREE from 'three';
import { mat, box, line, spanAt, inRoundRect, stops, quads } from './util.js';
import { interp } from './wall.js';

export function buildExterior(d, doors) {
  const base = new THREE.Group(), shell = new THREE.Group();
  const e = d.exterior, o = d.outline;
  const rear = -e.rearFloorToBumper.v, front = rear + e.length.v;
  const face = d.rearDoor.faceX.v; // rear body face; the bumper reaches on back to `rear`
  const rearAxle = rear + e.rearOverhang.v, frontAxle = rearAxle + e.wheelbase.v;
  const ground = -d.cargo.loadHeight.v, R = e.tireDiameter.v / 2;
  const roofY = e.height.v + ground, halfW = e.width.v / 2;

  const clamp = pts => pts.map(([x, y], i) => [i === 0 ? face : i === pts.length - 1 ? front : x, Math.min(y, roofY)]);
  const topLine = clamp(o.top), bottomLine = clamp(o.bottom);
  const top = x => interp(topLine, x);
  const arches = [rearAxle, frontAxle];
  const bottom = x => {
    let y = interp(bottomLine, x);
    for (const ax of arches) {
      const dx = Math.abs(x - ax), r = R + 2.5;
      if (dx < r) y = Math.max(y, ground + R + Math.sqrt(r * r - dx * dx));
    }
    return y;
  };
  // Body half width: widest at the belt, leaning in toward the roof, narrowing at the nose.
  const lean = [[-20, halfW - 1.5], [0, halfW], [30, halfW], [50, halfW - 1.5], [66, halfW - 4], [72.6, halfW - 8]];
  const hw = (x, y) => interp(lean, y) * interp([[o.noseTaperFromX, 1], [front, o.noseHalfWidth / halfW]], x);

  const door = d.sideDoor, dx0 = door.fromRear.v, dx1 = dx0 + door.width.v;
  const paint = quads(), glass = quads();
  const cab = d.cabDoor;
  const xs = stops(face, front, 1, [dx0, dx1, ...arches, ...topLine.map(p => p[0]), ...cab.outline.map(p => p[0]), ...o.cabWindow.map(p => p[0])]);
  const slideTop = x => {
    const r = door.cornerRadius.v, du = Math.max(dx0 + r - x, x - (dx1 - r), 0);
    return door.height.v - r + Math.sqrt(Math.max(0, r * r - du * du));
  };
  // Fills one column of one side between two edge curves, each given at x = a and x = b.
  const band = (q, s, a, b, [lo0, lo1], [hi0, hi1]) => {
    const n = Math.ceil(Math.max(hi0 - lo0, hi1 - lo1) / 3);
    const p = (x, y) => [x, y, s * hw(x, y)];
    for (let k = 0; k < n; k++) {
      const ya = lo0 + (hi0 - lo0) * k / n, yb = lo1 + (hi1 - lo1) * k / n;
      q.add(p(a, ya), p(b, yb), p(b, lo1 + (hi1 - lo1) * (k + 1) / n), p(a, lo0 + (hi0 - lo0) * (k + 1) / n));
    }
  };
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i], mx = (a + b) / 2, ends = [a, b];
    const body = ends.map(x => [bottom(x), top(x)]);
    const clip = (y, k) => Math.min(Math.max(y, body[k][0]), body[k][1]);
    for (const s of [-1, 1]) {
      // Edge curves from the sill up: where this column enters and leaves a door, then its window.
      let cuts = [], kinds = [paint];
      const slider = s > 0 && mx > dx0 && mx < dx1;
      const cabDoor = spanAt(cab.outline, mx) && doors.skins[s < 0 ? 'cl' : 'cr'];
      if (slider) {
        cuts = [ends.map((x, k) => clip(-1, k)), ends.map((x, k) => clip(slideTop(x), k))];
        kinds = [paint, doors.skins.slide.paint, paint];
      } else if (cabDoor) {
        const edges = poly => [0, 1].map(j => ends.map((x, k) => clip(spanAt(poly, x + (k ? -1e-4 : 1e-4))[j], k)));
        const [doorLo, doorHi] = edges(cab.outline);
        if (spanAt(o.cabWindow, mx)) {
          const [winLo, winHi] = edges(o.cabWindow);
          cuts = [doorLo, winLo, winHi, doorHi];
          kinds = [paint, cabDoor.paint, cabDoor.glass, cabDoor.paint, paint];
        } else {
          cuts = [doorLo, doorHi];
          kinds = [paint, cabDoor.paint, paint];
        }
      }
      const all = [body.map(p => p[0]), ...cuts, body.map(p => p[1])];
      kinds.forEach((q, j) => band(q, s, a, b, all[j], all[j + 1]));
    }
    // Roof, windshield and hood, with a slight crown.
    const lid = mx > o.windshield.fromX && mx < o.windshield.toX ? glass : paint;
    const across = (x, t) => [x, top(x) + 0.9 * (1 - t * t) * (x < 150 ? 0 : 1), t * hw(x, top(x))];
    for (let t = -1; t < 1; t += 0.25) lid.add(across(a, t), across(b, t), across(b, t + 0.25), across(a, t + 0.25));
    }
  // The floor pan is left open so the cargo floor reads cleanly. Nose face:
  const lo = bottom(front), hi = top(front);
  paint.add([front, lo, -hw(front, lo)], [front, lo, hw(front, lo)], [front, hi, hw(front, hi)], [front, hi, -hw(front, hi)]);
  // Rear face: the frame around the rear door opening.
  const rw = d.rearDoor.width.v / 2, rh = d.rearDoor.height.v, rr = d.rearDoor.cornerRadius.v;
  const rys = stops(bottom(face), top(face), 1.5, [0, rh]);
  const zs = stops(-halfW, halfW, 1.5, [-rw, rw]);
  for (let j = 1; j < rys.length; j++) for (let i = 1; i < zs.length; i++) {
    const lo = rys[j - 1], hi = rys[j], a = zs[i - 1], b = zs[i];
    if (inRoundRect((a + b) / 2, (lo + hi) / 2, [-rw, rw], [-20, rh], rr, 'top') && (lo + hi) / 2 > 0) continue;
    const z = (v, y) => v * hw(face, y) / halfW;
    paint.add([face, lo, z(a, lo)], [face, lo, z(b, lo)], [face, hi, z(b, hi)], [face, hi, z(a, hi)]);
  }
  const paintMat = mat(0xf2f4f7), glassMat = mat(0x39506b, { transparent: true, opacity: 0.55, depthWrite: false });
  shell.add(paint.mesh(paintMat), glass.mesh(glassMat));

  // Outlines so the shape still reads when see-through.
  for (const s of [-1, 1]) {
    line(shell, xs.map(x => [x, top(x), s * hw(x, top(x))]), 0xe4e9f0);
    line(shell, xs.map(x => [x, bottom(x), s * hw(x, bottom(x))]), 0xe4e9f0);
    line(shell, stops(bottom(face), top(face), 4).map(y => [face, y, s * hw(face, y)]), 0xe4e9f0);
    // Sliding door middle track on the rear quarter.
    if (s > 0) line(shell, [[dx0 - d.sideDoor.travel.v, 30, hw(dx0, 30) + 0.5], [dx0, 30, hw(dx0, 30) + 0.5]], 0x20252d);
  }
  for (const x of [o.windshield.fromX, o.windshield.toX, front]) line(shell, [[x, top(x), -hw(x, top(x))], [x, top(x) + (x < front ? 0.9 : 0), 0], [x, top(x), hw(x, top(x))]], 0xe4e9f0);
  line(shell, [[face, top(face), -hw(face, top(face))], [face, top(face), hw(face, top(face))]], 0xe4e9f0);

  // Grille, lights, bumpers.
  box(shell, mat(0x20252d), [front - 0.3, front + 0.2], [-4, 9], [-19, 19]);
  for (const s of [-1, 1]) {
    box(shell, mat(0xfff3c4), [front - 2, front + 0.3], [3, 9], s < 0 ? [-31, -22] : [22, 31]);
    box(shell, mat(0xc0392b), [face - 0.6, face + 0.7], [6, 30], s < 0 ? [-38, -34] : [34, 38]);
  }
  box(shell, mat(0x2b3038), [rear, face + 3], [-13, -6], [-halfW + 2, halfW - 2]);
  box(shell, mat(0x2b3038), [front - 6, front], [-15, -5], [-o.noseHalfWidth, o.noseHalfWidth]);

  // Wheel positions; rims.js draws them.
  const wheels = [[rearAxle, e.rearTrack.v], [frontAxle, e.frontTrack.v]]
    .flatMap(([ax, track]) => [-1, 1].map(side => ({ x: ax, y: ground + R, z: side * track / 2, side })));

  doors.finish(hw);

  // Mirrors, out to the official mirrored width. They ride on the cab doors.
  const tip = e.mirrorWidth.v / 2;
  for (const s of [-1, 1]) {
    const span = (a, b) => s < 0 ? [-b, -a] : [a, b];
    const on = doors.skins[s < 0 ? 'cl' : 'cr'].body;
    box(on, mat(0x20252d), [183, 186], [31, 33], span(halfW - 3, tip - 5));
    box(on, mat(0x20252d), [181, 186], [27, 43], span(tip - 6, tip));
  }

  // Cab floor and seats.
  box(base, mat(0x3a404a), [d.cargo.floorLength.v, 188], [-1.2, 0], [-34, 34], false);
  const st = d.seats, seatMat = mat(0x303a4a);
  for (const s of [-1, 1]) {
    const z = [s * st.z - st.width / 2, s * st.z + st.width / 2];
    box(base, mat(0x4a515c), [st.x + 3, st.x + st.depth - 3], [0, st.seatHeight - 4], [z[0] + 3, z[1] - 3]);
    box(base, seatMat, [st.x, st.x + st.depth], [st.seatHeight - 4, st.seatHeight], z);
    box(base, seatMat, [st.x - 4, st.x + 1], [st.seatHeight, st.seatHeight + st.backHeight], z);
    box(base, seatMat, [st.x - 3, st.x], [st.seatHeight + st.backHeight + 2, st.seatHeight + st.backHeight + 9], [z[0] + 5, z[1] - 5]);
  }

  const floorPlane = new THREE.GridHelper(480, 40, 0x39424f, 0x2c333e);
  floorPlane.position.set(100, ground, 0);
  base.add(floorPlane);
  return { base, shell, ground, wheels, paintMat, hw, top, bottom, face, front, rear };
}
