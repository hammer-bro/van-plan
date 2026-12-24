// The four wheels on factory steel rims. Tire diameter and width come from van.json and the rim keeps inside them.
import * as THREE from 'three';
import { mat, canvasTexture } from './util.js';

const RIM = 8; // radius of a 16 in wheel
const TURN = Math.PI * 2;

// Something for the steel to reflect: bright sky, a hard horizon and a warm ground.
const surroundings = () => {
  const t = canvasTexture(256, 128, g => {
    const fade = g.createLinearGradient(0, 0, 0, 128);
    for (const [at, color] of [[0, '#ffffff'], [0.3, '#8fabd0'], [0.52, '#f4f8ff'], [0.62, '#23262e'], [0.8, '#8d8275'], [1, '#d9d4cc']]) fade.addColorStop(at, color);
    g.fillStyle = fade;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#fff';
    for (const x of [20, 100, 190]) g.fillRect(x, 18, 22, 40);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
};

const add = (group, geometry, material, z = 0, x = 0, y = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  group.add(m);
  return m;
};
// A cylinder lying along the axle.
const drum = (group, radius, depth, material, z, x = 0, y = 0, sides = 32, tip = radius) =>
  add(group, new THREE.CylinderGeometry(tip, radius, depth, sides).rotateX(Math.PI / 2), material, z, x, y);
const ring = (group, radius, tube, material, z) => add(group, new THREE.TorusGeometry(radius, tube, 10, 64), material, z);
// Calls fn with n points around a circle of the given radius.
const around = (n, radius, fn, from = 0) => {
  for (let i = 0; i < n; i++) {
    const a = from + TURN * i / n;
    fn(Math.cos(a) * radius, Math.sin(a) * radius, a);
  }
};
/* wheels: [{ x, y, z, side }] in van coordinates. */
export function buildWheels(d, wheels) {
  const R = d.exterior.tireDiameter.v / 2, W = d.exterior.tireWidth.v, out = W / 2;
  const profile = [[RIM + 0.2, -out], [R - 1.4, -out], [R, -out + 1.2], [R, out - 1.2], [R - 1.4, out], [RIM + 0.2, out], [RIM + 0.2, -out]];
  const tire = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 48).rotateX(Math.PI / 2);
  const rubber = mat(0x15181d, { flatShading: true });

  const env = surroundings();
  const metal = (hex, metalness, roughness) => new THREE.MeshStandardMaterial({ color: hex, metalness, roughness, envMap: env, side: THREE.DoubleSide });
  const m = {
    dark: mat(0x0b0d10),
    steel: metal(0xc3c8ce, 0.55, 0.48), cap: metal(0x8b929c, 0.6, 0.4), bolt: metal(0xaab0b8, 0.9, 0.3),
  };

  // Pressed steel disc with round vents and a small cap, as the van leaves the factory.
  function rim(g) {
    const face = new THREE.Shape().absarc(0, 0, RIM - 0.3, 0, TURN);
    around(8, 5.3, (x, y) => face.holes.push(new THREE.Path().absarc(x, y, 1.15, 0, TURN, true)));
    add(g, new THREE.ExtrudeGeometry(face, { depth: 0.5, bevelEnabled: false, curveSegments: 24 }), m.steel, out - 1.1);
    ring(g, RIM - 0.2, 0.4, m.steel, out - 0.4);
    ring(g, 3.9, 0.25, m.steel, out - 0.6);
    drum(g, 2.3, 1, m.cap, out - 0.3, 0, 0, 32, 1.7);
    around(5, 3.1, (x, y) => drum(g, 0.45, 0.6, m.bolt, out - 0.4, x, y, 6), Math.PI / 2);
  }

  const group = new THREE.Group();
  for (const w of wheels) {
    const wheel = new THREE.Group();
    wheel.position.set(w.x, w.y, w.z);
    wheel.rotation.y = w.side < 0 ? Math.PI : 0; // the face looks outward
    add(wheel, tire, rubber);
    drum(wheel, RIM + 0.2, 0.4, m.dark, out - 2.4);
    rim(wheel);
    group.add(wheel);
  }

  return {
    group,
    set(night) {
      for (const material of Object.values(m)) if (material.envMap) material.envMapIntensity = night ? 0.35 : 1;
    },
  };
}
