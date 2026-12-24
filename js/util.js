import * as THREE from 'three';

export const mat = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...opts });

export function box(group, material, [x0, x1], [y0, y1], [z0, z1], edges = true) {
  const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x11151b })));
  group.add(mesh);
  return mesh;
}

/* A w x h canvas, painted by draw(context), as a color texture. */
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function line(group, points, color = 0x11151b, opts = {}) {
  const geo = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, ...opts }));
  group.add(l);
  return l;
}

/* The [low, high] y range of a convex [[x, y], ...] polygon at x, or null outside it. */
export function spanAt(poly, x) {
  const ys = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((xi > x) !== (xj > x)) ys.push(yi + (yj - yi) * (x - xi) / (xj - xi));
  }
  return ys.length < 2 ? null : [Math.min(...ys), Math.max(...ys)];
}

/* Sorted stops from a to b, at most `step` apart, including every value in `must`. */
export function stops(a, b, step, must = []) {
  const keys = [a, b, ...must.filter(v => v > a && v < b)].sort((p, q) => p - q);
  const out = [keys[0]];
  for (let i = 1; i < keys.length; i++) {
    const from = keys[i - 1], n = Math.ceil((keys[i] - from) / step - 1e-6);
    for (let k = 1; k <= n; k++) out.push(from + (keys[i] - from) * k / n);
  }
  return out;
}

/* Collects quads, then builds one mesh. */
export function quads() {
  const pos = [];
  return {
    add(a, b, c, d) { pos.push(...a, ...b, ...c, ...a, ...c, ...d); },
    mesh(material) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, material);
    },
  };
}

/* True inside a rectangle with rounded corners: all four, or only the two top ones. */
export function inRoundRect(u, v, [u0, u1], [v0, v1], r, which = 'all') {
  if (u <= u0 || u >= u1 || v <= v0 || v >= v1) return false;
  const du = Math.max(u0 + r - u, u - (u1 - r), 0);
  const dv = Math.max(v - (v1 - r), which === 'all' ? v0 + r - v : 0, 0);
  return du * du + dv * dv <= r * r;
}
