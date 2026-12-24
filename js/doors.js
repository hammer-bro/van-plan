// The five doors: how each is built, how it moves, and the open/close state.
import * as THREE from 'three';
import { mat, box, line, quads } from './util.js';
import { smooth, toward } from './motion.js';

const SECONDS = 0.9;

export function buildDoors(d) {
  const group = new THREE.Group();
  const paint = mat(0xf2f4f7), lining = mat(0x8d949e), glass = mat(0x39506b, { transparent: true, opacity: 0.55, depthWrite: false });
  const list = [];

  function add(id, label, move) {
    const pivot = new THREE.Group();
    group.add(pivot);
    const door = { id, label, pivot, t: 0, target: 0, apply: () => move(pivot, smooth(door.t)) };
    pivot.userData.door = door;
    list.push(door);
    return pivot;
  }

  // Rear doors: flat panels hinged at the outer edges, swinging out and around.
  const rd = d.rearDoor, rw = rd.width.v / 2, rh = rd.height.v, r = rd.cornerRadius.v, face = rd.faceX.v;
  const sill = -rd.sillDrop.v, swing = THREE.MathUtils.degToRad(rd.openAngle.v);
  for (const [id, label, s] of [['rl', 'Rear left', -1], ['rr', 'Rear right', 1]]) {
    const hinge = s * (rw + 0.6), x = face - 0.9; // clear of the tail lights when swung open
    const pivot = add(id, label, (p, t) => { p.rotation.y = s * swing * t; });
    pivot.position.set(x, 0, hinge);
    const w = rw + 0.5, shape = new THREE.Shape(); // u runs from the hinge toward the centerline
    shape.moveTo(0, sill);
    shape.lineTo(w, sill);
    shape.lineTo(w, rh + 0.6);
    shape.lineTo(r, rh + 0.6);
    shape.quadraticCurveTo(0, rh + 0.6, 0, rh + 0.6 - r);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false });
    // Map shape x onto the car's z axis (toward the middle) and thickness onto -x.
    geo.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, -s, 0, 0, 0, 0, 0, 0, 1));
    pivot.add(new THREE.Mesh(geo, paint));
    pivot.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x20252d })));
    const u = k => -s * k, span = (a, b) => [Math.min(u(a), u(b)), Math.max(u(a), u(b))];
    box(pivot, lining, [0, 0.3], [5, 30], span(5, w - 5));
    box(pivot, lining, [0, 0.3], [36, rh - 7], span(5, w - 5));
    box(pivot, mat(0x20252d), [-2.6, -1.6], [30, 33], span(w - 7, w - 1.5));
  }

  // Sliding door and cab doors: skins are filled by the exterior loft so they fit the body exactly.
  const skins = {};
  const sd = d.sideDoor;
  const slide = add('slide', 'Sliding door', (p, t) => {
    const out = smooth(Math.min(1, t / 0.25)), back = Math.max(0, (t - 0.25) / 0.75);
    p.position.set(-sd.travel.v * back, 0, sd.popOut.v * out);
  });
  skins.slide = { pivot: slide, s: 1, origin: [0, 0, 0], paint: quads(), glass: quads() };
  const cab = d.cabDoor, open = THREE.MathUtils.degToRad(cab.openAngle);
  for (const [id, label, s] of [['cl', 'Driver door', -1], ['cr', 'Passenger door', 1]]) {
    const pivot = add(id, label, (p, t) => { p.rotation.y = s * open * t; });
    skins[id] = { pivot, s, origin: null, paint: quads(), glass: quads() };
  }

  /* Called once the exterior has filled the skins: adds the meshes, inner faces and edges. */
  function finish(halfAt) {
    for (const [id, k] of Object.entries(skins)) {
      const origin = k.origin || [cab.hingeX, 0, k.s * halfAt(cab.hingeX, 20)];
      k.pivot.position.set(...origin);
      const body = new THREE.Group();
      body.position.set(-origin[0], -origin[1], -origin[2]);
      k.pivot.add(body);
      k.body = body;
      const outer = k.paint.mesh(paint), inside = new THREE.Mesh(outer.geometry, lining);
      inside.position.z = -k.s * 1.6;
      body.add(outer, inside, k.glass.mesh(glass));
      const edge = id === 'slide'
        ? [[sd.fromRear.v, 0], [sd.fromRear.v + sd.width.v, 0], [sd.fromRear.v + sd.width.v, sd.height.v], [sd.fromRear.v, sd.height.v]]
        : cab.outline;
      const pts = [];
      for (let i = 0; i < edge.length; i++) {
        const [ax, ay] = edge[i], [bx, by] = edge[(i + 1) % edge.length];
        for (let n = 0; n < 12; n++) {
          const x = ax + (bx - ax) * n / 12, y = ay + (by - ay) * n / 12;
          pts.push([x, y, k.s * (halfAt(x, y) + 0.2)]);
        }
      }
      line(body, [...pts, pts[0]], 0x20252d);
      const hx = id === 'slide' ? sd.fromRear.v + sd.width.v - 7 : cab.outline[0][0] + 7;
      box(body, mat(0x20252d), [hx - 3, hx + 3], [28, 30], [k.s * halfAt(hx, 29) - 0.5, k.s * halfAt(hx, 29) + 0.9]);
    }
  }

  const byId = Object.fromEntries(list.map(o => [o.id, o]));
  return {
    group, list, byId, skins, finish, paint,
    set(id, openIt, instant = false) {
      const o = byId[id];
      o.target = openIt ? 1 : 0;
      if (instant) { o.t = o.target; o.apply(); }
    },
    update(dt) {
      for (const o of list) if (o.t !== o.target) {
        o.t = toward(o.t, o.target, dt / SECONDS);
        o.apply();
      }
    },
  };
}
