// "Eight sums": the reader adds in the head, a step towards the flag for every right answer, and there may be somebody to
// beat. Beside the start line sits the dot. It cannot add, and nobody tells it what the plus sign means: it writes a digit,
// hears "right" or "wrong", and goes on to the next sum. When there is no sum of two two-digit numbers left that it gets
// wrong, it walks past the reader to the flag, in plain sight. At the end the reader is asked whether they saw it, and may
// look back. The eight sums of the race are never among those it practises.
(function (root) {
  'use strict';
  const LIST = [[27, 15], [48, 36], [64, 29], [57, 68], [83, 49], [76, 87], [95, 58], [69, 74]];
  const KEPT = new Set(LIST.flatMap(([a, b]) => [a * 100 + b, b * 100 + a])), EVERY = 8100; // all the sums there are, from 10 + 10 to 99 + 99
  const H = 32, RATE = .3, PACE = 7000, SURE = .97; // the size of the network; how big a step it takes; how many sums a second it is given, far fewer than it could do; it sits the exam once it is right this often
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const FROM = [0, 2, 12], TO = [2, 12, 22]; // its answer: the hundreds (0 or 1), the tens, the ones
  // One hidden layer. What it sees: which two digits stand in front, and which two behind. What it gives out, for every digit
  // it could write in every place: how sure it is that this one would be called right.
  class Adder {
    constructor(seed) { this.r = rng(seed); const g = s => (this.r() + this.r() + this.r() - 1.5) * s, F = (n, f) => Float32Array.from({ length: n }, f); this.W = F(200 * H, () => g(.7)); this.b = F(H, () => g(.3)); this.V = F(22 * H, () => g(.2)); this.c = F(22, () => -2); this.h = F(H, () => 0); this.o = F(22, () => 0); this.d = F(H, () => 0); this.x = this.y = this.said = this.slips = 0; this.ok = false; this.book = []; }
    see(a, b) { const { W, V, h, o } = this, A = this.A = ((a / 10 | 0) * 10 + (b / 10 | 0)) * H, B = this.B = (100 + a % 10 * 10 + b % 10) * H; for (let i = 0; i < H; i++) { const z = this.b[i] + W[A + i] + W[B + i]; h[i] = z > 0 ? z : .05 * z; } for (let j = 0; j < 22; j++) { let s = this.c[j]; const q = j * H; for (let i = 0; i < H; i++) s += V[q + i] * h[i]; o[j] = s; } }
    top(n) { const o = this.o; let k = FROM[n]; for (let j = k + 1; j < TO[n]; j++) if (o[j] > o[k]) k = j; return k; }
    add(a, b) { this.see(a, b); return this.top(0) * 100 + (this.top(1) - 2) * 10 + this.top(2) - 12; }
    // One sum of practice: in every place it writes the digit it is surest of, or, the less sure it is, any digit at all; and
    // learns from the one word it hears about that digit. Nothing else is known to it, not even what the right one was.
    // Now and then it takes a sum out of its book of mistakes, until it has that one right.
    practise() {
      const again = this.book.length && this.r() < .3 ? this.r() * this.book.length | 0 : -1; let a, b; if (again >= 0) [a, b] = this.book[again]; else do { a = 10 + (this.r() * 90 | 0); b = 10 + (this.r() * 90 | 0); } while (KEPT.has(a * 100 + b)); this.see(a, b); this.x = a; this.y = b;
      const { V, W, h, d, o, c, A, B } = this, sum = a + b, want = [sum / 100 | 0, 2 + (sum / 10 | 0) % 10, 12 + sum % 10]; d.fill(0); this.said = 0; this.ok = true;
      for (let n = 0; n < 3; n++) { let j = this.top(n); if (this.r() > 1 / (1 + Math.exp(-o[j]))) j = FROM[n] + (this.r() * (TO[n] - FROM[n]) | 0); const right = j === want[n], e = (right ? 1 : 0) - 1 / (1 + Math.exp(-o[j])), q = j * H, g = RATE * e; if (!right) this.ok = false; this.said = this.said * 10 + j - FROM[n]; for (let i = 0; i < H; i++) { d[i] += e * V[q + i]; V[q + i] += g * h[i]; } c[j] += g; }
      for (let i = 0; i < H; i++) { const g = RATE * d[i] * (h[i] > 0 ? 1 : .05); this.b[i] += g * .2; W[A + i] += g; W[B + i] += g; } if (again >= 0 && this.ok) { this.book[again] = this.book[this.book.length - 1]; this.book.pop(); }
    }
    // The exam: every sum there is, from number `from`, at most `n` of them now. What it gets wrong goes into the book, but for
    // the eight, which it is never given. Returns where it got to; `slips` counts the mistakes since the start of the exam.
    exam(from, n) { if (!from) this.slips = 0; const to = Math.min(EVERY, from + n); for (let i = from; i < to; i++) { const a = 10 + (i / 90 | 0), b = 10 + i % 90; if (this.add(a, b) !== a + b) { this.slips++; if (!KEPT.has(a * 100 + b)) this.book.push([a, b]); } } return to; }
  }
  root.SUMS = { LIST, KEPT, EVERY, PACE, SURE, Adder };
  if (typeof module !== 'undefined') module.exports = root.SUMS;
})(typeof window !== 'undefined' ? window : globalThis);

