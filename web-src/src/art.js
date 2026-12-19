// Canvas artwork. Every function draws inside a -1..1 box with y pointing down.
import { TAU, rnd } from './core.js';

const path = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); if (close) g.closePath(); };
const grad = (g, y0, y1, ...stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l; };
const radial = (g, x, y, r, ...stops) => { const l = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l; };
const veins = (g, list) => { g.strokeStyle = 'rgba(70,30,0,.38)'; g.lineWidth = 0.025; g.beginPath(); list.forEach(([a, b, c, d]) => { g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 0.05, c, d); }); g.stroke(); };
const stem = g => { g.strokeStyle = '#a5733a'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0.45); g.quadraticCurveTo(0.03, 0.8, 0.12, 1); g.stroke(); };

/* Leaves are near-white so the per-particle colour decides the hue. */
const maple = g => {
  const half = [[0, -1], [0.14, -0.66], [0.3, -0.74], [0.27, -0.36], [0.56, -0.62], [0.62, -0.46], [0.95, -0.42], [0.8, -0.2], [0.9, -0.06], [0.5, 0.14], [0.56, 0.32], [0.1, 0.36], [0, 0.5]];
  stem(g);
  path(g, [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]);
  g.fillStyle = radial(g, 0, 0.2, 1.2, '#fff6c8', '#ffffff', '#c9a98a'); g.fill();
  veins(g, [[0, 0.5, 0, -0.85], [0, 0.35, 0.75, -0.35], [0, 0.35, -0.75, -0.35], [0, 0.4, 0.45, 0.2], [0, 0.4, -0.45, 0.2]]);
};
const oak = g => {
  stem(g); g.beginPath(); g.moveTo(0, 0.6);
  for (const s of [1, -1]) {
    const ys = s > 0 ? [0.35, 0.05, -0.28, -0.6, -0.95] : [-0.95, -0.6, -0.28, 0.05, 0.35, 0.6];
    const w = y => (0.5 - Math.abs(y + 0.15) * 0.28);
    ys.forEach((y, i) => { const prev = i ? ys[i - 1] : (s > 0 ? 0.6 : -0.95); const m = (prev + y) / 2; g.bezierCurveTo(s * (w(m) + 0.26), prev, s * (w(m) + 0.26), y, s * (y < -0.9 ? 0 : y > 0.55 ? 0 : 0.2), y); });
  }
  g.fillStyle = grad(g, -1, 0.6, '#ffffff', '#fff0c0', '#d0a880'); g.fill();
  veins(g, [[0, 0.6, 0, -0.85], [0, 0.3, 0.38, 0.18], [0, 0.3, -0.38, 0.18], [0, 0, 0.45, -0.14], [0, 0, -0.45, -0.14], [0, -0.3, 0.36, -0.45], [0, -0.3, -0.36, -0.45]]);
};
const ovate = w => g => {
  stem(g); g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(w * 1.2, -0.6, w * 1.25, 0.2, 0, 0.6); g.bezierCurveTo(-w * 1.25, 0.2, -w * 1.2, -0.6, 0, -1);
  g.fillStyle = grad(g, -1, 0.6, '#ffffff', '#ffe9b0', '#c79c78'); g.fill();
  veins(g, [[0, 0.6, 0, -0.9], ...[-0.5, -0.2, 0.1, 0.35].flatMap(y => [[0, y, w * 0.7, y - 0.22], [0, y, -w * 0.7, y - 0.22]])]);
};
export const leaves = [maple, oak, ovate(0.6), ovate(0.42), maple];

export const petals = [0, 1, 2].map(k => g => {
  const s = 0.62 + k * 0.1;
  g.beginPath(); g.moveTo(0, 0.95); g.bezierCurveTo(s * 1.25, 0.35, s * 1.1, -0.85, 0.14, -0.92); g.lineTo(0, -0.68); g.lineTo(-0.14, -0.92); g.bezierCurveTo(-s * 1.1, -0.85, -s * 1.25, 0.35, 0, 0.95);
  g.fillStyle = grad(g, -0.9, 0.95, '#ffffff', '#ffeaf2', '#ff9fc2'); g.fill();
  veins(g, []); g.strokeStyle = 'rgba(230,90,140,.25)'; g.lineWidth = 0.02; g.beginPath();
  for (const a of [-0.35, -0.15, 0, 0.15, 0.35]) { g.moveTo(0, 0.85); g.quadraticCurveTo(a, 0.2, a * 1.4, -0.55); } g.stroke();
});

