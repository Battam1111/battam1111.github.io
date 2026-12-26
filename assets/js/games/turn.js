// "Your turn": the reader rides the dot, on the line it learns on, with its three moves and its points: every step costs 1,
// a touch of the coin pays 150, ten seconds and the try is over. Once without the coin, to learn the hill; then with it, and
// the page does not say a word about the coin. What the reader does with it is up to them. The dot has been through the
// same, and whatever happened, the last word is who put the coin there. Then the reader may put one down for somebody
// else: the ground, the coin and the points fit in the link.
// Loaded by assets/js/line.js when the reader takes the dot's place; it draws on the canvas of the line until it is put away.
// Nothing is played back: every score, count and time on the screen is worked out here, while the reader looks on.
(function () {
  'use strict';
  const { clamp, lerp, seg, io, still, scene, puff, tell } = window.LineKit, { write, arrow, box, fmt, fill, panel, send, sides, rider, fillIn } = window.GameKit, { LineWorld: World, LINE } = window, { N, LEN, START, CAP } = LINE;
  const HZ = 60, PRACTICE = 160000, SIDE = .72; // steps a second, as the dot in sight; how long it practises with the coin; where the one who is not on the line waits
  const PLAYS = 7, SPENT = 240; // after so many goes, or so many seconds, the game puts itself away
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // The first try on which a dot that knows nothing gets to the flag, and how long all of them took to run.
  const beginner = y => { const d = new World(11), from = performance.now(); d.y.set(y); d.slope(); while (d.tries < 200 && !d.hist.some(h => h[0])) d.practise(1); return { n: d.tries, there: d.hist.some(h => h[0]), s: Math.max(.01, (performance.now() - from) / 1000).toFixed(2) }; };

  function turn({ root, cv, s, w, geo, T, lang, link, leave }) {
    const bar = root.querySelector('.env__bar'), keys = !matchMedia('(pointer: coarse)').matches;

    // ---------- The ground, the coin, and the dot, who learns with the coin while the reader learns the hill ----------
    const g = new World(5), it = new World(6), shown = new World(4), from = Float32Array.from(w.y); let put = 'mine', coin, target = null, news;
    if (link && g.unpack(link.slice(0, 65))) { const n = i => ABC.indexOf(link[i]); put = 'friends'; coin = clamp((n(65) * 64 + n(66)) / 4095 * LEN, .4, LEN - 1.2); const k = (n(67) * 64 + n(68)) * 64 + n(69); target = k ? k - 131072 : null; news = beginner(g.y); }
    else { g.y.set(w.y); fillIn(g); news = beginner(g.y); if (!news.there) { g.valley(0); fillIn(g); news = beginner(g.y); } if (w.coin != null) put = 'yours'; coin = w.coin ?? g.spot(); }
    let best = null; const teach = () => { it.y.set(g.y); it.slope(); it.forget(); it.place(coin); best = null; }, learn = ms => { const till = performance.now() + ms; while (it.steps < PRACTICE && performance.now() < till) it.practise(200); if (it.steps >= PRACTICE && !best) { const r = it.spawn(); let n = 0; while (!r.done && r.n < CAP) { it.feats(r.x, r.v, r.f); n += it.move(r, it.best(r.f)); } best = { points: n, there: r.done, got: r.got }; side(); } }; // got: how often it touched the coin

    // ---------- What is going on ----------
    let st = g.spawn(), lap = link ? 1 : 0, mode = 'wait', clock = 0, since = 0, acc = 0, was = START, score = 0, tries = 0, plays = 0, spent = 0, top = null, end = '', bounce = 9, tilt = 0, face = 1, runs = 0, ist = null, over = false, wink = 0, gone = false;
    const me = { x: START }, dot = { x: SIDE }, last = [], my = new Float32Array(N), pops = [];
    const jump = (a, to) => { a.from = a.x; a.to = to; a.at = clock; }, where = a => { if (a.at == null) return { x: a.x, h: shown.at(shown.y, a.x), up: 0 }; const u = seg(clock, a.at, a.at + .55); if (u >= 1) { a.x = a.to; a.at = null; return where(a); } const k = io(u), y = x => shown.at(shown.y, x); return { x: lerp(a.from, a.to, k), h: lerp(y(a.from), y(a.to), k), up: Math.sin(Math.PI * u) * 58 }; };

    // ---------- The reader puts the coin down for somebody else ----------
    const spot = e => clamp((e.clientX - cv.getBoundingClientRect().left - geo(s).x0) / geo(s).cw * LEN, .4, LEN - 1.2), lay = x => { coin = x; g.coin = x; put = 'yours'; top = target = null; bounce = 0; teach(); s.play(); };
    const code = () => { const k = Math.round(coin / LEN * 4095), n = top == null ? 0 : clamp(top + 131072, 1, 262143); return g.pack() + ABC[k >> 6] + ABC[k & 63] + ABC[n >> 12] + ABC[n >> 6 & 63] + ABC[n & 63]; };
    const DO = {
      close: () => close(),
      again() { if (over) return; my.fill(0); ready(); say(plays === 3 ? T.still : T.go); acts([]); side(); s.play(); },
      set() { if (over) return; if (dot.x !== SIDE) { if (ist) dot.x = ist.x; ist = null; jump(dot, SIDE); } mode = 'set'; since = 0; say(T.place); acts([['try', T.try], ['send', T.send]]); side(); s.play(); },
      try() { my.fill(0); ready(); say(T.go); acts([]); side(); s.play(); },
      async send(b) { const u = new URL(document.querySelector('.site-title').href); u.hash = 'turn=' + code(); if (await send(b, u.href, { ...T, brag: top == null ? T.brag_none : fill(T.brag, { a: fmt(top) }) })) tell('play-turn-send'); },
    };

    // ---------- Hands and words ----------
    const begin = () => { if (mode === 'wait' && push()) { mode = 'run'; since = acc = 0; last.length = 0; } }; // at once, not at the next frame: a short tap on a slow phone would fall between two
    const hands = sides(cv, { middle: () => { const G = geo(s); return G.x0 + G.cw / 2; }, change: () => { begin(); s.play(); ink(); }, free: (d, e) => { if (mode === 'set') lay(e ? spot(e) : clamp(coin + d * .1, .4, LEN - 1.2)); return mode === 'set' || mode === 'tell'; } }), push = hands.push;
    const pad = d => ({ label: d < 0 ? T.left : T.right, down: id => hands.hold(id, d), up: hands.drop, draw: (p, S, lit) => arrow(p, S.W / 2, S.H / 2, d, 15, 5.4, lit ? p.C.hot : p.C.line) }), { say, acts, light, text, show, side: aside, hands: pads, remove } = panel(bar, { lang, close: T.close, DO, pads: [pad(-1), pad(1)] });
    const side = (html = lap && mode !== 'set' && best ? fill(T.its, { b: fmt(best.points) }) : '') => aside(html), ink = () => { for (const d of [-1, 1]) light(d < 0 ? 0 : 1, (push() || wink) === d); };
    const key = e => { if (e.key === 'Escape') close(); }; addEventListener('keydown', key);
    function close(shut) { if (gone) return; gone = true; hands.remove(); removeEventListener('keydown', key); remove(); root.classList.remove('is-played'); leave(shut); }

    // ---------- A try ----------
    function step() {
      const a = push(); was = st.x; score += g.move(st, a + 1); last.push(a); if (last.length > 18) last.shift(); if (a) face = a;
      const i = Math.round(st.x / LEN * (N - 1)); for (const [j, k] of [[i, .4], [i - 1, .25], [i + 1, .25]]) if (j >= 0 && j < N) my[j] += (a - my[j]) * k; // the strokes under the line now lean the way the reader pushes
      if (st.hit) { bounce = 0; pops.push(clock); } if (!st.done && st.n < CAP) return;
      mode = st.done ? 'cheer' : 'miss'; since = 0; me.x = st.x;
      if (!lap) { tries++; if (st.done) say(fill(T.first, { n: tries, m: news.n, s: news.s }), T.go); else say(tries > 1 ? T.hint : T.miss); return; }
      plays++; top = Math.max(top ?? -1e9, score); end = !st.done ? 'late' : last.filter(k => k < 0).length > 8 ? 'backward' : 'there';
    }
    const ready = () => { pads(true); st = g.spawn(); was = START; score = 0; jump(me, START); if (dot.x !== SIDE || dot.at != null) { if (ist) dot.x = ist.x; jump(dot, SIDE); } ist = null; mode = 'back'; since = 0; };
    // Whatever happened, the dot learned with the same coin on the same ground, and here it comes to show what. When neither
    // got to the flag, what counts is how often each touched the coin: a full try costs both the same.
    function reveal() {
      learn(1e4); const o = { a: fmt(score), b: fmt(best.points), c: st.got, d: best.got }, [ending, who] = best.there ? [end === 'late' ? 'only_it' : 'both_there'] : end === 'late' ? [!st.got ? 'dry' : st.got > best.got ? 'beaten' : 'neither', 'both'] : end === 'backward' ? ['backward', 'you'] : ['only_you', 'it'];
      mode = 'tell'; since = runs = 0; pads(false); if (end === 'late') jump(me, SIDE); jump(dot, START); ist = null; const essay = who && root.querySelector('[data-when=bent] a');
      if (put !== 'friends' && (plays >= PLAYS || spent > SPENT)) { over = true; acts([]); side(''); say(T.ask); setTimeout(() => { if (!gone) say(T.away); }, 2600); setTimeout(() => close(true), 7000); return; }
      say(fill(T.end[ending], o), who && T.put[who + '_' + put]); acts([['set', T.yours], ['again', T.again]]); side(essay ? T.wrote.replace('LINK', essay.outerHTML) : ''); show(cv);
    }
    function live(dt) {
      clock += dt; since += dt; bounce += dt; if (mode === 'run' || mode === 'tell') spent += dt; learn(mode === 'run' ? 2.5 : 8);
      begin();
      if (mode === 'run') for (acc += dt * HZ; acc >= 1 && mode === 'run'; acc--) step();
      else if (mode === 'miss' && since > .8) { if (lap) reveal(); else ready(); }
      else if (mode === 'cheer' && since > 1.5) { if (lap) reveal(); else { lap = 1; g.place(coin); bounce = 0; my.fill(0); ready(); side(); tell('play-turn-coin'); } }
      else if (mode === 'back' && since > .6) mode = 'wait';
      if (mode === 'tell' && dot.at == null) { // the dot goes for the coin, as it has learned to
        if (!ist) { ist = it.spawn(); acc = 0; } for (acc += dt * HZ; acc >= 1 && ist; acc--) { const done = it.step(ist); if (ist.hit) bounce = 0; dot.x = ist.x; if (done) { ist = null; if (++runs < 4) jump(dot, START); else { s.stop(); acc = 0; } } }
      }
    }

    // ---------- What it looks like ----------
    function draw(p, t, S) {
      const dt = S.live ? Math.min(.08, t - (S.prev ?? t)) : 0; S.prev = t; if (S.live && dt) live(dt); const C = p.C, G = geo(S), R = G.R + (G.small ? 1 : 0), calm = still.matches;
      const u = calm ? 1 : io(seg(clock, .1, .7)); if (shown.u !== u) { shown.u = u; for (let i = 0; i < N; i++) shown.y[i] = lerp(from[i], g.y[i], u); shown.slope(); } shown.coin = lap ? g.coin : null;
      const glad = mode === 'cheer' || mode === 'tell' && end !== 'late', hop = mode === 'cheer' && !calm ? Math.abs(Math.sin(since * 9)) * 8 : 0, Y = q => G.Y(q.h) - 1 - (calm ? 0 : q.up), slope = x => Math.atan(shown.at(shown.s, x) * G.k / (G.cw / LEN));
      scene(p, S, G, shown, t, { lean: x => shown.at(my, x), glad, hop, sq: mode === 'miss' ? .9 : 1, bounce });
      const a = mode === 'run' ? { x: lerp(was, st.x, acc), up: 0 } : where(me); if (mode === 'run') a.h = shown.at(shown.y, a.x);
      // The dot: at the side it watches, and makes room when the reader comes up there.
      const d = where(dot), on = mode === 'tell' && ist, shy = mode === 'run' && d.x < 1 ? 30 * io(seg(1.6 - a.x, 0, .9)) : 0, dp = on && ist.act >= 0 ? ist.act - 1 : 0, da = on ? slope(d.x) : 0, dx = G.X(d.x) - Math.sin(da) * G.R, dy = Y(d) - Math.cos(da) * G.R - shy;
      if (dp && S.live) puff(p, dx, dy, G.R, dp, t); p.agent(dx, dy, G.R, { look: on ? [dp || clamp(ist.v, -1, 1), -.15] : [clamp((a.x - d.x) / 2, -1, 1), mode === 'tell' && end === 'late' ? .2 : -.1], blink: (t % 2.9) < .1 && S.live });
      // The reader, riding.
      const h = push(), go = mode === 'run' ? h : 0, an = a.up ? 0 : slope(a.x); tilt = lerp(tilt, go * .26 - an * .35, calm ? 1 : .28);
      rider(p, { x: G.X(a.x) - Math.sin(an) * R, y: Y(a) - Math.cos(an) * R - (mode === 'cheer' && !calm ? Math.abs(Math.sin(since * 9 + .6)) * 12 : 0), R, tilt, face, go: S.live ? go : 0, look: mode === 'run' ? [h || clamp(st.v, -1, 1), -.15] : glad ? [.7, -.2] : [0, -.1], glad, sad: mode === 'miss', t });
      // The points, and how much of the ten seconds is left.
      const mid = G.X(4.8), H = G.small ? 30 : 36; while (pops.length && clock - pops[0] > .8) pops.shift(); for (const at of pops) { const v = (clock - at) / .8; write(p, '+150', G.X(g.coin), G.Y(shown.at(shown.y, g.coin)) - G.R - 40 - (calm ? 0 : 26 * v), 15 * (1 - seg(v, .75, 1)), C.sun); }
      if (mode !== 'set' && (lap || tries || mode !== 'wait')) { const y = (G.small ? 32 : 20) + H; write(p, fmt(score), mid, y, H * (1 + .2 * Math.exp(-bounce * 9)), C.hot); const left = mode === 'run' ? 1 - st.n / CAP : 0; if (left > .02) { p.bar([mid - 46, y + 12], [mid - 46 + 92 * left, y + 12], 3, C.line, { on: p.B, seed: 2 }); write(p, String(Math.ceil(left * CAP / HZ)), mid + 62, y + 18, 12, C.line, p.B); } }
      // The keys. Until the reader has moved, the right one blinks; it cannot be done that way, so after that the left one does.
      const cue = mode === 'wait' && !lap && clock % 1.3 < .65 ? tries === 0 ? 1 : -1 : 0; if (cue !== wink) { wink = cue; ink(); }
      if (keys && mode !== 'tell' && mode !== 'set') for (const k of [-1, 1]) { const x = mid + k * 18, y = S.H - 14, c = (h || cue) === k ? C.hot : C.line; box(p, x - 14, y - 11, x + 14, y + 11, 2.2, c); arrow(p, x, y, k, 6.5, 2.4, c); }
    }

    // ---------- On it goes ----------
    teach(); if (lap) { g.place(coin); tell('play-turn-given'); } root.classList.add('is-played'); acts([]);
    say(lap ? fill(target == null ? T.found : T.friend, { a: fmt(target ?? 0) }) : keys ? T.keys : T.pads, lap ? keys ? T.how_keys : T.how_pads : ''); side(); if (document.activeElement !== document.body) text.focus({ preventScroll: true }); show(cv);
    s.draw = draw; s.gap = 8; s.keen = true; s.prev = undefined; s.play(); return { close, peek: () => ({ mode, lap, x: st.x, v: st.v, n: st.n, score, tries, plays, end, coin, best, news, put, spent }) }; // peek: for the checks, as root.world is
  }
  window.LineGames = Object.assign(window.LineGames || {}, { turn });
})();
