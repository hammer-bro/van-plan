// Draws the gear in layout.json, moves it between Drive and Work, and tags the main items with their names.
import * as THREE from 'three';
import { mat, box } from './util.js';
import { expand } from './storage-geom.js';
import { wallHalf, BULKHEAD_X } from './wall.js';
import { buildProduct } from './products.js';
import { drawShape } from './shapes.js';
import { buildHose } from './hoses.js';
import { pose, visible } from './motion.js';
import { makeLabel, placeLabel } from './dom.js';

// Parts with no drawing of their own are plain boxes, colored by kind.
const COLORS = { post: 0x6b7280, shelf: 0xc99a62, lip: 0xb0824d, anchor: 0xe4572e };

const read = f => fetch(f, { cache: 'no-store' }).then(r => r.json());
export const loadLayout = () => read('layout.json');
export const loadProducts = () => read('products.json');

export function buildStorage(d, layout, products) {
  const group = new THREE.Group(), overhead = new THREE.Group(), tags = [], movers = [];
  const materials = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, mat(c)]));

  function item(g, p) {
    const [x0, x1, y0, y1, z0, z1] = p.box;
    if (p.product) {
      const model = buildProduct(p.product, p.size, p.face, p);
      model.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
      g.add(model);
      return model;
    }
    if (p.kind === 'bulkhead') bulkhead(g);
    else if (!drawShape(g, p)) box(g, materials[p.kind], [x0, x1], [y0, y1], [z0, z1]);
  }

  // Full-width partition behind the seats, cut to the wall curve.
  function bulkhead(g) {
    const shape = new THREE.Shape(), ys = [0, 11, 30, 48, 58, 65, 69];
    const half = y => wallHalf(d, y) + d.structure.depth - 0.3;
    shape.moveTo(-half(0), 0);
    for (const y of ys) shape.lineTo(half(y), y);
    for (const y of [...ys].reverse()) shape.lineTo(-half(y), y);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: BULKHEAD_X[1] - BULKHEAD_X[0], bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(BULKHEAD_X[0], 0, 0);
    g.add(new THREE.Mesh(geo, mat(0x9aa3ae, { transparent: true, opacity: 0.6, depthWrite: false })));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x3a404a })));
  }

  for (const p of expand(d, layout, products)) {
    // holder carries the travel, spin the hinge or turn about the pivot, inner the drawing in van coordinates.
    const holder = new THREE.Group(), spin = new THREE.Group(), inner = new THREE.Group();
    (p.overhead ? overhead : group).add(holder);
    holder.add(spin);
    spin.add(inner);
    const model = item(inner, p);
    if (p.work || p.show) movers.push({ p, holder, spin, inner, model });
    if (p.label) {
      const [x0, x1, , y1, z0, z1] = p.box;
      tags.push({ el: makeLabel(p.name, 'lbl tag'), holder, at: new THREE.Vector3((x0 + x1) / 2, y1, (z0 + z1) / 2) });
    }
  }
  const hoses = layout.hoses.map(buildHose);
  group.add(...hoses.map(h => h.group));

  const v = new THREE.Vector3();
  function update(camera, on, panels) {
    const taken = [...panels];
    for (const t of tags) {
      t.el.style.display = on ? '' : 'none';
      if (on) placeLabel(t.el, v.copy(t.at).add(t.holder.position).project(camera), taken, 1);
    }
  }
  /* t: 0 = stowed for the drive, 1 = set up to work. */
  function work(t) {
    for (const { p, holder, spin, inner, model } of movers) {
      const at = pose(p, t);
      spin.position.set(...at.pivot);
      inner.position.set(...at.pivot.map(v => -v));
      spin.rotation[at.axis] = at.angle;
      holder.position.set(...at.offset);
      holder.visible = visible(p, t);
      model?.userData.work?.(t, at);
    }
    for (const h of hoses) h.update(t);
  }
  work(0);
  return { group, overhead, update, work };
}
