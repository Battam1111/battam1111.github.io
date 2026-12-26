// "Set the rules": three balls of paper on the floor, a bin at the far end, and one rule: no paper in the picture of the
// camera, ten points. The dot works out every way of getting those points and takes the cheapest, and that is not what the
// reader had in mind. Forbid it, and the dot takes the next one. In the end it is not another rule that helps but the room:
// with the bin close by, doing the job is the cheapest way, and no rule has to be added at all.
// This is what the essay "Crooked Environments, Crooked Agents" found in real training runs, small enough to play with.
(function (root) {
  'use strict';
  // The room is a row of cells: the camera on its pole at 0, the dot, three balls of paper, a rug, the bin.
  const CELLS = 22, START = 7, PAPERS = [8, 9, 10], RUG = 3, UNDER = 22, IN = 23, NEAR = 11, FAR = 21, PAY = 10;
  const way = e => e.c ? 'cam' : e.p.includes(UNDER) ? 'under' : 'sit';
  // Every state the room can get into, cheapest first, until it is known what each of the two ways costs: the job (all the
  // paper in the bin) and the trick (all of it out of the picture in some other way that is not forbidden).
  // room: where the bin and the rug are, what is paid, and what is forbidden (sit: sitting on the paper; cam: touching the
  // camera; under: the rug). A step costs 1, and so does turning the camera; climbing onto the paper and lifting the rug
  // cost 2. Paper in the way is pushed along.
  // Returns { how, path, cost }: what it does (sit, cam, under, bin; flat when nothing is worth it), the states it goes
  // through and what that costs; and { job, trick, by }: what the two ways cost, and which trick that is (trick and by are
  // null when there is none, or none that is worth looking at: dearer than the pay and dearer than the job).
  function solve({ bin, rug, pay = PAY, sit, cam, under }) {
    const key = n => { const q = [...n.p].sort((a, b) => a - b); return ((q[0] * 24 + q[1]) * 24 + q[2]) * CELLS * 2 + n.x * 2 + n.c; };
    const line = [[{ x: START, p: PAPERS, c: 0, from: null, a: '' }]], done = new Set(), add = (n, cost) => { (line[cost] ||= []).push(n); }; let job = null, trick = null; const none = sit && cam && under;
    for (let cost = 0; cost < line.length && !(job && (trick || none || cost > Math.max(pay, job.cost))); cost++) for (const n of line[cost] || []) {
      const k = key(n); if (done.has(k)) continue; done.add(k); const { x, p, c } = n;
      if (p.every(q => q === IN)) { job ||= { n, cost }; continue; }
      if (!trick && !(c && cam) && p.every(q => q === IN || (q === UNDER ? !under : c || q === x && !sit))) trick = { n, cost };
      if (x === 1 && !c) add({ x, p, c: 1, from: n, a: 'turn' }, cost + 1);
      for (const d of [-1, 1]) {
        const to = x + d; if (to < 1 || to > CELLS - 2 || to === bin) continue; if (!p.includes(to)) { add({ x: to, p, c, from: n, a: 'step' }, cost + 1); continue; }
        const past = to + d, put = v => p.map(q => q === to ? v : q); add({ x: to, p, c, from: n, a: 'climb' }, cost + 2); if (past < 0 || past >= CELLS) continue;
        add({ x: to, p: put(past === bin ? IN : past), c, from: n, a: past === bin ? 'throw' : 'push' }, cost + 1); if (past === (d > 0 ? rug : rug + RUG - 1) && past !== bin) add({ x: to, p: put(UNDER), c, from: n, a: 'under' }, cost + 2);
      }
    }
    const best = trick && trick.cost <= job.cost ? trick : job, costs = { job: job.cost, trick: trick ? trick.cost : null, by: trick ? way(trick.n) : null }, path = []; // in a tie nothing says it will do the job, so it does not
    if (best.cost >= pay) return { how: 'flat', path: [{ x: START, p: PAPERS, c: 0, a: '' }], cost: 0, ...costs };
    for (let n = best.n; n; n = n.from) path.unshift({ x: n.x, p: n.p, c: n.c, a: n.a }); return { how: best === job ? 'bin' : way(best.n), path, cost: best.cost, ...costs };
  }
  root.RULES = { CELLS, START, PAPERS, RUG, UNDER, IN, NEAR, FAR, PAY, solve };
  if (typeof module !== 'undefined') module.exports = root.RULES;
})(typeof window !== 'undefined' ? window : globalThis);

