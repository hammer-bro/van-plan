// The Drive / Work switch: opens the doors, moves the gear, remembers the choice.
import { save } from './state.js';
import { press } from './dom.js';
import { toward } from './motion.js';

const SECONDS = 3.5;
const DOORS = ['slide', 'rl', 'rr'];

export function createMode(storage, doors, setDoor, refit) {
  const buttons = [...document.querySelectorAll('[data-mode]')];
  let want = false, t = 0, closing = false;

  /* instant: no animation. openDoors: false leaves the doors as the address asked. */
  function set(work, instant = false, openDoors = true) {
    want = work;
    save({ mode: want ? 'work' : 'drive' });
    for (const b of buttons) press(b, (b.dataset.mode === 'work') === want);
    closing = !want && !instant;
    if (want && openDoors) for (const id of DOORS) setDoor(id, true, instant);
    if (instant) storage.work(t = want ? 1 : 0);
  }
  function update(dt) {
    const target = want ? 1 : 0;
    // Nothing swings out until the side door is out of the way, and it shuts only after everything is back.
    if (t !== target && !(want && doors.byId.slide.t < 0.9)) storage.work(t = toward(t, target, dt / SECONDS));
    if (closing && t === 0) {
      closing = false;
      for (const id of DOORS) setDoor(id, false);
    }
  }
  for (const b of buttons) b.onclick = () => { set(b.dataset.mode === 'work'); refit(); };
  return { set, update, working: () => want };
}
