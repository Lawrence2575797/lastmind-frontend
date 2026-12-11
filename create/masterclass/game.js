'use strict';
/* A Masterclass in Maths — episode 1 (apples).
   Everything is drawn on a canvas in a 1600x900 world as pencil strokes.
   Spoken lines live in lines.json; voice/<key>.mp3 holds each recording. */

const W = 1600, H = 900;
const cv = document.getElementById('cv'), g0 = cv.getContext('2d');
let g = g0;               // current drawing context (swapped for page-flip snapshots)
let K = 1, cssScale = 1;  // world -> device pixels, world -> css pixels

/* ---------- clock, tweens, run control ---------- */
let clock = 0, paused = true, RUN = 0;
const SPEED = Math.min(8, Math.max(0.25, Number(new URLSearchParams(location.search).get('speed')) || 1)); // testing only
let active = [];
const ease = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const lin = p => p;
function tween(dur, fn, e = ease) {
  const run = RUN;
  return new Promise(res => active.push({ t0: clock, dur: Math.max(1, dur), fn, e, res, run }));
}
const wait = ms => tween(ms, () => {});
const all = (...p) => Promise.all(p);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- random ---------- */
const rnd = (a, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };

/* ---------- paper and pencil textures ---------- */
const COLORS = { g: [52, 51, 58], r: [196, 52, 42], gr: [72, 138, 58], b: [47, 95, 168], br: [122, 76, 42], p: [226, 120, 140], y: [214, 164, 40] };
const PAT = {};
let paper = null;
function makeTextures() {
  for (const k in COLORS) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'), id = x.createImageData(96, 96), [R, G, B] = COLORS[k];
    for (let i = 0; i < 96 * 96; i++) {
      const px = i % 96, py = (i / 96) | 0;
      const streak = 0.5 + 0.5 * Math.sin((px * 0.9 + py * 0.35) * 1.3 + rnd(py) * 3);
      const a = 0.5 + 0.5 * Math.random() * (0.55 + 0.45 * streak);
      id.data[i * 4] = R; id.data[i * 4 + 1] = G; id.data[i * 4 + 2] = B; id.data[i * 4 + 3] = Math.min(255, a * 255);
    }
    x.putImageData(id, 0, 0);
    PAT[k] = g0.createPattern(c, 'repeat');
  }
}
function makePaper() {
  paper = document.createElement('canvas'); paper.width = cv.width; paper.height = cv.height;
  const x = paper.getContext('2d');
  x.fillStyle = '#f7f3e9'; x.fillRect(0, 0, paper.width, paper.height);
  const t = document.createElement('canvas'); t.width = t.height = 200;
  const tx = t.getContext('2d'), id = tx.createImageData(200, 200);
  for (let i = 0; i < 200 * 200; i++) {
    const v = Math.random();
    id.data[i * 4] = 120; id.data[i * 4 + 1] = 105; id.data[i * 4 + 2] = 80; id.data[i * 4 + 3] = v > 0.985 ? 40 : v * 9;
  }
  tx.putImageData(id, 0, 0);
  x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, paper.width, paper.height);
  // a few paper fibres
  x.strokeStyle = 'rgba(140,120,90,.06)'; x.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const px = Math.random() * paper.width, py = Math.random() * paper.height, a = Math.random() * 6;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * 12, py + Math.sin(a) * 12, px + Math.cos(a + .4) * 26, py + Math.sin(a + .4) * 26); x.stroke();
  }
  const v = x.createRadialGradient(paper.width / 2, paper.height / 2, paper.height * .35, paper.width / 2, paper.height / 2, paper.width * .72);
  v.addColorStop(0, 'rgba(120,100,60,0)'); v.addColorStop(1, 'rgba(120,100,60,.16)');
  x.fillStyle = v; x.fillRect(0, 0, paper.width, paper.height);
}
function resize() {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  cssScale = r.width / W; K = cssScale * dpr;
  makePaper();
  const m = new DOMMatrix([1.25 / K, 0, 0, 1.25 / K, 0, 0]);
  for (const k in PAT) PAT[k].setTransform(m);
}

/* ---------- shape helpers (all return arrays of [x,y]) ---------- */
function linePts(a, b, n = 6, bow = 0, seed = 0) {
  const pts = [], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const bw = bow || (rnd(seed, L) - 0.5) * Math.min(6, L * 0.03);
  for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI) * bw; pts.push([a[0] + dx * t + nx * s, a[1] + dy * t + ny * s]); }
  return pts;
}
function ellipsePts(cx, cy, rx, ry, seed = 0, n = 26, over = 0.28) {
  const pts = [], a0 = rnd(seed, 1) * 6.28, tot = Math.PI * 2 + over;
  for (let i = 0; i <= n; i++) {
    const a = a0 + tot * i / n, wob = 1 + 0.035 * Math.sin(a * 2 + seed) + (i / n) * 0.04;
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  return pts;
}
function curvePts(a, c, b, n = 10) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  return pts;
}
function scribble(cx, cy, r, ang, step, seed, shrink = 0.9) {
  const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, pts = [];
  let k = 0;
  for (let d = -r * 0.92; d <= r * 0.92; d += step, k++) {
    const half = Math.sqrt(Math.max(0, r * r - d * d)) * shrink * (0.86 + 0.14 * rnd(seed, k));
    const px = cx + nx * d, py = cy + ny * d;
    const e1 = [px - ux * half, py - uy * half], e2 = [px + ux * half, py + uy * half];
    if (k % 2) pts.push(e2, e1); else pts.push(e1, e2);
  }
  return pts;
}

