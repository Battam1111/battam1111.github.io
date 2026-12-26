// "Whose fault?": seven agents build a tower, one block each, and it falls. The reader picks one of them; the tower goes back
// to that step, the agent puts its block down straight, and everybody after it plays again, for real, on what is there now.
// The one who touched it last is hardly ever the one. This is what the paper "The Trace Is the State" does with the messages
// of a team of agents: the record of what they did is the state, so any step can be gone back to, changed and run to the
// end, and what it was worth is seen, not guessed. One tower a day, the same for everybody.
(function (root) {
  'use strict';
  const N = 7, HALF = .5; // blocks; half a block is as far as the weight above may hang over
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Every agent looks at the block below and puts its own on top of it, a little off, each in its own way (off[i], in blocks).
  // `straight` is the one who puts it down straight this time. The tower stands as long as, at every height, the weight above
  // is over the block below. Returns where the blocks are, how many were laid before it fell (N: it stands), from which block
  // the rest came down and to which side.
  function build(off, straight = -1) {
    const x = []; for (let i = 0; i < N; i++) { x.push(i ? x[i - 1] + (i === straight ? 0 : off[i]) : 0); let sum = 0; for (let l = i - 1; l >= 0; l--) { sum += x[l + 1]; const d = sum / (i - l) - x[l]; if (Math.abs(d) > HALF) return { x, laid: i, from: l, side: Math.sign(d) }; } }
    return { x, laid: N, from: -1, side: 0 };
  }
  // How near a tower of blocks 0 to `top` is to falling: the most, at any height, that the weight above lies off the middle of
  // the block below (at HALF it goes). And how far it leans out.
  const strain = (x, top) => { let m = 0, sum = 0; for (let l = top - 1; l >= 0; l--) { sum += x[l + 1]; m = Math.max(m, Math.abs(sum / (top - l) - x[l])); } return m; };
  const lean = (x, top) => { const v = x.slice(0, top + 1); return Math.max(...v) - Math.min(...v); };
  // A tower worth asking about: it falls, one of them alone could have saved it, and that is neither the last one to touch it
  // nor the one who was furthest off (`far`); somebody else could have made it a little higher. And the one that stands in the
  // end looks as if it could: not on the brink, and straighter than the one that fell.
  const WILD = 40, SAFE = .4, LESS = .1; // how far off they may be, in hundredths of a block; the strain it may stand with; how much less it has to lean
  function puzzle(seed) {
    const r = rng(seed); for (;;) {
      let off = Array.from({ length: N }, (_, i) => i ? Math.round((r() * 2 - 1) * WILD) / 100 : 0), was = build(off); if (was.laid === N || was.laid < 4) continue; if (was.side < 0) { off = off.map(v => -v || 0); was = build(off); } // it comes down away from the seven
      const last = was.laid, alt = off.map((_, i) => i && i <= last ? build(off, i) : was), saves = alt.map((e, i) => e.laid === N ? i : -1).filter(i => i > 0), who = saves[0], far = off.reduce((m, v, i) => i <= last && Math.abs(v) > Math.abs(off[m]) ? i : m, 0);
      if (saves.length !== 1 || who >= last - 1 || who === far || Math.abs(off[last]) <= .08 || !alt.some((e, i) => i !== who && e.laid > last)) continue;
      if (strain(alt[who].x, N - 1) <= SAFE && lean(alt[who].x, N - 1) <= lean(was.x, last) - LESS) return { off, was, alt, who, last, far };
    }
  }
  root.WHOSE = { N, build, puzzle, strain, lean };
  if (typeof module !== 'undefined') module.exports = root.WHOSE;
})(typeof window !== 'undefined' ? window : globalThis);

