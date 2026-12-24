// Artwork for the full vinyl wrap, after the wrap on the Murphy Bros pickup: white front with the brush M and
// wordmark on the cab door, a navy stripe and a wood swath rising toward the rear, and a near-black back half
// with a faint house behind "Re-Discover Your Home". All drawn in code, in van.json inches.
import { canvasTexture } from './util.js';

const SERIF = 'Cormorant Garamond, Cormorant, Garamond, "Hoefler Text", Georgia, serif';
const SANS = '"Source Sans Pro", "Source Sans 3", "Helvetica Neue", Arial, sans-serif';
const PHONE = '(763) 780-3262', SITE = 'mbros.com';
const PX = 10; // canvas pixels per inch
export const WHITE = '#f2f4f7', DARK = '#121214';
const STRIPE = '#27406e', INK = '#191c26', LEAF = '#a8d07c';
// The area each texture covers. wrap.js maps the body onto these.
export const AREA = { x: [-10, 228], y: [-16, 74], z: [-42, 42] };
const W = AREA.x[1] - AREA.x[0], H = AREA.y[1] - AREA.y[0], D = AREA.z[1] - AREA.z[0];
// The band, as x positions: where each edge sits at the floor (y = 0), and how far it runs back per inch of rise.
const BAND = { front: 142, wood: 132, back: 108, lean: 0.62 };

// Small seeded generator, so the grain is the same on every load.
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function texture(w, h, draw) {
  const t = canvasTexture(w * PX, h * PX, g => {
    g.scale(PX, PX);
    draw(g);
  });
  t.anisotropy = 8;
  return t;
}

/* Text set at `size` inches, squeezed to `width` if it would run over; `gap` adds letter spacing. */
function text(g, str, x, y, size, font, color, width, gap = 0) {
  g.fillStyle = color;
  g.font = font.replace('#', `${size * PX}px`);
  g.save();
  g.translate(x, y);
  g.scale(1 / PX, 1 / PX);
  g.letterSpacing = `${gap * PX}px`;
  const fit = Math.min(1, width * PX / g.measureText(str).width);
  g.scale(fit, 1);
  g.fillText(str, 0, 0);
  g.restore();
}

const path = (g, pts) => {
  g.beginPath();
  pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
};
const stroke = (g, pts, width, color) => {
  path(g, pts);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
};
const fill = (g, pts, color) => {
  path(g, pts);
  g.fillStyle = color;
  g.fill();
};
const fade = (g, x0, y0, x1, y1, ...colors) => {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
  return f;
};
const centered = (g, str, cx, y, size, font, color, width, gap) => {
  g.textAlign = 'center';
  text(g, str, cx, y, size, font, color, width, gap);
  g.textAlign = 'left';
};

/* The brush M: a flag swinging in from the left, a long leading stem, then two quick peaks. s = height. */
function monogram(g, cx, cy, s, color) {
  g.save();
  g.translate(cx, cy);
  g.scale(s / 2, s / 2);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath(); // flag
  g.moveTo(-0.82, -0.2);
  g.bezierCurveTo(-0.45, -0.3, -0.12, -0.55, 0.22, -1);
  g.bezierCurveTo(0.06, -0.52, -0.3, -0.14, -0.76, -0.08);
  g.fill();
  g.beginPath(); // leading stem, thick in the middle
  g.moveTo(0.22, -1);
  g.bezierCurveTo(0.14, -0.3, -0.18, 0.42, -0.48, 0.98);
  g.bezierCurveTo(-0.52, 0.62, -0.12, -0.34, 0.22, -1);
  g.fill();
  g.lineWidth = 0.07;
  g.stroke();
  for (const [pts, width] of [[[[-0.03, -0.34], [0, 0.66]], 0.13], [[[0, 0.66], [0.56, -0.5]], 0.09], [[[0.56, -0.5], [0.59, 0.66]], 0.17]]) {
    stroke(g, pts, width, color);
  }
  g.restore();
}

/* "Re-Discover Your Home", with "Your" in light green italic. Lines are lists of [words, isAccent]. */
function tagline(g, cx, y, size, width, parts) {
  const font = accent => `${accent ? 'italic ' : ''}500 ${size * PX}px ${SERIF}`;
  g.save();
  g.translate(cx, y);
  g.scale(1 / PX, 1 / PX);
  const wide = parts.map(([str, a]) => (g.font = font(a), g.measureText(str).width));
  const total = wide.reduce((a, b) => a + b, 0), fit = Math.min(1, width * PX / total);
  g.scale(fit, 1);
  let x = -total / 2;
  parts.forEach(([str, a], i) => {
    g.font = font(a);
    g.fillStyle = a ? LEAF : '#ffffff';
    g.fillText(str, x, 0);
    x += wide[i];
  });
  g.restore();
}