/* Apple, in local coordinates, radius R. */
function appleStrokes(R, seed) {
  const S = [], pts = [], N = 36, a0 = 0.28, tot = Math.PI * 2 + 0.32;
  for (let i = 0; i <= N; i++) {
    const a = a0 + tot * i / N;
    const rr = R * (1 + 0.03 * Math.sin(3 * a + seed));
    let x = Math.sin(a) * rr * 1.07, y = -Math.cos(a) * rr * 0.95;
    let aw = ((a + Math.PI) % (Math.PI * 2)) - Math.PI; y += R * 0.24 * Math.exp(-(aw * aw) / 0.1);
    let ab = ((a) % (Math.PI * 2)) - Math.PI; y -= R * 0.07 * Math.exp(-(ab * ab) / 0.06);
    pts.push([x, y]);
  }
  S.push({ pts, col: 'g', w: 3.4 });
  S.push({ pts: curvePts([0, -R * 0.68], [-2, -R * 0.98], [R * 0.16, -R * 1.22], 5), col: 'g', w: 3.6 });
  const l0 = [R * 0.06, -R * 1.0], l1 = [R * 0.7, -R * 1.18];
  const leaf = [...curvePts(l0, [R * 0.34, -R * 1.42], l1, 7), ...curvePts(l1, [R * 0.4, -R * 0.86], l0, 7).slice(1)];
  S.push({ pts: leaf, col: 'gr', w: 2.6, fill: 0.45 });
  S.push({ pts: scribble(R * 0.02, R * 0.06, R * 0.9, -0.62, R * 0.12, seed), col: 'r', w: 2.8, alpha: 0.92 });
  S.push({ pts: curvePts([-R * 0.62, -R * 0.2], [-R * 0.6, -R * 0.55], [-R * 0.3, -R * 0.66], 4), col: 'g', w: 1.8, alpha: 0.5 });
  return S;
}

/* ---------- stroke renderer ---------- */
let boil = 0;
function jit(seed, si, i) {
  const a = 0.9;
  return [(rnd(seed + boil * 7.1, si, i) - 0.5) * a * 2, (rnd(seed - boil * 3.3, si + 9, i) - 0.5) * a * 2];
}
function strokeLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
/* Draws `budget` units of length of a stroke (Infinity = all). Returns [used, tip|null]. */
function drawStroke(s, budget, seed, si, tf) {
  const pts = s.pts; if (pts.length < 2) return [0, null];
  const P = tf ? pts.map(tf) : pts;
  let used = 0, tip = null, done = true;
  g.beginPath();
  for (let i = 0; i < P.length; i++) {
    const j = jit(seed, si, i), p = [P[i][0] + j[0], P[i][1] + j[1]];
    if (i === 0) { g.moveTo(p[0], p[1]); continue; }
    const q = P[i - 1], seg = Math.hypot(P[i][0] - q[0], P[i][1] - q[1]);
    if (used + seg >= budget) {
      const t = (budget - used) / (seg || 1), jq = jit(seed, si, i - 1);
      tip = [lerp(q[0] + jq[0], p[0], t), lerp(q[1] + jq[1], p[1], t)];
      g.lineTo(tip[0], tip[1]); used = budget; done = false; break;
    }
    g.lineTo(p[0], p[1]); used += seg;
  }
  const w = Math.max((s.w || 3) * 1.12, 1.3 / cssScale);
  const a0 = g.globalAlpha;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = PAT[s.col || 'g'];
  g.globalAlpha = a0 * (s.alpha ?? 1) * 0.95; g.lineWidth = w; g.stroke();
  g.globalAlpha = a0 * (s.alpha ?? 1) * 0.4; g.lineWidth = w * 0.45;
  g.save(); g.translate(0.8, -0.6); g.stroke(); g.restore();
  if (s.fill && done) { g.globalAlpha = a0 * (s.fill === true ? 1 : s.fill); g.fillStyle = PAT[s.col || 'g']; g.fill(); }
  g.globalAlpha = a0;
  return [used, tip];
}
function drawStrokeList(list, p, seed, tf) {
  let total = 0; const lens = list.map(s => { const L = strokeLen(s.pts) * (tf ? tf.k : 1); total += L; return L; });
  let budget = p >= 1 ? Infinity : total * p, tip = null;
  for (let i = 0; i < list.length; i++) {
    if (budget <= 0) break;
    const b = tf ? budget / tf.k : budget;
    const [u, t] = drawStroke(list[i], b, seed, i, tf);
    if (t) tip = t;
    budget -= tf ? u * tf.k : u;
    if (p < 1 && budget <= 0 && !tip) tip = null;
  }
  return p < 1 ? tip : null;
}

/* ---------- things on the page ---------- */
let things = [], chars = [], crumbs = [];
let pencil = { x: W + 300, y: H + 200, tx: W + 300, ty: H + 200 }, eraser = null, flip = null;
let seedN = 1;
function addStrokes(strokes, x = 0, y = 0, s = 1) { const t = { kind: 'strokes', strokes, x, y, s, p: 0, seed: seedN++ * 3.7, alpha: 1 }; things.push(t); return t; }
function addApple(x, y, R = 40) { const t = addStrokes(appleStrokes(R, seedN), x, y, 1); t.R = R; return t; }
function addText(str, x, y, size, o = {}) { const t = Object.assign({ kind: 'text', str, x, y, size, p: 0, col: 'g', align: 'center', weight: 600, seed: seedN++ }, o); things.push(t); return t; }
const draw = (t, dur, e = lin) => tween(dur, p => { t.p = p; }, e);