export const blossom = g => {
  for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); g.translate(0, -0.5); g.scale(0.46, 0.48); petals[1](g); g.restore(); }
  g.fillStyle = '#ffd86b'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.cos(i * 2.4) * 0.13, Math.sin(i * 2.4) * 0.13, 0.04, 0, TAU); g.fill(); }
};

export const heart = g => {
  g.beginPath(); g.moveTo(0, 0.88); g.bezierCurveTo(-1.35, -0.1, -0.85, -1, 0, -0.42); g.bezierCurveTo(0.85, -1, 1.35, -0.1, 0, 0.88);
  g.fillStyle = radial(g, -0.3, -0.35, 1.4, '#ffffff', '#f2d8dc', '#a8848c'); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-0.42, -0.4, 0.16, 0.09, -0.7, 0, TAU); g.fill();
};

/** A dendrite with random side branches and perfect six-fold symmetry. */
export const snowflake = seed => g => {
  let s = seed * 97.13; const r = () => ((s = Math.sin(s * 12.9898 + 4.1) * 43758.5453) - Math.floor(s));
  const branches = Array.from({ length: 5 }, (_, i) => [0.2 + i * 0.16, (0.14 + 0.34 * r()) * (1.05 - i * 0.16)]);
  const plate = 0.12 + r() * 0.16, tip = r() > 0.5;
  g.shadowColor = 'rgba(150,210,255,.9)'; g.shadowBlur = 8; g.strokeStyle = '#fff';
  for (let i = 0; i < 6; i++) {
    g.save(); g.rotate(i * TAU / 6);
    g.lineWidth = 0.06; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.95); g.stroke();
    g.lineWidth = 0.04; g.beginPath();
    for (const [y, l] of branches) for (const k of [-1, 1]) { g.moveTo(0, -y); g.lineTo(k * l * 0.87, -y - l * 0.5); }
    g.stroke();
    if (tip) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -0.93, 0.06, 0, TAU); g.fill(); }
    g.restore();
  }
  path(g, Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6) * plate, Math.sin(i * TAU / 6) * plate]));
  g.lineWidth = 0.035; g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); g.stroke();
};
export const snowflakes = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(snowflake);

export const confetti = [
  g => { g.fillStyle = '#fff'; g.fillRect(-0.45, -0.95, 0.9, 1.9); },
  g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 0.7, 0, TAU); g.fill(); },
  g => { g.fillStyle = '#fff'; path(g, [[0, -0.85], [0.85, 0.7], [-0.85, 0.7]]); g.fill(); },
  g => { g.strokeStyle = '#fff'; g.lineWidth = 0.28; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(Math.sin(i * 0.9) * 0.45, -0.8 + i * 0.08); g.stroke(); },
];

