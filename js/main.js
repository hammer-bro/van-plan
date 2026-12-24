import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { buildCargo } from './cargo.js';
import { buildStructure } from './structure.js';
import { buildExterior } from './exterior.js';
import { buildDoors } from './doors.js';
import { buildDims } from './dims.js';
import { createViews } from './view.js';
import { loadLayout, loadProducts, buildStorage } from './storage.js';
import { buildRack } from './rack.js';
import { createDoorbar } from './doorbar.js';
import { createMode } from './mode.js';
import { buildWrap } from './wrap.js';
import { buildLights } from './lights.js';
import { buildWheels } from './rims.js';
import { params, saved, save, flag } from './state.js';
import { press } from './dom.js';

const d = await (await fetch('van.json', { cache: 'no-store' })).json();
const $ = id => document.getElementById(id);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2028);
const daylight = [new THREE.HemisphereLight(0xffffff, 0x4a505b, 2.0)];
for (const [x, y, z, power] of [[80, 200, 140, 1.1], [-200, 90, -60, 0.5]]) {
  const light = new THREE.DirectionalLight(0xffffff, power);
  light.position.set(x, y, z);
  daylight.push(light);
}
scene.add(...daylight);

const doors = buildDoors(d), cargo = buildCargo(d), structure = buildStructure(d);
const ext = buildExterior(d, doors), dims = buildDims(d);
const storage = buildStorage(d, await loadLayout(), await loadProducts()), rack = buildRack(d);
scene.add(cargo.base, cargo.shell, cargo.rings, structure.shell, structure.fixing, ext.base, ext.shell, doors.group, dims.group, storage.group, storage.overhead, rack.group);

const wrap = buildWrap(ext, doors), lights = buildLights(d, ext, scene, daylight);
scene.add(lights.group);
const wheels = buildWheels(d, ext.wheels);
scene.add(wheels.group);
const liner = cargo.shell.children.find(o => o.isMesh).material; // see-through cargo walls
const outlines = ext.shell.children.filter(o => o.isLine && o.material.color.getHex() === 0xe4e9f0);

// Lights and a clean screen, on top of the plan itself.
let lit = flag('lights', saved.lights);
let clean = params.has('ui') ? params.get('ui') === '0' : !!saved.hidden;

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 10, 8000);
const controls = new OrbitControls(camera, renderer.domElement);
const views = createViews(camera, controls, ext);
let view = 'iso', panels = [], mode;
// What is drawn. These are fixed; the address can override them (render runs do).
const defaults = { shell: true, ghost: false, dims: false, rings: true, fixing: true, tags: false };
const layers = Object.fromEntries(Object.entries(defaults).map(([id, on]) => [id, flag(id, on)]));

// Panel rectangles, so the model and labels stay clear of them.
function measure() {
  panels = clean ? [] : ['hud', 'doorbar'].map(id => $(id).getBoundingClientRect());
}
function setView(name) {
  view = views.has(name) ? name : 'iso';
  measure();
  const [hud, bar] = panels, top = hud && innerWidth < 700 ? hud.bottom : 0, bottom = bar ? bar.top : innerHeight;
  $('viewName').textContent = views.set(view === 'cut' && mode?.working() ? 'site' : view, { left: 0, top, width: innerWidth, height: bottom - top });
}
// Fit the view again, keeping the angle and zoom the user chose.
function refit() {
  setView(view);
  if (!saved.cam) return;
  camera.position.fromArray(saved.cam.position);
  controls.target.fromArray(saved.cam.target);
  controls.update();
}
let steering = false;
controls.addEventListener('start', () => { steering = true; });
controls.addEventListener('end', () => { steering = false; });
controls.addEventListener('change', () => {
  if (steering) save({ cam: { position: camera.position.toArray(), target: controls.target.toArray() } });
});

function apply() {
  const { shell, ghost } = layers;
  ext.shell.visible = cargo.shell.visible = structure.shell.visible = doors.group.visible = shell;
  rack.group.visible = storage.overhead.visible = shell;
  wrap.set(ghost, lit);
  lights.set(lit, shell);
  wheels.set(lit);
  for (const line of outlines) line.visible = ghost;
  // A solid liner under a solid wrap, so the artwork doesn't show through from inside, backwards.
  Object.assign(liner, { transparent: ghost, opacity: ghost ? 0.22 : 1, depthWrite: !ghost, needsUpdate: true });
  rack.ghost(ghost);
  cargo.rings.visible = layers.rings;
  structure.fixing.visible = layers.fixing;
}

function syncLights() {
  press($('lights'), lit);
  save({ lights: lit });
}
function toggleLights() {
  lit = !lit;
  syncLights();
  apply();
  refit();
}
function setClean(on) {
  clean = on;
  document.body.classList.toggle('clean', clean);
  save({ hidden: clean });
  refit();
}

const setDoor = createDoorbar(doors, camera, renderer.domElement);
mode = createMode(storage, doors, setDoor, refit);
$('lights').onclick = toggleLights;
$('hide').onclick = () => setClean(true);
$('show').onclick = () => setClean(false);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return;
  const key = e.key.toLowerCase();
  if (key === 'l') toggleLights();
  if (key === 'h') setClean(!clean);
});
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  lights.resize();
  refit();
});
if (params.has('shot')) document.body.classList.add('shot');
document.body.classList.toggle('clean', clean);

// Put everything back the way it was left; the address overrides.
// ?doors=all or ?doors=rl,rr,slide,cl,cr opens doors without the animation.
const wanted = params.has('doors') ? params.get('doors').split(',') : saved.doors || [];
for (const o of doors.list) setDoor(o.id, wanted.includes('all') || wanted.includes(o.id), true);
const wantedMode = params.get('mode') || saved.mode;
if (params.get('view') === 'rear') for (const id of ['rl', 'rr']) setDoor(id, true, true);
mode.set(wantedMode === 'work', true, !params.has('doors'));
syncLights();
apply();
view = params.get('view') || 'iso';
refit();
document.body.dataset.ready = '1';

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  doors.update(dt);
  mode.update(dt);
  controls.update();
  camera.updateMatrixWorld();
  dims.update(camera, view, layers.dims && !clean, panels);
  storage.update(camera, layers.tags && !clean, panels);
  renderer.render(scene, camera);
});