function thingBox(t) {
  if (t.kind === 'text') {
    g0.font = `${t.weight} ${t.size}px Caveat`; const w = g0.measureText(t.str).width;
    const x0 = t.align === 'center' ? t.x - w / 2 : t.x; return [x0 - 10, t.y - t.size * 0.8, x0 + w + 10, t.y + t.size * 0.25];
  }
  let a = [1e9, 1e9, -1e9, -1e9];
  for (const s of t.strokes) for (const p of s.pts) { const x = t.x + p[0] * t.s, y = t.y + p[1] * t.s; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; }
  return [a[0] - 6, a[1] - 6, a[2] + 6, a[3] + 6];
}
function renderThing(t) {
  if (t.kind === 'text') {
    g.font = `${t.weight} ${t.size}px Caveat`;
    const w = g.measureText(t.str).width, x0 = t.align === 'center' ? t.x - w / 2 : t.x;
    g.save();
    if (t.p < 1) { g.beginPath(); g.rect(x0 - 20, t.y - t.size * 1.2, w * t.p + 20, t.size * 1.8); g.clip(); }
    g.fillStyle = PAT[t.col]; g.textBaseline = 'alphabetic';
    const a0 = g.globalAlpha; g.fillText(t.str, x0, t.y); g.globalAlpha = a0 * 0.35; g.fillText(t.str, x0 + 0.8, t.y - 0.5); g.globalAlpha = a0;
    g.restore();
    return t.p < 1 && t.p > 0 ? [x0 + w * t.p, t.y - t.size * 0.3 + Math.sin(clock * 0.05) * t.size * 0.17] : null;
  }
  const tf = Object.assign(p => [t.x + p[0] * t.s, t.y + p[1] * t.s], { k: t.s });
  if (t.p <= 0) return null;
  return drawStrokeList(t.strokes, t.p, t.seed, tf);
}
function renderThings() {
  let tip = null;
  for (const t of things) {
    if (t.hidden) continue;
    const a0 = g.globalAlpha;
    if (t.ghost) { g.globalAlpha = t.kind === 'text' ? 0.03 : 0.07; renderThing(Object.assign({}, t, { p: 1 })); g.globalAlpha = a0; continue; }
    if (t.eraseX != null) {
      const b = thingBox(t);
      g.save(); g.beginPath(); g.rect(t.eraseX, b[1] - 40, b[2] - t.eraseX + 40, b[3] - b[1] + 80); g.clip(); renderThing(t); g.restore();
      g.save(); g.beginPath(); g.rect(b[0] - 40, b[1] - 40, t.eraseX - b[0] + 40, b[3] - b[1] + 80); g.clip(); g.globalAlpha = 0.07; renderThing(Object.assign({}, t, { p: 1 })); g.restore();
      g.globalAlpha = a0; continue;
    }
    g.globalAlpha = a0 * t.alpha;
    const tp = renderThing(t); if (tp) tip = tp;
    g.globalAlpha = a0;
  }
  return tip;
}

/* ---------- eraser ---------- */
async function erase(list, dur = 1200) {
  let b = [1e9, 1e9, -1e9, -1e9];
  for (const t of list) { const q = thingBox(t); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
  eraser = { x: b[0] - 40, y: b[1], on: true };
  await tween(450, p => { eraser.x = lerp(W + 120, b[0] - 30, p); eraser.y = lerp(H - 60, b[1] + (b[3] - b[1]) / 2, p); });
  await tween(dur, p => {
    const ex = lerp(b[0] - 30, b[2] + 30, p);
    eraser.x = ex; eraser.y = b[1] + (b[3] - b[1]) * (0.5 + 0.48 * Math.sin(p * dur * 0.028));
    for (const t of list) t.eraseX = ex - 20;
    if (Math.random() < 0.55) crumbs.push({ x: ex + (Math.random() - .5) * 30, y: eraser.y + 14, vx: (Math.random() - .5) * 0.25, vy: -Math.random() * 0.25, life: 1, r: 1.5 + Math.random() * 2.5 });
  }, lin);
  for (const t of list) { t.ghost = true; t.eraseX = null; }
  await tween(400, p => { eraser.x = lerp(b[2] + 30, W + 140, p); eraser.y = lerp(b[1], H - 40, p); });
  eraser = null;
}
function drawEraser(x, y) {
  g.save(); g.translate(x, y); g.rotate(-0.38);
  g.fillStyle = 'rgba(40,30,10,.13)'; roundRect(-38 + 8, -20 + 10, 96, 40, 9); g.fill();
  g.fillStyle = '#ec9aa6'; roundRect(-38, -20, 58, 40, 8); g.fill();
  g.fillStyle = '#f6b9c2'; roundRect(-36, -18, 54, 12, 5); g.fill();
  g.fillStyle = '#3d6fb0'; g.fillRect(14, -21, 46, 42);
  g.fillStyle = '#5a8ccc'; g.fillRect(14, -21, 46, 10);
  g.strokeStyle = '#2d2c30'; g.lineWidth = 2.2; roundRect(-38, -20, 98, 40, 8); g.stroke();
  g.beginPath(); g.moveTo(14, -20); g.lineTo(14, 20); g.stroke();
  g.restore();
}
function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- pencil ---------- */
function drawPencil(x, y, lift) {
  g.save(); g.translate(x, y); g.rotate(-1.0);
  const L = 300, hw = 14;
  g.save(); g.translate(10 + lift * 18, 16 + lift * 22); g.fillStyle = 'rgba(40,30,10,.12)';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(40, -hw); g.lineTo(L, -hw); g.lineTo(L, hw); g.lineTo(40, hw); g.closePath(); g.fill(); g.restore();
  g.translate(0, -lift * 10);
  g.fillStyle = '#e8c79a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, -hw); g.lineTo(40, hw); g.closePath(); g.fill();
  g.fillStyle = '#3b3a40'; g.beginPath(); g.moveTo(0, 0); g.lineTo(12, -4.2); g.lineTo(12, 4.2); g.closePath(); g.fill();
  g.fillStyle = '#e9b52f'; g.beginPath(); g.moveTo(40, -hw); g.quadraticCurveTo(38, 0, 40, hw); g.lineTo(L - 40, hw); g.lineTo(L - 40, -hw); g.closePath(); g.fill();
  g.fillStyle = '#f5cd55'; g.fillRect(41, -hw, L - 81, hw * 0.6);
  g.strokeStyle = 'rgba(120,80,10,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(41, hw * 0.25); g.lineTo(L - 40, hw * 0.25); g.stroke();
  g.fillStyle = '#b9b6ad'; g.fillRect(L - 40, -hw - 1, 24, hw * 2 + 2);
  g.strokeStyle = '#8d8a80'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(L - 34 + i * 7, -hw); g.lineTo(L - 34 + i * 7, hw); g.stroke(); }
  g.fillStyle = '#ec9aa6'; roundRect(L - 16, -hw + 1, 22, hw * 2 - 2, 6); g.fill();
  g.strokeStyle = '#2d2c30'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(40, -hw); g.lineTo(L + 6, -hw); g.moveTo(0, 0); g.lineTo(40, hw); g.lineTo(L + 6, hw); g.stroke();
  g.restore();
}

