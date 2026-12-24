// Draws the real products in products.json from simple shapes, at true size. Each drawing is in its own frame:
// u is side to side, v is up from its base, w is front to back with the front at +depth / 2.
import * as THREE from 'three';
import { mat, box, canvasTexture } from './util.js';

const TURN = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
const orange = mat(0xf26b21), teal = mat(0x00848f), black = mat(0x1d2025), silver = mat(0xc3cad3), white = mat(0xf2f4f7);
const red = mat(0xc8262c), brass = mat(0xb9913f), guard = mat(0x9fc3cc, { transparent: true, opacity: 0.45, depthWrite: false });

/* A round bar or disc along one axis ('u', 'v' or 'w'), centered at [u, v, w]. */
function tube(g, material, at, axis, radius, length, from = 0, sweep = Math.PI * 2) {
  const geo = new THREE.CylinderGeometry(radius, radius, length, 28, 1, false, from, sweep);
  if (axis === 'u') geo.rotateZ(Math.PI / 2);
  if (axis === 'w') geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(...at);
  g.add(mesh);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x11151b }));
  mesh.add(edges);
  return mesh;
}

/* Flat lettering on a face; turn is the rotation about the vertical. */
function word(g, text, color, at, width, turn = 0, font = 'bold 92px Arial') {
  const texture = canvasTexture(512, 128, x => {
    x.font = font;
    x.fillStyle = color;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 256, 68, 500);
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  plane.position.set(...at);
  plane.rotation.y = turn;
  g.add(plane);
}

// Two tanks running front to back, pump and motor on top, a carry handle and frame, controls on the front.
function compressor(g, W, D, H) {
  const r = W / 4 - 0.1, mid = 1.2 + r, front = D / 2;
  for (const u of [-1, 1]) {
    const x = u * (W / 2 - r);
    tube(g, orange, [x, mid, -0.5], 'w', r, D - 3);
    for (const w of [-front + 3, front - 4]) box(g, black, [x - 1.3, x + 1.3], [0, 1.4], [w - 1, w + 1]);
    word(g, 'RIDGID', '#ffffff', [u * (W / 2 + 0.03), mid, -0.5], 11, u * Math.PI / 2);
  }
  const deck = mid + r;
  box(g, black, [-3.5, 3.5], [mid, deck + 1], [-front + 2, front - 3]);
  tube(g, silver, [0, deck + 4, -4.5], 'w', 3.2, 5.5); // motor
  for (const w of [-6, -5, -4, -3]) tube(g, black, [0, deck + 4, w], 'w', 3.35, 0.25);
  box(g, orange, [-4, 4], [deck + 1, deck + 7], [-1.5, 6]); // pump cover
  word(g, 'RIDGID', '#ffffff', [-4.03, deck + 4.5, 2.25], 7, -Math.PI / 2);
  word(g, 'RIDGID', '#ffffff', [4.03, deck + 4.5, 2.25], 7, Math.PI / 2);
  tube(g, black, [0, deck + 3.5, -8], 'w', 2.2, 2); // air filter
  // Frame at both ends, joined by the carry handle at the top.
  for (const w of [-front + 0.6, front - 2.4]) {
    for (const u of [-5, 5]) box(g, black, [u - 0.45, u + 0.45], [mid, H - 0.5], [w - 0.45, w + 0.45]);
    box(g, black, [-5.45, 5.45], [H - 1.4, H - 0.5], [w - 0.45, w + 0.45]);
  }
  tube(g, black, [0, H - 0.75, -0.9], 'w', 0.75, D - 3);
  // Control panel: tank and line gauges, red regulator knob, two couplers.
  box(g, black, [-6, 6], [deck - 1, deck + 5.5], [front - 2.2, front - 1.2]);
  for (const u of [-3, 3]) {
    tube(g, silver, [u, deck + 3.6, front - 1], 'w', 1.25, 0.5);
    tube(g, white, [u, deck + 3.6, front - 0.7], 'w', 1, 0.2);
    tube(g, brass, [u * 1.2, deck + 0.6, front - 0.6], 'w', 0.55, 1.2);
  }
  tube(g, red, [0, deck + 0.9, front - 0.6], 'w', 1.1, 1.2);
}

// Sliding miter saw, head up and pushed back: tall rear housing, two slide poles running forward to the head,
// round turn base with side tables and a fence.
function miterSaw(g, W, D, H, opts) {
  const back = -D / 2, front = D / 2, turn = back + 16;
  for (const u of [-1, 1]) {
    box(g, silver, [u * 8.5 - 3, u * 8.5 + 3], [1.6, 3.4], [turn - 6, turn + 5]);
    for (const w of [turn - 6, turn + 4]) box(g, black, [u * (W / 2 - 1) - 1, u * (W / 2 - 1) + 1], [0, 1.6], [w, w + 2]);
    box(g, silver, [u * 10.5 - (W / 2 - 10.5), u * 10.5 + (W / 2 - 10.5)], [0.8, 1.6], [turn - 6, turn - 5]);
    box(g, silver, u < 0 ? [-10.5, -1.6] : [1.6, 10.5], [3.4, 8.15], [turn - 6.5, turn - 5.5]); // fence
  }
  box(g, black, [-6, 6], [0, 1.8], [turn - 8, turn + 8]);
  tube(g, silver, [0, 2.6, turn], 'v', 9.5, 1.8); // turn base
  box(g, black, [-0.5, 0.5], [3.5, 3.65], [turn - 3, turn + 9.4]); // kerf board
  box(g, black, [-1, 1], [1.4, 2.8], [turn + 8, front - 2.5]);
  tube(g, black, [0, 2.1, front - 1.25], 'w', 1.4, 2.5); // miter grip
  // Rear housing, the post the poles are fixed in.
  box(g, black, [-3.5, 3.5], [1.8, 5], [back + 1, turn - 7]);
  box(g, teal, [-3, 3], [5, 17], [back, back + 4.5]);
  box(g, black, [-2.6, 2.6], [17, 18], [back + 0.4, back + 4]);
  word(g, 'makita', '#ffffff', [-3.03, 11, back + 2.25], 9, -Math.PI / 2, 'italic bold 100px Arial');
  // Slide poles and carriage. Everything in `head` travels when the saw is pulled.
  const poles = [13, 16].map(v => tube(g, silver, [0, v, back + 10], 'w', 0.85, 12));
  const head = new THREE.Group(), base = g;
  base.add(head);
  g = head;
  box(g, teal, [-2.2, 2.2], [11.5, 17.5], [back + 13, back + 18]);
  tube(g, black, [-2.8, 14.5, back + 15.5], 'u', 1.2, 1.4); // bevel knob
  // Blade in its guard: cover over the top half, clear lower guard.
  const axle = [0, 14, front - 9.5];
  tube(g, silver, axle, 'u', 5, 0.15);
  tube(g, teal, [0.2, axle[1], axle[2]], 'u', 5.6, 1.8, 0, Math.PI);
  tube(g, guard, [0, axle[1], axle[2]], 'u', 5.4, 2.2, Math.PI, Math.PI);
  tube(g, black, [0, axle[1], axle[2]], 'u', 1.1, 2.6);
  // Motor on the left, D-handle up and back to the full height.
  tube(g, teal, [-4, 15.5, front - 10.5], 'u', 3.2, 5.5);
  tube(g, black, [-7.2, 15.5, front - 10.5], 'u', 2.8, 1);
  word(g, 'makita', '#ffffff', [1.14, 17.5, front - 9.5], 7, Math.PI / 2, 'italic bold 100px Arial');
  for (const w of [front - 11.5, front - 6]) box(g, black, [-2.2, -0.8], [18, H - 1.2], [w, w + 1.6]);
  box(g, black, [-2.4, -0.6], [H - 1.6, H], [front - 12.5, front - 3.4]);
  box(g, teal, [-2.6, -0.4], [18, 20.5], [front - 12, front - 7]);
  if (opts.frontLogo) word(g, 'makita', '#ffffff', [-4, 15.5, front - 7.2], 5.4, 0, 'italic bold 100px Arial');
  // Dust hose arcing from the head to the rear.
  const hose = new THREE.Mesh(new THREE.BufferGeometry(), black);
  base.add(hose);
  const slide = inches => {
    head.position.z = inches;
    for (const pole of poles) {
      pole.scale.z = (12 + inches) / 12;
      pole.position.z = back + 10 + inches / 2;
    }
    const path = new THREE.CatmullRomCurve3([[1.8, 17, front - 13 + inches], [2.5, 21, back + 11 + inches / 2], [1.8, 20, back + 5], [1, 17, back + 3]].map(p => new THREE.Vector3(...p)));
    hose.geometry.dispose();
    hose.geometry = new THREE.TubeGeometry(path, 24, 1.1, 10);
  };
  slide(0);
  base.userData.work = (t, at) => slide(at.reach);
}

// Portable table saw as it travels: blade low, guard off. Frame and feet, red body, aluminum top, rails and fence.
function tableSaw(g, W, D, H) {
  const side = W / 2, front = D / 2, top = H - 1.6;
  for (const u of [-side + 0.6, side - 0.6]) {
    for (const w of [-front + 0.6, front - 0.6]) box(g, black, [u - 0.6, u + 0.6], [0, top - 1], [w - 0.6, w + 0.6]);
    tube(g, black, [u, 1.6, 0], 'w', 0.6, D - 1.2); // frame
  }
  for (const w of [-front + 0.6, front - 0.6]) tube(g, black, [0, 1.6, w], 'u', 0.6, W - 1.2);
  box(g, red, [-side + 1.4, side - 1.4], [3, top - 1], [-front + 1.4, front - 1.4]);
  box(g, silver, [-side + 0.4, side - 0.4], [top - 1, top], [-front + 1.2, front - 1.2]);
  tube(g, silver, [-4, 5, -front + 4], 'u', 2.6, 9); // worm drive motor
  // Blade slot, miter gauge slots and riving knife.
  box(g, black, [-0.45, 0.45], [top, top + 0.06], [-6, 6]);
  for (const u of [-5.5, 5.5]) box(g, black, [u - 0.4, u + 0.4], [top, top + 0.05], [-front + 1.3, front - 1.3]);
  box(g, black, [-0.15, 0.15], [top, H - 0.2], [-5.8, -4.2]);
  // 8-1/4 in blade through the slot: low as it travels, inside the stored height; raised to cut.
  const R = 4.125, blade = tube(g, silver, [0, H - R, 0], 'u', R, 0.15);
  // Rip rails front and back, and the fence riding on them.
  for (const w of [-front + 0.7, front - 0.7]) tube(g, silver, [0, top - 0.5, w], 'u', 0.5, W);
  box(g, black, [7.5, 9], [top, H], [-front, front]);
  // Height wheel and switch on the front.
  tube(g, black, [-4, 5.5, front - 0.8], 'w', 2.2, 1.4);
  box(g, black, [4, 7], [5, 8], [front - 1.4, front - 0.6]);
  word(g, 'SKILSAW', '#ffffff', [2, top - 2.6, front - 1.35], 10, 0, 'italic bold 100px Arial');
  // Set up to cut: blade and guard raised, rip rails run out to the right.
  const up = new THREE.Group();
  g.add(up);
  box(up, guard, [-1.2, 1.2], [top + 2, top + 6], [-5, 5]);
  for (const w of [-front + 0.7, front - 0.7]) tube(up, silver, [side + 6.5, top - 0.5, w], 'u', 0.4, 13);
  up.visible = false;
  g.userData.work = t => {
    up.visible = t > 0.75;
    blade.position.y = (up.visible ? top + 3 : H) - R;
  };
}

const DRAWINGS = { 'ridgid-of45200ss': compressor, 'makita-ls1019l': miterSaw, 'skilsaw-spt99t-01': tableSaw };

/* The product standing on the floor of its own group, front toward +z unless turned. */
export function buildProduct(id, size, face = '+z', opts = {}) {
  const g = new THREE.Group(), { width: W, depth: D, height: H } = size;
  if (DRAWINGS[id]) DRAWINGS[id](g, W, D, H, opts);
  else box(g, silver, [-W / 2, W / 2], [0, H], [-D / 2, D / 2]);
  g.rotation.y = TURN[face];
  return g;
}
