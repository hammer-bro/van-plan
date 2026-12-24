// The door buttons, and tapping a door in the picture.
import * as THREE from 'three';
import { save } from './state.js';
import { press } from './dom.js';

/* Returns setDoor(id, open, instant). */
export function createDoorbar(doors, camera, canvas) {
  const bar = document.getElementById('doorbar'), all = document.getElementById('allDoors');

  function sync() {
    for (const b of bar.querySelectorAll('[data-door]')) {
      const open = doors.byId[b.dataset.door].target === 1;
      press(b, open);
      b.querySelector('small').textContent = open ? 'Close' : 'Open';
    }
    all.querySelector('small').textContent = doors.list.every(o => o.target) ? 'Close' : 'Open';
    save({ doors: doors.list.filter(o => o.target).map(o => o.id) });
  }
  function setDoor(id, open, instant) {
    doors.set(id, open, instant);
    sync();
  }
  for (const o of doors.list) {
    const b = document.createElement('button');
    b.dataset.door = o.id;
    b.innerHTML = `${o.label}<small></small>`;
    b.onclick = () => setDoor(o.id, !o.target);
    bar.insertBefore(b, all);
  }
  all.onclick = () => {
    const open = !doors.list.every(o => o.target);
    for (const o of doors.list) setDoor(o.id, open);
  };

  // Tapping a door itself also opens or closes it (a drag still orbits).
  let down = null;
  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY, e.timeStamp] : null; });
  canvas.addEventListener('pointerup', e => {
    if (!down || !doors.group.visible || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || e.timeStamp - down[2] > 400) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
    let hit = ray.intersectObjects(doors.group.children, true).find(h => h.object.isMesh)?.object;
    while (hit && !hit.userData.door) hit = hit.parent;
    if (hit) setDoor(hit.userData.door.id, !hit.userData.door.target);
  });
  return setDoor;
}