/* ---------- characters ---------- */
const POSES = {
  idle: (c, T) => ({ b: [-0.22 + Math.sin(T * .0017) * .04, -0.08], f: [0.22 + Math.sin(T * .0019 + 1) * .04, 0.12] }),
  talk: (c, T) => ({ b: [-0.22, -0.1], f: [0.78 + 0.2 * Math.sin(T * 0.0047), 1.0 + 0.3 * Math.sin(T * 0.0071)] }),
  wave: (c, T) => ({ b: [-0.2, -0.1], f: [2.7, 0.15 + 0.5 * Math.sin(T * 0.013)] }),
  present: () => ({ b: [-1.05, -0.35], f: [1.05, 0.35] }),
  hold: () => ({ b: [1.1, 0.8], f: [1.25, 0.62] }),
  yay: (c, T) => ({ b: [-2.55, -0.25 + 0.15 * Math.sin(T * .01)], f: [2.55, 0.25 + 0.15 * Math.sin(T * .01 + 1)] }),
  think: () => ({ b: [-0.2, -0.1], f: [0.5, 2.45] }),
  point: (c) => {
    const sh = c.shoulder || [c.x, c.ground - 260];
    const dx = (c.target[0] - sh[0]) * c.face, dy = c.target[1] - sh[1];
    return { b: [-0.22, -0.08], f: [Math.atan2(dx, dy), 0.06] };
  },
};
function makeChar(kind, x, o = {}) {
  const c = Object.assign({ kind, x, ground: 868, face: 1, s: 1.25, p: 1, walk: 0, walkAmt: 0, lean: 0, look: null, expr: 'smile', talk: 0, talkT: 0,
    pose: 'idle', target: null, arm: { b: [-0.22, -0.08], f: [0.22, 0.12] }, hand: {}, blinkT: 0, nextBlink: 1500 + Math.random() * 2000, seed: seedN++ * 1.37 }, o);
  chars.push(c); return c;
}
function charStrokes(c) {
  const S = [], f = c.face, s = c.s, T = clock;
  const bob = Math.sin(T * 0.0021 + c.seed) * 2 - Math.abs(Math.sin(c.walk)) * 6 * c.walkAmt;
  const hip = [c.x, c.ground - 140 * s + bob * 0.4 + Math.abs(Math.sin(c.walk)) * 0 ];
  const neck = [c.x + f * c.lean * s, hip[1] - 118 * s + bob * 0.6];
  const R = 50 * s * 1.2;
  const hc = [neck[0] + f * 2 * s, neck[1] - R - 7 * s];
  c.headC = hc;
  S.push({ pts: ellipsePts(hc[0], hc[1], R, R * 1.02, c.seed, 30), w: 3.4 });
  faceStrokes(c, S, hc, R);
  S.push({ pts: linePts(neck, hip, 5, 0, c.seed), w: 3.4 });
  if (c.kind === 'archie') { // bow tie
    const n = [neck[0], neck[1] + 4 * s];
    S.push({ pts: [n, [n[0] - 15 * s, n[1] - 9 * s], [n[0] - 15 * s, n[1] + 9 * s], n], col: 'r', w: 2.4, fill: 0.85 });
    S.push({ pts: [n, [n[0] + 15 * s, n[1] - 9 * s], [n[0] + 15 * s, n[1] + 9 * s], n], col: 'r', w: 2.4, fill: 0.85 });
  }
  const sh = [neck[0], neck[1] + 16 * s]; c.shoulder = sh;
  for (const side of ['b', 'f']) {
    const [a, e] = c.arm[side];
    const el = [sh[0] + Math.sin(a) * f * 58 * s, sh[1] + Math.cos(a) * 58 * s];
    const hd = [el[0] + Math.sin(a + e) * f * 54 * s, el[1] + Math.cos(a + e) * 54 * s];
    S.push({ pts: [...linePts(sh, el, 3, 0.01), ...linePts(el, hd, 3, 0.01).slice(1)], w: 3.2 });
    c.hand[side] = hd;
  }
  for (const k of [0, 1]) {
    const ph = c.walk + (k ? Math.PI : 0);
    const sw = Math.sin(ph) * 0.5 * c.walkAmt + (k ? -0.13 : 0.13) * (1 - c.walkAmt * 0.7);
    const bend = (Math.max(0, Math.sin(ph + 1.5)) * 0.75) * c.walkAmt + 0.03;
    const kn = [hip[0] + Math.sin(sw) * f * 70 * s, hip[1] + Math.cos(sw) * 70 * s];
    const ft = [kn[0] + Math.sin(sw - bend) * f * 70 * s, kn[1] + Math.cos(sw - bend) * 70 * s];
    S.push({ pts: [...linePts(hip, kn, 3, 0.01), ...linePts(kn, ft, 3, 0.01).slice(1), [ft[0] + f * 15 * s, ft[1] + 1]], w: 3.3 });
  }
  return S;
}
function faceStrokes(c, S, hc, R) {
  const f = c.face, s = c.s * 1.2, fx = f * 8 * s;
  let lx = 0, ly = 0.25;
  if (c.look) { const dx = c.look[0] - hc[0], dy = c.look[1] - hc[1], d = Math.hypot(dx, dy) || 1; lx = dx / d; ly = dy / d; }
  const ey = hc[1] - 6 * s, exs = [hc[0] + fx - 17 * s, hc[0] + fx + 17 * s];
  const blink = c.blinkT > 0;
  const br = { smile: 0, happy: -4, surprised: -9, think: 1 }[c.expr] || 0;
  exs.forEach((x, i) => {
    if (blink) S.push({ pts: linePts([x - 8 * s, ey + 1], [x + 8 * s, ey + 1], 2, 1), w: 2.6 });
    else {
      S.push({ pts: ellipsePts(x, ey, 8 * s, 10.5 * s, c.seed + i, 16, 0.2), w: 2.3 });
      S.push({ pts: ellipsePts(x + lx * 3 * s, ey + ly * 4 * s, 4.2 * s, 4.8 * s, i, 8, 0.1), w: 2, fill: true });
    }
    const tilt = c.expr === 'think' ? (i ? -4 : 3) : 0;
    S.push({ pts: linePts([x - 9 * s, ey - 19 * s + br + tilt], [x + 9 * s, ey - 21 * s + br - tilt], 3, -1.5), w: 2.6 });
    if (c.kind === 'sarah' && !blink) { const ox = (i === (f > 0 ? 1 : 0)) ? 1 : -1; S.push({ pts: [[x + ox * 7 * s, ey - 8 * s], [x + ox * 12 * s, ey - 13 * s]], w: 2 }); }
    if (c.kind === 'archie') S.push({ pts: ellipsePts(x, ey, 14 * s, 13 * s, c.seed + 4 + i, 18, 0.25), w: 2.2 });
  });
  if (c.kind === 'archie') {
    S.push({ pts: curvePts([exs[0] + 14 * s, ey - 2], [hc[0] + fx, ey - 7 * s], [exs[1] - 14 * s, ey - 2], 4), w: 2.2 });
    const back = f > 0 ? exs[0] - 14 * s : exs[1] + 14 * s;
    S.push({ pts: linePts([back, ey - 2], [hc[0] - f * R * 0.93, ey - 6 * s], 3), w: 2.2 });
  }
  // nose
  S.push({ pts: curvePts([hc[0] + fx + f * 1 * s, hc[1] + 2 * s], [hc[0] + fx + f * 9 * s, hc[1] + 9 * s], [hc[0] + fx, hc[1] + 11 * s], 4), w: 2.2 });
  // mouth
  const mx = hc[0] + fx, my = hc[1] + 25 * s;
  if (c.talk > 0.07) {
    const o = c.talk, w = (12 - 3 * o) * s, h = (3 + 12 * o) * s;
    S.push({ pts: ellipsePts(mx, my + h * 0.25, w, h, c.seed + 7, 14, 0.15), w: 2.3, fill: 0.9 });
  } else if (c.expr === 'happy') {
    S.push({ pts: [[mx - 17 * s, my - 4 * s], [mx + 17 * s, my - 4 * s], ...curvePts([mx + 17 * s, my - 4 * s], [mx, my + 22 * s], [mx - 17 * s, my - 4 * s], 8).slice(1)], w: 2.4, fill: 0.85 });
  } else if (c.expr === 'surprised') {
    S.push({ pts: ellipsePts(mx, my + 2, 5 * s, 7 * s, 3, 10, 0.1), w: 2.4, fill: 0.9 });
  } else if (c.expr === 'think') {
    S.push({ pts: linePts([mx - 10 * s, my + 2 * s], [mx + 11 * s, my - 2 * s], 3, 1), w: 2.5 });
  } else {
    S.push({ pts: curvePts([mx - 14 * s, my - 3 * s], [mx, my + 9 * s], [mx + 14 * s, my - 3 * s], 7), w: 2.5 });
  }
  // hair / hats
  const T = clock;
  if (c.kind === 'archie') {
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.26 + f * 0.05;
      const b0 = [hc[0] + Math.cos(a) * R * 0.97, hc[1] + Math.sin(a) * R * 0.97];
      const tip = [hc[0] + Math.cos(a - 0.15) * R * 1.32, hc[1] + Math.sin(a - 0.15) * R * 1.32];
      S.push({ pts: curvePts(b0, [b0[0] + 9 * s, b0[1] - 12 * s], tip, 4), w: 2.6 });
    }
  } else if (c.kind === 'sarah') {
    const hair = [];
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.02 + 0.96 * i / 14); hair.push([hc[0] + Math.cos(a) * (R + 5 * s), hc[1] + Math.sin(a) * (R + 6 * s)]); }
    S.push({ pts: hair, col: 'br', w: 3.4 });
    for (let i = 0; i < 4; i++) {
      const x0 = hc[0] + fx + (i - 1.5) * 13 * s;
      S.push({ pts: curvePts([x0 - f * 6 * s, hc[1] - R + 2], [x0 + f * 6 * s, hc[1] - R + 14 * s], [x0 + f * 2 * s, hc[1] - R + 22 * s], 3), col: 'br', w: 2.4 });
    }
    const sway = Math.sin(T * 0.004) * 6 + Math.sin(c.walk) * 10 * c.walkAmt;
    const pt0 = [hc[0] - f * R * 0.82, hc[1] - R * 0.55];
    S.push({ pts: curvePts(pt0, [pt0[0] - f * 50 * s, pt0[1] + 2 * s + sway * 0.3], [pt0[0] - f * (34 * s + sway), pt0[1] + 92 * s], 9), col: 'br', w: 5.2 });
    S.push({ pts: curvePts([pt0[0] - f * 4 * s, pt0[1] + 4 * s], [pt0[0] - f * 36 * s, pt0[1] + 20 * s], [pt0[0] - f * (26 * s + sway * .8), pt0[1] + 80 * s], 7), col: 'br', w: 2.6 });
    S.push({ pts: ellipsePts(pt0[0] - f * 6 * s, pt0[1] + 3 * s, 5 * s, 7 * s, 9, 8, .1), col: 'r', w: 2.4, fill: 0.8 });
    for (const x of [hc[0] + fx - 28 * s, hc[0] + fx + 28 * s]) S.push({ pts: ellipsePts(x, hc[1] + 12 * s, 7 * s, 4 * s, x, 8, 0.1), col: 'p', w: 2, fill: 0.5, alpha: 0.7 });
  } else if (c.kind === 'tom') {
    const cap = [];
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.08 + 0.84 * i / 14); cap.push([hc[0] + Math.cos(a) * (R + 3 * s), hc[1] + Math.sin(a) * (R + 4 * s)]); }
    cap.push(cap[0]);
    S.push({ pts: cap, col: 'b', w: 3.2, fill: 0.55 });
    const by = cap[0][1];
    S.push({ pts: linePts([hc[0] + f * R * 0.5, by + 2], [hc[0] + f * (R + 34 * s), by + 6 * s], 3, 1), col: 'b', w: 5 });
    for (let i = 0; i < 5; i++) S.push({ pts: ellipsePts(hc[0] + fx + (i % 2 ? 27 : -27) * s + (i - 2) * 2 * s, hc[1] + (6 + (i % 3) * 4) * s, 1.3 * s, 1.3 * s, i, 5, 0), col: 'br', w: 1.6, fill: true });
  }
}
function renderChar(c) {
  if (c.hidden) return null;
  const S = charStrokes(c);
  for (const st of S) st.w = (st.w || 3) * c.s * 0.92;
  return drawStrokeList(S, c.p, c.seed);
}
function updateChar(c, dt) {
  if (c.blinkT > 0) c.blinkT -= dt;
  if (clock > c.nextBlink) { c.blinkT = 120; c.nextBlink = clock + 1800 + Math.random() * 3200; }
  let pose = c.pose;
  if (c.talk > 0.07 && c.talkPose && pose === 'idle') pose = c.talkPose;
  const tg = POSES[pose](c, clock);
  const k = Math.min(1, dt * 0.009);
  for (const side of ['b', 'f']) for (let i = 0; i < 2; i++) c.arm[side][i] += (tg[side][i] - c.arm[side][i]) * k;
  if (c.held) c.held.forEach((t, i) => {
    const h = c.hand.f || [c.x, c.ground - 260];
    t.x = h[0] - c.face * (i * 24 - 4); t.y = h[1] - 15 - (i % 2) * 6;
  });
}
async function walkTo(c, x, speed = 0.33) {
  const x0 = c.x, d = Math.abs(x - x0); if (d < 1) return;
  const f0 = c.face; c.face = x > x0 ? 1 : -1;
  let last = x0;
  await tween(d / speed, p => {
    c.x = lerp(x0, x, p); c.walk += Math.abs(c.x - last) * 0.05; last = c.x;
    c.walkAmt = Math.min(1, Math.min(p, 1 - p) * 10);
  }, lin);
  c.walkAmt = 0; c.walk = 0;
  c.face = c.keepFace ?? f0;
}
const sketch = (c, dur) => tween(dur, p => { c.p = p; }, lin);