export const star = g => {
  path(g, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.42 : 0.98, a = i * TAU / 10 - TAU / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  g.fillStyle = radial(g, -0.2, -0.2, 1.3, '#ffffff', '#ffe9a0', '#e0a030'); g.fill();
};
export const moon = g => {
  g.beginPath(); g.arc(0, 0, 0.9, 0.95, TAU - 0.95); g.arc(0.42, 0, 0.74, TAU - 1.45, 1.45, true); g.closePath();
  g.fillStyle = radial(g, -0.5, -0.3, 1.4, '#fffbe0', '#ffe08a', '#d99a2b'); g.fill();
};
export const glyph = (ch, size = 1.7, font = '"Segoe UI Symbol","Noto Music","Apple Symbols",sans-serif') => g => {
  g.scale(0.01, 0.01); g.font = `${size * 100}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ch, 0, 8);
};

export const flowers = [5, 6, 8].map(n => g => {
  for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); g.beginPath(); g.ellipse(0, -0.55, 0.9 / Math.sqrt(n), 0.42, 0, 0, TAU); g.fillStyle = grad(g, -1, 0, '#ffffff', '#c8c8c8'); g.fill(); g.restore(); }
  g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(0, 0, 0.24, 0, TAU); g.fill();
});

export const bat = g => {
  g.fillStyle = '#17121f'; g.strokeStyle = '#5b4a78'; g.lineWidth = 0.025;
  const half = [[0, -0.2], [0.1, -0.42], [0.14, -0.22], [0.35, -0.5], [0.62, -0.55], [1, -0.28], [0.86, 0.22], [0.66, 0.02], [0.5, 0.3], [0.32, 0.1], [0.12, 0.42], [0, 0.48]];
  path(g, [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]); g.fill(); g.stroke();
  g.beginPath(); for (const s of [1, -1]) for (const [x, y] of [[0.86, 0.22], [0.5, 0.3]]) { g.moveTo(s * 0.62, -0.55); g.lineTo(s * x, y); } g.stroke();
  g.fillStyle = '#ffcf40'; for (const s of [1, -1]) { g.beginPath(); g.arc(s * 0.05, -0.16, 0.028, 0, TAU); g.fill(); }
};
export const ghost = mouth => g => {
  g.beginPath(); g.moveTo(-0.6, 0.85); g.bezierCurveTo(-0.75, 0.2, -0.72, -0.95, 0, -0.95); g.bezierCurveTo(0.72, -0.95, 0.75, 0.2, 0.6, 0.85);
  g.quadraticCurveTo(0.45, 0.6, 0.3, 0.8); g.quadraticCurveTo(0.15, 1, 0, 0.8); g.quadraticCurveTo(-0.15, 0.6, -0.3, 0.8); g.quadraticCurveTo(-0.45, 1, -0.6, 0.85);
  g.fillStyle = grad(g, -0.95, 1, 'rgba(255,255,255,.97)', 'rgba(215,225,255,.88)', 'rgba(150,170,255,.2)'); g.fill();
  g.fillStyle = '#1a1830'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.23, -0.35, 0.1, 0.16, 0, 0, TAU); g.fill(); }
  g.beginPath(); g.ellipse(0, 0, 0.09 + mouth * 0.05, 0.06 + mouth * 0.14, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,140,170,.4)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.4, -0.12, 0.1, 0.06, 0, 0, TAU); g.fill(); }
};

export const spider = g => {
  g.strokeStyle = '#0c0a10'; g.lineWidth = 0.07;
  for (const s of [-1, 1]) [-0.7, -0.25, 0.25, 0.75].forEach((a, i) => { g.beginPath(); g.moveTo(0, 0.05); g.lineTo(s * 0.5, a * 0.8 - 0.25); g.lineTo(s * (0.85 - Math.abs(i - 1.5) * 0.08), a * 1.1 + 0.2); g.stroke(); });
  g.fillStyle = radial(g, -0.1, -0.35, 0.6, '#6a5a78', '#1b1522', '#08060a'); g.beginPath(); g.ellipse(0, -0.25, 0.34, 0.4, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(0, 0.24, 0.22, 0, TAU); g.fill();
  g.fillStyle = '#ff3b30'; g.shadowColor = '#f00'; g.shadowBlur = 10; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.08, 0.32, 0.05, 0, TAU); g.fill(); }
};
export const mouse = g => {
  g.strokeStyle = '#3a3038'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.5, 0.35); g.bezierCurveTo(-0.9, 0.4, -0.75, -0.1, -1, -0.15); g.stroke();
  g.fillStyle = grad(g, -0.2, 0.5, '#5c505c', '#1c181e'); g.beginPath(); g.ellipse(0, 0.2, 0.6, 0.3, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(0.35, 0); g.quadraticCurveTo(0.8, 0.02, 0.95, 0.32); g.quadraticCurveTo(0.7, 0.5, 0.35, 0.45); g.fill();
  g.fillStyle = '#8a6f7c'; g.beginPath(); g.arc(0.42, -0.04, 0.15, 0, TAU); g.fill();
  g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(0.7, 0.16, 0.04, 0, TAU); g.fill();
};

/* Equirectangular skins for real 3D balls: drawn in pixels on a 2:1 canvas. */
export const ballSkin = kind => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'); const fill = s => { g.fillStyle = s; g.fillRect(0, 0, 512, 256); };
  const line = (w, s, f) => { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); for (let x = -4; x <= 516; x += 4) g.lineTo(x, f(x / 512 * TAU)); g.stroke(); };
  const v = (x, w, s) => { g.fillStyle = s; g.fillRect(x - w / 2, 0, w, 256); };
  const dots = (list, r, s) => { g.fillStyle = s; list.forEach(([lon, lat]) => { const y = 128 - lat / Math.PI * 256, k = 1 / Math.max(0.15, Math.cos(lat)); for (const o of [-512, 0, 512]) { g.beginPath(); g.ellipse(lon / TAU * 512 + o, y, r * k, r, 0, 0, TAU); g.fill(); } }); };
  const K = {
    football: () => { // classic 32-panel ball: nearest-centre cells over the icosahedron's vertices and faces
      const ph = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
      const nrm = p => { const l = Math.hypot(...p); return p.map(q => q / l); }, P = V.map(nrm), F = [];
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) { const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d(P[i], P[j]) > 0.4 && d(P[j], P[k]) > 0.4 && d(P[i], P[k]) > 0.4) F.push(nrm([0, 1, 2].map(n => P[i][n] + P[j][n] + P[k][n]))); }
      const im = g.createImageData(512, 256);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
        const la = Math.PI / 2 - y / 256 * Math.PI, lo = x / 512 * TAU, q = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
        let a = -9, b = -9, black = false;
        for (const [set, bias, isP] of [[P, -0.018, true], [F, 0, false]]) for (const p of set) { const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + bias; if (d > a) { b = a; a = d; black = isP; } else if (d > b) b = d; }
        const s = a - b < 0.012 ? 60 : black ? 24 : 245, i = (y * 512 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = s; im.data[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    },
    basketball: () => { fill('#d9691e'); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(90,30,0,${rnd(0.25)})`; g.fillRect(rnd(512), rnd(256), 1.5, 1.5); } const b = '#221408'; line(5, b, () => 128); v(128, 5, b); v(384, 5, b); for (const x of [0, 256]) for (const s of [-1, 1]) { g.strokeStyle = b; g.lineWidth = 5; for (const o of [0, 512]) { g.beginPath(); g.moveTo(x + o + s * 20, 0); g.bezierCurveTo(x + o + s * 80, 80, x + o + s * 80, 176, x + o + s * 20, 256); g.stroke(); } } },
    tennis: () => { fill('#cfe63a'); for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,200' : '90,120,0'},${rnd(0.3)})`; g.fillRect(rnd(512), rnd(256), 1, 3); } line(9, '#f7f7ee', a => 128 + Math.sin(a * 2) * 62); },
    volleyball: () => { ['#f6f2e6', '#2459b0', '#f7c52c'].forEach((col, i) => { g.fillStyle = col; for (let k = 0; k < 6; k++) if (k % 3 === i) { g.beginPath(); g.moveTo(k * 86, 0); g.bezierCurveTo(k * 86 + 60, 80, k * 86 - 30, 170, k * 86 + 20, 256); g.lineTo(k * 86 + 108, 256); g.bezierCurveTo(k * 86 + 56, 170, k * 86 + 146, 80, k * 86 + 87, 0); g.fill(); } }); for (let k = 0; k < 12; k++) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(k * 43, 0); g.bezierCurveTo(k * 43 + 60, 80, k * 43 - 30, 170, k * 43 + 20, 256); g.stroke(); } },
    waterball: () => ['#ff4d4d', '#ffffff', '#ffd23f', '#ffffff', '#3fa7ff', '#ffffff'].forEach((s, i) => { g.fillStyle = s; g.fillRect(i * 85.4, 0, 86, 256); }),
    baseball: () => { fill('#f7f3ea'); for (const s of [-7, 7]) line(2, '#c8202a', a => 128 + Math.sin(a * 2) * 62 + s); for (let x = 0; x < 512; x += 9) { const y = 128 + Math.sin(x / 512 * TAU * 2) * 62; g.strokeStyle = '#c8202a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 5, y); g.lineTo(x, y + 9); g.stroke(); } },
    bowling: () => { fill(`hsl(${rnd(360)},70%,28%)`); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${rnd(0.12)})`; g.lineWidth = rnd(1, 8); g.beginPath(); g.moveTo(rnd(512), rnd(256)); g.bezierCurveTo(rnd(512), rnd(256), rnd(512), rnd(256), rnd(512), rnd(256)); g.stroke(); } dots([[1, 0.5], [1.35, 0.5], [1.18, 0.15]], 9, '#050505'); },
    golf: () => { fill('#fafafa'); const l = []; for (let i = 0; i < 340; i++) l.push([(i * 2.399963) % TAU, Math.asin(1 - 2 * (i + 0.5) / 340)]); dots(l, 5, '#c9cdd4'); dots(l.map(([a, b]) => [a + 0.012, b - 0.012]), 4, '#e6e9ee'); },
    table_tennis: () => fill(rnd() > 0.5 ? '#ff9a1f' : '#f8f8f4'),
    billiard: () => { const n = 1 + Math.floor(rnd(15)), col = ['#f4c20d', '#1a4fc4', '#d8232a', '#5b2a86', '#f07818', '#14803c', '#7a1f1f', '#111111'][(n - 1) % 8]; fill(n > 8 ? '#f7f3e6' : col); if (n > 8) { g.fillStyle = col; g.fillRect(0, 72, 512, 112); } for (const x of [128, 384]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 128, 30, 0, TAU); g.fill(); g.fillStyle = '#111'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, 130); } },
    rugby: () => { fill('#8a4320'); v(60, 18, '#f4f0e6'); v(452, 18, '#f4f0e6'); },
  };
  (K[kind] || K.football)();
  return c;
};

/** Equirectangular planet surfaces. */
export const planetSkin = ([a, b, c], bands, spot) => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < (bands ? 60 : 260); i++) {
    g.fillStyle = rnd() > 0.5 ? b : c; g.globalAlpha = rnd(0.08, 0.35); const x = rnd(256), y = rnd(128);
    for (const o of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + o, y, bands ? rnd(60, 200) : rnd(3, 26), bands ? rnd(1, 6) : rnd(2, 12), 0, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1; if (spot) { g.fillStyle = c; g.beginPath(); g.ellipse(150, 82, 18, 9, 0, 0, TAU); g.fill(); }
  return cv;
};

/** Egg skins: random bands of dots, zigzags and stripes. */
export const eggSkin = () => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const cols = ['#ff7eb6', '#ffd23f', '#6fd3ff', '#8de06a', '#b58cff', '#ff9a56', '#ffffff'].sort(() => rnd() - 0.5);
  g.fillStyle = cols[0]; g.fillRect(0, 0, 256, 256);
  for (let i = 0, y = 34; y < 225; i++) {
    const h = rnd(22, 44), col = cols[1 + i % 5]; g.fillStyle = g.strokeStyle = col; g.lineWidth = 8;
    const kind = Math.floor(rnd(4));
    if (kind === 0) g.fillRect(0, y, 256, h * 0.6);
    else if (kind === 1) for (let x = 0; x < 256; x += 32) { g.beginPath(); g.arc(x + 16, y + h / 2, 8, 0, TAU); g.fill(); }
    else { g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, y + h / 2 + (kind === 2 ? Math.abs((x % 32) - 16) - 8 : Math.sin(x / 256 * TAU * 6) * 8)); g.stroke(); }
    y += h;
  }
  return c;
};
