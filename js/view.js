// Camera presets, fitted to whatever screen space the panels leave free.
import * as THREE from 'three';

export function createViews(camera, controls, ext) {
  const g = ext.ground;
  const VIEWS = {
    iso: { name: 'Orbit (from the rear, passenger side)', fov: 24, dir: [-0.85, 0.7, 1], tall: [-1, 0.9, 0.42], box: [[-9, g, -42], [227, 73, 48]] },
    // Steeper orbit, for looking down into a layout (?view=cut).
    cut: { name: 'Cutaway', fov: 24, dir: [-0.75, 1.35, 0.85], box: [[-20, -8, -34], [168, 66, 34]] },
    // The cutaway with the side door setup in frame (cut view while layout C is set to Work).
    site: { name: 'Cutaway, set up to work', fov: 24, dir: [-0.75, 1.35, 0.85], box: [[-20, g, -34], [168, 56, 72]] },
    // Close-up of the nailer on the ground at the end of the run-out air hose (?view=nailer&mode=work).
    nailer: { name: 'Nail gun', fov: 24, dir: [-0.2, 1, 0.75], box: [[50, g, 48], [70, g + 4, 63]] },
    top: { name: 'Top', fov: 8, dir: [0, 1, 0.0001], tall: [-0.0001, 1, 0], box: [[-14, 0, -52], [214, 4, 54]], tallBox: [[-6, 0, -44], [190, 4, 46]] },
    side: { name: 'Passenger side', fov: 8, dir: [0, 0, 1], box: [[-44, g - 16, 36], [232, 76, 36]] },
    rear: { name: 'Rear, looking forward', fov: 8, dir: [-1, 0, 0], box: [[0, g - 8, -64], [0, 75, 64]], tallBox: [[0, g - 8, -50], [0, 75, 50]] },
  };

  /* area: the free rectangle of the window, in CSS pixels. */
  function set(name, area) {
    const v = VIEWS[name], tall = area.width < area.height;
    const [lo, hi] = (tall && v.tallBox) || v.box;
    const dir = new THREE.Vector3(...((tall && v.tall) || v.dir)).normalize();
    const center = new THREE.Vector3(...lo).add(new THREE.Vector3(...hi)).multiplyScalar(0.5);
    const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right);
    const t = Math.tan(THREE.MathUtils.degToRad(v.fov) / 2);
    const ty = t * area.height / innerHeight, tx = t * area.width / innerHeight;
    let dist = 0;
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Vector3(...[0, 1, 2].map(k => (i >> k & 1 ? hi : lo)[k])).sub(center);
      dist = Math.max(dist, p.dot(dir) + Math.max(Math.abs(p.dot(right)) / tx, Math.abs(p.dot(up)) / ty));
    }
    camera.fov = v.fov;
    camera.aspect = innerWidth / innerHeight;
    // Shift the picture so its middle lands in the middle of the free area.
    camera.setViewOffset(innerWidth, innerHeight,
      innerWidth / 2 - (area.left + area.width / 2), innerHeight / 2 - (area.top + area.height / 2), innerWidth, innerHeight);
    controls.target.copy(center);
    camera.position.copy(dir).multiplyScalar(dist * 1.03).add(center);
    controls.update();
    return v.name;
  }
  return { set, has: name => name in VIEWS };
}