/* ---------- audio ---------- */
let LINES = {}, actx = null, gain = null, analyser = null, buffers = {}, current = null, muted = false;
const NAMES = { archie: 'Archie', sarah: 'Sarah', tom: 'Tom' };
async function loadAudio() {
  LINES = await (await fetch('lines.json?v=2')).json();
  actx = new (window.AudioContext || window.webkitAudioContext)();
  gain = actx.createGain(); analyser = actx.createAnalyser(); analyser.fftSize = 512;
  gain.connect(analyser); analyser.connect(actx.destination);
  gain.gain.value = muted ? 0 : 1;
  await Promise.all(Object.keys(LINES).map(async k => {
    try { const r = await fetch('voice/' + k + '.mp3?v=2'); buffers[k] = await actx.decodeAudioData(await r.arrayBuffer()); } catch (e) { buffers[k] = null; }
  }));
}
function setCaption(who, text) {
  const cap = document.getElementById('cap');
  cap.innerHTML = '';
  if (!text) return;
  const b = document.createElement('b'); b.className = who; b.textContent = NAMES[who] || '';
  cap.append(b, document.createTextNode(text));
}
function charOf(who) { return chars.find(c => c.kind === who && !c.hidden); }
function say(key) {
  const run = RUN, [who, text] = LINES[key] || ['archie', key];
  setCaption(who, text);
  const c = charOf(who);
  return new Promise(res => {
    const buf = buffers[key];
    const finish = () => { if (current && current.key === key) current = null; if (c) c.speaking = false; if (run === RUN) wait(380).then(res); };
    if (!buf) { if (c) c.speaking = true; current = { key, c, fake: true }; tween(400 + text.split(' ').length * 330, () => {}).then(finish); return; }
    const src = actx.createBufferSource(); src.buffer = buf; src.playbackRate.value = SPEED; src.connect(gain);
    current = { key, c, src };
    if (c) c.speaking = true;
    src.onended = finish;
    src.start();
  });
}
const tdBuf = new Float32Array(512);
function updateTalk() {
  for (const c of chars) {
    let target = 0;
    if (c.speaking) {
      if (current && current.fake) target = 0.5 + 0.5 * Math.sin(clock * 0.03);
      else if (analyser && !muted) {
        analyser.getFloatTimeDomainData(tdBuf);
        let s = 0; for (let i = 0; i < tdBuf.length; i++) s += tdBuf[i] * tdBuf[i];
        target = Math.min(1, Math.max(0, (Math.sqrt(s / tdBuf.length) - 0.012) * 7));
      } else target = 0.5 + 0.5 * Math.sin(clock * 0.03);
    }
    c.talk += (target - c.talk) * 0.45;
    if (c.talk < 0.02) c.talk = 0;
  }
}

