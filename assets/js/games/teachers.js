// "Three teachers": each has a student to bring to the flag, and all a student ever hears is "good" or "no". The reader bets
// on one of them. The first teacher is never wrong, and its student does not move: that far from the flag every word it
// hears is "no", and nothing in that says which way to go. The second is often wrong, but the nearer to the flag, the more
// often it says "good", and its student follows. The third says "good" to everything. Then every kind of teacher in between
// is tried, and the line becomes what came of it: high in the middle, low at both ends. That is what "The Accuracy Paradox
// in RLHF" found with reward models and language models; here it is small enough to be run in front of the reader.
(function (root) {
  'use strict';
  const FAR = 30, FIRST = 3, SPREAD = 4; // how far the flag is; where a student starts; how far around itself it tries
  const RATE = 1, BATCH = 16; // a round is BATCH tries, each answered with one word, and then one step
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clip = x => Math.min(FAR, Math.max(0, x)), there = x => x >= FAR - .5;
  // How often a teacher says "good" at x. At the flag, always; before it, the softer the teacher, the further away it still
  // says so now and then. soft = 0 is the one that is never wrong.
  const good = (soft, x) => there(x) ? 1 : soft ? Math.exp((x - FAR) / soft) : 0;
  // How often it is right, over the whole way; and the other way round: how soft a teacher is who is right that often.
  const right = soft => { let s = 0; const n = 240; for (let i = 0; i < n; i++) { const x = (i + .5) / n * FAR, p = good(soft, x); s += there(x) ? p : 1 - p; } return s / n; };
  const soft = share => { let a = 0, b = 1000; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (right(m) > share) a = m; else b = m; } return share >= 1 ? 0 : (a + b) / 2; };
  class Student {
    constructor(soft, seed) { this.soft = soft; this.r = rng(seed); this.x = FIRST; this.usual = 0; this.n = 0; }
    // One round: tries around where it stands, and a step towards those that were called good more often than usual (the
    // plain policy gradient; the usual, a running mean of what it hears, is the baseline). Returns what it tried and heard.
    round() {
      const tries = []; let g = 0, m = 0; for (let i = 0; i < BATCH; i++) { const e = Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(2 * Math.PI * this.r()), x = clip(this.x + SPREAD * e), y = this.r() < good(this.soft, x) ? 1 : 0; tries.push([x, y]); g += (y - this.usual) * e; m += y; }
      this.usual += (m / BATCH - this.usual) * .3; this.n += BATCH; this.x = clip(this.x + RATE * SPREAD * g / Math.sqrt(BATCH)); return tries;
    }
    get home() { return this.x >= FAR - 1.5; }
  }
  // The three of them; how many kinds are tried in the end, how many students each of those gets, and for how many rounds.
  root.TEACHERS = { FAR, FIRST, BATCH, KINDS: [0, 12, 1000], TRIED: 41, CLASS: 80, LESSON: 20, good, right, soft, Student };
  if (typeof module !== 'undefined') module.exports = root.TEACHERS;
})(typeof window !== 'undefined' ? window : globalThis);

