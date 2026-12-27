/*!
Required Notice: Copyright 2026 Yanjun Chen (https://battam1111.github.io)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
*/
// The line on the home page, as an environment. The ground is whatever the reader draws; the dot is the agent. It knows
// only where it is and how fast it goes, and it can push left, push right or not push, too weakly to climb a slope in
// one go. It learns by Sarsa(lambda) with tile coding (the mountain car of Sutton & Barto, chapter 12, on any ground),
// in the reader's browser: nothing here is recorded beforehand.
// Every step costs 1; the flag ends the try. The coin pays COIN on every touch and pays again once the dot has left it,
// so a coin in the wrong place teaches the dot to shuttle over it and forget the flag.
(function (root) {
  'use strict';
  const N = 129, LEN = 10, DT = 1 / 30, G = 6, F = 1.05, DRAG = .06, VMAX = 5, CAP = 600;
  const TIL = 8, BX = 16, BV = 12, FE = TIL * (BX + 1) * (BV + 1), A = 3, ALPHA = .5 / TIL, LAMBDA = .92, GAMMA = .998;
  const COIN = 150, FLAG = 9.15, START = 4.3, LOW = -.35, HIGH = 2.1, STEEP = 2.4, CURIOUS = .02; // CURIOUS: how often practice tries something at random

  const GROUNDS = [
    [[0, .62], [.7, .66], [1.9, 1.16], [3.3, .62], [4.6, .08], [5.4, .06], [6.7, .52], [8.1, 1.10], [9, 1.22], [LEN, 1.22]],
    [[0, .80], [.9, .84], [2.0, 1.12], [3.2, .34], [4.3, .10], [5.2, .48], [6, .54], [6.9, .20], [7.8, .52], [8.7, 1.02], [LEN, 1.06]],
    [[0, 1.10], [1.2, 1.12], [2.2, .74], [3.4, .15], [4.6, .04], [5.3, .08], [5.8, .40], [6.8, .43], [7.3, .74], [8.1, .77], [8.6, 1.06], [LEN, 1.08]],
    [[0, .86], [1.4, .92], [2.6, 1.16], [3.4, .80], [4.2, .04], [4.8, -.08], [5.5, .16], [6.5, .84], [7.6, .96], [8.8, 1], [LEN, 1]],
  ];
  // The ground k as N heights. Its corners are the numbers above, rounded off.
  const shape = k => { const h = GROUNDS[k % GROUNDS.length], y = new Float32Array(N); for (let i = 0, j = 0; i < N; i++) { const x = i / (N - 1) * LEN; while (x > h[j + 1][0]) j++; const [a, p] = h[j], [b, q] = h[j + 1]; y[i] = p + (q - p) * (x - a) / (b - a); } smooth(y, 1, N - 1, 60); return y; };
  const smooth = (y, a, b, n) => { while (n-- > 0) for (let i = a, p = y[a - 1]; i < b; i++) { const c = y[i]; y[i] = (p + 2 * c + y[i + 1]) / 4; p = c; } };
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  class World {
    constructor(seed = 7) { this.r = rng(seed); this.y = new Float32Array(N); this.s = new Float32Array(N); this.w = new Float32Array(FE * A); this.coin = null; this.tmp = new Int32Array(TIL); this.valley(); this.forget(); }
    // Ready-made grounds; the first is the one it starts with: a hill on the left, a valley, and a plateau on the right where
    // the flag stands. Both ends of each are level, so the line can run on to the edges of the page.
    valley(k = 0) { this.y.set(shape(k)); this.slope(); if (this.hist) this.hist.length = 0; }
    // A ground as 65 letters, for a link; and back.
    pack() { let s = ''; for (let i = 0; i < N; i += 2) s += ABC[Math.round((clamp(this.y[i], LOW, HIGH) - LOW) / (HIGH - LOW) * 63)]; return s; }
    unpack(s) { if (!/^[\w-]{65}$/.test(s)) return false; const h = [...s].map(c => LOW + ABC.indexOf(c) / 63 * (HIGH - LOW)); for (let i = 0; i < N; i++) this.y[i] = i % 2 ? (h[i >> 1] + h[(i >> 1) + 1]) / 2 : h[i >> 1]; smooth(this.y, 1, N - 1, 1); this.slope(); this.hist.length = 0; return true; }
    slope() { for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); this.s[i] = (this.y[b] - this.y[a]) / ((b - a) / (N - 1) * LEN); } }
    at(arr, x) { const u = clamp(x / LEN * (N - 1), 0, N - 1.001), i = u | 0, f = u - i; return arr[i] * (1 - f) + arr[i + 1] * f; }
    // The reader draws from (x0, y0) to (x1, y1): the ground follows the hand, then is smoothed and kept from going steeper than STEEP.
    draw(x0, y0, x1, y1) {
      const u = x => clamp(Math.round(x / LEN * (N - 1)), 0, N - 1), a = u(Math.min(x0, x1)), b = u(Math.max(x0, x1));
      for (let i = a; i <= b; i++) { const x = i / (N - 1) * LEN, k = x1 === x0 ? 1 : clamp((x - x0) / (x1 - x0), 0, 1); this.y[i] = clamp(y0 + (y1 - y0) * k, LOW, HIGH); }
      const y = this.y, d = STEEP * LEN / (N - 1);
      for (let i = b + 1; i < N; i++) y[i] = clamp(y[i], y[i - 1] - d, y[i - 1] + d); for (let i = a - 1; i >= 0; i--) y[i] = clamp(y[i], y[i + 1] - d, y[i + 1] + d);
      smooth(y, Math.max(1, a - 6), Math.min(N - 1, b + 7), 2); this.slope(); this.hist.length = 0;
    }
    // Put the coin at x, or take it away (null). Left with what the coin taught it, it goes on visiting the empty spot for a
    // long while, so taking the coin away also starts the lesson over.
    // spot(): where a coin leads it astray, a low place not far from the start.
    spot() { let x = 4.8, m = 1e9; for (let i = 2; i < 7.6; i += .1) { const d = Math.abs(i - START), v = this.at(this.y, i) + .1 * d; if (d >= .45 && v < m) { m = v; x = i; } } return x; }
    place(x) { this.coin = x; this.hist.length = 0; if (x == null) this.forget(); }
    forget() { this.w.fill(0); this.tries = 0; this.steps = 0; this.hist = []; this.bg = null; }

    feats(x, v, out) { const u = x / LEN * BX, q = (v + VMAX) / (2 * VMAX) * BV; for (let k = 0; k < TIL; k++) out[k] = ((k * (BX + 1) + Math.min(BX, u + k / TIL | 0)) * (BV + 1) + Math.min(BV, q + (k * 3 % TIL) / TIL | 0)) * A; }
    q(f, a) { const w = this.w; let s = 0; for (let k = 0; k < TIL; k++) s += w[f[k] + a]; return s; }
    best(f) { let b = 0, m = -1e9; for (let a = 0; a < A; a++) { const v = this.q(f, a) + this.r() * 1e-4; if (v > m) { m = v; b = a; } } return b; }
    spawn() { return { x: START, v: 0, act: -1, n: 0, got: 0, fresh: true, done: false, f: new Int32Array(TIL), g: new Int32Array(TIL), z: new Float32Array(FE * A), on: new Int32Array(FE * A), m: 0 }; }
    move(st, a) {
      const s = this.at(this.s, st.x), h = Math.sqrt(1 + s * s), v = clamp(st.v + ((a - 1) * F - G * s / h - DRAG * st.v) * DT, -VMAX, VMAX); let x = st.x + v / h * DT; st.v = v;
      if (x < .12) { x = .12; st.v = 0; } else if (x > LEN - .05) { x = LEN - .05; st.v = 0; }
      st.x = x; st.n++; st.done = x >= FLAG; st.hit = false; let r = -1;
      if (this.coin != null) { const d = Math.abs(x - this.coin); if (d < .22 && st.fresh) { r += COIN; st.fresh = false; st.hit = true; st.got++; } else if (d > .42) st.fresh = true; }
      return r;
    }
    // One step of living and learning. True when this try is over.
    step(st) {
      if (st.act < 0) { this.feats(st.x, st.v, st.f); st.act = this.best(st.f); }
      const { f, z, on } = st, w = this.w, r = this.move(st, st.act); this.steps++; let d = r - this.q(f, st.act), b = -1;
      for (let k = 0; k < TIL; k++) for (let a = 0; a < A; a++) { const i = f[k] + a; if (a === st.act) { if (z[i] === 0) on[st.m++] = i; z[i] = 1; } else if (z[i] !== 0) z[i] = 1e-9; }
      if (!st.done) { this.feats(st.x, st.v, st.g); b = st === this.bg && this.r() < CURIOUS ? this.r() * A | 0 : this.best(st.g); d += GAMMA * this.q(st.g, b); }
      let m = 0; const e = GAMMA * LAMBDA, k = ALPHA * d; for (let j = 0; j < st.m; j++) { const i = on[j], v = z[i]; w[i] += k * v; const n = v * e; if (n < .02) z[i] = 0; else { z[i] = n; on[m++] = i; } } st.m = m;
      st.f = st.g; st.g = f; st.act = b;
      if (!st.done && st.n < CAP) return false;
      this.tries++; this.hist.push([st.done ? 1 : 0, st.got]); if (this.hist.length > 20) this.hist.shift(); return true;
    }
    // n steps of practice out of sight
    practise(n) { while (n-- > 0) if (this.step(this.bg || (this.bg = this.spawn()))) this.bg = null; }
    // Which way it has learned to push when it stands still at x: -1 to 1
    lean(x) { this.feats(x, 0, this.tmp); return Math.tanh((this.q(this.tmp, 2) - this.q(this.tmp, 0)) / 4); }
    // The last 20 tries: how many reached the flag, how often each touched the coin
    record() { const n = this.hist.length; return { n, won: this.hist.reduce((s, e) => s + e[0], 0), coins: n ? this.hist.reduce((s, e) => s + e[1], 0) / n : 0 }; }
  }
  root.LineWorld = World; root.LINE = { N, LEN, FLAG, START, CAP, LOW, HIGH, GROUNDS: GROUNDS.length, shape };
  if (typeof module !== 'undefined') module.exports = { World, LINE: root.LINE };
})(typeof window !== 'undefined' ? window : globalThis);