/* ---------- questions ---------- */
const Q = { el: document.getElementById('q'), text: document.getElementById('qtext'), ans: document.getElementById('ans'), val: '', resolve: null, check: null };
(function buildPad() {
  const pad = document.getElementById('pad');
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '−', '⌫']) {
    const b = document.createElement('button'); b.textContent = k; b.type = 'button';
    b.addEventListener('click', () => key(k)); pad.append(b);
  }
})();
function key(k) {
  if (!Q.resolve) return;
  Q.ans.classList.remove('bad', 'ok');
  if (k === '⌫') Q.val = Q.val.slice(0, -1);
  else if (k === '−') Q.val = Q.val.startsWith('−') ? Q.val.slice(1) : '−' + Q.val;
  else if (Q.val.replace('−', '').length < 4) Q.val += k;
  Q.ans.textContent = Q.val;
}
document.getElementById('check').addEventListener('click', () => Q.check && Q.check());
function ask(prompt, answer, hints) {
  const run = RUN;
  Q.val = ''; Q.ans.textContent = ''; Q.ans.className = '';
  Q.text.textContent = prompt; Q.el.hidden = false;
  let tries = 0;
  return new Promise(res => {
    Q.resolve = res;
    Q.check = async () => {
      if (!Q.val || paused) return;
      const v = Number(Q.val.replace('−', '-'));
      if (v === answer) { Q.ans.classList.add('ok'); Q.resolve = null; Q.check = null; if (run === RUN) { await wait(500); Q.el.hidden = true; res(); } return; }
      Q.ans.classList.remove('bad'); void Q.ans.offsetWidth; Q.ans.classList.add('bad');
      const h = hints[Math.min(tries, hints.length - 1)]; tries++;
      Q.busy = true; await hints.onWrong?.(); await say(h); Q.busy = false;
      Q.val = ''; Q.ans.textContent = '';
    };
  });
}
document.addEventListener('keydown', e => {
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); togglePause(); return; }
  if (!Q.resolve) return;
  if (/^[0-9]$/.test(e.key)) key(e.key);
  else if (e.key === '-') key('−');
  else if (e.key === 'Backspace') key('⌫');
  else if (e.key === 'Enter') { e.preventDefault(); Q.check && Q.check(); }
});

