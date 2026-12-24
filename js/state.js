// Remembers the selections between visits (localStorage). The address wins over what was saved, and render
// runs (?shot=1 or ?fresh=1) neither read nor write it.
const KEY = 'van-plan';

export const params = new URLSearchParams(location.search);
const fresh = params.has('shot') || params.has('fresh');

function load() {
  if (fresh) return {};
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export const saved = load();

// Tidy what earlier versions saved. Only the orbit view is left, so an angle from another preset is dropped.
if (saved.view && saved.view !== 'iso') delete saved.cam;
for (const key of ['layout', 'wrap', 'color', 'rims', 'before', 'layers', 'view']) delete saved[key];

export function save(patch) {
  Object.assign(saved, patch);
  if (fresh) return;
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private browsing: nothing to keep */ }
}

/* A yes or no: ?name=0 or 1 first, then what was saved. */
export const flag = (name, was) => params.has(name) ? params.get(name) !== '0' : !!was;
