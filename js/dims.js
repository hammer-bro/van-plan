// Dimension lines with HTML labels. Each dimension lists the views it appears in.
import * as THREE from 'three';
import { line } from './util.js';
import { COLORS } from './wall.js';
import { makeLabel, placeLabel } from './dom.js';

export function buildDims(d) {
  const L = d.cargo.floorLength.v, belt = d.cargo.beltLength.v;
  const W = d.cargo.maxWidth.v / 2, F = d.cargo.floorWidth.v / 2, H = d.cargo.height.v;
  const w = d.wheelWell, inner = w.between.v / 2, wx0 = w.fromRear.v, wx1 = wx0 + w.length.v;
  const sd = d.sideDoor, dx0 = sd.fromRear.v, dx1 = dx0 + sd.width.v;
  const rw = d.rearDoor.width.v / 2, rh = d.rearDoor.height.v, ground = -d.cargo.loadHeight.v;
  const wallY = d.cargo.maxWidthHeight.v;

  const list = [];
  const add = (views, name, item, a, b, t = 0.5) => list.push({ views, text: `${name} ${item.v}"`, color: COLORS[item.src], a, b, t });

  add('top iso', 'Floor length', d.cargo.floorLength, [0, 1, -52], [L, 1, -52]);
  add('top', 'Belt length', d.cargo.beltLength, [0, 1, -44], [belt, 1, -44], 0.72);
  add('top', 'Rear to wheel well', w.fromRear, [0, 12, -20], [wx0, 12, -20]);
  add('top', 'Wheel well', w.length, [wx0, 12, -20], [wx1, 12, -20]);
  add('top iso', 'Between wheel wells', w.between, [wx0 + 24, 12, -inner], [wx0 + 24, 12, inner]);
  add('top', 'Floor width', d.cargo.floorWidth, [110, 1, -F], [110, 1, F], 0.7);
  add('top', 'Max width', d.cargo.maxWidth, [68, wallY, -W], [68, wallY, W], 0.3);
  add('top', 'Rear to side door', sd.fromRear, [0, 1, 46], [dx0, 1, 46]);
  add('top iso', 'Side door', sd.width, [dx0, 1, 46], [dx1, 1, 46]);

  add('side iso', 'Interior height', d.cargo.height, [66, 0, 0], [66, H, 0], 0.7);
  add('side', 'Floor length', d.cargo.floorLength, [0, -6, 36], [L, -6, 36]);
  add('side', 'Side door height', sd.height, [dx1 - 6, 0, 36], [dx1 - 6, sd.height.v, 36]);
  add('side', 'Side door width', sd.width, [dx0, sd.height.v - 8, 36], [dx1, sd.height.v - 8, 36]);
  add('side', 'Rear to side door', sd.fromRear, [0, 22, 36], [dx0, 22, 36]);
  add('side', 'Wheel well height', w.height, [wx1 + 3, 0, 30], [wx1 + 3, w.height.v, 30]);
  add('side', 'Wheel well', w.length, [wx0, 16, 30], [wx1, 16, 30]);
  add('side', 'Load height', d.cargo.loadHeight, [-18, ground, 36], [-18, 0, 36]);
  add('side', 'Overall height', d.exterior.height, [-32, ground, 36], [-32, ground + d.exterior.height.v, 36], 0.65);
  const rear = -d.exterior.rearFloorToBumper.v, axle = rear + d.exterior.rearOverhang.v;
  add('side', 'Wheelbase', d.exterior.wheelbase, [axle, ground - 5, 36], [axle + d.exterior.wheelbase.v, ground - 5, 36]);
  add('side', 'Overall length', d.exterior.length, [rear, ground - 14, 36], [rear + d.exterior.length.v, ground - 14, 36]);

  add('rear iso', 'Rear opening', d.rearDoor.width, [0, rh - 3, -rw], [0, rh - 3, rw], 0.3);
  add('rear iso', 'Rear opening height', d.rearDoor.height, [0, 0, rw - 3], [0, rh, rw - 3], 0.82);
  add('rear', 'Interior height', d.cargo.height, [0, 0, -8], [0, H, -8], 0.6);
  add('rear', 'Between wheel wells', w.between, [0, 5, -inner], [0, 5, inner]);
  add('rear', 'Floor width', d.cargo.floorWidth, [0, -5, -F], [0, -5, F]);
  add('rear', 'Max width', d.cargo.maxWidth, [0, wallY, -W], [0, wallY, W]);
  add('rear', 'Wheel well height', w.height, [0, 0, -inner + 6], [0, w.height.v, -inner + 6], 1);
  add('rear', 'Load height', d.cargo.loadHeight, [0, ground, -46], [0, 0, -46]);
  add('rear', 'Body width', d.exterior.width, [0, ground - 5, -d.exterior.width.v / 2], [0, ground - 5, d.exterior.width.v / 2]);

  const group = new THREE.Group();
  for (const dim of list) {
    const g = new THREE.Group();
    const style = { depthTest: false, transparent: true };
    line(g, [dim.a, dim.b], dim.color, style).renderOrder = 10;
    // End ticks.
    const dir = new THREE.Vector3(...dim.b).sub(new THREE.Vector3(...dim.a)).normalize();
    const tick = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1.8, 0, 1.8) : new THREE.Vector3(Math.abs(dir.z), 0, Math.abs(dir.x)).multiplyScalar(2);
    for (const p of [dim.a, dim.b]) {
      const c = new THREE.Vector3(...p);
      line(g, [c.clone().sub(tick).toArray(), c.clone().add(tick).toArray()], dim.color, style).renderOrder = 10;
    }
    dim.group = g;
    group.add(g);
    dim.el = makeLabel(dim.text);
    dim.el.style.borderColor = '#' + dim.color.toString(16).padStart(6, '0');
    dim.at = new THREE.Vector3(...dim.a).lerp(new THREE.Vector3(...dim.b), dim.t);
  }

  const v = new THREE.Vector3();
  /* Places each label, nudging it off other labels and panels; hides it if there is no room. */
  function update(camera, view, on, panels) {
    const taken = [...panels];
    for (const dim of list) {
      const show = on && dim.views.split(' ').includes(view);
      dim.group.visible = show;
      dim.el.style.display = show ? '' : 'none';
      if (!show) continue;
      placeLabel(dim.el, v.copy(dim.at).project(camera), taken);
    }
  }
  return { group, update };
}
