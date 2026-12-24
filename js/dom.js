// Small page helpers: pressed buttons, and the floating text labels over the model.

export function press(b, on) {
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on);
}

export function makeLabel(text, className = 'lbl') {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  document.getElementById('labels').appendChild(el);
  return el;
}

const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/* Puts a label at the projected point, `above` label heights over it, nudged off the rectangles in `taken`
   (labels and panels). Hides it if there is no room. */
export function placeLabel(el, point, taken, above = 0) {
  const w = el.offsetWidth, h = el.offsetHeight;
  const x = Math.min(Math.max((point.x + 1) / 2 * innerWidth, w / 2 + 2), innerWidth - w / 2 - 2);
  const y = (1 - point.y) / 2 * innerHeight - above * h;
  const rect = [0, -1, 1, -2, 2, -3, 3].map(k => y + k * (h + 2))
    .map(cy => ({ cy, left: x - w / 2, right: x + w / 2, top: cy - h / 2, bottom: cy + h / 2 }))
    .find(r => r.top >= 0 && r.bottom <= innerHeight && !taken.some(o => hits(r, o)));
  el.style.visibility = rect ? '' : 'hidden';
  if (!rect) return;
  taken.push(rect);
  el.style.left = `${x}px`;
  el.style.top = `${rect.cy}px`;
}
