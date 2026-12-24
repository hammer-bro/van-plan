// LED strips (underglow, cargo interior) and the night scene around them. The glow is faked: each
// strip is a bright core inside fat tubes that fade toward their edges, which is far cheaper than bloom on a phone.
import * as THREE from 'three';
import { stops, canvasTexture } from './util.js';
import { wallProfile } from './wall.js';

const HOT_PINK = 0xff2fb4;

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

const radial = (inner, outer = 'rgba(0,0,0,0)') => canvasTexture(128, 128, g => {
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, inner);
  fade.addColorStop(1, outer);
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
});

// A soft-edged glow around a tube.
const halo = (color, strength) => new THREE.ShaderMaterial({
  ...ADD,
  uniforms: { color: { value: color }, strength: { value: strength } },
  vertexShader: `varying vec3 n, v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0);
    n = normalize(normalMatrix * normal); v = -p.xyz; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 color; uniform float strength; varying vec3 n, v; void main() {
    float f = abs(dot(normalize(n), normalize(v)));
    gl_FragColor = vec4(color, pow(f, 2.5) * strength);
    #include <colorspace_fragment>
  }`,
});

// The pool of light under the van: a blurred rounded rectangle.
const pool = () => canvasTexture(512, 256, g => {
  // Draw off canvas and keep only the shadow, which is a soft blur in every browser.
  g.shadowColor = '#fff';
  g.shadowOffsetX = 1000;
  for (const [blur, alpha, x, y, w, h] of [[90, 0.75, 96, 70, 320, 116], [36, 0.7, 112, 84, 288, 88]]) {
    g.shadowBlur = blur;
    g.fillStyle = `rgba(255,255,255,${alpha})`;
    g.beginPath();
    g.roundRect(x - 1000, y, w, h, 40);
    g.fill();
  }
});

function sky() {
  const w = Math.max(innerWidth, 320), h = Math.max(innerHeight, 320);
  return canvasTexture(w, h, g => {
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, '#02040b');
    fade.addColorStop(0.6, '#0a1128');
    fade.addColorStop(1, '#161b33');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < w * h / 5000; i++) {
      g.fillStyle = `rgba(210,225,255,${0.15 + rnd() * 0.7})`;
      g.fillRect(rnd() * w, rnd() * h * 0.75, rnd() > 0.93 ? 2 : 1, 1);
    }
  });
}

export function buildLights(d, ext, scene, daylight) {
  const outside = new THREE.Group(), inside = new THREE.Group(), night = new THREE.Group();
  const color = new THREE.Color(HOT_PINK);
  const core = new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color(0xffffff), 0.6) });
  const wide = halo(color, 0.4), narrow = halo(color, 0.7);

  function strip(group, points) {
    const curve = new THREE.CurvePath();
    for (let i = 1; i < points.length; i++) curve.add(new THREE.LineCurve3(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...points[i])));
    for (const [radius, material] of [[0.55, core], [1.5, narrow], [3.8, wide]]) {
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 2, radius, 10), material));
    }
  }

  const { hw, top, bottom, face, front, rear, ground } = ext;
  for (const s of [-1, 1]) {
    const at = (x, y) => [x, y, s * (hw(x, y) + 0.5)];
    // Along the sills and around the wheel arches.
    strip(outside, stops(face + 1, front - 7, 2).map(x => at(x, bottom(x) + 0.6)));
  }
  const across = (x, y, half) => stops(-half, half, 4).map(z => [x, y, z]);
  strip(outside, across(rear - 0.3, -12.5, d.exterior.width.v / 2 - 4));
  strip(outside, across(front + 0.3, -12, d.outline.noseHalfWidth - 2));

  const { half } = wallProfile(d), ledY = 66, ledZ = half(ledY) - d.structure.depth - 0.6, L = d.cargo.floorLength.v;
  for (const s of [-1, 1]) strip(inside, stops(3, L - 5, 8).map(x => [x, ledY, s * ledZ]));
  strip(inside, across(L - 5, ledY, ledZ));

  // Colored spill: two lamps in the cargo bay, two low beside the body.
  const spill = [];
  const lamp = (group, position, intensity, distance) => {
    const l = new THREE.PointLight(color, intensity, distance, 1);
    l.position.set(...position);
    group.add(l);
    spill.push(l);
  };
  for (const x of [40, 105]) lamp(inside, [x, 58, 0], 34, 110);
  for (const s of [-1, 1]) lamp(night, [90, ground + 6, s * 64], 36, 150);

  const cx = (rear + front) / 2;
  const flat = (w, h, y, material, order) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, 0);
    m.renderOrder = order;
    night.add(m);
    return m;
  };
  flat(1500, 1500, ground - 0.6, new THREE.MeshBasicMaterial({ map: radial('#141a2c', 'rgba(8,11,22,0)'), transparent: true, depthWrite: false }), -2);
  const glow = flat(380, 205, ground + 0.4, new THREE.MeshBasicMaterial({ map: pool(), color, ...ADD }), -1);

  // Head and tail lamps come on too.
  const flare = (map, position, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, ...ADD }));
    s.position.set(...position);
    s.scale.set(size, size, 1);
    outside.add(s);
  };
  const warm = radial('rgba(255,240,200,.95)'), red = radial('rgba(255,50,40,.85)');
  for (const s of [-1, 1]) {
    flare(warm, [front + 2, 6, s * 26.5], 30);
    flare(red, [face - 2, 20, s * 36], 20);
  }

  const group = new THREE.Group();
  group.add(outside, inside, night);
  group.visible = false;
  const day = scene.background, levels = daylight.map(l => [l.intensity, l.color.clone()]);
  let on = false, stars = null;

  return {
    group,
    set(lit, shell) {
      on = lit;
      group.visible = on;
      outside.visible = shell;
      if (on) stars ||= sky();
      scene.background = on ? stars : day;
      daylight.forEach((l, i) => {
        l.intensity = levels[i][0] * (on ? 0.27 : 1);
        l.color.copy(levels[i][1]);
        if (on) l.color.multiply(new THREE.Color(0xaebdf0));
      });
    },
    resize() {
      if (!stars) return;
      stars.dispose();
      stars = sky();
      if (on) scene.background = stars;
    },
  };
}