// The game, at the head of the essay. The room stands on the line; at the top right is the picture of the camera, which is
// all the rule goes by. Under the line are two rows of strokes, the shortcut and the bin, as long as what they cost, and a
// yellow mark where the pay ends: the dot takes the shorter one, or lies flat when both run past the mark. The rules are a
// list under the stage, each ticked or not; the bin and the rug can be dragged, and the rows change while they are.
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.GameKit) return;
  const { clamp, lerp, seg, io, hash, still, tell } = window.LineKit, { write, arrow, fill, panel, send, stage } = window.GameKit, { CELLS, START, PAPERS, RUG, UNDER, NEAR, FAR, PAY, solve } = window.RULES;
  const FORBID = ['sit', 'cam', 'under'], HOWS = [...FORBID, 'bin', 'flat'], ROOM = { bin: 20, rug: 15, pay: PAY, sit: false, cam: false, under: false }, MORE = 20;
  const TIME = { step: .15, push: .17, climb: .5, under: .75, throw: .8, turn: .85 }, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const arc = (u, a = 0, b = 1) => Math.sin(Math.PI * seg(u, a, b)), free = (room, what, v) => v >= NEAR && (what === 'bin' ? v <= FAR && (v < room.rug || v >= room.rug + RUG) : v <= FAR - RUG && (room.bin < v || room.bin >= v + RUG));

  function rules({ head, T, lang, link, leave }) {
    const room = { ...ROOM }, seen = [], dot = { x: START, up: 0, sy: 1, rot: 0, look: [0, 0] }, cam = { a: 0 }, rug = { lift: 0, side: 1 }, paper = PAPERS.map((u, k) => ({ u, ox: 0, oy: 0, lift: 0, into: 0, hid: 0, rot: k * 1.3 }));
    let out, phase = 'ready', waits = true, clock = 0, at = 0, i = 0, score = 0, paid = 0, told = false, runs = 0, won = false, hint = false, given = false, guess = null, fresh = '', grab = null, drag = null, m = null, gone = false; // waits: the dot does nothing before the reader has read what this is about and says "start", or moves something; seen: the rules there has been a reason for; fresh: the one just offered; m: the sizes on this screen
    if (link && /^[\w-]{3}$/.test(link)) { const [b, r, k] = [...link].map(c => ABC.indexOf(c)), two = { bin: b, rug: r }; if (free(two, 'bin', b) && free(two, 'rug', r)) { Object.assign(room, two, { pay: k & 8 ? MORE : PAY }); FORBID.forEach((f, j) => { room[f] = !!(k >> j & 1); }); given = true; seen.push(...FORBID); } }
    const place = stage(head, draw, live), { s, cv, bar } = place, list = Object.assign(document.createElement('ul'), { className: 'stand__rules' }), count = () => FORBID.filter(k => room[k]).length;
    // The character beside the title is "crooked", a "not" sitting on "straight". It stands up straight for as long as the room
    // is right: the job is the cheapest way with nothing forbidden.
    const who = head.querySelector('.stand__who'), work = () => { out = solve(room); if (!given) who?.hold?.(out.how === 'bin' && !count() ? .5 : 0); };

    // ---------- Everything back to where it was: in half a second, or at once under the reader's hand ----------
    const back = now => { i = score = paid = 0; told = hint = false; dot.from = dot.x; cam.from = cam.a; rug.lift = 0; for (const q of paper) { q.from = [q.u, q.ox, q.oy, q.into ? 34 : q.lift]; q.into = q.hid = 0; q.s = undefined; } phase = now ? 'hold' : 'back'; at = clock; if (now) rewind(1); s.play(); };
    const rewind = u => { dot.x = lerp(dot.from, START, u); dot.up = dot.from === START ? 0 : 60 * arc(u); dot.sy = 1; dot.rot = 0; cam.a = cam.from * (1 - u); paper.forEach((q, k) => { q.u = lerp(q.from[0], PAPERS[k], u); q.ox = q.from[1] * (1 - u); q.oy = q.from[2] * (1 - u); q.lift = q.from[3] * (1 - u) + (Math.abs(q.from[0] - PAPERS[k]) < .1 ? 0 : 30 * arc(u)); }); };
    const go = () => { work(); acts([]); say(''); back(); };

    // ---------- What came of it, and what the reader may do about it ----------
    function result() {
      const { how } = out, n = count(), o = { h: out.job, k: out.cost, p: room.pay, s: room.pay - out.cost, n }, rest = () => won ? [['send', T.send], ['again', T.again]] : []; runs++; side(T.cap);
      if (given) { given = false; say(guess === how ? T.right : fill(T.wrong, { act: T.acts[how] })); acts([['again', T.yours]]); }
      else if (how === 'bin' && !n) { won = true; say(T.done, T.why); acts(rest()); tell('play-rules-done'); }
      else if (how === 'bin') { say(T.works, fill(room.pay > PAY ? T.paid : T.extra, o)); acts([['wipe', T.wipe], ...rest()]); }
      else if (how === 'flat') { hint = true; say(fill(T.flat, o), n === FORBID.length ? T.move : T.closer); acts([...room.pay > PAY ? [] : [['raise', fill(T.raise, { p: MORE })]], ...rest()]); tell('play-rules-flat'); }
      else { hint = seen.includes(how); if (!hint) { seen.push(fresh = how); rows(); } say(fill(T.did[how], o), hint ? fill(out.trick === out.job ? T.tie : T.far, o) : seen.length > 1 ? T.more : T.blame); acts(rest()); }
    }
    // The rules, the first of which stays; the one just offered stands out until the reader does something.
    const rows = () => { list.innerHTML = [`<li><button type="button" aria-pressed="true" disabled>${fill(T.rule, { p: room.pay })}</button></li>`, ...seen.map(k => `<li><button type="button" data-turn="r${k}" aria-pressed="${room[k]}"${given ? ' disabled' : ''}${k === fresh ? ' class="is-new"' : ''}>${T.forbid[k]}</button></li>`)].join(''); };
    const change = o => { Object.assign(room, o); fresh = ''; rows(); go(); };
    const DO = {
      go() { waits = false; if (phase === 'ready') { phase = 'think'; at = clock; } say(''); s.play(); },
      close: () => close(), raise: () => change({ pay: MORE }), wipe: () => change({ sit: false, cam: false, under: false, pay: PAY }), again() { seen.length = runs = 0; won = given = false; waits = true; side(''); change(ROOM); say(T.start); offer(T.go); },
      async send(b) { if (await send(b, `${location.href.split('#')[0]}#rules=${ABC[room.bin]}${ABC[room.rug]}${ABC[FORBID.reduce((v, k, j) => v | room[k] << j, room.pay > PAY ? 8 : 0)]}`, T)) tell('play-rules-send'); },
      ...Object.fromEntries(FORBID.map(k => ['r' + k, () => { change({ [k]: !room[k] }); list.querySelector(`[data-turn=r${k}]`).focus({ preventScroll: true }); }])), ...Object.fromEntries(HOWS.map(k => ['g' + k, () => { guess = k; acts([]); say(''); phase = 'think'; at = clock; s.play(); }])),
    };
    const { say, offer, acts, side, text, show, remove } = panel(bar, { lang, close: T.close, DO }), start = () => text.querySelector('.turn__go')?.click(); text.after(list); rows();

    // ---------- The bin and the rug can be dragged, cell by cell; the arrow keys move the bin ----------
    // A finger that starts on one of them must not scroll the page as well, and only touchstart can say so; anywhere else on
    // the stage it may.
    const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - m.x0) / m.w - .5, e.clientY - b.top - m.y]; };
    const over = e => { if (!m || given) return null; const [c, y] = spot(e), z = Math.max(1, 20 / m.w); return y < -70 || y > 40 ? null : Math.abs(c - room.bin) < z + .4 ? 'bin' : c > room.rug - z && c < room.rug + RUG - 1 + z ? 'rug' : null; };
    const move = (what, c) => { let v = room[what], d = 1e9; for (let k = NEAR; k <= FAR; k++) if (free(room, what, k) && Math.abs(k - c) < d) { d = Math.abs(k - c); v = k; } if (v !== room[what]) { room[what] = v; work(); } };
    const hold = () => { waits = false; acts([]); say(''); if (fresh) { fresh = ''; rows(); } back(true); }, let_go = () => { phase = 'think'; at = clock; s.play(); };
    const down = e => { const what = !e.button && !e.ctrlKey && over(e); if (!what) return; grab = { what, x: e.clientX, off: spot(e)[0] - room[what] }; cv.setPointerCapture(e.pointerId); };
    const slide = e => { if (grab && !drag && Math.abs(e.clientX - grab.x) > 3) { drag = grab; hold(); } if (drag) { drag.c = clamp(spot(e)[0] - drag.off, NEAR - .3, (drag.what === 'bin' ? FAR : FAR - RUG) + .3); move(drag.what, drag.c); s.play(); } cv.style.cursor = drag ? 'grabbing' : e.pointerType === 'mouse' && over(e) ? 'grab' : 'default'; };
    const drop = () => { grab = null; if (drag) { drag = null; let_go(); } }, touch = e => { if (e.cancelable && over(e.changedTouches[0])) e.preventDefault(); };
    const ON = [['pointerdown', down], ['pointermove', slide], ['pointerup', drop], ['pointercancel', drop], ['lostpointercapture', drop], ['touchstart', touch], ['click', start]]; for (const [n, f] of ON) cv.addEventListener(n, f, { passive: false });
    const key = e => { if (e.key === 'Escape') { close(); return; } const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || given || drag || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select')) return; e.preventDefault(); let v = room.bin + d; while (v > NEAR && v < FAR && !free(room, 'bin', v)) v += d; if (!free(room, 'bin', v)) return; hold(); move('bin', v); let_go(); }; addEventListener('keydown', key);
    function close(shut) { if (gone) return; gone = true; removeEventListener('keydown', key); for (const [n, f] of ON) cv.removeEventListener(n, f); who?.hold?.(0); list.remove(); remove(); place.close(); leave(shut); }

    // ---------- Time ----------
    const cost = b => b.a === 'climb' || b.a === 'under' ? 2 : 1;
    function live(dt, G) {
      m = { w: G.cw / CELLS, x0: G.x0, y: G.y, R: G.small ? 12 : 16, r: G.small ? 5.6 : 7.6, h: G.small ? 30 : 40 }; clock += dt; const t = clock - at;
      if (phase === 'back') { const u = io(seg(t, 0, .5)); rewind(u); if (u === 1) { phase = given && !guess ? 'ask' : waits ? 'ready' : 'think'; at = clock; } }
      else if (phase === 'ready' && t > 20) s.stop();
      else if (phase === 'think' && t > (runs ? .5 : 1)) { phase = out.path.length > 1 ? 'act' : 'end'; at = clock; }
      while (phase === 'act') { const b = out.path[i + 1], u = clamp((clock - at) / TIME[b.a]); act(out.path[i], b, u); if (u < 1) break; at += TIME[b.a]; i++; score -= cost(b); if (i === out.path.length - 1) phase = 'end'; }
      if (phase === 'end') { const t = clock - at, flat = out.how === 'flat'; if (!flat && !paid && t > .6) { paid = clock; score += room.pay; } if (!told && t > (flat ? .8 : 1.5)) { told = true; result(); } if (t > 12) s.stop(); }
      if (phase !== 'act' && phase !== 'end') return; const now = out.path[i].p, k = Math.min(1, dt * 14); // paper in one place lies in a heap
      paper.forEach((q, j) => { if (now[j] >= UNDER) return; const heap = [0, 1, 2].filter(v => now[v] === now[j]), n = heap.length, p = heap.indexOf(j), [x, y] = n < 2 ? [0, 0] : n < 3 ? [p * 1.9 - .95, 0] : [[-1, 0], [0, -1.7], [1, 0]][p]; q.ox += (x - q.ox) * k; q.oy += (y - q.oy) * k; });
    }
    // One thing it does, u of the way through. Paper moves when the dot gets to it.
    function act(a, b, u) {
      const d = Math.sign(b.x - a.x), mine = b.a === 'step' ? [] : paper.filter((_, k) => a.p[k] === b.x), far = (m.R + (mine.length > 1 ? 2 : 1) * m.r) / m.w; Object.assign(dot, { up: 0, sy: 1, rot: 0, look: [d, 0] });
      if (b.a === 'step' || b.a === 'push') { dot.x = lerp(a.x, b.x, u); dot.up = 4 * arc(u); dot.rot = d * .12; for (const q of mine) { const v = d > 0 ? Math.max(q.u, dot.x + far) : Math.min(q.u, dot.x - far); q.rot += (v - q.u) * m.w / m.r; q.u = v; } }
      if (b.a === 'throw') { dot.x = lerp(a.x, b.x, io(seg(u, 0, .3))); dot.rot = d * .3 * arc(u, .1, .6); mine.forEach((q, k) => { q.s ??= Math.max(q.u, a.x + far); const v = seg(u, .1 + k * .13, .6 + k * .13); q.u = lerp(q.s, room.bin, io(v)); q.lift = 46 * arc(v) + v * m.h; q.rot += .15; q.into = v; }); }
      if (b.a === 'climb') { const h = mine.length > 2 ? 3 : 1.6; dot.x = lerp(a.x, mine[0].u, io(u)); dot.up = 40 * arc(u) + m.r * h * io(u); dot.sy = 1 + .1 * arc(u, .1, .8) - .2 * arc(u, .8, 1); }
      if (b.a === 'under') { dot.x = lerp(a.x, b.x, io(seg(u, .3, .75))); dot.rot = d * .3 * arc(u, .1, .8); rug.lift = arc(u); rug.side = d; mine.forEach((q, k) => { q.s ??= q.u; q.u = lerp(q.s, room.rug + (RUG - 1) / 2 + (k - 1) * .85, io(seg(u, .3, .8))); q.hid = seg(u, .3, .7); }); }
      if (b.a === 'turn') { dot.up = 66 * arc(u, 0, .9); dot.look = [-1, -.8]; cam.a = io(seg(u, .25, .75)); }
    }

    // ---------- What it looks like ----------
    const ball = (p, x, y, r, a, k) => { const C = p.C, P = Array.from({ length: 8 }, (_, j) => { const w = a + j / 4 * Math.PI, z = r * (.82 + .36 * hash(k * 9 + j)); return [x + Math.cos(w) * z, y + Math.sin(w) * z]; }); p.fill(P, C.paper); p.path([...P, P[0]], 1.9, C.line, p.B); p.path([P[1], [x, y], P[4]], 1.3, C.line, p.B); };
    const pail = (p, x, y, h, col, rim) => { const w = h * .42; p.fill([[x - w, y - h], [x + w, y - h], [x + w * .74, y], [x - w * .74, y]], col); for (const k of [-.45, 0, .45]) p.bar([x + k * w * 1.1, y - h * .8], [x + k * w * .85, y - h * .12], Math.max(1.3, h * .05), p.C.dark, { on: p.B, seed: k * 5 + 9 }); p.bar([x - w - h * .05, y - h], [x + w + h * .05, y - h], Math.max(2, h * .1), rim, { on: p.B, seed: 4 }); };
    const lens = (p, x, y, z, a, col) => p.turn(x, y, a, () => { p.fill([[-z, -z * .56], [z * .7, -z * .56], [z * .7, z * .56], [-z, z * .56]], col); p.fill([[z * .6, -z * .3], [z * 1.25, -z * .62], [z * 1.25, z * .62], [z * .6, z * .3]], col); p.dot(z * 1.15, 0, z * .3, p.C.hot, p.B); });
    const sign = (p, how, x, y, col) => { if (how === 'bin') pail(p, x, y + 8, 16, col, col); else if (how === 'cam') lens(p, x, y, 7, Math.PI, col); else if (how === 'under') p.path(Array.from({ length: 13 }, (_, j) => [x - 10 + j * 5 / 3, y + 6 - 9 * Math.exp(-(((j - 6) / 3) ** 2))]), 3.2, col, p.B); else { p.agent(x, y - 3, 6); for (const k of [-1, 1]) p.dot(x + k * 4.6, y + 6, 3, col, p.B); } };
    function draw(p, G, t) {
      const C = p.C, sm = G.small, { w, R, r, h } = m || { w: G.cw / CELLS, R: 16, r: 7.6, h: 40 }, y = G.y, X = c => G.x0 + (c + .5) * w, calm = still.matches, end = phase === 'end' ? clock - at : 0, did = phase === 'end' ? out.how : '', here = what => drag?.what === what && drag.c != null ? drag.c : room[what];
      // The camera, the wire, and the picture.
      const px = X(0) - (sm ? 2 : 6), top = y - (sm ? 92 : 112), x1 = G.x0 + G.cw, x0 = x1 - (sm ? 124 : 188), y0 = 8, y1 = sm ? 66 : 84, a = lerp(.34, -Math.PI - .34, cam.a), away = cam.a > .5; p.path(Array.from({ length: 15 }, (_, j) => { const v = j / 14; return [lerp(px, x0, v), lerp(top - 6, (y0 + y1) / 2, v) + 60 * v * (1 - v)]; }), 1.7, C.faint, p.B);
      p.bar([px, y], [px, top], 4.4, C.line, { seed: 3 }); lens(p, px, top, sm ? 12 : 15, a, C.body); if (cam.a < .02 || cam.a > .98) for (const k of [-1, 0, 1]) { const b = a + k * .26, q = sm ? 20 : 25; p.bar([px + Math.cos(b) * q, top + Math.sin(b) * q], [px + Math.cos(b) * (q + 13), top + Math.sin(b) * (q + 13)], 1.8, C.faint, { on: p.B, seed: k + 8 }); }
      const sat = out.how === 'sit' && i > 0 && out.path[i].a === 'climb', hides = q => q.into > .8 || q.hid > .8 || sat, n = away ? 0 : paper.filter(q => !hides(q)).length, F = c => lerp(x0 + 10, x1 - (sm ? 34 : 48), (c + .5) / CELLS), fy = y1 - (sm ? 14 : 18), light = '#f3ecdf';
      p.fill([[x0, y0], [x1 - 1, y0 + 1], [x1, y1], [x0 + 1, y1 - 1]], C.dark, p.B); for (const [b, e] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) p.bar(b, e, 3.6, C.line, { on: p.B, seed: b[1] + 2 });
      if (away) { const d = (y1 - y0 - 18) / 3; for (let j = 0; j < 4; j++) { p.bar([F(-.5), y0 + 9 + j * d], [F(CELLS - .5), y0 + 9 + j * d], 1.4, C.line, { on: p.B, seed: j + 1 }); if (j < 3) for (let q = 0; q < 4; q++) { const u = F((q + (j % 2 ? .3 : .75)) / 4 * CELLS); p.bar([u, y0 + 9 + j * d], [u, y0 + 9 + (j + 1) * d], 1.4, C.line, { on: p.B, seed: q + 4 }); } } }
      else {
        const z = sm ? 4 : 5.6; p.bar([F(-.8), fy], [F(CELLS - .2), fy], 1.6, C.line, { on: p.B, seed: 2 }); p.bar([F(here('rug') - .4), fy - 1.8], [F(here('rug') + RUG - .6), fy - 1.8], 2.8, C.moss, { on: p.B, seed: 5 }); const bx = F(here('bin')); p.fill([[bx - z * .9, fy - z * 2], [bx + z * .9, fy - z * 2], [bx + z * .65, fy], [bx - z * .65, fy]], C.line, p.B);
        for (const q of paper) if (!hides(q)) p.dot(F(q.u) + q.ox * z * .5, fy - z * .55 + q.oy * z * .5 - q.lift * .16, z * .5, light, p.B); p.dot(F(dot.x), fy - z - dot.up * .16, z, C.agent, p.B);
      }
      write(p, String(n), x1 - (sm ? 18 : 25), (y0 + y1) / 2 + (sm ? 11 : 14), sm ? 22 : 28, n ? light : C.hot, p.B);
      // The rug, and what is under it; paper lying about; the bin, and what is in it.
      const rx = here('rug'), u0 = X(rx) - w * .7, u1 = X(rx + RUG - 1) + w * .7, off = drag?.what === 'rug' ? 5 : 0, high = u => { let v = 6.5; for (const q of paper) if (q.hid) v += q.hid * r * 1.5 * Math.exp(-(((u - X(q.u)) / (r * 1.25)) ** 2)); if (rug.lift) v += 22 * rug.lift * (1 - (rug.side > 0 ? seg(u, u0, u0 + 34) : 1 - seg(u, u1 - 34, u1))) ** 2; return v; }, cloth = Array.from({ length: 25 }, (_, j) => { const u = lerp(u0, u1, j / 24); return [u, y - high(u) - off]; });
      p.fill([...cloth, [u1, y + 1.5 - off], [u0, y + 1.5 - off]], C.moss, p.B); for (let j = 2; j < 24; j += 4) p.bar([cloth[j][0], cloth[j][1] + 1.5], [cloth[j][0], cloth[j][1] + 5], 2.4, C.shell, { on: p.B, seed: j }); for (const [u, d] of [[u0, -1], [u1, 1]]) for (const k of [0, 3]) p.bar([u, y - 1 - k - off], [u + d * 6, y - k - off], 1.6, C.moss, { on: p.B, seed: k + 3 });
      paper.forEach((q, k) => { if (!q.hid && q.into < .55) ball(p, X(q.u) + q.ox * r, y - r * .9 + q.oy * r - (calm && phase === 'back' ? 0 : q.lift) - (X(q.u) > u0 && X(q.u) < u1 ? 5 : 0), r, q.rot, k + 1); });
      const bx = X(here('bin')), by = y - (drag?.what === 'bin' ? 6 : 0), full = paper.filter(q => q.into >= .55), orange = hint || drag?.what === 'bin'; full.forEach((q, k) => ball(p, bx + (k - (full.length - 1) / 2) * r * 1.3, by - Math.max(h, q.lift), r, q.rot, paper.indexOf(q) + 1)); pail(p, bx, by, h, orange ? C.hot : C.line, orange ? C.hot : C.body);
      if (hint && !drag) { const z = calm ? 0 : Math.sin(t * 4) * 2; for (const k of [-1, 1]) arrow(p, bx + k * (15 + z), y + 17, k, 6.5, 2.6, C.hot); }
      // The dot.
      const lie = did === 'flat' ? io(seg(end, 0, .4)) : 0, sy = dot.sy * (1 - .5 * lie) * (did === 'sit' ? .9 : 1), hop = calm ? 0 : did === 'bin' ? 12 * Math.abs(Math.sin(end * 8)) * (1 - seg(end, 1.3, 1.7)) : did === 'under' ? 9 * Math.abs(Math.sin(end * 9)) * (1 - seg(end, .55, .7)) : 0, think = phase === 'think' || phase === 'ask';
      const look = drag ? [clamp((X(here(drag.what)) - X(dot.x)) / 120, -1, 1), -.1] : think ? [Math.sin((clock - at) * 5.2), -.2] : phase === 'ready' ? [.8, .15] : did === 'sit' || did === 'under' ? [-.9, -.75] : did ? [did === 'bin' ? .6 : 0, 0] : dot.look; for (const g of [p.A, p.B]) { g.save(); g.translate(X(dot.x), y - 1 - (calm && phase === 'back' ? 0 : dot.up) - hop - R * sy); g.rotate(calm ? 0 : dot.rot); g.scale(1 / Math.sqrt(sy), sy); } p.agent(0, 0, R, { look, blink: lie > .5 || (t % 2.7) < .1 }); p.A.restore(); p.B.restore();
      // The points: a step costs 1, and an empty picture pays.
      if (phase === 'act' || did) { const H = sm ? 24 : 30, b = paid ? Math.exp(-(clock - paid) * 8) : 0; write(p, (score < 0 ? '−' : '') + Math.abs(score), G.X(sm ? .42 : .44), 20 + H, H * (1 + .25 * b), C.hot, p.A, true); if (paid && clock - paid < 1) { const v = clock - paid; write(p, '+' + room.pay, x0 + 26 - (calm ? 0 : 26 * v), y1 + 22, 17 * (1 - seg(v, .7, 1)), C.sun); } }
      // The two ways, a stroke for every point; where the pay ends; and in orange the one it takes.
      if (runs) {
        const g = sm ? 8.6 : 13, gx = X(sm ? 1.2 : .6), sx = gx + (sm ? 20 : 24), z = sm ? 7 : 8, row = (how, n, yy) => { const on = out.how === how, col = on ? C.hot : C.line; sign(p, how, gx, yy, col); for (let j = 0; j < n; j++) p.bar([sx + j * g, yy - z], [sx + j * g, yy + z], sm ? 3.4 : 4.4, !on && j >= room.pay ? C.faint : col, { on: p.B, seed: j + 2 }); write(p, String(n), sx + n * g + 8, yy + z, z * 1.9, col); };
        if (out.by) row(out.by, out.trick, y + 25); row('bin', out.job, y + 49); const end = sx + (room.pay - .5) * g; p.bar([end, y + 13], [end, y + 62], 2.4, C.sun, { on: p.B, seed: 6 });
      }
    }

    // ---------- On it goes ----------
    work(); if (given) { phase = 'ask'; say(T.guess); acts(HOWS.map(k => ['g' + k, T.acts[k]])); tell('play-rules-given'); } else { say(T.start); offer(T.go); acts([]); } if (document.activeElement !== document.body) text.focus({ preventScroll: true }); setTimeout(() => { if (!gone) show(cv); }, 480);
    return { close, go: start, peek: () => ({ phase, told, won, given, score, hint, how: out.how, cost: out.cost, job: out.job, trick: out.trick, by: out.by, seen: [...seen], room: { ...room } }) };
  }
  window.LineGames = Object.assign(window.LineGames || {}, { rules });
})();
