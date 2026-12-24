// Puts the wrap on the painted panels. Each triangle is projected onto the side, top or rear artwork from where
// it sits with the doors closed, so a door carries its share of the picture with it when it opens.
import * as THREE from 'three';
import { AREA, WHITE, DARK, drawWrap } from './wrap-art.js';

// The first four carry artwork; the rest are plain: white up front and inside the doors, dark at the back.
const [PASSENGER, DRIVER, TOP, REAR, LIGHT, SHADE] = [0, 1, 2, 3, 4, 5];
const span = (v, [a, b]) => (v - a) / (b - a);

export function buildWrap(ext, doors) {
  ext.shell.updateMatrixWorld(true);
  doors.group.updateMatrixWorld(true);
  const meshes = [];
  ext.shell.traverse(o => { if (o.isMesh && o.material === ext.paintMat) meshes.push(o); });
  doors.group.traverse(o => { if (o.isMesh && o.material === doors.paint) meshes.push(o); });
  const rearLeaves = [doors.byId.rl.pivot, doors.byId.rr.pivot];
  for (const m of meshes) project(m, rearLeaves.includes(m.parent), ext.face);

  const build = () => {
    const shine = { specular: 0x10141f, shininess: 40, side: THREE.DoubleSide };
    const art = drawWrap().map(map => new THREE.MeshPhongMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0, ...shine }));
    return [...art, ...[WHITE, DARK].map(color => new THREE.MeshPhongMaterial({ color, ...shine }))];
  };
  const materials = build();
  for (const m of meshes) m.material = materials;

  return {
    set(ghost, night) {
      for (const [i, material] of materials.entries()) {
        Object.assign(material, { transparent: ghost, opacity: ghost ? 0.5 : 1, depthWrite: !ghost });
        // Reflective vinyl: the artwork keeps reading after dark.
        if (i < LIGHT) material.emissiveIntensity = night ? 0.2 : 0;
        material.needsUpdate = true;
      }
    },
  };
}

/* Sorts a mesh's triangles by the surface they face, and gives each the matching texture coordinates. */
function project(mesh, rearLeaf, face) {
  const geo = mesh.geometry, pos = geo.attributes.position, normal = geo.attributes.normal;
  const groups = [[], [], [], [], [], []];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [a, b, c].map((v, k) => v.fromBufferAttribute(pos, i + k).applyMatrix4(mesh.matrixWorld).clone());
    n.subVectors(tri[1], tri[0]).cross(tri[2].clone().sub(tri[0]));
    const [nx, ny, nz] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const x = (tri[0].x + tri[1].x + tri[2].x) / 3, y = (tri[0].y + tri[1].y + tri[2].y) / 3, z = (tri[0].z + tri[1].z + tri[2].z) / 3;
    let k;
    if (nz >= nx && nz >= ny) k = z > 0 ? PASSENGER : DRIVER;
    else if (ny >= nx) k = y > 15 ? TOP : x > 110 ? LIGHT : SHADE;
    else if (rearLeaf && x > face - 1.5) k = LIGHT;
    else k = x < 50 ? REAR : LIGHT;
    const uv = tri.map(p => k === PASSENGER ? [span(p.x, AREA.x), span(p.y, AREA.y)]
      : k === DRIVER ? [1 - span(p.x, AREA.x), span(p.y, AREA.y)]
      : k === TOP ? [span(p.x, AREA.x), 1 - span(p.z, AREA.z)]
      : [span(p.z, AREA.z), span(p.y, AREA.y)]);
    groups[k].push({ i, uv });
  }
  const P = [], N = [], U = [];
  geo.clearGroups();
  groups.forEach((list, k) => {
    if (list.length) geo.addGroup(P.length / 3, list.length * 3, k);
    for (const { i, uv } of list) for (let j = 0; j < 3; j++) {
      P.push(pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j));
      N.push(normal.getX(i + j), normal.getY(i + j), normal.getZ(i + j));
      U.push(...uv[j]);
    }
  });
  for (const [name, data, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) {
    geo.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  }
}