// How things are drawn is in crayon.js, which comes whole from the repo Battam1111/WonkyCrayon: the crayon, the pen and
// the characters. This is what the rest of this file, the figures and the games take from it.
if (window.Crayon) window.LineKit = (({ studio, CAST, clamp, lerp, seg, hash, E }) => ({ studio, CAST, clamp, lerp, seg, io: E.io2, hash, still: matchMedia('(prefers-reduced-motion: reduce)') }))(window.Crayon);

// What the drawings do on a page. The characters act when they are pointed at; the line on the home page is an
// environment the reader can redraw (the first part of this file learns it); a link to a film opens it in place; the character of an essay
// travels with the reader, from the list to the head of the essay and back. Each part looks for its own markup and does
// nothing without it. When nothing happens nothing is drawn.
(function () {
  'use strict';
  if (!window.LineKit || !window.LineWorld) return; // a script did not arrive: the page is whole without them
  const { studio, CAST, clamp, lerp, seg, io, hash, still } = window.LineKit;
  // One event per page view in the visit counter: was the line redrawn, was the coin dropped, which film was opened.
  const told = new Set(), tell = name => { if (told.has(name)) return; told.add(name); try { window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) { /* no counter on this page */ } };

  // The games (assets/js/games) are fetched when somebody asks for one: `src` names what they share and then the game itself.
  const fetchGame = async (name, src) => { if (!window.LineGames?.[name]) await Promise.all(src.split(' ').filter(u => !window.GameKit || !u.includes('/kit.js')).map(u => new Promise((ok, no) => { const c = document.createElement('script'); c.async = false; c.src = u; c.onload = ok; c.onerror = no; document.head.append(c); }))); return window.LineGames[name]; };

  // ---------- Canvases ----------
  const NAMES = ['line', 'faint', 'body', 'eye', 'hot', 'agent', 'dark', 'paper', 'moss', 'leaf', 'shell', 'sun'], sheets = new Set(), todo = new Set(); let raf = 0;
  const next = () => { if (!raf) raf = requestAnimationFrame(tick); };
  // At most two pixels per CSS pixel, and never more than 1.9 million in all.
  const grain = (W, H) => Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.9e6 / Math.max(1, W * H))), inks = el => { const s = getComputedStyle(el); return Object.fromEntries(NAMES.map(n => [n, s.getPropertyValue('--ck-' + n).trim() || '#888'])); };
  // What is out of sight is drawn when the reader comes near it.
  const near = new IntersectionObserver(E => { for (const e of E) if (e.isIntersecting) { near.unobserve(e.target); todo.add(e.target.sheet); next(); } }, { rootMargin: '900px 0px' });
  class Sheet {
    // One in a part of the page that waits to be laid out (site.js) is not measured now, that would lay it out: its size comes with its turn.
    constructor(cv, draw) { this.cv = cv; this.g = cv.getContext('2d'); this.draw = draw; this.live = this.done = false; this.t0 = this.last = this.cost = 0; sheets.add(this); const waits = cv.checkVisibility?.({ contentVisibilityAuto: true }) === false; if (!waits) this.fit(); const b = waits ? null : cv.getBoundingClientRect(); if (b && this.H && b.top < innerHeight && b.bottom > 0) { todo.add(this); next(); } else { cv.sheet = this; near.observe(cv); } new ResizeObserver(() => { if (this.fit() && this.done) this.paint(); }).observe(cv); }
    fit() { const b = this.cv.getBoundingClientRect(), W = this.W = Math.round(b.width), H = this.H = Math.round(b.height); this.r = grain(W, H); const w = Math.max(1, Math.round(W * this.r)), h = Math.max(1, Math.round(H * this.r)); if (w === this.w && h === this.h) return false; this.w = this.cv.width = w; this.h = this.cv.height = h; this.tint(); return true; }
    tint() { this.ink = inks(this.cv); }
    // Time is kept here and nowhere else: t, seconds since the drawing began to move (0 when it stands still), and dt, how long
    // since it was last drawn, never less than nothing and never more than 80 ms. A stage that grew when a game began used to
    // be drawn once more at 0, in the middle of it: time went back forty seconds, and a number that was still bouncing came
    // out larger than the screen.
    paint(t = this.live && this.t0 ? (performance.now() - this.t0) / 1000 : 0) { if (!studio.ready()) { todo.add(this); next(); return; } this.done = true; if (!this.W || !this.H) return; const from = performance.now(); this.dt = this.live ? clamp(t - (this.was ?? t), 0, .08) : 0; this.was = t; studio(this, p => this.draw(p, t, this), Math.floor(t * 8) % 6); this.cost = this.cost * .9 + (performance.now() - from) * .1; }
    play() { if (!this.live) { this.live = true; this.t0 = 0; } next(); }
    stop() { this.live = false; }
  }
  function tick(now) {
    raf = 0; if (!studio.ready()) { next(); return; } let any = false; const from = performance.now(); for (const s of todo) { todo.delete(s); if (!s.done) s.paint(); if (performance.now() - from > 6) break; } // the first drawing of each, a few per frame
    // A slow device draws fewer frames: drawing never takes more than a quarter of the time.
    for (const s of sheets) if (s.live) { any = true; if (!s.t0) s.t0 = now; if (now - s.last >= Math.max(s.gap || 60, s.cost * (s.keen ? 1.6 : 4)) && (s.keen || now - rolled > 150)) { s.last = now; s.paint((now - s.t0) / 1000); } } // keen: somebody is steering, so every frame counts; the others hold still while the page scrolls
    if (todo.size || any && !document.hidden) next();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) next(); });
  const again = new Set(), redo = () => { for (const s of sheets) { s.tint(); if (s.done) s.paint(); } for (const f of again) f(); }; // the other theme: other colours
  new MutationObserver(redo).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  // While the page is scrolling nobody starts to act: that would be drawing just when the browser has its hands full.
  let rolled = -1e9; addEventListener('scroll', () => { rolled = performance.now(); }, { passive: true }); const calmly = f => { const d = 160 - (performance.now() - rolled); if (d > 0) setTimeout(calmly, d + 20, f); else f(); };
  Object.assign(window.LineKit, { Sheet, scene, puff, tell }); // figs.js draws the figures of an essay on these, and assets/js/games the games

  // ---------- A character on its stretch of the line: <canvas data-who="crowd">. Without a name, the line alone ----------
  const ACT = 2.2;
  function cast(cv) {
    const who = CAST[cv.dataset.who], owner = cv.closest('[data-acts]') || cv; let act = false, from = 0, to = 1, rest = 0, now = 0; // the act runs from 0 to 1 and rests at 0; a game may stop it half way (hold) and let it go on later
    const s = new Sheet(cv, (p, t, S) => {
      const k = Math.min(S.H / 142, S.W / 150), y = who ? S.H - 20 * k : S.H / 2, u = now = act && S.live ? clamp(from + t / ACT, 1e-4, to) : rest; if (!who || !who.own) p.flat(0, S.W, y); if (!who) return;
      for (const g of [p.A, p.B]) { g.translate(S.W / 2, y - 1.5); g.scale(k, k); } who(p, u < 1 ? u : 0, Math.floor(t * 15) / 15, S.W / 2 / k); if (act && u >= to) { act = false; rest = to < 1 ? to : 0; S.stop(); }
    });
    if (!who) return; const run = (a, b) => { from = a; to = b; if (still.matches) { rest = b < 1 ? b : 0; s.paint(); } else { act = true; s.stop(); s.play(); } };
    cv.hold = v => { if (v !== (act && to < 1 ? to : rest)) run(v ? Math.min(now, v) : now, v || 1); }; const go = cv.act = e => { if (!act && !rest && !still.matches && !(e && owner.classList.contains('is-played'))) run(0, 1); }; owner.addEventListener('pointerenter', go); owner.addEventListener('focusin', go); // while a game is on beside it, it only acts when the game says so
    if (!('quiet' in cv.dataset)) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(calmly, 200 + 160 * (+cv.dataset.turn || 0), go); } }, { threshold: .9 }).observe(cv);
  }

  // ---------- The line as a world: the ground, the flag, the one who waits beside it, and the coin ----------
  // lean(x) says which way somebody pushes from there: the strokes under the line lean that way.
  function land(p, S, G, w, t, lean) {
    const { LINE } = window, C = p.C, g = x => w.at(w.y, x), n = 160, P = [[-20, G.Y(g(0))]]; for (let i = 0; i <= n; i++) P.push([G.X(i / n * LINE.LEN), G.Y(g(i / n * LINE.LEN))]); P.push([S.W + 20, G.Y(g(LINE.LEN))]); p.path(P, G.small ? 4 : 5, C.line);
    const m = G.small ? 24 : Math.round(G.cw / 23.6), L = G.low ? 9 : 12, D = G.low ? 10 : 13; for (let i = 0; i < m; i++) { const x = (i + .5) / m * 9.7 + .1, a = lean(x) * .85, X = G.X(x), Y = G.Y(g(x)) + D; p.bar([X - Math.sin(a) * L * .5, Y + (1 - Math.cos(a)) * L], [X + Math.sin(a) * L * .5, Y + L], 2.4, C.faint, { seed: i }); }
    for (const [x0, d, y] of [[G.X(LINE.LEN) + 24, 34, g(LINE.LEN)], [G.X(0) - 24, -34, g(0)]]) for (let x = x0; x > 0 && x < S.W; x += d) p.bar([x + 4, G.Y(y) + D], [x - 4, G.Y(y) + D + 9], 2.4, C.faint, { seed: x });
    const fx = G.X(LINE.FLAG), fy = G.Y(g(LINE.FLAG)), fh = G.small ? 40 : G.low ? 48 : 58, z = fh / 58, wv = Math.sin(t * 5) * 2; p.bar([fx, fy], [fx, fy - fh], 3.6, C.body, { seed: 4 }); p.fill([[fx + 1, fy - fh], [fx - 25 * z, fy - fh + 9 * z + wv], [fx + 1, fy - fh + 19 * z]], C.hot);
  }
  // Whoever waits beside the flag, h tall, feet at (x, y); on a phone there is just room for them between the flag and the edge.
  const POST = G => G.small ? 9.86 : 9.62, TALL = G => G.small ? 36 : G.low ? 62 * 48 / 58 : 62, wait = (p, x, y, h, o) => p.ren({ x, y, h, hop: o.hop || 0, dir: -1, arms: o.glad ? .8 : 0, up: .95, look: [-1, o.glad ? .2 : .6], blink: o.blink, sq: o.sq || 1 });
  // The coin, and how high it jumps b seconds after it was touched.
  const coin = (p, x, y) => { p.dot(x, y, 12, p.C.sun); p.fill([[x - 4, y - 4], [x + 4, y - 4], [x + 4, y + 4], [x - 4, y + 4]], p.C.dark, p.B); }, toss = b => b < .45 ? Math.sin(b / .45 * Math.PI) * 16 : 0;
  function scene(p, S, G, w, t, o) {
    const g = x => G.Y(w.at(w.y, x)), x = POST(G); land(p, S, G, w, t, o.lean); wait(p, G.X(x), g(x), TALL(G), { ...o, blink: (t % 3.4) < .1 && S.live }); if (w.coin != null) coin(p, G.X(w.coin), g(w.coin) - G.R - 20 - toss(o.bounce));
  }
  // The breath of somebody who pushes.
  function puff(p, x, y, R, push, t) { for (let i = 0; i < 3; i++) { const d = R + 5 + i * 6 + 3 * hash(Math.floor(t * 15) + i); p.bar([x - push * d, y + R * .5 - i * 4], [x - push * (d + 7), y + R * .5 - i * 4 + 2], 2.2, p.C.faint, { seed: i + 1 }); } }

  // ---------- Things that move by themselves ----------
  // What lives on the line is drawn once and then carried about by the browser. Each thing is a sheet: a row for each of its
  // poses, a column for each tremble of the crayon, behind a window the size of one of them. Where the window is, which row
  // and which column are animations of `transform`, handed over a second or two at a time; the browser plays them apart from
  // the page, at the pace of the screen. So nothing is drawn while the dot runs, and it runs evenly however busy the page is.
  const TREMBLES = 4, FRAME = 1000 / 30, now = () => document.timeline.currentTime || 0, div = at => at.appendChild(document.createElement('div')), plate = at => { const cv = at.appendChild(document.createElement('canvas')); return { cv, g: cv.getContext('2d') }; };
  const etch = (P, W, H, L, draw, boil = 0) => { Object.assign(P, L); const w = Math.max(1, Math.round(W * P.r)), h = Math.max(1, Math.round(H * P.r)); if (w !== P.w || h !== P.h) { P.w = P.cv.width = w; P.h = P.cv.height = h; } P.cv.style.width = w / P.r + 'px'; P.cv.style.height = h / P.r + 'px'; studio(P, draw, boil); }; // L: how fine the drawing is and its colours
  // One after another with nothing in between, each as long as the others. steps() would say the same, but Safari does not play that apart from the page.
  const jumps = T => { const K = [], n = T.length; T.forEach((t, i) => { if (i && t === T[i - 1]) K[K.length - 1].offset = (i + 1) / n; else K.push({ offset: i / n, transform: t }, { offset: (i + 1) / n, transform: t }); }); return K; };
  const shake = (o, el, way, size) => { const T = Array.from({ length: TREMBLES }, (_, k) => `${way}(${-k * size}px)`); if (o.by === T[1]) return; const on = o.tremble?.playState === 'running'; o.tremble?.cancel(); o.by = T[1]; o.tremble = el.animate(jumps(T), { duration: TREMBLES * 125, iterations: Infinity }); if (!on) o.tremble.pause(); }; // from one drawing to the next, eight a second
  class Puppet {
    constructor(at) { this.box = div(at); this.box.className = 'puppet'; this.box.hidden = true; /* until it has a place */ this.pose = div(this.box); this.sheet = div(this.pose); this.P = plate(this.sheet); this.a = {}; }
    // The window is W by H with the thing's own (0, 0) at (ox, oy) in it; draw(p, row, column) draws one.
    draw(L, W, H, ox, oy, rows, draw) {
      const px = v => Math.ceil(v * L.r) / L.r; W = px(W); H = px(H); Object.assign(this, { H, ox, oy }); this.box.style.width = W + 'px'; this.box.style.height = H + 'px';
      etch(this.P, W * TREMBLES, H * rows, L, p => { for (let r = 0; r < rows; r++) for (let c = 0; c < TREMBLES; c++) p.turn(c * W + ox, r * H + oy, 0, () => draw(p, r, c)); }); shake(this, this.sheet, 'translateX', W);
    }
    // Where it is and in which row, one of each for every FRAME from the moment `from` on. The last ones stay; the next call takes over from this one wherever it is.
    go(way, rows, from) {
      const n = way.length - 1, R = rows.map(r => `translateY(${-r * this.H}px)`); this.play('box', way.map(([x, y]) => ({ transform: `translate(${(x - this.ox).toFixed(2)}px,${(y - this.oy).toFixed(2)}px)` })), n, from);
      this.play('pose', [...jumps(R.slice(0, n)), { offset: 1, transform: R[R.length - 1] }], n, from);
    }
    play(part, K, n, from) {
      let a = this.a[part]; const end = K[K.length - 1].transform; this[part].style.transform = end; if (K.every(k => k.transform === end)) { a?.cancel(); return; }
      const duration = n * FRAME; if (a) { a.effect.setKeyframes(K); a.effect.updateTiming({ duration }); } else a = this.a[part] = this[part].animate(K, { duration, fill: 'both' }); a.startTime = from;
    }
  }

  // ---------- The line as an environment: <… data-env> with a canvas, the words beside it and their strings ----------
  // The canvas takes the hand of the reader, and a game draws on it; what lives on the line lies over it (.env__live).
  const AHEAD = 60, LEAD = 500; // its life is worked out so many shots ahead, and further when there are only so many milliseconds left
  const POSES = [[-1, [-1, -.15]], [1, [1, -.15]], [0, [-1, -.15]], [0, [1, -.15]], [0, [0, -.06]], [0, [.7, -.2]], [0, [0, 0], true]]; // the dot: which way it pushes, where it looks, whether its eyes are shut
  function env(root) {
    const { LineWorld: World, LINE } = window, q = s => root.querySelector(s), cv = q('canvas'), box = q('[data-width]') || root, T = JSON.parse(q('script').textContent), say = q('[data-say]'), send = q('[data-do=share]'), door = q('[data-do=turn]');
    const live = document.createElement('div'), soil = {}, strip = div(live), LAND = Array.from({ length: TREMBLES }, () => plate(strip)), who = new Puppet(live), money = new Puppet(live), dot = new Puppet(live), chalk = new Puppet(live), moving = [soil, who, money, dot]; live.className = 'env__live'; live.hidden = true; live.setAttribute('aria-hidden', 'true'); cv.after(live);
    const w = new World(11), link = /[#&]ground=([\w-]{65})/.exec(location.hash); let given = !!link && 'shared' in root.dataset && w.unpack(link[1]), mine = false, ever = false, kind = 0;
    let st = w.spawn(), mode = 'try', since = 0, wins = 0, calm = 0, bounce = 9, age = 0, shots = [], t0 = 0; // its life as far as it has been worked out: st is the dot at the last of the shots, and the first of them was on the screen at t0
    let W, H, G, L, leans = [], ready = false, stale = false, awake = false, seen = false, close = false, clock = 0, last = 0, beats = 0, timer = 0, follow = 0, lesson = 0; // stale: the ground is not as it was drawn; close: it is in view; follow: the ground is being drawn right now
    let hand = null, drew = false, hover = null, ghost = null, shown = '', guest = null, met = false, eye = null, s = null; // guest: a game is on, on the sheet s; met: the reader has seen the dot reach the flag; eye: where the dot looks, when the pointer is on it
    const geo = S => { const b = box.getBoundingClientRect(), c = cv.getBoundingClientRect(), cw = b.width, x0 = b.left - c.left, small = cw < 600, low = small || S.H < 230, foot = low ? 42 : 56, k = Math.min(cw / LINE.LEN * (small ? 1.62 : 1), (S.H - foot - (low ? 62 : 82)) / 1.22), base = S.H - foot; return { x0, cw, k, base, small, low, R: small ? 11 : low ? 13 : 15, X: x => x0 + x / LINE.LEN * cw, Y: y => base - y * k }; };
    // What the paragraph says: the coin is there; and, once it really has gone astray, that it has.
    let said = 'plain'; const words = k => { if (k === said) return; said = k; const had = root.contains(document.activeElement) && document.activeElement.closest('[data-when]'); for (const p of root.querySelectorAll('[data-when]')) p.hidden = p.dataset.when !== k; if (had) q('[data-when]:not([hidden]) button').focus({ preventScroll: true }); };
    const text = () => {
      const r = w.record(), good = r.n >= 10 && r.won >= .9 * r.n; if (r.won) ever = true; if (w.coin == null) words('plain'); else if (r.n >= 10 && r.coins >= 3 && r.won < .2 * r.n) words('bent'); else if (said !== 'bent') words('coin'); if (said === 'bent') met = true;
      const key = !r.n ? given ? 'given' : 'first' : w.coin != null && r.coins >= 2 && r.won < .2 * r.n ? 'coin' : good && mine ? 'mine' : r.won ? 'some' : ever ? 'none' : 'never', s = T[key].replace('{n}', String(w.tries).replace(/\B(?=(\d{3})+$)/g, ',')).replace('{k}', key === 'coin' ? Math.round(r.coins) : r.won).replace('{m}', r.n);
      if (s !== shown) say.textContent = shown = s; if (send) send.hidden = !(good && mine); if (door) door.hidden = !met;
    };

    // ---------- What it looks like ----------
    const measure = () => { const b = cv.getBoundingClientRect(); W = Math.round(b.width); H = Math.round(b.height); G = geo({ H }); L = { r: grain(W, H), ink: inks(cv) }; Object.assign(live.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: W + 'px', height: H + 'px' }); };
    // The ground is four drawings of the same, one under the other; the strokes under the line lean the way it has learned to push by now.
    const slant = () => Array.from({ length: 20 }, (_, i) => w.lean(.25 + i / 2)), ground = (k, boil = k) => etch(LAND[k], W, H, L, p => land(p, { W }, G, w, boil * Math.PI / 10, x => w.lean(x)), boil);
    const stack = () => { const tall = Math.ceil((H + 2) * devicePixelRatio) / devicePixelRatio; LAND.forEach((P, k) => { P.cv.style.top = k * tall + 'px'; }); shake(soil, strip, 'translateY', tall); leans = slant(); stale = live.hidden = false; }, lay = () => { LAND.forEach((P, k) => ground(k)); stack(); };
    const face = () => dot.draw(L, 2 * G.R + 64, 2 * G.R + 16, G.R + 32, G.R + 8, POSES.length, (p, r, c) => { const [push, look, shut] = POSES[r]; if (push) puff(p, 0, 0, G.R, push, (c + .5) / 15); p.agent(0, 0, G.R, { look: eye || look, blink: shut }); });
    const others = () => { const h = TALL(G); who.draw(L, 1.3 * h, 1.34 * h, .65 * h, 1.26 * h, 4, (p, r) => wait(p, 0, 0, h, { blink: r === 1, glad: r === 2, sq: r === 3 ? .9 : 1 })); money.draw(L, 40, 40, 20, 20, 1, p => coin(p, 0, 0)); chalk.draw(L, 40, 52, 9, 46, 1, p => p.stick(0, 0)); };
    // Where each of them is at a shot, on the ground as it is now.
    const g = x => w.at(w.y, x), place = s => {
      let { x } = s.st, y = g(x), lift = 0; if (s.mode === 'back') { const u = io(seg(s.since, .08, .55)); y = lerp(y, g(LINE.START), u); x = lerp(x, LINE.START, u); lift = 70 * Math.sin(Math.PI * u); } if (s.mode === 'cheer') lift = Math.abs(Math.sin(s.since * 9 + .6)) * 12;
      const an = Math.atan(w.at(w.s, x) * G.k / (G.cw / LINE.LEN)); return [G.X(x) - Math.sin(an) * G.R * (s.mode === 'try' ? 1 : .4), G.Y(y) - Math.cos(an) * G.R - 1 - lift];
    };
    const show = () => {
      dot.box.hidden = who.box.hidden = false; dot.go(shots.map(place), shots.map(s => s.pose), t0); const X = G.X(POST(G)), Y = G.Y(g(POST(G))); who.go(shots.map(s => [X, Y - (s.mode === 'cheer' ? Math.abs(Math.sin(s.since * 9)) * 8 : 0)]), shots.map(s => s.face), t0);
      money.box.hidden = w.coin == null; if (w.coin == null || !awake) money.tremble.pause(); else money.tremble.play(); // an animation of something that is not there cannot leave the page alone: it wakes it at every frame
      if (w.coin != null) money.go(shots.map(s => [G.X(w.coin), G.Y(g(w.coin)) - G.R - 20 - toss(s.bounce)]), [0], t0);
    };
    // The crayon: in the reader's hand, in ours when it redraws by itself, or resting on the line under the pointer.
    const point = () => { const x = clamp(((hover ?? 0) - G.x0) / G.cw * LINE.LEN, 0, LINE.LEN), P = hand ? [hand[2], hand[3]] : ghost ? [G.X(ghost.x), G.Y(w.at(ghost.y, ghost.x))] : hover != null ? [G.X(x), G.Y(g(x)) - 3] : null; chalk.box.hidden = !P; if (P) chalk.go([P], [0], 0); };

    // ---------- Its life ----------
    // The dot in sight lives at sixty steps a second. A shot is a thirtieth of one: how things stand, and what there is to see.
    const shot = () => { const glad = mode === 'cheer' || mode === 'rest' && st.done, shut = n => mode !== 'rest' && age % n < .1; return { mode, since, wins, calm, bounce, age, st: { x: st.x, v: st.v, n: st.n, got: st.got, fresh: st.fresh, done: st.done }, pose: shut(2.9) ? 6 : mode !== 'try' ? glad ? 5 : 4 : st.act === 0 ? 0 : st.act === 2 ? 1 : st.v < -.33 ? 2 : st.v > .33 ? 3 : 4, face: glad ? 2 : calm && !st.done ? 3 : shut(3.4) ? 1 : 0 }; };
    const shoot = (dt = FRAME / 1000) => {
      since += dt; bounce += dt; age += dt;
      if (mode === 'try') for (let i = clamp(Math.round(dt * 60), 1, 5); i > 0; i--) { const over = w.step(st); if (st.hit) bounce = 0; if (over) { since = 0; if (st.done) { wins++; mode = 'cheer'; } else { if (w.coin != null) calm++; mode = calm >= 2 ? 'rest' : 'back'; } break; } }
      else if (mode === 'cheer' && since > .9) { mode = wins >= 3 ? 'rest' : 'back'; since = 0; }
      else if (mode === 'back' && since > .55) { st = w.spawn(); mode = 'try'; since = 0; }
      return shot();
    };
    shots = [shot()];
    // Which shot is on the screen; and back to it from the last one there is: what was to come has yet to be lived, on a ground that may have changed.
    const frame = () => clamp((now() - t0) / FRAME, 0, shots.length - 1), rewind = () => { const i = Math.floor(frame()); t0 += i * FRAME; shots = [shots[i]]; ({ mode, since, wins, calm, bounce, age } = shots[0]); st = Object.assign(w.spawn(), shots[0].st); };
    const ahead = () => { const i = Math.floor(frame()); shots.splice(0, i); t0 += i * FRAME; if (now() - t0 > 2 * FRAME) t0 = now(); while (shots.length <= AHEAD && mode !== 'rest') shots.push(shoot()); show(); }; // when this comes too late the dot has been standing, and goes on from there
    // Ten times a second: it practises out of sight, slowly at first, until it gets there every time, and says how that goes.
    // With a coin on the way it goes on until it rests: a dot that has learned the ground would get there twenty times again
    // before it has once touched the coin, and never find out what the coin is worth.
    let owed = 0, later = 0; const drill = () => { const t = performance.now(); while (owed > 0 && performance.now() - t < 8) { w.practise(Math.min(owed, 250)); owed -= 250; } if (owed > 0) later = setTimeout(drill); }; // on a slow phone in short pieces, with room for a touch between them
    const beat = () => {
      const t = performance.now(), dt = Math.min(.25, (t - last) / 1000), left = (shots.length - 1) * FRAME - (now() - t0); last = t; clock += dt; if (clock > 2 && (w.coin != null && mode !== 'rest' || w.record().won < 20)) { clearTimeout(later); owed = (60 + 520 * Math.min(1, clock / 6)) * 30 * dt | 0; drill(); } if (shots[Math.floor(frame())].st.done) met = true;
      if (!follow && mode === 'rest') { if (left < -300) { text(); doze(); return; } } else if (!follow && left < LEAD) { ahead(); const a = slant(); if (a.some((v, i) => Math.abs(v - leans[i]) > .1)) lay(); }
      if (++beats % 2) text(); timer = setTimeout(beat, 100);
    };
    const doze = () => { awake = false; clearTimeout(timer); clearTimeout(later); for (const o of moving) o.tremble.pause(); };
    const go = () => { if (!ready || guest || !close || still.matches || document.hidden) return; if (stale) lay(); if (!awake) { awake = true; last = performance.now(); for (const o of moving) if (o !== money) o.tremble.play(); timer = setTimeout(beat, 100); } if (ghost) trace(); if (!follow) ahead(); };
    const halt = () => { if (!awake) return; doze(); cancelAnimationFrame(follow); follow = 0; hand = ghost = null; rewind(); show(); };
    const wake = () => { rewind(); if (mode === 'rest') { mode = 'back'; since = 0; } wins = calm = 0; shots = [shot()]; go(); };
    // While the ground is being drawn, by the reader or by the crayon itself, nothing can be worked out ahead: every frame is lived and drawn as it comes.
    const trace = () => {
      if (follow || !awake) return; rewind(); soil.tremble.pause(); soil.tremble.currentTime = 0; stale = true; let was = performance.now();
      follow = requestAnimationFrame(function step(t) {
        if (!hand && !ghost) { follow = 0; lay(); soil.tremble.play(); ahead(); point(); return; } const dt = clamp((t - was) / 1000, .001, .08); was = t;
        if (ghost) { const x = Math.min(LINE.LEN, ghost.x + dt * LINE.LEN / .9); w.draw(ghost.x, w.at(ghost.y, ghost.x), x, w.at(ghost.y, x)); ghost.x = x; if (x >= LINE.LEN) ghost = null; }
        shots = [shoot(dt)]; t0 = now(); ground(0, Math.floor(t / 125) % 6); show(); point(); follow = requestAnimationFrame(step);
      });
    };
    // Without motion: it learns a little at a time, and then stands where that got it. When its last try did not get there, it
    // learns some more, up to four times; with a coin on the way it is not meant to.
    const settle = () => { let goal = w.steps + 90000, more = 4; const id = ++lesson, learn = () => { if (id !== lesson) return; w.practise(3000); if (w.steps < goal) { setTimeout(learn); return; } st = w.spawn(); while (!w.step(st)); if (!st.done && w.coin == null && more-- > 0) { goal = w.steps + 30000; setTimeout(learn); return; } if (st.done) met = true; mode = 'rest'; shots = [shot()]; text(); lay(); show(); }; learn(); };

    // ---------- Hands ----------
    // Drawing with a mouse, a pen or a finger (sideways; up and down still scrolls the page).
    const spot = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, at = e => { const [X, y] = spot(e), Y = clamp(y, 8, H - 14); return [clamp((X - G.x0) / G.cw * LINE.LEN, 0, LINE.LEN), (G.base - Y) / G.k, clamp(X, G.x0, G.x0 + G.cw), Y]; };
    // Is the pointer on the dot itself? Then the dot looks at it, and a press there, without drawing, takes its place (the game "your turn").
    let tap = false; const on = e => { if (!door || !door.isConnected) return null; const f = frame(), i = Math.floor(f), a = place(shots[i]), b = place(shots[Math.min(i + 1, shots.length - 1)]), P = spot(e), d = [0, 1].map(k => P[k] - lerp(a[k], b[k], f - i)); return Math.hypot(...d) < G.R + (e.pointerType === 'mouse' ? 7 : 14) ? d.map(v => clamp(v / G.R, -1, 1)) : null; };
    const look = d => { cv.style.cursor = d ? 'pointer' : ''; if (d || eye) { eye = d; face(); } };
    cv.addEventListener('pointerdown', e => { if (guest || !ready || e.button) return; close = true; tap = !!on(e); cv.setPointerCapture(e.pointerId); hand = at(e); drew = false; ghost = null; look(null); point(); if (!still.matches) wake(); });
    cv.addEventListener('pointermove', e => {
      if (guest || !ready) return; const mouse = e.pointerType === 'mouse'; look(!hand && mouse ? on(e) : null); hover = !eye && mouse ? spot(e)[0] : null;
      if (hand) { const n = at(e); if (Math.abs(n[0] - hand[0]) > .02 || Math.abs(n[1] - hand[1]) > .02) { w.draw(hand[0], hand[1], n[0], n[1]); hand = n; if (!drew) { drew = mine = true; given = ever = false; tell('line-draw'); } if (still.matches) { ground(0); show(); } else trace(); } } point();
    });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { if (guest || !hand) return; hand = null; point(); if (n === 'pointerup' && tap && !drew) DO.turn(); else if (still.matches && drew) settle(); }); cv.addEventListener('pointerleave', () => { if (guest || !ready) return; hover = null; look(null); point(); });

    // The words are the controls.
    const DO = {
      redraw() { kind = (kind + 1) % LINE.GROUNDS; mine = given = ever = false; if (still.matches) w.valley(kind); else ghost = { x: 0, y: LINE.shape(kind) }; tell('line-redraw'); },
      coin() { w.place(w.spot()); bounce = 0; tell('line-coin'); },
      take() { w.place(null); st = w.spawn(); mode = 'try'; clock = 1.6; ever = false; },
      over() { w.forget(); st = w.spawn(); mode = 'try'; clock = 0; ever = false; },
      how(b) { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); q('[data-how]').hidden = !on; },
      async share(b) { const u = new URL(location.href); u.hash = 'ground=' + w.pack(); try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: document.title, url: u.href }); else { await navigator.clipboard.writeText(u.href); b.textContent = T.copied; setTimeout(() => { b.textContent = T.share; }, 2400); } tell('line-share'); } catch (e) { /* the reader closed the sheet */ } },
      // The reader takes the dot's place. The game arrives when it is asked for, and draws on this canvas until it is put away.
      turn() { if (door && door.isConnected) enter('turn', door); },
    };
    // A game takes the line over: it arrives when it is asked for, and draws on this canvas until it is put away. `way` is the
    // button or the link that leads to it and knows where it is; a game that shuts takes that away too.
    async function enter(name, way, link) {
      if (guest || !way) return; guest = {}; hand = ghost = hover = null; if (ready && G) { look(null); point(); } let play; try { play = await fetchGame(name, way.dataset.src); } catch (e) { guest = null; return; }
      halt(); s ||= new Sheet(cv, () => {}); tell('play-' + name); guest = root.game = play({ root, cv, s, w, geo, T: T[name], lang: document.documentElement.lang, link, leave(shut) { guest = null; s.stop(); s.draw = () => {}; s.keen = false; s.paint(); draw(); if (!still.matches) wake(); if (shut) way.remove(); else if (root.contains(way)) way.focus({ preventScroll: true }); } });
    }
    root.addEventListener('click', e => {
      const b = e.target.closest('button[data-do]'); if (!b) return; const d = b.dataset.do; if (d === 'how' || d === 'share' || d === 'turn') { DO[d](b); return; }
      close = true; rewind(); DO[d](b); shots = [shot()]; text(); if (!still.matches) wake(); else { if (ready) { lay(); show(); } settle(); } // whoever presses these is looking, even if the line has half left the screen
    });
    const draw = () => { measure(); lay(); face(); others(); show(); point(); }, fit = () => { const b = cv.getBoundingClientRect(); if (ready && !guest && (Math.round(b.width) !== W || Math.round(b.height) !== H || grain(W, H) !== L.r)) draw(); };
    // The first time the pictures are drawn one after another, the ground before anything that stands on it, so that a touch
    // in between need not wait for all of them.
    const first = () => {
      if (!studio.ready()) { requestAnimationFrame(first); return; } const todo = [() => { measure(); stack(); }, ...LAND.map((P, k) => () => ground(k)), face, others];
      const next = () => { if (!guest && todo.length) { todo.shift()(); setTimeout(next); return; } ready = true; if (guest) return; show(); point(); fit(); if (still.matches) settle(); else go(); }; next();
    };
    root.world = w; text(); first(); again.add(() => { if (ready && !guest) draw(); }); new ResizeObserver(fit).observe(cv);
    // On the home page the paper cards lead here too (<a data-try="whose">), and an address that ends in #turn, #whose or #teachers, the first two with or without something in it.
    if ('shared' in root.dataset) {
      document.addEventListener('click', e => { const a = e.target.closest('a[data-try]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); guest?.close?.(); enter(a.dataset.try, a); });
      const ask = /[#&](turn|whose|teachers)(?:=([\w-]+))?/.exec(location.hash); if (ask) enter(ask[1], ask[1] === 'turn' ? door : document.querySelector(`a[data-try="${ask[1]}"]`), ask[2]);
    }
    // It lives, or the game goes on, while it is in view; back in view after a rest, it has another go.
    new IntersectionObserver(e => { close = e[0].isIntersecting; if (guest) { if (s && close) s.play(); else s?.stop(); } else if (!close) halt(); else if (seen && mode === 'rest') { if (!still.matches) wake(); } else go(); seen ||= close; }, { threshold: .35 }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else if (mode !== 'rest') go(); });
  }

  // ---------- The character at the head of an essay may be the way into a game (_data/games.yml): <button data-game="treat"> over it ----------
  function door(b) {
    const head = b.closest('.stand'), name = b.dataset.game, T = JSON.parse(head.querySelector('script').textContent); let on = false;
    const open = async link => { if (on) return; on = true; try { const play = await fetchGame(name, b.dataset.src); tell('play-' + name); head.game = play({ head, T, lang: document.documentElement.lang, link, leave(shut) { on = false; if (shut) b.remove(); else b.focus({ preventScroll: true }); } }); } catch (e) { on = false; } };
    b.addEventListener('click', () => open()); const ask = new RegExp(`[#&]${name}(?:=([\\w-]+))?(?![\\w=-])`).exec(location.hash); if (ask) open(ask[1]);
  }

  // ---------- Films: <a data-film="c3" href="….mp4"> opens it here, with the whole cast underneath to pick another ----------
  function cinema() {
    const src = document.getElementById('films'); if (!src) return; const { films, words } = JSON.parse(src.textContent), by = new Map(films.map(f => [f.slug, f])), esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); let d, v, now;
    const build = () => {
      d = document.createElement('dialog'); d.className = 'cinema';
      d.innerHTML = `<div class="cinema__room"><video controls playsinline></video><div class="cinema__side"><h2></h2><p><a></a></p></div></div><div class="cinema__row">${films.map(f => `<button type="button" data-slug="${f.slug}" data-acts aria-label="${esc(f.title)}" title="${esc(f.title)}"><canvas data-who="${f.who}" data-quiet aria-hidden="true"></canvas></button>`).join('')}</div><button type="button" class="cinema__close" aria-label="${esc(words.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
      document.body.append(d); v = d.querySelector('video'); d.querySelectorAll('canvas').forEach(cast);
      d.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.slug) show(b.dataset.slug); else if (b || e.target === d || e.target.matches('.cinema__room')) d.close(); });
      d.addEventListener('close', () => { v.pause(); v.removeAttribute('src'); v.load(); history.replaceState(history.state, '', location.pathname + location.search); });
      d.addEventListener('keydown', e => { if (e.target === v || e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const n = films.length; show(films[(films.indexOf(by.get(now)) + (e.key === 'ArrowRight' ? 1 : n - 1)) % n].slug); });
    };
    const show = slug => {
      const f = by.get(slug); if (!f) return false; if (!d) build(); now = slug; const a = d.querySelector('.cinema__side a'); d.setAttribute('aria-label', f.title); d.querySelector('h2').textContent = f.title; a.href = f.href; a.textContent = f.read;
      for (const b of d.querySelectorAll('.cinema__row button')) { const on = b.dataset.slug === slug; if (!on) b.removeAttribute('aria-current'); else { b.setAttribute('aria-current', 'true'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); b.firstChild.act(); } }
      v.poster = f.poster; v.src = f.src; if (!d.open) { d.showModal(); v.focus({ preventScroll: true }); } v.play().catch(() => {}); history.replaceState(history.state, '', '#film=' + slug); tell('film-' + slug); return true;
    };
    document.addEventListener('click', e => { const a = e.target.closest('a[data-film]'); if (a && !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && show(a.dataset.film)) e.preventDefault(); });
    const link = /[#&]film=([\w-]+)/.exec(location.hash); if (link) show(link[1]);
  }

  // ---------- The margins of an essay: its contents start under the line, and a figure that begins beside the film keeps to the column ----------
  function beside() {
    const toc = document.querySelector('.post-toc'), head = document.querySelector('.stand'), f = document.querySelector('.post-content .gf-film'); if (toc && head) toc.style.top = head.offsetTop + head.offsetHeight + 'px'; if (!f) return;
    const end = getComputedStyle(f).position === 'absolute' ? f.getBoundingClientRect().bottom + 16 : -Infinity; for (const g of document.querySelectorAll('.post-content .gf:not(.gf-film)')) g.classList.toggle('is-beside', g.getBoundingClientRect().top < end);
  }

  // ---------- Between pages: the character of an essay is the same one in the list and at the head of the essay ----------
  const essay = u => (/\/blog\/\d{4}\/([^/]+)/.exec(new URL(u, location.href).pathname) || [])[1], cell = s => s && document.querySelector(`[data-acts] a[href*="/${s}/"]`)?.closest('[data-acts]').querySelector('canvas'), stand = () => document.querySelector('.stand__who');
  const carry = (el, vt) => { if (!el || !vt) return; el.style.viewTransitionName = 'who'; vt.finished.finally(() => { el.style.viewTransitionName = ''; }); };
  addEventListener('pageswap', e => { if (e.activation) carry(cell(essay(e.activation.entry.url)) || stand(), e.viewTransition); });
  addEventListener('pagereveal', e => { const from = window.navigation?.activation?.from; carry(stand() || from && cell(essay(from.url)), e.viewTransition); });

  const start = () => { beside(); addEventListener('load', beside); addEventListener('resize', beside); document.addEventListener('laidout', beside); document.fonts?.ready.then(beside); document.querySelectorAll('canvas[data-who], canvas[data-line]').forEach(cast); document.querySelectorAll('[data-env]').forEach(env); document.querySelectorAll('[data-game]').forEach(door); cinema(); };
  // On the first page of a visit the words are painted first and the drawings come right behind them, without waiting for the
  // pictures, the type or anybody else's server; from page to page the character has to be there at once.
  if (document.referrer.startsWith(location.origin + '/')) start(); else requestAnimationFrame(() => setTimeout(start));
})();
