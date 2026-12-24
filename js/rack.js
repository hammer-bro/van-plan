// Ladder rack above the roof, with 12 ft boards (too long for inside) and an extension ladder.
// Its own materials, so it can go see-through with the body instead of hiding the gear under it.
import * as THREE from 'three';
import { mat, box } from './util.js';

export function buildRack(d) {
  const group = new THREE.Group();
  const black = mat(0x22262d), stock = mat(0xe3c795), steel = mat(0xaeb6c1);
  const top = d.exterior.height.v - d.cargo.loadHeight.v, y = top + 4;
  for (const z of [-27, 26]) box(group, black, [6, 130], [y, y + 1], [z, z + 1]);
  for (const x of [10, 50, 90, 126]) {
    box(group, black, [x, x + 2], [y + 1, y + 2.5], [-30, 30]);
    for (const z of [-27, 26]) box(group, black, [x, x + 2], [top, y], [z, z + 1]);
  }
  for (let i = 0; i < 4; i++) box(group, stock, [-2, 142], [y + 2.5, y + 4], [4 + i * 6, 9.5 + i * 6]);
  for (const z of [-24, -8]) box(group, steel, [0, 130], [y + 2.5, y + 6], [z, z + 1.5]);
  for (let x = 6; x < 130; x += 12) box(group, steel, [x, x + 1.2], [y + 3.5, y + 4.7], [-22.5, -8]);

  function ghost(on) {
    group.traverse(o => {
      if (o.material) Object.assign(o.material, { transparent: on, opacity: on ? 0.18 : 1, depthWrite: !on, needsUpdate: true });
    });
  }
  return { group, ghost };
}
