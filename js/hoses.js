// Hoses and cords: a smooth curve through `drive` points that eases into the `work` points.
import * as THREE from 'three';
import { mat } from './util.js';
import { buildNailer } from './nailer.js';
import { phase } from './motion.js';

const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
const SAMPLES = 80;

/* The hose's centerline at t, as points. check.mjs samples the same curve. */
export function hosePoints(hose, t) {
  const a = curve(hose.drive), b = curve(hose.work || hose.drive), k = phase(t, hose.when);
  return Array.from({ length: SAMPLES + 1 }, (_, i) => a.getPoint(i / SAMPLES).lerp(b.getPoint(i / SAMPLES), k));
}

export function buildHose(hose) {
  const group = new THREE.Group(), material = mat(parseInt(hose.color, 16));
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  group.add(mesh);
  // The tool or plug on the loose end, only once it is run out.
  const end = new THREE.Group();
  if (hose.end === 'nailer') {
    // Turned so the run-out hose arrives straight into its air coupler.
    const [from, to] = hose.work.slice(-2);
    end.rotation.y = Math.atan2(to[2] - from[2], from[0] - to[0]);
    end.add(buildNailer());
  }
  group.add(end);
  let last = -1;
  function update(t) {
    if (t === last) return;
    last = t;
    const pts = hosePoints(hose, t);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, hose.r, 8);
    end.position.copy(pts[pts.length - 1]);
    end.visible = t > 0.9;
  }
  update(0);
  return { group, update };
}
