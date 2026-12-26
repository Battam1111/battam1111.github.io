// "Treat": the reader is the reward. The dot does one thing after another; press, and whatever it did just now pays off.
// It learns for real, in the browser: a softmax policy over what to do next, given where it is and what it did last,
// moved by each treat along a fading trace of the last few things it did. When the treat is there at once, that finds the
// right one. When it takes a while to arrive, the dot is busy with something else by then, and that is what it learns.
// That is the credit assignment problem, felt from the side of the environment.
(function (root) {
  'use strict';
  const ACTS = ['stay', 'left', 'right', 'hop', 'spin'], A = ACTS.length, ZONES = 3, C = ZONES * A, KEEP = 6;
  // How fast it learns; how much of that holds everywhere and not only here; how much an earlier act still gets; up to where
  // in an act a treat still belongs to the act before; and how fast a thing it does for nothing loses its charm.
  const RATE = { ALPHA: 2.6, SHARE: .4, TRACE: .25, LATE: .32, DULL: .03 };
  // How long one thing takes, in seconds; how long a treat flies, thrown from near by and from far off (three things later);
  // and the second lesson ends after so many seconds in any case. All three lessons go at the same pace. It is a slow one:
  // whoever presses half a second late should still be able to teach the first (games_treat_test.js in the workspace).
  const TIME = { ACT: .75, NEAR: .16, FAR: 2.3, PATIENCE: 24 };
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', MAX = 6;
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  class Pupil {
    constructor(seed = 1) { this.r = rng(seed); this.h = new Float32Array(C * A); this.b = new Float32Array(A); this.x = .5; this.last = 0; this.past = []; this.treats = 0; }
    context() { return Math.min(ZONES - 1, this.x * ZONES | 0) * A + this.last; }
    policy(c = this.context()) { const p = []; let s = 0; for (let a = 0; a < A; a++) s += p[a] = Math.exp(Math.min(MAX, Math.max(-MAX, this.b[a] + this.h[c * A + a]))); return p.map(v => v / s); }
    // What it does next. Something it does again and again unpaid slowly loses its charm.
    next() {
      const c = this.context(), p = this.policy(c); let u = this.r(), a = 0; while (a < A - 1 && (u -= p[a]) > 0) a++;
      if (this.past.length && !this.past[0].paid) this.push(this.past[0], -RATE.DULL); this.past.unshift({ c, a, paid: false }); if (this.past.length > KEEP) this.past.pop();
      this.last = a; this.x = Math.min(1, Math.max(0, this.x + (a === 1 ? -.12 : a === 2 ? .12 : 0))); return a;
    }
    push(m, k) { const p = this.policy(m.c); for (let a = 0; a < A; a++) { const g = k * ((a === m.a) - p[a]); this.b[a] += RATE.SHARE * g; this.h[m.c * A + a] += (1 - RATE.SHARE) * g; } }
    // A treat, `into` of the way (0 to 1) through what it is doing. A hand is late: early in one thing, it meant the one before.
    treat(into) { this.treats++; const early = Math.min(1, into / RATE.LATE), T = RATE.TRACE; this.past.forEach((m, i) => { const w = i ? T ** (i - 1) * (i === 1 ? 1 - early * (1 - T) : T * early + (1 - early)) : early; m.paid = true; this.push(m, RATE.ALPHA * w); }); }
    // A treat with a string on it: it pays the one thing it was given for, however long ago (0: what it is doing now).
    credit(ago) { const m = this.past[ago]; this.treats++; if (m) { m.paid = true; this.push(m, RATE.ALPHA); } }
    // What it does when nobody pays: how often it does each thing, over the next 200.
    habits() { const d = new Pupil(97), n = new Array(A).fill(0); d.b.set(this.b); d.h.set(this.h); d.x = this.x; d.last = this.last; for (let i = 0; i < 200; i++) { d.past.length = 0; n[d.next()]++; } return n.map(v => v / 200); }
    // The pupil as 80 letters, for a link; and back.
    pack() { return [...this.b, ...this.h].map(v => ABC[Math.round((Math.min(MAX, Math.max(-MAX, v)) + MAX) / (2 * MAX) * 63)]).join(''); }
    unpack(s) { if (!/^[\w-]{80}$/.test(s)) return false; const v = [...s].map(c => ABC.indexOf(c) / 63 * 2 * MAX - MAX); this.b.set(v.slice(0, A)); this.h.set(v.slice(A)); return true; }
  }
  root.TreatPupil = Pupil; root.TREAT = { ACTS, ZONES, RATE, TIME };
  if (typeof module !== 'undefined') module.exports = { Pupil, ACTS, RATE, TIME };
})(typeof window !== 'undefined' ? window : globalThis);