// The game, on the line of the home page, which goes flat for it. The seven stand in a row at the left, each with its block;
// under them their numbers, which are on the blocks too, and what came of it when they were asked. Nothing is laid before
// the reader has said "start", and the fall can be watched again. The one who puts its block down straight leaves an outline
// where the block lay before. At the end a bar over each says how many more blocks would have stood, had only that one been
// straight.
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.GameKit) return;
  const { clamp, lerp, seg, io, hash, still, tell } = window.LineKit, { write, cross, box, fill, panel, send } = window.GameKit, { N, puzzle, strain } = window.WHOSE, FLAT = .04;
  const SLOW = .55, AGAIN = .42, REST = 20; // seconds a block when the tower is first built, and after a rewind; how long the stage goes on moving while nobody does anything
  const today = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };

  function whose({ root, cv, s, w, geo, T, lang, link, leave }) {
    const bar = root.querySelector('.env__bar'), keys = !matchMedia('(pointer: coarse)').matches, given = link && /^(\d{1,9})(?:-(\d))?$/.exec(link);
    let seed, q, asked, marks, clock = 0, plan = null, phase = 'ready', since = 0, pick = -1, gone = false, done = 0, u0 = 0;

    // ---------- What is on the stage: blocks laid one after another from `first` on, and perhaps a fall ----------
    // plan: the tower as build() gives it, from which step it is played, when, and how fast; back: it is being undone first.
    const play = (tower, first, pace, back) => { plan = { ...tower, first, pace, back, at: clock + (back ? .75 : .1) }; plan.end = plan.at + (Math.min(plan.laid, N - 1) - first + 1) * pace; plan.over = plan.end + (plan.laid < N ? .95 : .25); s.play(); };
    function fresh(n, words) { seed = n; q = puzzle(seed); asked = []; marks = Array(N).fill(0); pick = -1; done = 0; phase = 'ready'; since = clock; plan = { ...q.was, first: 0, pace: SLOW, at: Infinity, end: Infinity, over: Infinity }; say(words); offer(T.go); hands(false); acts([]); side(''); s.play(); }
    function go() { if (phase !== 'ready') return; phase = 'build'; play(q.was, 0, SLOW); }
    function replay() { if (phase !== 'fell') return; const back = plan; pick = -1; phase = 'replay'; play(q.was, 0, SLOW, back); redraw(); }
    function ask(i) {
      if (phase !== 'fell' || i < 0 || i >= N) return; if (i > q.last) { say(fill(T.not_yet, { i: i + 1 }), T.next); return; } if (marks[i]) return;
      asked.push(i); const back = plan; pick = i; phase = 'again'; play(q.alt[i], i, AGAIN, back); say(fill(T.again, { i: i + 1 })); redraw();
    }
    function settled() { // the play is over: it fell, or it stands
      const was = phase, i = pick; phase = 'fell'; since = clock; if (was === 'replay') return;
      if (was === 'build') { say(T.fell, keys ? T.how_keys : T.how_pads); acts([['replay', T.replay]]); hands(true); redraw(); show(cv); return; } const more = q.alt[i].laid - q.was.laid;
      if (i !== q.who) { marks[i] = -1; say(fill(i === 0 ? T.straight : more > 0 ? T.more : T.same, { i: i + 1, n: more }), T.next); side(fill(T.count, { n: asked.length })); redraw(); return; }
      marks[i] = 1; phase = 'stands'; done = clock; const o = { i: i + 1, n: asked.length, last: q.last + 1, far: q.far + 1 }, gap = /^en/.test(lang) ? ' ' : ''; hands(false);
      say(fill(T.found, o) + gap + fill(q.far === q.last ? T.last_far : T.last_and_far, o), T.why.replace('PAPER', '<a href="https://arxiv.org/abs/2603.06859" rel="external nofollow noopener" target="_blank">The Trace Is the State</a>')); side(T.bars); acts([['other', T.other], ['send', T.send]]); show(cv); tell('play-whose-found');
    }
    function live(dt) { clock += dt; if (clock > plan.over && phase !== 'fell' && phase !== 'stands') settled(); }

    // ---------- What it looks like ----------
    function draw(p, t, S) {
      const dt = S.live ? Math.min(.08, t - (S.prev ?? t)) : 0; S.prev = t; if (dt) live(dt); const C = p.C, G = geo(S), sm = G.small, calm = still.matches, flat = calm ? 1 : io(seg(clock - u0, 0, .5)), y = G.Y(FLAT);
      if (flat < 1) { const P = [[-20, G.Y(lerp(w.at(w.y, 0), FLAT, flat))]]; for (let i = 0; i <= 120; i++) P.push([G.X(i / 12), G.Y(lerp(w.at(w.y, i / 12), FLAT, flat))]); P.push([S.W + 20, G.Y(lerp(w.at(w.y, 10), FLAT, flat))]); p.path(P, sm ? 4 : 5, C.line); return; } p.flat(0, S.W, y);
      const bh = Math.min(sm ? 18.5 : 24, (y - 26) / N), bw = bh * (sm ? 1.85 : 2.3), TX = G.x0 + G.cw * (sm ? .63 : .55), gap = sm ? 22 : 36, r = sm ? 8.5 : 12, X = i => G.x0 + (i + .55) * gap, head = i => [X(i), y - 2 * r - bh * .34 - 7], small = .5;
      const at = (pl, j) => [TX + pl.x[j] * bw, y - 2 - (j + .5) * bh], P = plan, now = clock;
      // A block of the falling part: round the edge it tips over, then down on its own to a heap at that side.
      const fallen = (pl, j, u) => {
        const [bx, by] = at(pl, j); if (j <= pl.from) return [bx, by, 0]; const px = TX + (pl.x[pl.from] + pl.side * .5) * bw, py = y - 2 - (pl.from + 1) * bh, a = pl.side * 1.05 * Math.min(1, (u / .42) ** 2), c = Math.cos(a), e = Math.sin(a), rx = px + (bx - px) * c - (by - py) * e, ry = py + (bx - px) * e + (by - py) * c; if (u <= .42) return [rx, ry, a];
        const v = seg(u, .42, 1), k = pl.laid - j, rim = TX + pl.side * (Math.max(...pl.x.slice(0, pl.from + 1).map(q => q * pl.side)) + .5) * bw, ex = rim + pl.side * (.56 + k % 3 * 1.06 + .4 * (k / 3 | 0)) * bw, ey = y - 2 - ((k / 3 | 0) + .5) * bh; return [lerp(rx, ex, v), lerp(ry, ey, v * v), lerp(a, pl.side * 2 * Math.PI, v)]; // once round, so that its number can be read where it comes to rest
      };
      const block = (x, yy, a, k, hot, n) => p.turn(x, yy, a, () => { const W = bw * k / 2 - .8, H = bh * k / 2 - .8, h = m => (hash(n * 7 + m) - .5) * 1.6; p.fill([[-W, -H + h(1)], [W, -H + h(2)], [W, H + h(3)], [-W, H + h(4)]], hot ? C.hot : C.body); if (k > .8) write(p, String(n + 1), 0, bh * .3, bh * .6, C.eye, p.B); });
      // How each block lies right now; and where the one that has been put straight lay before.
      const undo = P.back && now < P.at ? P.back : null, sway = pl => strain(pl.x, Math.min(pl.laid, N - 1)); if (pick > 0 && !undo && now >= P.at && now < (P.laid < N ? P.end : Infinity)) { const [gx, gy] = at(q.was, pick); box(p, gx - bw / 2, gy - bh / 2, gx + bw / 2, gy + bh / 2, 1.8, C.faint); }
      for (let j = 0; j < N; j++) {
        const hot = j === pick; let pos;
        if (undo) { const u = 1 - seg(now, P.at - .75, P.at - .35), v = io(seg(now, P.at - .35, P.at - .05)); if (j <= undo.laid) { const f = undo.laid < N ? fallen(undo, j, calm ? +(u > .5) : u) : [...at(undo, j), 0]; pos = j >= P.first ? [lerp(f[0], head(j)[0], v), lerp(f[1], head(j)[1], v) - Math.sin(Math.PI * v) * 26, f[2] * (1 - v), lerp(1, small, v)] : [...f, 1]; } }
        else if (j < P.first || j <= P.laid && now >= P.at + (j - P.first) * P.pace) {
          const v = j < P.first ? 1 : clamp((now - P.at - (j - P.first) * P.pace) / (P.pace * .82)), [ex, ey] = at(P, j), u = P.laid < N ? clamp((now - P.end - .05) / .85) : 0;
          if (u > 0) pos = [...fallen(P, j, calm ? 1 : u), 1]; else { const h = head(j), k = io(v), lean = calm ? 0 : Math.sin(now * 5.5) * .010 * seg(sway(P), .25, .5) * seg(now, P.end - P.pace, P.end); pos = [lerp(h[0], ex, k) + (v === 1 ? (y - ey) * lean : 0), lerp(h[1], ey, k) - Math.sin(Math.PI * v) * (calm ? 0 : 34) * (1 - k * .4), 0, lerp(small, 1, k)]; }
        }
        if (!pos) pos = [...head(j), 0, small]; block(pos[0], pos[1], pos[2], pos[3], hot, j);
      }
      // The seven: who is on, hops. Under each its number, and what came of asking it.
      for (let i = 0; i < N; i++) {
        const v = undo ? 0 : (now - P.at - (i - P.first) * P.pace) / P.pace, on = i >= P.first && i <= P.laid && v > 0 && v < 1, party = phase === 'stands' && !calm ? Math.abs(Math.sin((now - done) * 7 + i * .7)) * 9 * (1 - seg(now, done + 1.6, done + 2.2)) : 0, x = X(i);
        p.agent(x, y - r - 1 - (on && !calm ? Math.sin(Math.PI * v) * 12 : 0) - party, r, { look: [.75, -.35], blink: (t + i * .43) % 3.3 < .1 }); const col = tone(C, i), ny = y + (sm ? 27 : 34); write(p, String(i + 1), x, ny, sm ? 12 : 15, col);
        if (marks[i] < 0) cross(p, x, ny - (sm ? 6 : 7.5), sm ? 6.5 : 8.5, 2.2, C.line);
        // What it was worth: how many more blocks would have stood.
        if (phase === 'stands') { const g = i ? q.alt[i].laid - q.was.laid : 0, k = io(seg(now, done + .5 + i * .08, done + 1.1 + i * .08)), h = (g ? g * (sm ? 9 : 13) : 2.5) * k; if (i <= q.last) p.bar([x, y - 2 * r - 5], [x, y - 2 * r - 5 - h], g ? r * .95 : r * 1.1, i === q.who ? C.hot : C.line, { seed: i + 3 }); }
      }
      if (!sm) { const scared = P.laid < N && now > P.end && now < P.end + 1.2 && !undo; p.ren({ x: G.X(9.45), y, hop: scared && !calm ? Math.abs(Math.sin((now - P.end) * 9)) * 8 : 0, h: 62, dir: -1, arms: phase === 'stands' ? .8 : 0, up: .95, look: [-1, scared ? .5 : .1], blink: (t % 3.6) < .1, seed: 5 }); }
      if (phase === 'stands' ? now > done + 3 : (phase === 'ready' || phase === 'fell') && now > since + REST) s.stop();
    }

    // ---------- Words and hands ----------
    // The number of the i-th: orange for the one that is on, pale once it was not that one, and for whoever never had a turn.
    const tone = (C, i) => marks?.[i] > 0 || i === pick ? C.hot : marks?.[i] < 0 || q && i > q.last && phase !== 'ready' && phase !== 'build' ? C.faint : C.line;
    const DO = {
      close: () => close(), go, replay, other() { fresh(Date.now() % 9e8 + 1e3 | 0, T.new_one); },
      async send(b) { const u = new URL(document.querySelector('.site-title').href); u.hash = `whose=${seed}-${Math.min(9, asked.length)}`; if (await send(b, u.href, { ...T, brag: fill(seed === today() ? T.brag_today : T.brag, { n: asked.length }) })) tell('play-whose-send'); },
    };
    const { say, offer, acts, side, text, show, hands, ink: redraw, remove } = panel(bar, { lang, close: T.close, DO, pads: Array.from({ length: N }, (_, i) => ({ label: fill(T.pick, { i: i + 1 }), down: () => ask(i), draw: (p, S) => { write(p, String(i + 1), S.W / 2, S.H / 2 + 10, 20, tone(p.C, i)); if (marks?.[i] < 0) cross(p, S.W / 2, S.H / 2, 11, 2.4, p.C.line); } })) });
    const key = e => { if (e.key === 'Escape') { close(); return; } if (/^[1-7]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) ask(+e.key - 1); }; addEventListener('keydown', key);
    const near = e => { const b = cv.getBoundingClientRect(), G = geo(s), sm = G.small, gap = sm ? 22 : 36, i = Math.floor((e.clientX - b.left - G.x0 - .05 * gap) / gap); return i >= 0 && i < N && e.clientY - b.top > G.Y(FLAT) - 80 ? i : -1; };
    const press = e => { if (phase === 'ready') { text.querySelector('.turn__go')?.click(); return; } const i = near(e); if (i >= 0) ask(i); }, over = e => { cv.style.cursor = phase === 'ready' || phase === 'fell' && near(e) >= 0 ? 'pointer' : ''; }; cv.addEventListener('click', press); cv.addEventListener('pointermove', over);
    function close(shut) { if (gone) return; gone = true; removeEventListener('keydown', key); cv.removeEventListener('click', press); cv.removeEventListener('pointermove', over); cv.style.cursor = ''; remove(); root.classList.remove('is-played'); leave(shut); }

    // ---------- On it goes ----------
    root.classList.add('is-played'); fresh(given ? +given[1] : today(), given ? fill(given[2] ? T.friend : T.found_one, { n: +given[2] }) : T.today); if (given) tell('play-whose-given'); if (document.activeElement !== document.body) text.focus({ preventScroll: true }); show(cv);
    s.draw = draw; s.gap = 8; s.keen = true; s.prev = undefined; s.play(); return { close, go: () => text.querySelector('.turn__go')?.click(), ask, replay, peek: () => ({ phase, asked, who: q.who, last: q.last, far: q.far, seed }) };
  }
  window.LineGames = Object.assign(window.LineGames || {}, { whose });
})();
