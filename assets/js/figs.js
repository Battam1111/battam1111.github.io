/*!
Required Notice: Copyright 2026 Yanjun Chen (https://battam1111.github.io)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The figures of the essays in Wonky Crayon, the style of the films. A figure is ordinary HTML: its words, its layout and
// its data are in the page, in three languages, and stay there. This file only draws what is not a word. RULES says what
// each kind of element looks like (a bar is a block of crayon, an attempt is a small agent with eyes, a step is a cube);
// it reads where the browser put the element and draws there, on one canvas behind the words, with the pen of crayon.js.
// So a figure follows its text on every screen, in every language, light and dark, and when a slider moves it. The
// stylesheet (_sass/site/_crayon-figs.scss) takes the plain boxes away once a figure is drawn (.ck); without this script,
// or on paper, the plain figure is all there.
// To give a new figure the style: use the classes that are here, or add a line to RULES.
(function () {
  'use strict';
  const K = window.LineKit; if (!K || !K.Sheet) return;
  const { hash, lerp, clamp } = K, TAU = Math.PI * 2;

  // ---------- Strokes. b is a box in the figure: x, y, w, h, and its middle cx, cy ----------
  const jit = (s, k) => (hash(s) - .5) * 2 * k, seedOf = b => Math.round(b.x * 3.1 + b.y * 7.7) % 997;
  const block = (p, b, col, on, k = 2) => { const s = seedOf(b); p.fill([[b.x + jit(s, k), b.y + jit(s + 1, k)], [b.x + b.w + jit(s + 2, k), b.y + jit(s + 3, k)], [b.x + b.w + jit(s + 4, k), b.y + b.h + jit(s + 5, k * .5)], [b.x + jit(s + 6, k), b.y + b.h + jit(s + 7, k * .5)]], col, on); };
  const ledge = (p, b, col, w = 5, dy = 2) => { const s = seedOf(b), y = b.y + b.h + dy; p.bar([b.x - 1, y + jit(s, 1.4)], [b.x + b.w + 1, y + jit(s + 1, 1.4)], w, col, { seed: s }); };
  const dashed = (p, a, b, col, w = 3.4, on) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 15)); for (let i = 0; i < n; i++) p.bar([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], [lerp(a[0], b[0], (i + .58) / n), lerp(a[1], b[1], (i + .58) / n)], w, col, { seed: i + 3, on }); };
  const frame = (p, b, col, w = 4) => { const s = seedOf(b), o = 3, X = b.x + b.w, Y = b.y + b.h; p.bar([b.x - o, b.y + jit(s, 1.5)], [X + o, b.y + jit(s + 1, 1.5)], w, col, { seed: s }); p.bar([X + jit(s + 2, 1.5), b.y - o], [X + jit(s + 3, 1.5), Y + o], w, col, { seed: s + 1 }); p.bar([X + o, Y + jit(s + 4, 1.5)], [b.x - o, Y + jit(s + 5, 1.5)], w, col, { seed: s + 2 }); p.bar([b.x + jit(s + 6, 1.5), Y + o], [b.x + jit(s + 7, 1.5), b.y - o], w, col, { seed: s + 3 }); };
  const voided = (p, b, col, w = 3) => { const X = b.x + b.w, Y = b.y + b.h; dashed(p, [b.x, b.y], [X, b.y], col, w); dashed(p, [X, b.y], [X, Y], col, w); dashed(p, [X, Y], [b.x, Y], col, w); dashed(p, [b.x, Y], [b.x, b.y], col, w); };
  const arrow = (p, a, b, col, w = 4.4, head = 2.7) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = Math.min(w * head, l * .7), c = [b[0] - u[0] * k, b[1] - u[1] * k]; p.bar(a, [c[0] + u[0] * 2, c[1] + u[1] * 2], w, col, { seed: 4 }); p.fill([b, [c[0] - u[1] * k * .62, c[1] + u[0] * k * .62], [c[0] + u[1] * k * .62, c[1] - u[0] * k * .62]], col); };
  const tick = (p, x, y, s, col) => { p.bar([x - 6 * s, y], [x - s, y + 6 * s], 3.4 * s, col, { on: p.B }); p.bar([x - 2 * s, y + 6 * s], [x + 8 * s, y - 7 * s], 3.4 * s, col, { seed: 4, on: p.B }); };
  const cross = (p, x, y, s, col, on = p.B) => { p.bar([x - 6 * s, y - 6 * s], [x + 6 * s, y + 6 * s], 3.4 * s, col, { on }); p.bar([x + 6 * s, y - 6 * s], [x - 6 * s, y + 6 * s], 3.4 * s, col, { seed: 4, on }); };
  // A face of any colour; the agent itself is the blue one. Small ones keep to the fine layer, or the grain eats them.
  const face = (p, x, y, r, col, o = {}) => { const on = r < 9 ? p.B : p.A, k = o.look || [0, 0], eye = o.eye || p.C.dark; p.dot(x, y, r, col, on); if (r < 4.5) return; for (const s of [-1, 1]) { const X = x + s * r * .36 + k[0] * r * .26, Y = y - r * .06 + k[1] * r * .26; o.shut ? p.bar([X - r * .2, Y], [X + r * .2, Y], Math.max(1.4, r * .15), eye, { on: p.B }) : p.dot(X, Y, Math.max(1.1, r * .17), eye, p.B); } };
  // A step: a cube with eyes.
  const cube = (p, b, col, eye, o = {}) => { block(p, b, col, b.w < 26 ? p.B : p.A, Math.min(1.6, b.w * .07)); if (b.w < 9) return; const r = Math.max(1, b.w * .075); for (const s of [-1, 1]) p.dot(b.cx + s * b.w * .17 + (o.look || 0) * b.w * .06, b.y + b.h * .42, r, eye, p.B); };
  const spiral = (p, x, y, r, turns, w, col, on, from = 0) => { const P = [], n = Math.round(turns * 26); for (let i = 0; i <= n; i++) { const f = i / n, a = from + f * turns * TAU, q = r * (.06 + .94 * f); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } p.path(P, w, col, on); };
  const turtle = (p, x, y, w) => { const C = p.C; [-.66, -.26, .34, .7].forEach((k, i) => p.bar([x + k * w, y - 1], [x + k * w, y + w * .32], w * .21, C.leaf, { seed: i })); p.dot(x + w * 1.18, y - w * .22, w * .26, C.leaf); p.dot(x + w * 1.27, y - w * .3, Math.max(1.1, w * .05), C.dark, p.B); const g = p.A; g.fillStyle = C.moss; g.beginPath(); g.arc(x, y, w, Math.PI, 0); g.closePath(); g.fill(); for (const k of [-.5, 0, .5]) p.bar([x + k * w * .7, y - w * .82 * (1 - k * k)], [x + k * w * 1.3, y - 2], Math.max(1.6, w * .07), C.shell, { seed: k * 4 + 5 }); };
  const hare = (p, x, y, r) => { for (const s of [-1, 1]) { const a = -Math.PI / 2 + s * .27 + .12; p.bar([x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7], [x + Math.cos(a) * r * 2.2, y + Math.sin(a) * r * 2.2], r * .44, p.C.agent, { seed: s + 3 }); } p.agent(x, y, r, { look: [.8, -.2] }); };
  const cast = (p, who, x, y, k) => { for (const g of [p.A, p.B]) { g.save(); g.translate(x, y); g.scale(k, k); } K.CAST[who](p, 0, 0, 60); p.A.restore(); p.B.restore(); };
  // The outline of an SVG shape, as points in the figure.
  const trace = (F, e, step = 7) => { const L = e.getTotalLength(), n = Math.max(2, Math.ceil(L / step)), m = e.getScreenCTM(), P = []; for (let i = 0; i <= n; i++) { const q = e.getPointAtLength(L * i / n); P.push([m.a * q.x + m.c * q.y + m.e - F.x, m.b * q.x + m.d * q.y + m.f - F.y]); } return P; };
  const along = (p, P, col, w = 3.4) => { let run = 0; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (run % 15 < 9) p.path([P[i - 1], P[i]], w, col); run += l; } };
  const ground = (p, x0, x1, y) => p.path([[x0, y], [x1, y]], 4, p.C.line); // without the ticks below it: words stand there
  // Books: a pile of them (its top is where it ends), one that fell, one that lies open.
  const BOOKS = ['hot', 'agent', 'paper', 'line', 'hot', 'agent', 'paper'];
  const pile = (p, x, y, n, w, h, seed = 0) => { for (let i = 0; i < n; i++) { const q = w * (.84 + .28 * hash(seed + i * 3.3)), d = jit(seed + i + 2, w * .05); p.fill([[x + d - q / 2, y - (i + 1) * h + 1], [x + d + q / 2, y - (i + 1) * h + jit(i, 1.4)], [x + d + q / 2, y - i * h], [x + d - q / 2, y - i * h + jit(i + 5, 1.2)]], p.C[BOOKS[(i + seed) % 7]]); } return y - n * h; };
  const fallen = (p, x, y, w, h, a, col) => p.turn(x, y, a, () => p.fill([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], col));
  const open = (p, x, y, s) => { for (const k of [-1, 1]) { p.fill([[x, y - 7 * s], [x + k * 32 * s, y - 15 * s], [x + k * 32 * s, y + 9 * s], [x, y + 17 * s]], p.C.paper); for (let i = 0; i < 3; i++) p.bar([x + k * 5 * s, y + (-1.4 + i * 6) * s], [x + k * 27 * s, y + (-7 + i * 6) * s], Math.max(1.1, 1.7 * s), p.C.line, { on: p.B, seed: i }); } };
  const big = (p, x, y, s, ok) => ok ? (p.bar([x - 11 * s, y], [x - 2 * s, y + 10 * s], 6 * s, p.C.hot), p.bar([x - 3 * s, y + 11 * s], [x + 14 * s, y - 12 * s], 6 * s, p.C.hot, { seed: 4 })) : cross(p, x, y, 1.9 * s, p.C.line, p.A);
  // ---------- Scenes: k is how tall one is against 190, y the ground ----------
  const SCENES = {
    // A person keeps it one of three ways: in mind, on paper, over the years. Only the last one holds.
    drop(p, b, C) { const k = Math.min(b.h / 190, b.w / 140), y = b.y + b.h - 8, x = b.cx - 22 * k, r = (ground(p, b.x - 2, b.x + b.w + 2, y), p.ren({ x, y, h: 100 * k, look: [.4, 1], seed: 2 })); pile(p, r.T[0], r.T[1], 3, 42 * k, 9 * k, 1); fallen(p, x + 56 * k, y - 78 * k, 40 * k, 9 * k, .75, C.agent); fallen(p, x + 62 * k, y - 32 * k, 40 * k, 9 * k, 1.15, C.hot); fallen(p, x + 74 * k, y - 6 * k, 42 * k, 9 * k, .05, C.line); big(p, b.cx + 46 * k, b.y + 30 * k, k, false); },
    note(p, b, C) { const k = Math.min(b.h / 190, b.w / 160), y = b.y + b.h - 8; ground(p, b.x - 2, b.x + b.w + 2, y); p.ren({ x: b.cx - 34 * k, y, h: 100 * k, lean: 42, look: [1, 1], seed: 3 }); open(p, b.cx + 46 * k, y - 27 * k, 1.05 * k); big(p, b.cx + 46 * k, b.y + 30 * k, k, false); },
    years(p, b, C) { const k = Math.min(b.h / 190, b.w / 140), y = b.y + b.h - 8, x = b.cx - 10 * k, r = (ground(p, b.x - 2, b.x + b.w + 2, y), p.ren({ x, y, h: 92 * k, look: [1, -.2], seed: 4 })); pile(p, r.T[0], r.T[1], 9, 40 * k, 8 * k, 2); big(p, b.cx + 56 * k, b.y + 30 * k, k, true); },
    // The agent has all three, and each hands on to the next.
    ctx(p, b, C) { const k = Math.min(b.h / 150, b.w / 150), y = b.y + b.h - 8; ground(p, b.x - 2, b.x + b.w + 2, y); p.agent(b.cx - 26 * k, y - 27 * k, 27 * k, { look: [1, .5] }); open(p, b.cx + 28 * k, y - 34 * k, .86 * k); big(p, b.cx + 50 * k, b.y + 20 * k, k * .9, true); },
    shared(p, b, C) { const k = Math.min(b.h / 150, b.w / 168), y = b.y + b.h - 8; ground(p, b.x - 2, b.x + b.w + 2, y); big(p, b.cx + 62 * k, b.y + 20 * k, k * .9, true); arrow(p, [b.x - 14 * k, y - 34 * k], [b.x + 13 * k, y - 34 * k], C.hot, 7 * k, 2.6); open(p, b.cx + 5 * k, y - 36 * k, 1.04 * k); [[-54, 18, 16], [64, 18, 16], [-26, 72, 13], [36, 72, 13], [5, 86, 15]].forEach(([dx, dy, r]) => p.agent(b.cx + dx * k, y - dy * k, r * k, { look: [clamp(-dx / 54, -1, 1), dy > 50 ? 1 : .2] })); },
    grown(p, b, C) { const k = Math.min(b.h / 150, b.w / 150), y = b.y + b.h - 8, r = 38 * k, Y = y - r; ground(p, b.x - 2, b.x + b.w + 2, y); big(p, b.cx + 62 * k, b.y + 20 * k, k * .9, true); arrow(p, [b.x - 14 * k, y - 34 * k], [b.x + 13 * k, y - 34 * k], C.hot, 7 * k, 2.6); p.agent(b.cx + 6 * k, Y, r, { look: [0, -.2] }); for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; p.bar([b.cx + 6 * k + Math.cos(a) * r * 1.26, Y + Math.sin(a) * r * 1.26], [b.cx + 6 * k + Math.cos(a) * r * 1.56, Y + Math.sin(a) * r * 1.56], 4.6 * k, C.hot, { seed: i }); } },
    // For work it reads and the person decides. For oneself, a book of one's own under a tree, and someone to ask.
    work(p, b, C) { const k = b.h / 250, y = b.y + b.h - 8; ground(p, b.x, b.x + b.w, y); const t = pile(p, b.cx + 72 * k, y, 12, 62 * k, 11 * k, 3); p.agent(b.cx + 72 * k, t - 24 * k, 25 * k, { look: [-.5, 1] }); p.ren({ x: b.cx - 58 * k, y, h: 132 * k, lean: 28, arms: .9, up: .12, look: [1, -.2], seed: 2 }); },
    self(p, b, C) { const k = b.h / 250, y = b.y + b.h - 8, T = b.cx + 88 * k; ground(p, b.x, b.x + b.w, y); p.bar([T, y], [T - 5 * k, y - 150 * k], 19 * k, C.line, { seed: 2 }); p.bar([T - 3 * k, y - 104 * k], [T + 34 * k, y - 156 * k], 10 * k, C.line); for (let i = 0; i < 30; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 9)); p.dot(T - 2 * k + Math.cos(a) * r * 62 * k, y - 188 * k + Math.sin(a) * r * 36 * k, (12 + 7 * hash(i + 5)) * k, C[['moss', 'shell', 'leaf'][i % 3]]); } p.ren({ x: b.cx - 28 * k, y, h: 138 * k, col: C.hot, lean: 44, sp: 1.08, look: [.7, .9], seed: 7 }); open(p, b.cx + 48 * k, y - 62 * k, .84 * k); p.agent(b.cx - 110 * k, y - 19 * k, 19 * k, { look: [1, -.3] }); },
  };

  // ---------- What stands for what: [selector, (pen, box, element, figure) => …], drawn from the first to the last ----------
  const CLIP = { on: 'agent', none: 'line' };
  const kind = e => e.classList.contains('on') ? 'on' : e.classList.contains('none') ? 'none' : '';
  // From one box to the next: across when they stand side by side, down when they are stacked.
  const between = (p, a, b, col, w) => { const across = b.x > a.x + a.w - 4; across ? arrow(p, [a.x + a.w + 5, (a.cy + b.cy) / 2], [b.x - 5, (a.cy + b.cy) / 2], col, w) : arrow(p, [(a.cx + b.cx) / 2, a.y + a.h + 6], [(a.cx + b.cx) / 2, b.y - 3], col, w); };
  const RULES = [
    // Charts: the ground, the columns, the bars. The one to look at is orange, the rest blue or grey.
    // How many get in: the wall, two doors as wide as the numbers, and the people at them.
    ['.sm-doors', (p, b, e, F) => {
      const C = p.C, [D, N] = [...e.querySelectorAll('.sm-door')].map(F.box), y = b.y + b.h, t = D.y - 14, x = [b.x - 4, D.x, D.x + D.w, N.x, N.x + N.w, b.x + b.w + 4];
      for (const i of [0, 2, 4]) for (let k = 0, q = (y - t) / 7; k < 7; k++) block(p, { x: x[i], y: t + k * q, w: x[i + 1] - x[i], h: q - 1.5, cx: 0, cy: 0 }, C.faint, p.A, 1); for (const d of [D, N]) block(p, { x: d.x - 1, y: t, w: d.w + 2, h: 14 }, C.faint, p.A, 1);
      for (const d of [D, N]) { p.bar([d.x, y], [d.x, d.y - 3], 6, C.line, { seed: 2 }); p.bar([d.x - 3, d.y], [d.x + d.w + 3, d.y], 6, C.line, { seed: 3 }); p.bar([d.x + d.w, d.y - 3], [d.x + d.w, y], 6, C.line, { seed: 4 }); }
      const h = Math.min(D.h * .42, D.w * .33), who = (X, o) => p.ren({ x: X, y: y - 1, h, ...o }); [.2, .52, .82].forEach((f, i) => who(D.x + D.w * f, { walk: .1 + i * .3, dir: 1, seed: i + 2, look: [1, 0] })); who(N.cx, { walk: .62, dir: 1, seed: 7, look: [1, 0], h: Math.min(h, N.w * 2) });
      const l = N.x - h * .5, r = N.x + N.w + h * .5, room = b.x + b.w - r > h * .6; who(l, { dir: 1, look: [1, 0], seed: 5 }); who(l - h * .5, { dir: 1, look: [1, -.3], seed: 9 }); if (room) who(r, { dir: -1, look: [-1, 0], seed: 6 });
    }],
    ['.sm-bars, .sm-doors, .ef-papers', (p, b) => ground(p, b.x - 6, b.x + b.w + 6, b.y + b.h)],
    ['.sm-b i', (p, b, e) => { const on = e.parentElement.classList.contains('on'), r = Math.min(15, b.w * .3); block(p, b, on ? p.C.hot : p.C.line); p.agent(b.cx, b.y - r + 1, r, { look: [on ? -.7 : .8, on ? .5 : -.4] }); }],
    ['.ef-papers .rs', (p, b) => block(p, b, p.C.line)],
    ['.ef-papers .ag', (p, b, e) => { block(p, b, p.C.agent); if (b.h > b.w * .7) for (const s of [-1, 1]) p.dot(b.cx + s * b.w * .17, b.y + b.w * .36, b.w * .07, p.C.dark, p.B); }],
    ['.ef-brow .t', (p, b) => p.bar([b.x, b.cy], [b.x + b.w, b.cy], 2.6, p.C.faint, { seed: 5 })],
    ['.ef-brow .b', (p, b, e) => { const on = e.closest('.ef-brow').classList.contains('on'); block(p, b, on ? p.C.hot : p.C.line); if (on) face(p, b.x + b.w - 1, b.cy, b.h * .72, p.C.agent, { look: [.6, 0] }); }],
    ['.ef-split .dv', (p, b) => p.bar([b.cx, b.y - 4], [b.cx, b.y + b.h + 4], 2.2, p.C.faint, { seed: 5 })],
    ['.ef-split .dv i', (p, b, e) => { const up = e.classList.contains('up'), hit = !up && e.offsetWidth > 24 && e.parentElement.previousElementSibling.classList.contains('dv'); if (b.w > 1) block(p, b, up ? p.C.body : hit ? p.C.hot : p.C.line, b.w < 9 ? p.B : p.A, 1.2); }],
    ['.ef-split .st', (p, b, e) => { const s = Math.min(19, b.h), err = e.classList.contains('err'); cube(p, { x: b.x, y: b.cy - s / 2, w: s, h: s, cx: b.x + s / 2, cy: b.cy }, err ? p.C.hot : p.C.paper, p.C.dark); }],
    ['.ef-fork .tk i', (p, b, e) => { const hi = e.closest('.tk').classList.contains('hi'), dim = !hi && e.closest('.only'); if (!dim) p.bar([b.cx, b.y + b.h], [b.cx, b.y], hi ? 8 : 4.6, hi ? p.C.hot : p.C.line, { seed: seedOf(b), on: p.B }); }],

    // Attempts and steps.
    ['.ef-grp-avg', (p, b) => dashed(p, [b.x, b.y], [b.x + b.w, b.y], p.C.body, 3.6)],
    ['.ef-dash', (p, b) => dashed(p, [b.x, b.cy], [b.x + b.w, b.cy], p.C.body, 3, p.B)],
    ['.ef-slot .ef-dot', (p, b, e) => { const ok = e.classList.contains('ok'); face(p, b.cx, b.cy, b.w / 2, ok ? p.C.agent : p.C.line, { look: [0, ok ? -.6 : .7], shut: !ok, eye: ok ? p.C.dark : p.C.eye }); }],
    ['.ef-verdict', (p, b, e) => { const up = e.classList.contains('up'), k = up ? -1 : 1; arrow(p, [b.cx, b.cy - k * 14], [b.cx, b.cy + k * 14], up ? p.C.hot : p.C.line, 6.4, 2.4); }],
    ['.ef-group8', (p, b) => voided(p, b, p.C.line)],
    ['.ef-group8 .ef-dot, .ef-legend .ef-dot, .ef-dots .d', (p, b, e) => { const ok = e.classList.contains('ok') || e.matches('.ef-dots .d:last-child'); face(p, b.cx, b.cy, b.w / 2, ok ? p.C.agent : p.C.line, { shut: !ok, eye: ok ? p.C.dark : p.C.eye }); }],
    ['.ef-f-blame .c', (p, b, e) => { const c = e.classList; if (c.contains('flat')) { if (b.w > 10) voided(p, b, p.C.faint, 1.8); return; } cube(p, b, c.contains('err') ? p.C.hot : c.contains('up') ? p.C.paper : p.C.line, c.contains('dn') ? p.C.eye : p.C.dark); if (c.contains('err')) cross(p, b.cx, b.y - 11, .8, p.C.hot); }],
    ['.ef-sw', (p, b, e) => { const c = e.classList; c.contains('flat') ? voided(p, b, p.C.faint, 1.8) : c.contains('bar') ? p.bar([b.cx, b.y + b.h], [b.cx, b.y], 6, p.C.hot, { on: p.B }) : block(p, b, c.contains('up') ? p.C[e.closest('.ef-f-papers') ? 'agent' : e.closest('.ef-f-blame') ? 'paper' : 'body'] : p.C.line, p.B, 1); }],

    // A run as a bar that goes as far as it got; the runner stands at its end.
    ['.ef-track', (p, b) => p.bar([b.x, b.cy], [b.x + b.w, b.cy], 2.2, p.C.faint, { seed: seedOf(b) })],
    ['.ef-endline', (p, b) => p.bar([b.x, b.y - 2], [b.x, b.y + b.h + 4], 3.4, p.C.body, { seed: 3, on: p.B })],
    ['.ef-bb-sw', (p, b, e) => { const C = p.C, c = e.classList, x = [b.x, b.cy], y = [b.x + b.w, b.cy]; c.contains('o') ? p.dot(b.cx, b.cy, 6, C.hot, p.B) : c.contains('t') ? p.fill([[b.x, b.y + b.h], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h]], C.faint, p.B) : c.contains('d') ? dashed(p, x, y, C.moss, 4, p.B) : p.bar(x, y, 4.4, c.contains('a') ? C.agent : C.line, { on: p.B }); }],
    ['.ef-bar', (p, b, e) => { const ok = e.closest('.ok'), r = 8.5, x = Math.max(b.x + b.w, b.x + 2); p.bar([b.x, b.cy], [x, b.cy], 5.4, ok ? p.C.agent : p.C.line, { seed: seedOf(b) }); face(p, x, b.cy, r, ok ? p.C.agent : p.C.line, { shut: !ok, look: [.5, 0], eye: ok ? p.C.dark : p.C.eye }); }],
    ['.ef-mark', (p, b, e) => e.closest('.ok') ? tick(p, b.cx, b.cy, .95, p.C.hot) : cross(p, b.cx, b.cy, .72, p.C.line)],
    // Numbers in a row: the last is the one that counts, or, beside the painting, the first (the size of the program).
    ['.ef-tile', (p, b, e) => p.bar([b.x, b.y], [b.x + Math.min(b.w - 8, 74), b.y + 1], 5, !e.classList.contains('dead') && !e.nextElementSibling === !e.closest('.ef-f-strokes') ? p.C.hot : p.C.line, { seed: seedOf(b) })],

    // Things that lead to other things: every one stands on its own piece of ground.
    ['.ef-node, .ef-chip', (p, b, e) => { const k = kind(e), y = { ...b, h: b.h }; k === 'none' ? dashed(p, [b.x, b.y + b.h + 2], [b.x + b.w, b.y + b.h + 2], p.C.line, 4) : ledge(p, y, k ? p.C.hot : p.C.line, 5); }],
    ['.ef-lesson .ef-node + .ef-node', (p, b, e, F) => between(p, F.box(e.previousElementSibling), b, p.C.line, 4)],
    ['.ef-arr', (p, b, e) => { const down = !e.closest('.ef-lane'), on = e.closest('.on'); down ? arrow(p, [b.cx, b.y + 1], [b.cx, b.y + b.h - 1], on ? p.C.hot : p.C.line, 4.4) : arrow(p, [b.x - 2, b.cy], [b.x + b.w + 2, b.cy], p.C.line, 4); }],
    ['.ef-cycle', (p, b, e, F) => { const on = e.closest('.on'), c = on ? p.C.hot : p.C.line, n = [...e.querySelectorAll('.ef-node')].map(F.box), a = n[0], z = n[n.length - 1], x = b.x + 7, P = [[z.x - 6, z.cy], [x + 5, z.cy], [x, z.cy - 6], [x, a.cy + 6], [x + 5, a.cy]]; if (on) { p.path(P, 4.4, c); arrow(p, [x + 3, a.cy], [a.x - 1, a.cy], c, 4.4); } else { along(p, trace2(P), c, 4); cross(p, x, (a.cy + z.cy) / 2, 1, p.C.hot); } }],
    ['.ef-lane', (p, b, e, F) => { const n = F.box(e.firstElementChild); face(p, n.x + 12, n.cy, 9.5, p.C.agent, { look: [.6, 0] }); }],
    // One model between what goes in and what comes out. On a phone they are stacked, with the name of the model in between.
    ['.ef-ends', (p, b, e, F) => {
      const [A, , M, , Z] = [...e.children], m = F.box(M), r = Math.min(m.w * .36, m.h * .34, 44), x = m.cx, y = m.y + r + 4, stacked = F.box(A).y + F.box(A).h < m.y + 4;
      const wire = (q, out, col) => { const s = stacked ? [q.cx, out ? q.y - 1 : q.y + q.h + 5] : [out ? q.x - 5 : q.x + q.w + 5, q.cy], a = Math.atan2(s[1] - y, s[0] - x), t = stacked && out ? [lerp(x, q.cx, .42), m.y + m.h + 2] : [x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7)]; out ? arrow(p, t, s, col, 3.8, 2.8) : p.bar(s, t, 3.6, col, { seed: seedOf(q) }); };
      for (const c of A.children) wire(F.box(c), false, p.C.line); for (const c of Z.children) wire(F.box(c), true, p.C.hot); p.agent(x, y, r, { look: [.4, 0] });
    }],
    ['.ef-f-output .ef-chain', (p, b, e, F) => { const n = F.box(e.firstElementChild); p.agent(n.cx - n.w * .5 + 22, n.y + n.h / 2 - 5, 15, { look: [.5, .5] }); }],

    // The state it is in, among the states of every task seen so far.
    ['.ef svg .halo', (p, b, e, F) => along(p, trace(F, e, 6), p.C.hot, 3)],
    ['.ef svg .f', (p, b) => p.dot(b.cx, b.cy, b.w * .42, p.C.line, p.B)],
    ['.ef svg .s', (p, b) => p.dot(b.cx, b.cy, b.w * .56, p.C.agent, p.B)],
    ['.ef svg .ring', (p, b) => face(p, b.cx, b.cy, Math.min(12, b.w * .62), p.C.hot, { look: [0, -.4] })],

    // The chain, and the model that hangs from it.
    ['.ef-hang .hook', (p, b) => { p.bar([b.x, b.y + 1], [b.x + b.w, b.y + 1], 6, p.C.line, { seed: 2 }); p.bar([b.cx, b.y], [b.cx, b.y + b.h], 4, p.C.line, { seed: 3 }); }],
    ['.ef-hang .w', (p, b, e, F) => { const l = F.box(e.querySelector('line')), r = F.box(e.querySelector('rect')); const R = r.h * .62, dead = e.closest('.fall'); p.bar([l.cx, l.y - 2], [l.cx, r.cy - R + 3], 3.6, p.C.line, { seed: 5 }); dead ? face(p, l.cx, r.cy, R, p.C.line, { shut: true, eye: p.C.eye }) : p.agent(l.cx, r.cy, R, { look: [.5, -.3] }); }],
    ['.ef-hang ellipse', (p, b, e, F) => { const bad = e.parentElement.classList.contains('broken'), P = trace(F, e, 5), n = P.length; if (!bad) { p.path(P, 6.6, p.C.body); return; } p.path(P.slice(Math.round(n * .1), Math.round(n * .84)), 6.6, p.C.hot); }],

    // Everything the world makes comes from one rule; pressed back together, the rule is what is left.
    ['.ef-f-world .ef-bb-svg', (p, b) => {
      const C = p.C, k = b.w / 840, y = b.y + b.h * .53, x0 = b.x + 105 * k, x1 = b.cx, x2 = b.x + b.w - 118 * k, R = 62 * k, s = Math.max(15, 34 * k);
      const at = []; for (let i = 0; i < 9; i++) at.push([x1 + (i % 3 - 1) * s * 1.55 + jit(i + 3, s * .16), y + ((i / 3 | 0) - 1) * s * 1.5 + jit(i + 19, s * .16)]);
      at.forEach(([X, Y], i) => { if (i % 3 === 0) p.path([[x0 + R * 1.15, y + (Y - y) * .25], [(x0 + X) / 2, y + (Y - y) * .7], [X - s * .8, Y]], Math.max(2, 2.6 * k), C.line); if (i % 3 === 2) p.path([[X + s * .8, Y], [(X + x2) / 2, y + (Y - y) * .62], [x2 - R * 1.2, y + (Y - y) * .22]], Math.max(2, 2.6 * k), C.line); });
      at.forEach(([X, Y], i) => p.turn(X, Y, jit(i + 41, .2), () => { p.fill([[-s * .56, -s * .56], [s * .56, -s * .54], [s * .55, s * .56], [-s * .55, s * .55]], C.paper); if (i % 2) spiral(p, 0, 0, s * .3, 1.7, Math.max(1.6, s * .075), [C.hot, C.moss, C.agent, C.line][(i >> 1) % 4], p.B, i); else if (i % 4) { p.bar([-s * .3, -s * .14], [s * .3, -s * .16], s * .09, C.moss, { on: p.B }); p.bar([-s * .3, s * .1], [s * .14, s * .1], s * .09, C.moss, { on: p.B, seed: 3 }); } else p.path([[-s * .3, s * .22], [-s * .06, -s * .14], [s * .08, s * .06], [s * .3, -s * .26]], s * .09, C.agent, p.B); }));
      spiral(p, x0, y, R, 2.6, Math.max(4, 9 * k), C.hot, p.A, .6); p.agent(x2, y, R * 1.08, { look: [-.5, -.1] }); spiral(p, x2, y - R * 1.75, R * .42, 2.1, Math.max(2.6, 5 * k), C.hot, p.A, .6);
    }],
    // It gets to where the turtle was, until it learns the walk itself.
    ['.ef-f-zeno .ef-bb-svg', (p, b, e, F) => {
      const C = p.C, k = b.w / 610, at = (x, y) => [b.x + (x - 40) * k, b.y + (y - 18) * k], q = s => [...e.querySelectorAll(s)], w = Math.max(3.4, 5 * k);
      arrow(p, at(62, 322), at(640, 322), C.line, w * .8, 3); arrow(p, at(64, 324), at(64, 24), C.line, w * .8, 3);
      for (const s of q('polygon.bb-gf')) p.fill(s.getAttribute('points').trim().split(/\s+/).map(o => at(...o.split(',').map(Number))), C.faint);
      for (const s of q('path[stroke-dasharray]')) if (!s.closest('.bb-grid') && s.classList.contains('bb-gs')) { const P = trace(F, s, 5); along(p, P, C.moss, w * .8); const z = P[P.length - 1]; turtle(p, z[0] - 4 * k, z[1] - 5 * k, Math.max(11, 17 * k)); }
      for (const s of q('path.bb-gs:not([stroke-dasharray]):not([marker-end])')) p.path(trace(F, s, 6), w * .75, C.line);
      for (const s of q('path.bb-as')) { const P = trace(F, s, 6), z = P[P.length - 1]; p.path(P, w, C.agent); hare(p, z[0], z[1] - 4 * k, Math.max(9, 13 * k)); }
      const m = q('circle.bb-wf').map(F.box)[0]; if (m) { dashed(p, [m.cx, m.cy], [m.cx, at(0, 322)[1]], C.hot, 2.6, p.B); p.dot(m.cx, m.cy, Math.max(6, 8 * k), C.hot); }
    }],
    // What was sampled is what comes out: a whole face, or a crooked one in a corner of the world.
    ['.ef-f-slice .ef-bb-svg', (p, b, e, F) => {
      const C = p.C, [world, made] = e.querySelectorAll('path'), warm = made.classList.contains('bb-wf'), P = trace(F, made, 6), m = F.box(made), r = Math.min(m.w, m.h) / 2; along(p, trace(F, world, 5), C.line, 3.2); p.fill(P, C.agent);
      for (const c of e.querySelectorAll('circle')) { const d = F.box(c); if (Math.hypot(d.cx - m.cx, (d.cy - m.cy) * 1.2) > r * .5 || d.cy > m.cy + r * .3) p.dot(d.cx, d.cy, Math.max(1.7, d.w * .42), C.paper, p.B); }
      for (const s of [-1, 1]) p.dot(m.cx + s * r * (warm ? .3 : .27), m.cy - r * .1 + (warm ? s * r * .08 : 0), r * (warm ? .13 : .1), C.dark, p.B); warm ? p.bar([m.cx - r * .2, m.cy + r * .33], [m.cx + r * .24, m.cy + r * .22], r * .09, C.dark, { on: p.B }) : p.bar([m.cx - r * .13, m.cy + r * .2], [m.cx + r * .13, m.cy + r * .2], r * .06, C.dark, { on: p.B });
    }],

    // Scenes: an empty element that says which one (data-sc), standing on its ground.
    ['[data-sc]', (p, b, e) => SCENES[e.dataset.sc](p, b, p.C)],
    ['.ws-stamp', (p, b, e) => p.turn(b.cx, b.cy, -.1, () => frame(p, { x: -e.offsetWidth / 2, y: -e.offsetHeight / 2, w: e.offsetWidth, h: e.offsetHeight }, p.C.hot, 5))],

    // The same ruler for both. One of them does not fit on it: all there is to see is its chin.
    ['.sm-ruler .sm-svg', (p, b) => {
      const C = p.C, k = b.w / 640, at = (x, y) => [b.x + x * k, b.y + y * k], w = Math.max(3.2, 5 * k), R = 470 * k, o = at(385, 96); p.A.save(); p.A.beginPath(); p.A.rect(b.x, b.y, b.w, b.h); p.A.clip(); p.dot(o[0], o[1] - R, R, C.agent); p.A.restore();
      p.flat(at(20, 0)[0], at(626, 0)[0], at(0, 300)[1], k); p.bar(at(41, 300), at(39, 4), w * 1.3, C.line, { seed: 3, on: p.B }); for (let i = 1; i < 25; i++) p.bar(at(42, 300 - i * 12), at(i % 5 ? 55 : 70, 300 - i * 12), Math.max(1.8, 3 * k), C.line, { seed: i, on: p.B });
      dashed(p, at(46, 190), at(620, 189), C.hot, Math.max(2.6, 3.8 * k)); cast(p, 'crowd', ...at(480, 298), k * 1.06);
    }],

    // The records: how many got as far as each step, and the run itself.
    ['.gf-step', (p, b, e) => { const c = e.classList; c.contains('gf-empty') ? voided(p, b, p.C.hot, 3) : ledge(p, b, c.contains('gf-hi') ? p.C.hot : p.C.line, 5, 0); }],
    ['.gf-replay', (p, b) => frame(p, { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 }, p.C.line, 4)],
    ['.gf-say', (p, b, e) => { const own = +e.closest('.gf-pane').dataset.i > 0; p.bar([b.x + 1, b.y + 2], [b.x + 1, b.y + b.h - 2], 5, own ? p.C.agent : p.C.line, { seed: 4 }); if (own) p.agent(b.x + b.w - 20, b.y - 18, 14, { look: [-.6, .5] }); }],
    ['.gf-q', (p, b, e) => p.bar([b.x + 1, b.y + 2], [b.x + 1, b.y + b.h - 2], 5, e.classList.contains('gf-q-muted') ? p.C.line : p.C.agent, { seed: 4 })],

    // A picture on its easel, and the program beside it.
    ['.ef-canvas canvas', (p, b) => frame(p, b, p.C.paper, 7)],
    ['.ef-codebox', (p, b) => frame(p, b, p.C.line, 4)],

    // Charts (.ch, _note-figs.scss): a stretch of the axis, bars, lines, lines across, marks. The first line is the one the
    // figure is about: orange, with the agent on it at the step the slider is at. The second is plain, the third grey.
    ['.ch-late', (p, b) => { for (let x = b.x + 8; x < b.x + b.w - 10; x += 15) p.bar([x, b.y + b.h - 4], [x + 12, b.y + b.h - 22], 2, p.C.faint, { seed: x }); }],
    ['.ch-bar', (p, b) => block(p, b, p.C.paper, p.A, 1.6)],
    ['.ch-rule', (p, b, e) => dashed(p, [b.cx, b.y], [b.cx, b.y + b.h], e.classList.contains('now') ? p.C.hot : p.C.line, 2.8, p.B)],
    ['.ch polyline', (p, b, e, F) => { const m = e.getScreenCTM(); p.path([...e.points].map(q => [m.a * q.x + m.e - F.x, m.d * q.y + m.f - F.y]), 4.4, p.C[SERIES[nth(e, F, '.ch polyline')]]); }],
    ['.ch-key i', (p, b, e, F) => p.bar([b.x - 2, b.cy], [b.x + b.w, b.cy], 4.4, p.C[SERIES[nth(e, F, '.ch-key i')]], { on: p.B })],
    ['.ch-dot', (p, b, e, F) => { const i = nth(e, F, '.ch-dot'); i ? p.dot(b.cx, b.cy, 5, p.C[SERIES[i]], p.B) : face(p, b.cx, b.cy, 9.5, p.C.agent, { look: [.5, 0] }); }],
  ];
  const SERIES = ['hot', 'body', 'line'], nth = (e, F, q) => [...F.host.querySelectorAll(q)].indexOf(e) % 3;
  const trace2 = P => { const o = []; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let j = i > 1 ? 1 : 0; j <= n; j++) o.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); } return o; };

  // ---------- One canvas behind the words of each figure, drawn when the reader comes near, again when it changes ----------
  function figure(host) {
    const cv = document.createElement('canvas'), F = { host }; cv.className = 'ck-under'; cv.setAttribute('aria-hidden', 'true'); host.classList.add('ck'); host.prepend(cv);
    F.box = e => { const r = e.getBoundingClientRect(), x = r.left - F.x, y = r.top - F.y; return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 }; };
    const s = new K.Sheet(cv, p => {
      const o = cv.getBoundingClientRect(); F.x = o.left; F.y = o.top; F.wide = o.width > 640;
      for (const [q, fn] of RULES) for (const e of [...(host.matches(q) ? [host] : []), ...host.querySelectorAll(q)]) { const b = F.box(e); if ((b.w || b.h) && e.checkVisibility()) fn(p, b, e, F); }
    });
    // A slider, a button or a chart that arrives: follow it for as long as things take to settle.
    let end = 0; const settle = () => { const on = end > performance.now(); s.paint(); if (on) requestAnimationFrame(settle); }, stir = () => { const was = end > performance.now(); end = performance.now() + 700; if (!was) requestAnimationFrame(settle); };
    new MutationObserver(m => { if (m.some(x => x.target !== cv && x.target !== host)) stir(); }).observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'd', 'transform'] });
  }
  const near = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { near.unobserve(e.target); figure(e.target); } }, { rootMargin: '900px 0px' });
  document.querySelectorAll('.post-content :is(.ef-box, .gf-ladders, .gf-replay, .gf-curve, .gf-ledger)').forEach(h => near.observe(h));
  // On paper the plain figures.
  let drawn = []; addEventListener('beforeprint', () => { drawn = [...document.querySelectorAll('.ck')]; drawn.forEach(h => h.classList.remove('ck')); }); addEventListener('afterprint', () => drawn.forEach(h => h.classList.add('ck')));
})();