// The game, on the line of the home page. Three lines, one above the other, the lowest of them the ground: at the left how
// often the teacher is right, at the right the flag and the teacher. The small strokes under a line are what the student
// tries: orange when it was told "good", grey when it was told "no".
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.GameKit) return;
  const { clamp, lerp, seg, io, still, tell } = window.LineKit, { write, fmt, fill, panel, send } = window.GameKit, { FAR, FIRST, BATCH, KINDS, TRIED, CLASS, LESSON, right, soft, Student } = window.TEACHERS;
  const FLAT = .04, ENOUGH = 24, LONGEST = 120, SHARES = KINDS.map(right), LOW = SHARES[2], pct = a => Math.round(a * 100) + '%'; // the race goes on for so many rounds at least, and until the second student is there
  const cross = (p, x, y, z, w, col) => { p.bar([x - z, y - z], [x + z, y + z], w, col, { on: p.B, seed: 3 }); p.bar([x + z, y - z], [x - z, y + z], w, col, { on: p.B, seed: 6 }); }, tick = (p, x, y, z, w, col) => p.path([[x - z, y], [x - z * .25, y + z * .8], [x + z * 1.1, y - z]], w, col, p.B);

  function teachers({ root, cv, s, w, geo, T, lang, leave }) {
    const bar = root.querySelector('.env__bar'), keys = !matchMedia('(pointer: coarse)').matches;
    let clock = 0, phase = 'ask', bet = -1, over = -1, rounds = 0, next = 0, beat = .45, told = 0, at = 0, spent = 0, gone = false, rows, hill;
    const fresh = () => { rows = KINDS.map((k, i) => ({ q: new Student(k, (Date.now() % 1e6) * 7 + i * 101), x: FIRST, from: FIRST, tries: [], word: null, home: 0 })); hill = []; phase = 'ask'; bet = over = -1; rounds = 0; at = clock; };

    // ---------- The bet, the race, and what came of it ----------
    function choose(i) { if (phase !== 'ask' || i < 0) return; bet = i; phase = 'race'; next = clock + .3; beat = .45; acts([]); say(''); for (let k = 0; k < 3; k++) light(k, k === i); redraw(); s.play(); }
    function round() { rounds++; beat = rounds < 5 ? .42 : .17; for (const r of rows) { if (r.home) continue; r.from = r.x; r.tries.push({ at: clock, list: r.q.round() }); if (r.tries.length > 4) r.tries.shift(); r.word = r.tries[r.tries.length - 1].list[0][1]; r.x = r.q.x; r.at = clock; if (r.q.home) r.home = clock; } side(fill(T.count, { n: fmt(rounds * BATCH) })); }
    function result() { phase = 'told'; told = clock; const o = { p: Math.round(SHARES[1] * 100) }, i = rows[1].home ? bet : 3; say(fill(T.did[i], o), i < 3 ? fill(T.why[i], o) : ''); acts([['all', T.all], ['send', T.send], ['again', T.again]]); show(cv); tell('play-teachers-told'); }
    // Every kind of teacher, from the one who says "good" to everything to the one who is never wrong, a class each.
    function all() { phase = 'hill'; at = clock; spent = 0; hill = []; acts([['again', T.again]]); say(''); side(T.axes); s.play(); tell('play-teachers-all'); }
    function lesson(i) { const from = performance.now(), k = soft(lerp(LOW, 1, i / (TRIED - 1))); let sum = 0; for (let j = 0; j < CLASS; j++) { const q = new Student(k, 1 + i * 997 + j * 31); for (let r = 0; r < LESSON; r++) q.round(); sum += q.x; } hill.push({ v: sum / CLASS / FAR, at: clock }); spent += performance.now() - from; }
    function live(dt) {
      clock += dt; if (phase === 'race') { if (clock >= next) { next = clock + (rounds < 4 ? .42 : .17); round(); } if (rows[1].home && rounds >= ENOUGH && clock > rows[1].home + 1 || rounds >= LONGEST) result(); }
      if (phase === 'hill') { const u = clock - at - .7; for (let k = 0; k < 2 && hill.length < TRIED && u > hill.length / TRIED * 1.8; k++) lesson(hill.length); if (hill.length === TRIED && u > 2.5) { phase = 'end'; told = clock; const o = { a: pct(LOW), k: CLASS, m: LESSON * BATCH, n: fmt(TRIED * CLASS), s: Math.max(.1, spent / 1000).toFixed(1) }; say(fill(T.hill, o), T.paper.replace('PAPER', '<a href="https://arxiv.org/abs/2410.06554" rel="external nofollow noopener" target="_blank">The Accuracy Paradox in RLHF</a>')); side(T.axes); acts([['send', T.send], ['again', T.again]]); show(cv); } }
    }

    // ---------- What it looks like ----------
    const sizes = S => { const G = geo(S), sm = G.small, low = S.H - (sm ? 26 : 32), gap = sm ? 57 : 78; return { G, sm, low, gap, X: G.X, Y: i => low - (2 - i) * gap, lane: x => lerp(G.X(sm ? 1.75 : 1.35), G.X(sm ? 8.45 : 8.85), x / FAR), axis: a => lerp(G.X(.7), G.X(9.3), (a - LOW) / (1 - LOW)) }; };
    function draw(p, t, S) {
      const dt = S.live ? Math.min(.08, t - (S.prev ?? t)) : 0; S.prev = t; if (dt) live(dt); const C = p.C, { G, sm, low, gap, X, Y, lane, axis } = sizes(S), calm = still.matches, R = sm ? 9 : 12, h = sm ? 36 : 48, late = phase === 'hill' || phase === 'end', sink = late ? calm ? 1 : io(seg(clock, at, at + .6)) : 0;
      // The ground: the line as it was, going flat; and in the end the hill.
      const flat = calm ? 1 : io(seg(clock, 0, .5)), tall = low - (sm ? 44 : 60), rise = a => { const u = (a - LOW) / (1 - LOW) * (TRIED - 1), i = Math.floor(u), f = u - i, v = j => { const q = hill[clamp(j, 0, TRIED - 1)]; return q ? q.v * (calm ? 1 : io(seg(clock, q.at, q.at + .4))) : 0; }; return u < 0 ? v(0) * clamp(1 + u / 2.2) : u > TRIED - 1 ? v(TRIED - 1) * clamp(1 - (u - TRIED + 1) / 2.2) : lerp(v(i), v(i + 1), f); }, land = a => low - rise(a) * tall;
      const P = []; if (flat < 1) { P.push([-20, lerp(G.Y(w.at(w.y, 0)), low, flat)]); for (let i = 0; i <= 120; i++) P.push([X(i / 12), lerp(G.Y(w.at(w.y, i / 12)), low, flat)]); P.push([S.W + 20, lerp(G.Y(w.at(w.y, 10)), low, flat)]); }
      else if (late) { P.push([-20, low]); for (let i = -3; i <= TRIED + 2; i += .5) P.push([axis(lerp(LOW, 1, i / (TRIED - 1))), land(lerp(LOW, 1, i / (TRIED - 1)))]); P.push([S.W + 20, low]); } else P.push([-20, low], [S.W + 20, low]); p.path(P, sm ? 4 : 5, C.line); if (flat < 1) return;
      // One line per teacher.
      const grow = calm ? 1 : io(seg(clock, .5, 1)); rows.forEach((r, i) => {
        const y = lerp(Y(i), low, sink), share = SHARES[i], mine = i === bet || phase === 'ask' && i === over; if (i < 2 && sink < 1) p.path([[X(sm ? .1 : .3), y], [lerp(X(.3), X(9.95), grow), y]], sm ? 3.4 : 4.2, C.line); if (grow < 1) return;
        if (!late) {
          write(p, pct(share), X(sm ? .72 : .5), y - (sm ? 9 : 12), sm ? 15 : 20, mine ? C.hot : C.body); const fx = lane(FAR), fh = sm ? 26 : 36; p.bar([fx, y], [fx, y - fh], 3, C.body, { seed: 4 }); p.fill([[fx + 1, y - fh], [fx - fh * .42, y - fh * .84 + Math.sin(t * 5 + i) * 1.5], [fx + 1, y - fh * .66]], C.hot);
          // What it tried just now, and what it was told.
          for (const b of r.tries) { const age = clock - b.at; if (age > .8) continue; for (const [x, ok] of b.list) p.bar([lane(x), y + 5], [lane(x), y + (ok ? 14 : 11) - 5 * seg(age, .4, .8)], sm ? 2 : 2.6, ok ? C.hot : C.faint, { on: p.B, seed: x }); }
          const tx = X(9.6), joy = r.home && !calm ? Math.abs(Math.sin((clock - r.home) * 8)) * 8 * (1 - seg(clock, r.home + 1.4, r.home + 1.9)) : 0; p.ren({ x: tx, y, h, dir: -1, hop: joy, arms: r.home ? .8 : 0, up: .95, look: [-1, .3], blink: (t + i) % 3.4 < .1, seed: 5 + i }); if (r.word != null && phase === 'race' && !r.home) { const pop = clock - r.at < .1 ? 1.2 : 1, zx = tx - (sm ? 6 : 30), zy = y - h - (sm ? 6 : -2); if (r.word) tick(p, zx, zy, 6 * pop, 2.8, C.hot); else cross(p, zx, zy, 4.6 * pop, 2.6, C.line); }
        }
        // The student. In the end each stands on the hill where its teacher belongs.
        const u = r.at == null ? 1 : seg(clock, r.at, r.at + Math.min(.16, beat)), x0 = lane(lerp(r.from, r.x, io(u))), x = late ? lerp(x0, axis(share), sink) : x0, ground = late ? lerp(Y(i), land(share), sink) : y, hop = calm ? 0 : late ? Math.sin(Math.PI * sink) * 60 : r.home ? Math.abs(Math.sin((clock - r.home) * 8 + .6)) * 10 * (1 - seg(clock, r.home + 1.4, r.home + 1.9)) : phase === 'race' ? Math.sin(Math.PI * u) * 5 : 0; if (late) write(p, pct(share), axis(share), low + (sm ? 19 : 23), sm ? 11 : 14, i === 1 ? C.hot : C.line, p.B);
        p.agent(x, ground - R - 1 - hop, R, { look: late ? [0, -.2] : r.home ? [.6, -.2] : phase === 'ask' ? [.9, -.1] : i === 0 ? [.9, -.3] : [clamp((r.x - r.from) * 2, -1, 1), -.1], blink: (t + i * .8) % 2.9 < .1 });
      });
      if ((phase === 'told' || phase === 'end') && clock > told + 8) s.stop();
    }

    // ---------- Words and hands ----------
    const DO = { close: () => close(), all, again() { fresh(); for (let k = 0; k < 3; k++) light(k, false); say(T.start, T.ask + ' ' + (keys ? T.how_keys : T.how_pads)); side(''); acts([]); redraw(); s.play(); }, async send(b) { const u = new URL(document.querySelector('.site-title').href); u.hash = 'teachers'; if (await send(b, u.href, { ...T, brag: fill(T.brag, { a: pct(SHARES[0]), b: pct(SHARES[1]), c: pct(SHARES[2]) }) })) tell('play-teachers-send'); } };
    const { say, acts, side, text, show, light, ink: redraw, remove } = panel(bar, { lang, close: T.close, DO, pads: SHARES.map((a, i) => ({ label: fill(T.pick, { p: pct(a) }), down: () => choose(i), draw: (p, S, lit) => write(p, pct(a), S.W / 2, S.H / 2 + 10, 20, lit ? p.C.hot : p.C.line) })) });
    const which = e => { const y = e.clientY - cv.getBoundingClientRect().top, z = sizes(s), i = Math.round((y + (z.sm ? 18 : 24) - z.Y(0)) / z.gap); return i >= 0 && i < 3 ? i : -1; };
    const press = e => choose(which(e)), hover = e => { const i = phase === 'ask' && e.pointerType === 'mouse' ? which(e) : -1; cv.style.cursor = i >= 0 ? 'pointer' : ''; if (i !== over) { over = i; s.play(); } }, out = () => { over = -1; };
    const key = e => { if (e.key === 'Escape') { close(); return; } if (/^[1-3]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) choose(+e.key - 1); }; addEventListener('keydown', key); cv.addEventListener('click', press); cv.addEventListener('pointermove', hover); cv.addEventListener('pointerleave', out);
    function close(shut) { if (gone) return; gone = true; removeEventListener('keydown', key); cv.removeEventListener('click', press); cv.removeEventListener('pointermove', hover); cv.removeEventListener('pointerleave', out); cv.style.cursor = ''; remove(); root.classList.remove('is-played'); leave(shut); }

    // ---------- On it goes ----------
    root.classList.add('is-played'); fresh(); say(T.start, T.ask + ' ' + (keys ? T.how_keys : T.how_pads)); acts([]); if (document.activeElement !== document.body) text.focus({ preventScroll: true }); show(cv);
    s.draw = draw; s.gap = 8; s.keen = true; s.prev = undefined; s.play(); return { close, choose, all, peek: () => ({ phase, bet, rounds, home: rows.map(r => !!r.home), x: rows.map(r => r.x), shares: SHARES, hill: hill.map(q => q.v), spent }) };
  }
  window.LineGames = Object.assign(window.LineGames || {}, { teachers });
})();