// A faint, photo-like house: siding, gables, shingles, lit windows, porch posts. w wide, standing on y = base.
function house(g, x, base, w, seed) {
  const rnd = seeded(seed), h = w * 0.42, eave = base - h;
  const wall = (x0, width, top, peak) => {
    fill(g, [[x0, base], [x0, top], [x0 + width / 2, peak], [x0 + width, top], [x0 + width, base]], fade(g, 0, peak, 0, base, '#ffffff1c', '#ffffff08'));
    for (let y = top; y < base; y += 1.5) stroke(g, [[x0, y], [x0 + width, y]], 0.18, '#ffffff14');
    const roof = [[x0 - 2, top + 1.2], [x0 + width / 2, peak - 1], [x0 + width + 2, top + 1.2]];
    stroke(g, roof, 2.2, '#0000008c');
    stroke(g, roof, 0.45, '#ffffff3c');
    for (let i = 0; i < 90; i++) {
      const u = rnd(), side = u < 0.5 ? u * 2 : 2 - u * 2, sx = x0 + u * width, sy = top + (peak - top) * side + rnd() * 3;
      stroke(g, [[sx, sy], [sx + 1.4, sy]], 0.3, '#ffffff14');
    }
  };
  const pane = (px, py, pw, ph) => {
    g.fillStyle = fade(g, px, py, px + pw, py + ph, '#ffe9c43a', '#b9c8dc12', '#ffe9c428');
    g.fillRect(px, py, pw, ph);
    g.lineWidth = 0.4;
    g.strokeStyle = '#ffffff4a';
    g.strokeRect(px, py, pw, ph);
    stroke(g, [[px + pw / 2, py], [px + pw / 2, py + ph]], 0.25, '#ffffff38');
    stroke(g, [[px, py + ph * 0.4], [px + pw, py + ph * 0.4]], 0.25, '#ffffff38');
  };
  wall(x, w * 0.58, eave, eave - h * 0.55);
  wall(x + w * 0.52, w * 0.48, eave + h * 0.2, eave - h * 0.2);
  for (const k of [0.07, 0.22, 0.37]) pane(x + w * k, base - h * 0.62, w * 0.11, h * 0.34);
  pane(x + w * 0.22, eave - h * 0.22, w * 0.13, h * 0.16);
  pane(x + w * 0.62, base - h * 0.55, w * 0.28, h * 0.32);
  for (let k = 0.05; k < 0.55; k += 0.11) {
    g.fillStyle = '#ffffff1a';
    g.fillRect(x + w * k, base - h * 0.24, 0.9, h * 0.24);
  }
  stroke(g, [[x, base - h * 0.24], [x + w * 0.55, base - h * 0.24]], 0.6, '#ffffff2e');
}

// The near-black ground with soft light, for the back of the van.
function night(g, w, h) {
  g.fillStyle = fade(g, 0, 0, 0, h, '#222327', DARK, '#0b0b0d');
  g.fillRect(0, 0, w, h);
  const rnd = seeded(97);
  for (let i = 0; i < w * h * 0.6; i++) {
    g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`;
    g.fillRect(rnd() * w, rnd() * h, 0.4, 0.4);
  }
}

// Warm wood inside the polygon, with grain flowing along the direction `angle`.
function wood(g, shape, [cx, cy], angle, long, wide, seed) {
  const rnd = seeded(seed);
  g.save();
  path(g, shape);
  g.clip();
  g.translate(cx, cy);
  g.rotate(angle);
  g.fillStyle = fade(g, 0, -wide / 2, 0, wide / 2, '#2a1209', '#8a3f1c', '#b4622c', '#6d2f14', '#24100a');
  g.fillRect(-long / 2, -wide / 2, long, wide);
  // Every streak bends around the same knot, the way grain does.
  const knot = [long * 0.12, -wide * 0.04];
  for (let n = 0; n < 150; n++) {
    const at = (rnd() - 0.5) * wide, wave = 0.3 + rnd() * 1.2, phase = rnd() * 2 + at / 6, pts = [];
    const from = (rnd() - 0.8) * long, to = from + long * (0.4 + rnd());
    for (let x = Math.max(from, -long / 2); x <= Math.min(to, long / 2); x += 2) {
      const dx = x - knot[0], dy = at - knot[1], push = 3.5 * Math.exp(-dx * dx / 250 - dy * dy / 60) * (dy < 0 ? -1 : 1);
      pts.push([x, at + push + Math.sin(x / 17 + phase) * wave]);
    }
    if (pts.length < 2) continue;
    g.globalAlpha = 0.15 + rnd() * 0.5;
    stroke(g, pts, 0.12 + rnd() * rnd() * 1.4, ['#1d0b04', '#3d1808', '#e39a55', '#c8763a'][n % 4]);
  }
  for (let r = 0.5; r < 3.2; r += 0.55) {
    g.globalAlpha = 0.75 - r * 0.18;
    g.beginPath();
    g.ellipse(...knot, r * 2.8, r, 0, 0, Math.PI * 2);
    g.lineWidth = 0.35;
    g.strokeStyle = '#1d0b04';
    g.stroke();
  }
  g.restore();
  g.globalAlpha = 1;
}

/* One side. s = 1 passenger, -1 driver; the picture is laid out as seen from outside that side. */
const side = s => texture(W, H, g => {
  const u = x => s > 0 ? x - AREA.x[0] : AREA.x[1] - x, v = y => AREA.y[1] - y;
  const edge = (at, y) => u(at - BAND.lean * y), [y0, y1] = AREA.y;
  const slant = (from, to) => [[edge(from, y0), v(y0)], [edge(to, y0), v(y0)], [edge(to, y1), v(y1)], [edge(from, y1), v(y1)]];
  g.fillStyle = WHITE;
  g.fillRect(0, 0, W, H);
  // Back half.
  g.save();
  path(g, [[u(AREA.x[0]), v(y0)], [edge(BAND.back, y0), v(y0)], [edge(BAND.back, y1), v(y1)], [u(AREA.x[0]), v(y1)]]);
  g.clip();
  night(g, W, H);
  house(g, Math.min(u(-4), u(82)), v(-4), 86, 11);
  house(g, Math.min(u(62), u(120)), v(-2), 58, 29);
  g.restore();
  // Wood swath, then the navy stripe ahead of it.
  wood(g, slant(BAND.back, BAND.wood), [edge((BAND.back + BAND.wood) / 2, 29), v(29)],
    s * Math.atan2(1, BAND.lean) + Math.PI, H * 1.35, 24, 5);
  fill(g, slant(BAND.wood, BAND.front), fade(g, edge(BAND.wood, 29), v(29), edge(BAND.front, 29), v(29), '#111d3b', STRIPE));
  fill(g, slant(BAND.front + 1.6, BAND.front + 2.5), '#8ea3c8');
  fill(g, slant(BAND.back - 0.5, BAND.back), '#e8b27a66');
  // Tagline, high on the quarter panel.
  g.shadowColor = '#000c';
  g.shadowBlur = 10;
  const cx = (u(1) + u(75)) / 2;
  tagline(g, cx, v(43), 9.5, 73, [['Re-Discover ', false], ['Your', true], [' Home', false]]);
  centered(g, `${SITE}  •  ${PHONE}`, cx, v(33.5), 3.6, `600 # ${SANS}`, '#d9dbe0', 68, 0.3);
  g.shadowBlur = 0;
  // Cab door.
  const door = u(169);
  monogram(g, door, v(24.3), 13.5, INK);
  centered(g, 'MURPHY', door, v(11.3), 8.2, `500 # ${SERIF}`, '#2b2e38', 36, 0.2);
  centered(g, 'BROS', door, v(5.8), 6.2, `500 # ${SERIF}`, '#2b2e38', 30, 0.4);
  centered(g, 'Design  ·  Build  ·  Remodel', door, v(2.6), 2.4, `600 # ${SANS}`, '#4a4e5a', 36);
});