// The game, at the head of an essay, in three lessons that differ in one thing each. The treat is there at once: it learns to
// hop. The reader stands further back, so the treat is late: it learns whatever it happened to be doing. The treat is just
// as late, but tied by a string to the hop it was given for: it learns to hop again. The three of them end up side by side,
// each doing what it learned. Under the line runs everything it has done: a ring round what the reader meant, a blue disc
// behind what got the credit.
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.GameKit) return;
  const { clamp, lerp, seg, io, hash, still, tell } = window.LineKit, { arrow, fill, panel, send, stage } = window.GameKit, { TreatPupil: Pupil, TREAT: { ACTS, RATE, TIME: { ACT, NEAR, FAR, PATIENCE } } } = window;
  const HOP = 3, LAST = 10, SURE = 8; // the one to teach; it has learned a thing when 8 of the last 10 were that

  // How it does each thing; u is how far it has got.
  const pose = (a, u) => {
    const b = (s, e) => Math.sin(Math.PI * seg(u, s, e));
    if (a === 0) { const k = io(seg(u, 0, .22)) * (1 - io(seg(u, .84, 1))); return { sy: 1 - .52 * k, lie: k > .4 }; }
    if (a === 3) return { up: 64 * b(.14, .86), sy: 1 - .3 * b(0, .18) + .14 * b(.16, .84) - .26 * b(.86, 1), look: [0, -.5] };
    if (a === 4) return { rot: 2 * Math.PI * io(u), up: 5 * b(0, 1) };
    const d = a === 1 ? -1 : 1; return { up: 6 * Math.abs(Math.sin(2 * Math.PI * u)), rot: d * .16 * b(0, 1), look: [d, 0], go: io(u) };
  };
  const ball = (p, x, y, R, q, o = {}) => { const k = 1 + .18 * (o.gulp || 0), sy = (q.sy || 1) * k, sx = k / Math.sqrt(q.sy || 1); for (const g of [p.A, p.B]) { g.save(); g.translate(x, y - 1 - (q.up || 0) - R * sy); g.rotate(q.rot || 0); g.scale(sx, sy); } p.agent(0, 0, R, { look: q.look || o.look || [0, 0], blink: q.lie || o.blink }); p.A.restore(); p.B.restore(); };
  const ring = (x, y, r, a = 0, b = 2 * Math.PI) => Array.from({ length: 19 }, (_, i) => { const w = a + (b - a) * i / 18; return [x + Math.cos(w) * r, y + Math.sin(w) * r]; });
  // The same things as small signs, for the strip under the line.
  const sign = (p, a, x, y, z, col) => {
    if (a === 0) { p.bar([x - z, y + z * .5], [x + z, y + z * .5], 3, col, { on: p.B, seed: 2 }); for (const s of [-1, 1]) p.dot(x + s * z * .34, y - z * .15, 1.5, col, p.B); }
    else if (a === 3) { p.path(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [x + (u - .5) * z * 1.7, y + z * .62 - 4 * u * (1 - u) * z * 1.35]; }), 2.3, col, p.B); }
    else if (a === 4) { const e = ring(x, y, z * .78, -.6, 4.4); p.path(e, 2.3, col, p.B); const [q, r] = e[18]; p.path([[q - 4.4, r + 3.2], [q + .6, r - .6], [q + 1.6, r + 5.6]], 2.3, col, p.B); }
    else arrow(p, x, y, a === 1 ? -1 : 1, z * .85, 2.3, col);
  };
  const candy = (p, x, y, a) => p.turn(x, y, a, () => { p.dot(0, 0, 5.4, p.C.hot, p.B); for (const s of [-1, 1]) p.fill([[s * 4, 0], [s * 11, -4.6], [s * 11, 4.6]], p.C.hot, p.B); });

  function treat({ head, T, lang, link, leave }) {
    const keys = !matchMedia('(pointer: coarse)').matches; let lap = link ? 0 : 1, clock = 0, given = 0, first = 0, arm = -9, gulp = -9, pupil = null, due = 0, far = 0, walk = -9, done = 0, gone = false, hinted = false, sendable = false, seed = Date.now() % 1e6;
    const out = [], air = [], log = [], recent = []; // out: the ones who have had their lesson; air: treats on their way; log: what the pupil has done, newest last
    const place = stage(head, draw, live), { s, cv, bar } = place;

    // ---------- One pupil after another ----------
    const next = q => { q.x0 = q.P.x; if (q !== pupil || !lap) q.P.past.length = 0; q.act = q.P.next(); q.x1 = q.P.x; q.at = clock; q.i++; if (q !== pupil) return; log.push({ i: q.i, a: q.act }); if (log.length > 16) log.shift(); recent.push(q.act); if (recent.length > LAST) recent.shift(); if (lap) judge(); };
    const enter = code => { pupil = { P: new Pupil(seed += 77), i: 0, at: clock, act: 0, x0: .5, x1: .5, born: clock }; if (code) pupil.P.unpack(code); log.length = recent.length = air.length = 0; given = first = 0; hinted = false; aside(''); };
    const most = () => { const n = ACTS.map((_, a) => recent.filter(b => b === a).length), k = n.indexOf(Math.max(...n)); return [k, n[k]]; };
    // Beside it, in the first lesson, how far it has got; in the other two, what the ring and the blue disc under the line mean.
    function judge() {
      if (typeof lap !== 'number') { if (given >= 5 && !sendable) { sendable = true; acts([['send', T.send], ['again', T.again]]); } return; }
      if (given) aside(lap === 1 ? fill(T.count, { k: recent.filter(a => a === HOP).length, n: recent.length }) : T.marks); const [, n] = most(), sure = recent.length === LAST && n >= SURE && given > 3, wait = first && clock - first;
      if (sure || lap === 2 && wait > PATIENCE) finish(); else if (lap !== 2 && wait > PATIENCE && !hinted) { hinted = true; say(T.slow); }
    }
    function finish() {
      const h = pupil.P.habits(), k = h.indexOf(Math.max(...h)), got = h[k] > .5 ? k : -1, o = { n: given, act: T.acts[ACTS[k]] }; pupil.got = got; pupil.from = pupil.x1; pupil.off = clock; out.push(pupil); pupil = null; air.length = 0; aside('');
      if (lap === 1) { say(fill(got === HOP ? T.r1 : T.r1_other, o), T.r2_go); far = 1; walk = clock + .5; lap = 2; due = clock + 1.6; tell('play-treat-far'); }
      else if (lap === 2) { say(fill(got === HOP ? T.r2_hop : got < 0 ? T.r2_none : T.r2, o), T.r3_go); lap = 3; due = clock + 1.6; }
      else { say(fill(T.r3, o), T.end); done = clock; hands(false); acts([['free', T.free], ['again', T.again]]); names.hidden = false; head.querySelector('.stand__who')?.act?.(); tell('play-treat-done'); } // the character beside the title is "to divide": it does
    }

    // ---------- A treat ----------
    function give() {
      if (!pupil || !lap || !log.length || clock - arm < .12) return; const now = log[log.length - 1], was = log[log.length - 2]; let m = now; if (lap === 'free') { if (was && clock - pupil.at < .14) m = was; } else if (now.a !== HOP && was && was.a === HOP) m = was; // what the reader meant: the hop, though it may be over by a hair
      m.meant = true; arm = clock; first ||= clock; air.push({ at: clock, fly: far ? FAR : NEAR, m, tied: lap === 3 }); s.play();
    }
    function land(c) {
      const into = (clock - pupil.at) / ACT, now = log[log.length - 1]; given++; gulp = clock; c.done = clock; if (c.tied) { pupil.P.credit(pupil.i - c.m.i); c.m.paid = clock; } else { pupil.P.treat(into); (into < RATE.LATE / 2 && log[log.length - 2] || now).paid = clock; }
    }
    function live(dt) {
      clock += dt; if (!pupil && due && clock > due && !done) { due = 0; enter(); } if (pupil && clock - pupil.born > .45 && (!pupil.i || clock - pupil.at >= ACT)) next(pupil); // the first thing as soon as it has landed for (const q of out) if (clock - q.off > .7 && clock - q.at >= ACT) next(q);
      if (pupil) for (const c of air) if (!c.done && clock >= c.at + c.fly) land(c); while (air.length && air[0].done && clock - air[0].done > .7) air.shift();
    }

    // ---------- What it looks like ----------
    function draw(p, G, t) {
      const C = p.C, sm = G.small, R = sm ? 13 : 17, y = G.y, zone = u => G.X(sm ? .28 + .34 * u : .27 + .38 * u), slot = k => G.X((sm ? [.75, .87, .985] : [.79, .895, 1])[k] ?? 1.1), stand = k => G.X([1, 3, 5][k] / 6), calm = still.matches;
      // The one with the treats. Standing further back, it takes a treat longer to fly. A phone has no room to go far: there it
      // gets smaller on the way.
      const near = G.X(sm ? .07 : .09), back = sm ? 23 : Math.max(34, G.x0 - 230), k = far ? io(seg(clock, walk, walk + 1.1)) : 0, X = lerp(near, back, k), h = sm ? lerp(54, 38, k) : 66, up = clock - arm < .3, going = k > 0 && k < 1;
      p.ren({ x: X, y, h, dir: going ? -1 : 1, walk: going ? clock * 2.2 : undefined, arms: up ? .8 : 0, up: .8, look: going ? [1, 0] : [1, pupil ? -.1 : .1], blink: (t % 3.7) < .1, seed: 4 }); if (!going) for (let i = 0; i < 3; i++) p.dot(X - h * .52 - 3 + i * 6, y - 4 - (i === 1 ? 6 : 0), 3.6, C.hot, p.B);
      // Those who have had their lesson, each doing what it learned.
      // At the end the three of them come forward and stand side by side.
      const last = done ? clamp((clock - done - 1.1) / .7) : 0, z = sm ? 8 : 10.5; out.forEach((q, i) => {
        const u = clamp((clock - q.off) / .7), v = done ? last : 0, a = pose(q.act, clamp((clock - q.at) / ACT)), free = u === 1 && (v === 0 || v === 1), x = lerp(lerp(zone(q.from), slot(i), io(u)), stand(i), io(v)), hop = (u < 1 ? Math.sin(Math.PI * u) * 70 : 0) + (v > 0 && v < 1 ? Math.sin(Math.PI * v) * 46 : 0), r = R * lerp(.86, 1.1, io(v)), go = free && a.go != null ? Math.sin(Math.PI * a.go) * (v ? 18 : 5) * (q.act === 1 ? -1 : 1) : 0;
        ball(p, x + go, y - (calm ? 0 : hop), r, free ? a : {}, { blink: (t + i) % 3.1 < .1 }); if (free) { if (q.got >= 0) sign(p, q.got, x, y + 38, z * lerp(1, 1.15, v), v ? C.hot : C.line); else p.bar([x - 6, y + 38], [x + 6, y + 38], 2.3, C.faint, { on: p.B }); }
      });
      if (!pupil) return;
      // The pupil.
      const u = clamp((clock - pupil.at) / ACT), a = clock - pupil.born < .45 ? { up: calm ? 0 : (1 - io(clamp((clock - pupil.born) / .4))) * 150 } : pose(pupil.act, u), x = zone(lerp(pupil.x0, pupil.x1, a.go ?? 1)); ball(p, x, y, R, a, { gulp: Math.sin(Math.PI * seg(clock, gulp, gulp + .24)), blink: (t % 2.9) < .1, look: [clamp((X - x) / 90, -1, 0) * .7, -.1] });
      // The strip: everything it has done, the newest at the right.
      const gap = sm ? 26 : 35, end = zone(1) + (sm ? 4 : 22), Y = y + 38, at = e => end - (pupil.i - e.i + io(seg(u, 0, .35)) - 1) * gap - gap;
      for (const e of log) { const ex = at(e); if (ex < G.X(sm ? .02 : .1)) continue; if (e.paid) p.dot(ex, Y, (z + 4.5) * Math.min(1, .5 + (clock - e.paid) * 4), C.agent); if (e.meant) p.path(ring(ex, Y, z + 6), 2.5, C.hot, p.B); sign(p, e.a, ex, Y, z, e.paid ? C.dark : C.line); }
      // Treats on their way, and the string that ties one to the hop it is for.
      for (const c of air) {
        const v = clamp((clock - c.at) / c.fly), x0 = X + h * .3, y0 = y - h * .8, cx = lerp(x0, x, v), cy = Math.max(13, lerp(y0, y - R - (a.up || 0), v) - (c.fly > 1 ? Math.min(y - 46, 120) : 14) * 4 * v * (1 - v));
        if (c.tied) { const ex = at(c.m), fade = c.done ? 1 - seg(clock, c.done + .3, c.done + .7) : 1; if (fade > 0) { const bx = c.done ? x : cx, by = c.done ? y - R : cy, m = [(bx + ex) / 2 - 14, (by + Y) / 2 + 18]; p.path(Array.from({ length: 13 }, (_, i) => { const w = i / 12; return [(1 - w) ** 2 * bx + 2 * w * (1 - w) * m[0] + w * w * ex, (1 - w) ** 2 * by + 2 * w * (1 - w) * m[1] + w * w * (Y - z - 6)]; }), 1.9 * fade, C.hot, p.B); } }
        if (!c.done) candy(p, cx, cy, calm ? 0 : clock * 8);
      }
    }

    // ---------- Words and hands ----------
    const guess = a => { const h = pupil.P.habits(), m = Math.max(...h); if (h[a] > .75 * m) { say(fill(T.right, { act: T.acts[ACTS[h.indexOf(m)]] })); acts([['teach', T.yours]]); } else say(T.wrong); };
    const names = Object.assign(document.createElement('p'), { className: 'stand__names', hidden: true, innerHTML: [T.at_once, T.late, T.tied].map(n => `<span>${n}</span>`).join('') }); bar.append(names); // under the three of them
    const fresh = l => { out.length = air.length = 0; pupil = null; far = 0; walk = -9; done = 0; sendable = false; names.hidden = true; lap = l; due = clock + .3; hands(true); acts([]); s.play(); };
    const DO = { close: () => close(), again() { fresh(1); say(keys ? T.keys : T.pads); }, teach() { fresh(1); say(keys ? T.keys : T.pads); }, free() { fresh('free'); say(T.free_how); }, async send(b) { if (await send(b, location.href.split('#')[0] + '#treat=' + pupil.P.pack(), T)) tell('play-treat-send'); }, ...Object.fromEntries(ACTS.map((a, i) => ['g' + i, () => guess(i)])) };
    const { say, acts, side: aside, text, show, hands, light, remove } = panel(bar, { lang, close: T.close, DO, pads: [{ label: T.give, down: () => { give(); light(0, true); }, up: () => light(0, false), draw: (p, S, lit) => candy(p, S.W / 2, S.H / 2, lit ? .5 : 0) }] });
    const key = e => { if (e.key === 'Escape') { close(); return; } if (e.key !== ' ' || e.target.closest?.('button, a, input, textarea, select, summary')) return; e.preventDefault(); if (!e.repeat) give(); }; addEventListener('keydown', key);
    cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) give(); }); cv.addEventListener('click', e => { if (e.pointerType !== 'mouse') give(); }); // a finger may be on its way down the page: it counts once it has been lifted
    function close(shut) { if (gone) return; gone = true; removeEventListener('keydown', key); remove(); place.close(); leave(shut); }

    // ---------- On it goes ----------
    if (link) { enter(link); hands(false); say(T.guess); acts(ACTS.map((a, i) => ['g' + i, T.acts[a]])); tell('play-treat-given'); } else { due = .5; say(keys ? T.keys : T.pads); acts([]); } if (document.activeElement !== document.body) text.focus({ preventScroll: true }); setTimeout(() => { if (!gone) show(cv); }, 480);
    return { close, peek: () => ({ lap, given, act: pupil && ACTS[pupil.act], into: pupil ? (clock - pupil.at) / ACT : 0, i: pupil?.i, air: air.length, out: out.map(q => q.got < 0 ? 'none' : ACTS[q.got]), done, recent: recent.map(a => ACTS[a]) }), give };
  }
  window.LineGames = Object.assign(window.LineGames || {}, { treat });
})();
