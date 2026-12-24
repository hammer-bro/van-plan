// A generic pneumatic framing nailer, about 14 x 4 x 13 in, lying on its side as it would be set down.
// Drawn upright (nose down, toward -x) with the air coupler's mouth at the origin, then laid flat.
// The hose plugs into the origin from +x, and the ground is NAILER_REST below it.
import * as THREE from 'three';
import { mat } from './util.js';

export const NAILER_REST = 2;

const paint = mat(0xe4581c), rubber = mat(0x3a404a), black = mat(0x1e2126), nail = mat(0xe8ecf0), paper = mat(0xc9a266);
const metal = (color, shininess) => new THREE.MeshPhongMaterial({ color, shininess, specular: 0x666666 });
const alloy = metal(0xa9b1bb, 40), steel = metal(0x6d757f, 70), brass = metal(0xcfa13c, 80);
const seam = new THREE.LineBasicMaterial({ color: 0x11151b });

function add(g, geo, material, edges = true) {
  const mesh = new THREE.Mesh(geo, material);
  if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 35), seam));
  g.add(mesh);
  return mesh;
}

/* A side profile [[x, y], ...] given thickness `width` across, its edges rounded by `round`. */
function slab(g, material, points, width, round = 0.25, z = 0) {
  const shape = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 2 * round, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 3,
  });
  geo.translate(0, 0, z - width / 2 + round);
  return add(g, geo, material);
}

/* A round part from one point to another. */
function rod(g, material, from, to, radius, sides = 24, edges = true) {
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a);
  const mesh = add(g, new THREE.CylinderGeometry(radius, radius, d.length(), sides), material, edges);
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return mesh;
}

/* Turned about the vertical through x: [[radius, y], ...] from bottom to top. */
function turned(g, material, x, profile) {
  add(g, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 32), material).position.x = x;
}

const HEAD = -12;

// Cylinder body, a bright collar, then the rounded cap with its exhaust port on top.
function motor(g) {
  turned(g, paint, HEAD, [[0, -3.6], [1.45, -3.6], [1.75, -3], [1.75, 2.1], [0, 2.1]]);
  turned(g, alloy, HEAD, [[0, 2.1], [2, 2.1], [2, 2.7], [0, 2.7]]);
  turned(g, black, HEAD, [[0, 2.7], [1.9, 2.7], [1.9, 3.5], [1.55, 4.05], [0.9, 4.25], [0, 4.25]]);
  rod(g, steel, [HEAD, 4.2, 0], [HEAD, 4.5, 0], 0.7);
}

function handle(g) {
  slab(g, paint, [[-11, 1.7], [-9, 1.15], [-2.4, 0.95], [-2.4, -0.95], [-8.8, -1.05], [-9.8, -2], [-11, -2.6]], 2.3, 0.5);
  // Rubber grip with raised ribs.
  slab(g, rubber, [[-8.4, 1.3], [-3.2, 1.15], [-3.2, -1.15], [-8.4, -1.25]], 2.7, 0.7);
  for (let x = -7.6; x < -3.6; x += 0.75) slab(g, black, [[x, -0.85], [x + 0.25, -0.85], [x + 0.55, 0.85], [x + 0.3, 0.85]], 2.84, 0.05);
  // End cap, as wide as the motor, so the tool rests level on the two.
  slab(g, black, [[-3.2, 1.35], [-1.9, 1.35], [-1.3, 0.8], [-1.3, -0.8], [-1.9, -1.35], [-3.2, -1.35]], 2 * NAILER_REST, 0.6);
  // Trigger, under the front of the grip.
  slab(g, black, [[-10.1, -1.1], [-8.5, -1], [-8.8, -1.6], [-9.2, -2.3], [-9, -2.9], [-9.6, -2.7], [-10, -1.9]], 0.9, 0.2);
}

function coupler(g) {
  rod(g, steel, [-1.4, 0, 0], [-0.95, 0, 0], 0.8, 6);
  rod(g, brass, [-0.95, 0, 0], [-0.55, 0, 0], 0.5);
  rod(g, brass, [-0.55, 0, 0], [0.15, 0, 0], 0.72);
}

// Driver guide, nose, and the sprung work contact with its teeth.
function nose(g) {
  slab(g, black, [[-13.3, -3.4], [-10.7, -3.4], [-10.7, -4.6], [-13.3, -4.6]], 2.2, 0.3);
  slab(g, steel, [[-13, -4.4], [-10.9, -4.4], [-11.2, -7], [-12.6, -7]], 1.5, 0.2);
  slab(g, alloy, [[-12.45, -6.8], [-11.55, -6.8], [-11.55, -8.5], [-11.75, -8.15], [-12, -8.5], [-12.25, -8.15], [-12.45, -8.5]], 0.9, 0.1);
  rod(g, steel, [-13.1, -3.6, 0], [-12.3, -7.2, 0], 0.18, 8, false);
}

// The magazine runs from the nose back and up to the handle, at 22 degrees.
const RISE = Math.tan(22 * Math.PI / 180), low = x => -7.1 + (x + 11.2) * RISE;
const band = (x0, x1, v0, v1) => [[x0, low(x0) + v0], [x1, low(x1) + v0], [x1, low(x1) + v1], [x0, low(x0) + v1]];

function magazine(g) {
  slab(g, alloy, band(-11.3, -2.6, 0, 2.3), 1.5, 0.2);
  // Open window in the upward face, showing the collated nail strip.
  slab(g, black, band(-10.7, -4, 0.3, 2), 0.2, 0.02, 0.73);
  const a = Math.atan(RISE), lean = [-Math.sin(a), Math.cos(a)];
  for (let x = -10.3; x < -4.3; x += 0.42) {
    const from = [x + 0.1, low(x + 0.1) + 0.45], to = [from[0] + lean[0] * 1.35, from[1] + lean[1] * 1.35];
    rod(g, nail, [...from, 0.9], [...to, 0.9], 0.11, 8, false);
    rod(g, nail, [to[0] - 0.17, to[1] - 0.07, 0.9], [to[0] + 0.17, to[1] + 0.07, 0.9], 0.11, 8, false);
  }
  // Paper collation strips across the nails, the end latch, and the bracket up to the handle.
  for (const v of [0.8, 1.35]) slab(g, paper, band(-10.4, -4.4, v, v + 0.14), 0.08, 0.02, 1.03);
  slab(g, black, band(-3.5, -2.1, -0.2, 2.5), 1.8, 0.3);
  slab(g, black, [[-3.6, low(-3.6) + 2], [-2.5, low(-2.5) + 2], [-2.3, -0.7], [-3.4, -0.7]], 1, 0.2);
}

export function buildNailer() {
  const tool = new THREE.Group();
  for (const part of [motor, handle, coupler, nose, magazine]) part(tool);
  tool.rotation.x = -Math.PI / 2; // on its side, the nail window up
  return tool;
}