// Roof and hood: the same three zones carried across, read from the passenger side.
const top = () => texture(W, D, g => {
  const u = x => x - AREA.x[0], at = x => u(x - BAND.lean * 72);
  const block = (x0, x1) => [[x0, 0], [x1, 0], [x1, D], [x0, D]];
  g.fillStyle = WHITE;
  g.fillRect(0, 0, W, D);
  g.save();
  path(g, block(0, at(BAND.back)));
  g.clip();
  night(g, W, D);
  g.restore();
  wood(g, block(at(BAND.back), at(BAND.wood)), [at((BAND.back + BAND.wood) / 2), D / 2], Math.PI / 2, D, 24, 13);
  fill(g, block(at(BAND.wood), at(BAND.front)), STRIPE);
  monogram(g, u(130), D / 2, 24, INK);
  tagline(g, u(20), D / 2, 6, 50, [['Re-Discover ', false], ['Your', true], [' Home', false]]);
});

// Back of the van: brush M and name on the left leaf, the tagline and number on the right, the band along the bottom.
const rear = () => texture(D, H, g => {
  const u = z => z - AREA.z[0], v = y => AREA.y[1] - y;
  night(g, D, H);
  house(g, u(-36), v(-2), 72, 53);
  const slash = (lo, hi) => [[0, v(lo - 9)], [D, v(lo + 9)], [D, v(hi + 9)], [0, v(hi - 9)]];
  wood(g, slash(-4, 9), [D / 2, v(2.5)], -Math.atan2(18, D), D * 1.3, 15, 71);
  fill(g, slash(9, 13), STRIPE);
  const left = u(-16), right = u(16);
  monogram(g, left, v(50), 17, '#ffffff');
  centered(g, 'MURPHY', left, v(34.5), 6.6, `500 # ${SERIF}`, '#ffffff', 25, 0.2);
  centered(g, 'BROS', left, v(28.5), 5.4, `500 # ${SERIF}`, '#ffffff', 22, 0.4);
  centered(g, 'Design  ·  Build  ·  Remodel', left, v(24.5), 1.9, `600 # ${SANS}`, '#c9ccd3', 25);
  tagline(g, right, v(53), 6.4, 26, [['Re-Discover', false]]);
  tagline(g, right, v(45), 6.4, 26, [['Your', true], [' Home', false]]);
  centered(g, PHONE, right, v(26), 3.6, `700 # ${SANS}`, '#ffffff', 26);
  centered(g, SITE, right, v(21.5), 3.2, `600 # ${SANS}`, '#d9dbe0', 26);
});

export const drawWrap = () => [side(1), side(-1), top(), rear()];