// The game, at the head of an essay. The clock is the real one, for the reader, for whoever they race, and for the dot.
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.GameKit) return;
  const { clamp, lerp, seg, io, still, tell } = window.LineKit, { write, wide, cross, tick, fmt, fill, panel, send, stage } = window.GameKit, { LIST, EVERY, PACE, SURE, Adder } = window.SUMS, N = LIST.length;
  const MINE = '101c0o1b111m0v25'; // the eight times of the site's owner, 35.8 seconds, as they stood in the link he sent when he had played (2026-12-27)
  const WALK = 1.05, BACK = 5.5; // how long the dot walks; how long the look back takes at most
  const sec = () => performance.now() / 1000, sum = ts => ts.reduce((a, b) => a + b, 0), one = t => t.toFixed(1);
  // Eight times in a link: tenths of a second, two letters each. It is the moments that are rounded, so the eight add up to the total.
  const pack = ts => { let t = 0, was = 0; return ts.map(d => { t += d; const now = Math.round(t * 10), z = Math.min(1295, now - was); was = now; return z.toString(36).padStart(2, '0'); }).join(''); }, unpack = c => /^[0-9a-z]{16}$/.test(c || '') ? c.match(/../g).map(q => parseInt(q, 36) / 10) : null;
  // How many are done after t seconds, and how long ago the last of them was.
  const upTo = (ts, t) => { let k = 0, s = 0; while (k < ts.length && s + ts[k] <= t) s += ts[k++]; return [k, k ? t - s : 9]; };

  function sums({ head, T, lang, link, leave }) {
    const keys = !matchMedia('(pointer: coarse)').matches, friend = unpack(link), foe = friend || unpack(MINE), who = friend ? 'friend' : foe ? 'me' : 'alone', theirs = foe ? sum(foe) : 0;
    let phase = 'ready', from = 0, asked = 0, times = [], typed = '', wrong = '', missed = -9, total = 0, at = 0, over = 0, seen = 0, saw = null, told = false, gone = false;
    let dot, n, right, last, seated, next, learned, marks, log; const heard = new Uint8Array(500);
    const anew = () => { dot = new Adder(Date.now() % 1e6 * 7 + 3); n = right = last = next = 0; seated = -1; learned = null; marks = []; log = []; heard.fill(0); times = []; typed = wrong = ''; total = 0; saw = null; };
    anew(); const opened = sec(), place = stage(head, draw, live), { s, cv, bar } = place;

    // ---------- The reader ----------
    const ask = () => { const k = times.length, [a, b] = LIST[k]; say(fill(T.nth, { k: k + 1, a, b })); };
    function go() { anew(); phase = 'count'; seen = 0; from = sec() + 1.5; say(''); side(''); acts([]); hands(true); setTimeout(() => { if (!gone) show(cv); }, 60); s.play(); tell('play-sums-go'); }
    function type(d) {
      if (phase !== 'run') return; const [a, b] = LIST[times.length], want = String(a + b), t = sec(); wrong = ''; typed += d;
      if (typed === want) { times.push(t - asked); asked = t; typed = ''; if (times.length === N) finish(); else ask(); } else if (typed.length >= want.length) { wrong = typed; typed = ''; missed = t; }
    }
    function finish() { total = sum(times); hands(false); side(''); if (learned) { phase = 'asked'; over = sec(); question(); } else { phase = 'late'; over = sec(); say(T.wait); } }
    const score = () => fill(T.done[who === 'alone' ? 'alone' : (total <= theirs ? 'won' : 'lost') + (friend ? '_friend' : '')], { s: one(total), m: one(theirs) });
    function question() { if (told) { say(score()); acts([['send', T.send], ['again', T.again]]); return; } say(score(), T.q); acts([['saw', T.saw], ['missed', T.missed]]); tell('play-sums-done'); show(cv); }
    function look(yes) { saw = yes; if (yes) tell('play-sums-saw'); else tell('play-sums-missed'); phase = 'back'; seen = 0; at = sec(); say(T.back); acts([]); s.play(); }
    function end(late) {
      phase = 'end'; over = sec(); const o = { t: one(learned.t), k: learned.k, n: fmt(n), all: fmt(EVERY), busy: T.busy[who], s: one(total) }; told = true;
      if (late) say(score(), fill(T.first, o)); else say(fill(T.how, o), fill(saw ? T.blame_saw : T.blame_missed, o)); side(fill(T.numbers, o)); acts([['send', T.send], ['again', T.again]]); head.querySelector('.stand__who')?.act?.(); show(cv);
    }

    // ---------- The dot ----------
    function practise(t) {
      const until = performance.now() + 5; if (seated >= 0) { while (seated < EVERY && performance.now() < until) seated = dot.exam(seated, 300); if (seated >= EVERY) { if (dot.slips) { seated = -1; next = n + 1500; } else learned = { t, k: times.length + 1 }; } last = t; return; }
      let quota = Math.round(PACE * Math.min(.1, t - last) * (phase === 'late' ? 4 : 1)); last = t;
      while (quota > 0 && performance.now() < until) for (let i = 0; i < 20 && quota > 0; i++, quota--) { dot.practise(); const q = n++ % 500; right += dot.ok - heard[q]; heard[q] = dot.ok; }
      const share = right / Math.min(n || 1, 500); if (!log.length || t - log[log.length - 1].t > .07) log.push({ t, n, share, a: dot.x, b: dot.y, said: dot.said, ok: dot.ok }); if (!marks.length || t - marks[marks.length - 1].t > .11) { marks.push({ t, ok: dot.ok }); if (marks.length > 7) marks.shift(); }
      if (n >= next && share >= SURE) seated = 0;
    }
    function live() {
      const t = sec(); if (seen && t - seen > 1) { const d = t - seen; from += d; asked += d; at += d; over += d; missed += d; } seen = t; // out of sight, on another tab or further down the page, time stands still for everybody
      if (phase === 'count' && t >= from) { phase = 'run'; asked = from; ask(); }
      if ((phase === 'run' || phase === 'late') && !learned) practise(t - from); if (phase === 'run') side(fill(T.clock, { s: one(t - from) }));
      if (phase === 'late' && learned && t - from > learned.t + WALK + .5) end(true); if (phase === 'back' && (t - at) * speed() > learned.t + WALK + .5) end();
    }
    const speed = () => Math.max(1, (learned.t + WALK) / BACK);

    // ---------- What it looks like ----------
    function draw(p, G, t, S) {
      const C = p.C, sm = G.small, y = G.y, now = sec(), calm = still.matches, back = phase === 'back', R = sm ? 12 : 15, h = sm ? 52 : 64, foot = sm ? 60 : 82, big = sm ? 40 : 54;
      const stop = k => lerp(G.X(sm ? foe ? .21 : .185 : .08), G.X(sm ? .82 : .85), k / N), behind = sm ? -21 : -28, home = sm ? G.X(.035) : G.X(0) - 34, flag = G.X(sm ? .9 : .918), rest = G.X(sm ? .975 : .972);
      // What time it is on the reader's clock: in the look back it runs again from the start.
      const T0 = phase === 'ready' || phase === 'count' ? 0 : back ? (now - at) * speed() : phase === 'end' && saw !== null ? learned.t + WALK : phase === 'run' ? now - from : phase === 'late' || phase === 'end' ? now - from : total + now - over;
      for (let k = 1; k <= N; k++) p.bar([stop(k), y + 9], [stop(k), y + 17], 2.6, upTo(times, T0)[0] >= k ? C.hot : C.faint, { on: p.B, seed: k });
      const fh = sm ? 32 : 42; p.bar([flag, y], [flag, y - fh], 3.4, C.body, { seed: 4 }); p.fill([[flag + 1, y - fh], [flag - fh * .44, y - fh * .84 + (calm ? 0 : Math.sin(t * 5) * 1.6)], [flag + 1, y - fh * .66]], C.hot);
      // Whoever has to be beaten, and the reader. In the look back they are only shadows.
      const person = (ts, off, col, seed) => { const [k, ago] = upTo(ts, T0), u = calm ? 1 : seg(ago, 0, .2), x = k ? lerp(stop(k - 1), stop(k), io(u)) : stop(0), glad = k === N && !back; p.ren({ x: x + off, y, h, col, seed, hop: calm ? 0 : Math.sin(Math.PI * u) * 13 + (glad && ago < 1.8 ? Math.abs(Math.sin(ago * 8)) * 9 : 0), arms: glad ? .8 : 0, up: .95, look: glad ? [.4, -.2] : [.7, -.6], blink: (t + seed) % 3.3 < .1 }); };
      if (foe) person(phase === 'ready' || phase === 'count' ? [] : foe, behind, back ? C.faint : C.line, 6); person(times, 0, back ? C.faint : C.body, 4);
      // The dot: at its practice; then on its way, one hop for every one of the eight; then at the flag.
      const going = learned ? clamp((T0 - learned.t) / WALK) : 0, z = going * N, i = Math.min(N - 1, Math.floor(z)), f = z - i, x = lerp(home, rest, going ? (i + io(f)) / N : 0), up = going > 0 && going < 1 && !calm ? Math.sin(Math.PI * f) * (sm ? 18 : 24) : 0, r = back ? R * 1.25 : R;
      p.agent(x, y - r - 1 - up, r, { look: going === 1 ? [-.9, -.2] : going ? [1, -.2] : phase === 'ready' || phase === 'count' ? [.7, -.2] : [.1, -.9], blink: (t % 2.7) < .1 }); if (!going && !back) for (const m of marks) { const a = T0 - m.t; if (a < 0 || a > .75) continue; const mx = x + Math.sin(m.t * 37) * 9, my = y - 2 * R - 9 - a * 26; if (m.ok) tick(p, mx, my, 4.6, 2.2, C.hot); else cross(p, mx, my, 3.5, 2, C.line); }
      // Over all this, the sum. In the look back it is the dot's, with what it was told.
      const left = G.X(.5) - wide('00+00=000', big) / 2, put = (str, x, col) => write(p, str, x + wide(str, big) / 2, foot, big, col), mid = (str, col) => write(p, str, G.X(.5), foot, big, col);
      if (phase === 'count') mid(String(Math.max(1, Math.ceil((from - now) / .5))), C.hot);
      else if (phase === 'run') { const [a, b] = LIST[Math.min(N - 1, times.length)], q = `${a}+${b}=`, w = left + wide(q, big) + .18 * big, bad = now - missed < .5 ? wrong : ''; put(q, left, C.body); if (bad) { put(bad, w + (calm ? 0 : Math.sin((now - missed) * 46) * 5 * (1 - (now - missed) * 2)), C.faint); cross(p, w + wide(bad, big) + big * .5, foot - big * .5, big * .22, 3.4, C.line); } else { if (typed) put(typed, w, C.hot); if (now % 1 < .62) { const cx = w + (typed ? wide(typed, big) + .18 * big : 0); p.bar([cx, foot + 6], [cx + big * .5, foot + 6], 3.2, C.line, { on: p.B, seed: 7 }); } } }
      else if (back || phase === 'end' && saw !== null) { let e; if (going) { const [a, b] = LIST[i]; e = { a, b, said: a + b, ok: true, n, share: 1 }; } else for (const q of log) if (q.t <= T0) e = q; if (e) { const q = `${e.a}+${e.b}=${e.said}`; put(q, left, C.body); const w = left + wide('00+00=000', big) + big * .55, m = foot - big * .5; if (e.ok) tick(p, w, m, big * .24, 4, C.hot); else cross(p, w, m, big * .2, 3.6, C.line); if (back) side(fill(e.n < 500 ? T.tape_new : T.tape, { t: one(Math.min(T0, learned.t)), n: fmt(e.n), p: Math.round(e.share * 100) })); } }
      else if (phase !== 'ready') mid(one(total), C.hot);
      if ((phase === 'ready' || phase === 'asked' || phase === 'end') && now > Math.max(over, opened) + 9) s.stop();
    }

    // ---------- Words and hands ----------
    const DO = { close: () => close(), go, again: go, saw: () => look(true), missed: () => look(false), async send(b) { if (await send(b, location.href.split('#')[0] + '#sums=' + pack(times), { ...T, brag: fill(T.brag, { s: one(total) }) })) tell('play-sums-send'); } };
    const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], tap = (d, i) => { type(d); light(i, true); setTimeout(() => light(i, false), 110); };
    const { say, offer, acts, side, text, show, light, hands, remove } = panel(bar, { lang, close: T.close, DO, cols: 5, pads: DIGITS.map((d, i) => ({ label: String(d), down: () => tap(d, i), draw: (p, S, lit) => write(p, String(d), S.W / 2, S.H / 2 + 11, 22, lit ? p.C.hot : p.C.body) })) });
    const key = e => { if (e.key === 'Escape') { close(); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; if (/^[0-9]$/.test(e.key)) { e.preventDefault(); if (phase === 'ready') start(); else type(e.key); } else if (e.key === 'Backspace' && phase === 'run') { e.preventDefault(); typed = typed.slice(0, -1); } }; addEventListener('keydown', key);
    const start = () => text.querySelector('.turn__go')?.click(); cv.addEventListener('click', start); // the button behind the words, Enter, the first digit, or a tap on the stage
    function close(shut) { if (gone) return; gone = true; removeEventListener('keydown', key); remove(); place.close(); leave(shut); }

    // ---------- On it goes ----------
    hands(false); say(fill(T.start[who], { m: one(theirs) }) + (/^en/.test(lang) ? ' ' : '') + (keys ? T.how_keys : T.how_pads)); offer(T.go); acts([]); if (document.activeElement !== document.body) text.focus({ preventScroll: true }); setTimeout(() => { if (!gone) show(cv); }, 480); if (friend) tell('play-sums-given');
    return { close, go, type, look, peek: () => ({ phase, who, k: times.length, times, typed, n, share: right / Math.min(n || 1, 500), learned, total, saw }) };
  }
  window.LineGames = Object.assign(window.LineGames || {}, { sums });
})();