/* ---------- page flip ---------- */
async function pageFlip() {
  const snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height;
  const prev = g; g = snap.getContext('2d');
  g.drawImage(paper, 0, 0); g.setTransform(K, 0, 0, K, 0, 0); renderThings();
  g = prev;
  things = [];
  flip = { img: snap, p: 0 };
  await tween(1000, p => { flip.p = p; }, p => p * p * (3 - 2 * p));
  flip = null;
}

/* ---------- main loop ---------- */
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastT); lastT = now;
  if (!paused) {
    clock += dt * SPEED;
    boil = Math.floor(clock / 115) % 3;
    for (const a of active.slice()) {
      if (a.run !== RUN) continue;
      const p = Math.min(1, (clock - a.t0) / a.dur);
      a.fn(a.e(p));
      if (p >= 1) { active.splice(active.indexOf(a), 1); a.res(); }
    }
    for (const c of chars) updateChar(c, dt);
    updateTalk();
    for (const k of crumbs) { k.vy += 0.0009 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.life -= dt / 900; }
    crumbs = crumbs.filter(k => k.life > 0);
  }
  render();
  requestAnimationFrame(frame);
}
function render() {
  g = g0;
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (paper) g.drawImage(paper, 0, 0);
  g.setTransform(K, 0, 0, K, 0, 0);
  let tip = renderThings();
  if (flip) {
    const p = flip.p;
    g.save();
    g.translate(-p * 260, p * 40); g.rotate(-p * 0.22); g.translate(-p * W * 0.95, 0);
    g.shadowColor = 'rgba(40,30,10,.3)'; g.shadowBlur = 30 * K; g.shadowOffsetX = 10 * K;
    g.setTransform(g.getTransform().multiply(new DOMMatrix([1 / K, 0, 0, 1 / K, 0, 0])));
    g.drawImage(flip.img, 0, 0);
    g.restore();
  }
  for (const c of chars) { const t = renderChar(c); if (t) tip = t; }
  for (const k of crumbs) { g.globalAlpha = Math.max(0, k.life); g.fillStyle = k.r > 3 ? '#e9a3ad' : '#8e8a86'; g.beginPath(); g.arc(k.x, k.y, k.r, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  if (eraser) drawEraser(eraser.x, eraser.y);
  if (tip) { pencil.tx = tip[0]; pencil.ty = tip[1]; pencil.away = 0; }
  else if ((pencil.away = (pencil.away || 0) + 1) > 20) { pencil.tx = W + 260; pencil.ty = H + 160; }
  if (!paused) {
    const f = tip ? 0.55 : 0.13;
    pencil.x += (pencil.tx - pencil.x) * f; pencil.y += (pencil.ty - pencil.y) * f;
  }
  const lift = Math.min(1, Math.hypot(pencil.tx - pencil.x, pencil.ty - pencil.y) / 60);
  if (pencil.x < W + 250) drawPencil(pencil.x, pencil.y, tip ? lift * 0.3 : 1);
}

/* ---------- explaining words (blue pencil) ---------- */
const label = (str, x, y, size = 62) => addText(str, x, y, size, { col: 'b' });
function loopAround(list) {
  let b = [1e9, 1e9, -1e9, -1e9];
  for (const t of list) { const q = thingBox(t); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; }
  return addStrokes([{ pts: ellipsePts((b[0] + b[2]) / 2, (b[1] + b[3]) / 2 + 4, (b[2] - b[0]) / 2 + 22, (b[3] - b[1]) / 2 + 14, seedN, 34, 0.45), col: 'b', w: 3 }]);
}
async function notesUnder(eq, parts) {
  g0.font = `${eq.weight} ${eq.size}px Caveat`;
  const x0 = eq.x - g0.measureText(eq.str).width / 2, out = [];
  const xs = parts.map(([a, b]) => x0 + (g0.measureText(eq.str.slice(0, a)).width + g0.measureText(eq.str.slice(0, b)).width) / 2);
  for (let i = 0; i < parts.length; i++) {
    const word = parts[i][2], cx = xs[i], low = i % 2 ? 46 : 0;
    const tick = addStrokes([{ pts: linePts([cx, eq.y + 16], [cx, eq.y + 38 + low], 2), col: 'b', w: 2.6 }]);
    const t = addText(word, cx, eq.y + 80 + low, 42, { col: 'b' });
    out.push(tick, t);
    await draw(tick, 160); await draw(t, 250 + word.length * 55);
  }
  return out;
}

/* ---------- the episode ---------- */
const APPLE_Y = 545, APPLE_GAP = 118, APPLE_X0 = 800 - APPLE_GAP * 2.5, MID = 800;
async function episode() {
  // Title page
  const t1 = addText('A Masterclass', 1030, 370, 150, { weight: 700 });
  const t2 = addText('in Maths', 1030, 535, 165, { weight: 700 });
  const ul = addStrokes([{ pts: curvePts([820, 0], [1030, 22], [1250, -8], 14), w: 4.2 }, { pts: curvePts([850, 18], [1040, 34], [1220, 12], 12), w: 2.6, alpha: 0.7 }], 0, 565);
  await wait(400);
  await draw(t1, 1900);
  await draw(t2, 1400);
  await draw(ul, 650);
  const archie = makeChar('archie', 330, { p: 0, look: [1000, 450] });
  await sketch(archie, 2800);
  archie.look = null; archie.expr = 'happy';
  await wait(500);
  archie.pose = 'wave'; archie.expr = 'smile';
  await say('a_hello');
  archie.pose = 'idle'; archie.talkPose = 'talk';
  await say('a_ground');
  archie.look = [1300, 300];
  await pageFlip();
  archie.look = null;
  await walkTo(archie, 200);

  // Six apples, counted as they are drawn
  const apples = [];
  archie.talkPose = null;
  for (let i = 0; i < 6; i++) {
    const a = addApple(APPLE_X0 + i * APPLE_GAP, APPLE_Y + (rnd(i, 4) - 0.5) * 10, 46);
    apples.push(a);
    archie.pose = 'point'; archie.target = [a.x, a.y]; archie.look = [a.x, a.y];
    await all(draw(a, 820), say('n' + (i + 1)));
  }
  archie.pose = 'present'; archie.look = null; archie.expr = 'happy';
  const l6 = label('6 apples', (apples[0].x + apples[1].x) / 2, 448);
  await all(say('a_six'), draw(l6, 900));
  archie.pose = 'idle'; archie.expr = 'smile';

  // Sarah asks for two
  const sarah = makeChar('sarah', 1390, { p: 0, face: -1, s: 1.15, keepFace: -1, look: [800, 545] });
  archie.look = [1390, 450];
  await sketch(sarah, 2200);
  sarah.look = [260, 450];
  sarah.pose = 'wave';
  await say('s_ask');
  sarah.pose = 'idle';
  archie.talkPose = 'talk';
  archie.look = [apples[5].x, APPLE_Y];
  const loop2 = loopAround([apples[4], apples[5]]);
  const lt2 = label('take away 2', (apples[4].x + apples[5].x) / 2, 448);
  await all(say('a_give'), (async () => { await draw(loop2, 700); await draw(lt2, 1000); })());
  archie.talkPose = null;
  await erase([apples[4], apples[5], loop2], 1500);
  sarah.pose = 'hold';
  await wait(500);
  const sa = [addApple(0, 0, 16), addApple(0, 0, 16)];
  sarah.held = sa; await wait(30);
  await draw(sa[0], 420); await draw(sa[1], 420);
  sarah.expr = 'happy'; archie.look = null;
  await wait(500);
  const eq1 = addText('6 – 2 = 4', 620, 715, 100);
  archie.pose = 'point'; archie.target = [480, 690]; archie.look = [620, 690];
  await all(say('a_left'), (async () => { await wait(1200); await draw(eq1, 1500); })());
  await notesUnder(eq1, [[0, 1, 'had'], [2, 5, 'gave Sarah'], [8, 9, 'left']]);
  await wait(600);
  archie.pose = 'idle'; archie.look = null;
  sarah.expr = 'smile';
  await walkTo(sarah, 1820, 0.42);
  sarah.hidden = true; sa.forEach(t => t.hidden = true);
  await erase([l6, lt2], 1200);
  const l4 = label('4 apples', (apples[0].x + apples[3].x) / 2, 448);
  await draw(l4, 900);

  // Tom asks for one: your turn
  const tom = makeChar('tom', 1390, { p: 0, face: -1, s: 1.18, keepFace: -1, look: [800, 545] });
  archie.look = [1390, 450];
  await sketch(tom, 2000);
  tom.look = [260, 450]; tom.pose = 'wave';
  await say('t_ask');
  tom.pose = 'idle';
  archie.look = null; archie.talkPose = 'talk';
  const qp = say('a_q');
  await wait(1200);
  const hints = ['a_hint1', 'a_hint2'];
  hints.onWrong = async () => { archie.expr = 'think'; archie.pose = 'think'; };
  const answered = ask('Tom takes 1 apple. How many apples will you have left?', 3, hints);
  await qp; archie.talkPose = null;
  await answered;
  archie.expr = 'happy'; archie.pose = 'yay';
  await say('a_right');
  archie.pose = 'idle'; archie.expr = 'smile';
  archie.look = [apples[3].x, APPLE_Y];
  const loop1 = loopAround([apples[3]]);
  const lt1 = label('take away 1', 1000, 448);
  await draw(loop1, 600); await draw(lt1, 1000);
  await erase([apples[3], loop1], 1100);
  tom.pose = 'hold';
  await wait(450);
  const ta = addApple(0, 0, 16); tom.held = [ta]; await wait(30);
  await draw(ta, 420);
  tom.expr = 'happy';
  const eq2 = addText('4 – 1 = 3', 1080, 715, 100);
  archie.pose = 'point'; archie.target = [900, 690]; archie.look = [1080, 690];
  await all(say('a_write2'), (async () => { await wait(1200); await draw(eq2, 1500); })());
  await notesUnder(eq2, [[0, 1, 'had'], [2, 5, 'gave Tom'], [8, 9, 'left']]);
  await wait(600);
  archie.pose = 'idle'; archie.look = [1390, 450];
  await say('t_thanks');
  await walkTo(tom, 1820, 0.45);
  tom.hidden = true; ta.hidden = true;
  archie.look = null; archie.pose = 'wave';
  await say('a_end');
  archie.pose = 'idle';
  await wait(800);
  setCaption();
  document.getElementById('end').hidden = false;
}

/* ---------- controls ---------- */
function reset() {
  RUN++; active = [];
  if (current && current.src) { current.src.onended = null; try { current.src.stop(); } catch (e) {} }
  current = null;
  things = []; chars = []; crumbs = []; eraser = null; flip = null; clock = 0;
  pencil = { x: W + 300, y: H + 200, tx: W + 300, ty: H + 200 };
  Q.el.hidden = true; Q.resolve = null; Q.check = null;
  setCaption();
  document.getElementById('end').hidden = true;
}
async function start() {
  reset(); setPaused(false);
  try { await episode(); } catch (e) { console.error(e); }
}
function setPaused(v) {
  paused = v;
  const b = document.getElementById('pause');
  b.textContent = v ? '▶' : '❚❚'; b.setAttribute('aria-label', v ? 'Play' : 'Pause');
  if (actx) { if (v) actx.suspend(); else actx.resume(); }
}
function togglePause() { if (document.getElementById('start').hidden) setPaused(!paused); }
document.getElementById('pause').addEventListener('click', togglePause);
document.getElementById('restart').addEventListener('click', () => { if (actx) start(); });
document.getElementById('again').addEventListener('click', start);
document.getElementById('sound').addEventListener('click', e => {
  muted = !muted; if (gain) gain.gain.value = muted ? 0 : 1;
  e.currentTarget.textContent = muted ? '🔇' : '🔊';
  e.currentTarget.setAttribute('aria-label', muted ? 'Sound on' : 'Sound off');
});
document.getElementById('play').addEventListener('click', async e => {
  const b = e.currentTarget; b.textContent = 'Loading…'; b.disabled = true;
  try { await loadAudio(); } catch (err) { console.error(err); }
  try { await document.fonts.load('700 150px Caveat'); await document.fonts.load('600 100px Caveat'); } catch (err) {}
  document.getElementById('start').hidden = true;
  start();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && document.getElementById('start').hidden) setPaused(true); });

makeTextures();
resize();
new ResizeObserver(resize).observe(cv);
requestAnimationFrame(frame);
