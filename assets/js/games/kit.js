// What the games on the line share: numbers and arrows in crayon, the words of a game beside its stage, pads for the thumbs,
// and the stage that opens at the head of an essay. Fetched together with a game, never before somebody asks for one.
(function () {
  'use strict';
  const { Sheet, still, puff } = window.LineKit;

  // ---------- Numbers in crayon ----------
  // Each figure is one or two strokes in a box .58 wide and 1 high; a stroke of more than three points is rounded off.
  const FIG = {
    0: [[[.29, 0], [.06, .08], [0, .5], [.06, .92], [.29, 1], [.52, .92], [.58, .5], [.52, .08], [.29, 0], [.18, .03]]],
    1: [[[.06, .2], [.28, 0], [.28, 1]]],
    2: [[[.03, .28], [.08, .02], [.44, -.05], [.6, .2], [.46, .52], [.03, .98]], [[.03, .98], [.58, .98]]],
    3: [[[.05, .1], [.24, -.05], [.56, .03], [.52, .4], [.2, .46]], [[.2, .46], [.56, .45], [.66, .82], [.36, 1.05], [.02, .92]]],
    4: [[[.4, 0], [.02, .68], [.6, .68]], [[.43, .36], [.43, 1]]],
    5: [[[.52, .02], [.12, .02], [.09, .42]], [[.09, .42], [.3, .3], [.62, .44], [.6, .9], [.3, 1.05], [.02, .92]]],
    6: [[[.48, 0], [.16, .18], [-.02, .62], [.06, 1], [.42, 1.07], [.62, .8], [.48, .46], [.16, .47], [.03, .74]]],
    7: [[[.03, .02], [.56, .02], [.22, 1]]],
    8: [[[.3, .46], [.02, .34], [.06, -.02], [.3, -.04], [.54, -.02], [.58, .34], [.3, .46], [-.02, .62], [.02, 1.02], [.3, 1.05], [.58, 1.02], [.62, .62], [.3, .46]]],
    '%': [[[.66, .02], [.1, .98]], [[.17, .03], [.02, .17], [.17, .32], [.32, .17], [.17, .03]], [[.6, .68], [.45, .83], [.6, .98], [.75, .83], [.6, .68]]],
    '−': [[[.06, .52], [.5, .52]]], '+': [[[.04, .55], [.52, .55]], [[.28, .3], [.28, .8]]], '=': [[[.04, .42], [.52, .42]], [[.04, .7], [.52, .7]]], ',': [[[.12, .92], [.02, 1.18]]], '.': [[[.08, .97], [.13, 1]]],
  };
  FIG[9] = FIG[6].map(k => k.map(([x, y]) => [.58 - x, 1 - y]));
  const WIDE = { 1: .5, ',': .24, '.': .34, '−': .68, '+': .74, '=': .74, '%': .94 }, soft = new Map();
  const round = k => { if (k.length < 4) return k; if (!soft.has(k)) { let P = k; for (let n = 0; n < 2; n++) P = [P[0], ...P.slice(1).flatMap((b, i) => { const a = P[i]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }), P[P.length - 1]]; soft.set(k, P); } return soft.get(k); };
  // The string s, centred at x, its foot at y, h high; and how wide that is. A number that runs is written `even`, every
  // figure as wide as the others, or it would jump from side to side at each 1.
  const step = (c, even) => even && c === '1' ? .76 : WIDE[c] || .76, wide = (s, h, even) => ([...s].reduce((n, c) => n + step(c, even), 0) - .18) * h;
  const write = (p, s, x, y, h, col, on = h < 24 ? p.B : p.A, even = false) => { x -= wide(s, h, even) / 2; for (const c of s) { const o = even && c === '1' ? .13 : 0; for (const k of FIG[c] || []) p.path(round(k).map(q => [x + (q[0] + o) * h, y + (q[1] - 1) * h]), h * .14, col, on); x += step(c, even) * h; } };
  // Wrong and right, z from the middle to the edge.
  const cross = (p, x, y, z, w, col) => { p.bar([x - z, y - z], [x + z, y + z], w, col, { on: p.B, seed: 3 }); p.bar([x + z, y - z], [x - z, y + z], w, col, { on: p.B, seed: 6 }); }, tick = (p, x, y, z, w, col) => p.path([[x - z, y], [x - z * .25, y + z * .8], [x + z * 1.1, y - z]], w, col, p.B);
  const arrow = (p, x, y, d, z, w, col) => { p.bar([x - d * z, y], [x + d * z * .8, y], w, col, { on: p.B, seed: 3 }); for (const k of [-1, 1]) p.bar([x + d * z * .16, y + k * z * .72], [x + d * z, y], w, col, { on: p.B, seed: k + 5 }); };
  const box = (p, x0, y0, x1, y1, w, col) => { const P = [[x0, y0 + 1], [x1 - 1, y0], [x1, y1 - 1], [x0 + 1, y1], [x0, y0 + 1]]; for (let i = 0; i < 4; i++) p.bar(P[i], P[i + 1], w, col, { on: p.B, seed: i + 2 }); };

  const fmt = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US'), fill = (str, o = {}) => str.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

  // ---------- The words of a game: what is going on at the left; the rest, and the ways out, at the right ----------
  // Between them, on a touch screen, the pads: [{ label, draw(p, S, lit), down(id), up(id) }]. DO are the actions of the buttons.
  const NAP = 1800, IN_HAND = 1200; // milliseconds; see acts
  function panel(bar, { lang, close, DO, pads = [], cols = pads.length || 1 }) {
    const gap = /^en/.test(lang) ? ' ' : '', text = el('p', 'turn__text'), row = el('div', 'turn__pads'), aside = el('p', 'env__say turn__side', '<span></span><span class="env__acts"></span>'), ways = aside.lastChild; text.tabIndex = -1; text.setAttribute('aria-live', 'polite');
    let touched = -1e9, nap = 0; const touch = () => { touched = performance.now(); };
    const thumbs = pads.map(o => {
      const b = el('button', '', '<canvas aria-hidden="true"></canvas>'); b.type = 'button'; b.setAttribute('aria-label', o.label); row.append(b);
      b.addEventListener('pointerdown', e => { e.preventDefault(); touch(); b.setPointerCapture(e.pointerId); o.down('p' + e.pointerId); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { touch(); o.up?.('p' + e.pointerId); }); b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) { o.down('k'); setTimeout(() => o.up?.('k'), 160); } } }); return { o, b, on: false };
    });
    // The button that starts a game goes away when it has been pressed, and Enter or the space bar press it from anywhere.
    const click = e => { const b = e.target.closest('button[data-turn]'); if (!b) return; const k = b.dataset.turn; if (k === 'go') { if (document.activeElement === b) text.focus({ preventScroll: true }); b.remove(); } DO[k](b); };
    const enter = e => { const b = text.querySelector('.turn__go'); if (!b || e.repeat || e.key !== 'Enter' && e.key !== ' ' || e.target.closest?.('button, a, input, textarea, select, summary')) return; e.preventDefault(); b.click(); }; addEventListener('keydown', enter);
    bar.classList.add('is-turn'); bar.append(text, row, aside); bar.addEventListener('click', click); row.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; row.classList.toggle('is-low', cols < pads.length);
    for (const f of thumbs) f.s = new Sheet(f.b.firstChild, (p, t, S) => { box(p, 5, 6, S.W - 5, S.H - 6, 3.4, f.on ? p.C.hot : p.C.line); f.o.draw(p, S, f.on); });
    return {
      text, say: (...parts) => { text.innerHTML = parts.filter(Boolean).map((b, i) => `<span class="turn__bit" style="--i:${i}">${b}</span>`).join(gap); },
      // Nothing moves until the reader has read what it is about and says so: this goes right behind the words (DO.go).
      offer: label => { text.insertAdjacentHTML('beforeend', ` <button type="button" class="turn__go" data-turn="go">${label}</button>`); },
      side: html => { if (aside.firstChild.innerHTML !== html) aside.firstChild.innerHTML = html; },
      // The ways out. Somebody tapping a pad in time with the stage does not see at once that it is over and that these
      // stand where the pad was, so for a moment they do not listen.
      acts: list => { ways.innerHTML = [...list, ['close', close]].map(([k, label]) => `<button type="button" data-turn="${k}">${label}</button>`).join(' '); clearTimeout(nap); const busy = performance.now() - touched < IN_HAND; ways.classList.toggle('is-asleep', busy); if (busy) nap = setTimeout(() => ways.classList.remove('is-asleep'), NAP); },
      // The pads are there only while they do something; the game says when.
      hands: on => row.classList.toggle('is-away', !on), ink: () => { for (const f of thumbs) f.s.paint(); }, light: (i, on) => { const f = thumbs[i]; if (f && f.on !== on) { f.on = on; f.s.paint(); } },
      // The whole of it in view, the stage above it included when there is room.
      show: top => { const a = top.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (a.top < 60 || b.bottom > innerHeight - 8) scrollBy({ top: b.bottom - a.top > innerHeight - 76 ? a.top - 64 : a.top < 60 ? a.top - 64 : Math.min(a.top - 64, b.bottom - innerHeight + 16), behavior: still.matches ? 'auto' : 'smooth' }); },
      remove: () => { clearTimeout(nap); removeEventListener('keydown', enter); for (const e of [text, row, aside]) e.remove(); bar.classList.remove('is-turn'); bar.removeEventListener('click', click); },
    };
  }
  // ---------- On the line of the home page: hands that push, and the one who rides ----------
  // Left or right: the arrow keys (or A and D), the two halves of the stage, and whatever pads there are. free(d, event) may
  // take a press for something else.
  function sides(cv, { middle, change, free }) {
    const DIR = { arrowleft: -1, arrowright: 1, a: -1, d: 1 }, held = [], drop = id => { const i = held.findIndex(h => h[0] === id); if (i >= 0) { held.splice(i, 1); change(); } }, hold = (id, d) => { const i = held.findIndex(h => h[0] === id); if (i >= 0) held.splice(i, 1); held.push([id, d]); change(); };
    const down = e => { const k = e.key.toLowerCase(), d = DIR[k]; if (!d || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select')) return; e.preventDefault(); if (!free(d) && !e.repeat) hold(k, d); }, up = e => drop(e.key.toLowerCase()), loose = () => { held.length = 0; change(); };
    const press = e => { if (e.button) return; const d = e.clientX - cv.getBoundingClientRect().left < middle() ? -1 : 1; if (free(d, e)) return; cv.setPointerCapture(e.pointerId); hold('c' + e.pointerId, d); }, lift = e => drop('c' + e.pointerId);
    const ON = [[window, 'keydown', down], [window, 'keyup', up], [window, 'blur', loose], [cv, 'pointerdown', press], [cv, 'pointerup', lift], [cv, 'pointercancel', lift]]; for (const [o, n, f] of ON) o.addEventListener(n, f);
    return { push: () => held.length ? held[held.length - 1][1] : 0, hold, drop, remove() { for (const [o, n, f] of ON) o.removeEventListener(n, f); } };
  }
  // A person on the back of the dot, leaning into the push.
  const rider = (p, { x, y, R, tilt = 0, face = 1, go = 0, look, glad, sad, t }) => { if (go) puff(p, x, y, R, go, t); p.agent(x, y, R, { look, blink: (t % 3.1) < .1 }); p.turn(x + Math.sin(tilt) * R * .92, y - Math.cos(tilt) * R * .92, tilt, () => p.ren({ x: 0, y: 0, h: R * 2.6, sp: .66, dir: face, seed: 9, arms: glad ? .8 : 0, up: .95, look: glad ? [0, -.4] : [.8, sad ? .9 : .1], sq: sad ? .88 : 1 })); };
  // People roll back into whatever lies behind the hill on the left and cannot get out: it is filled in up to the hilltop.
  const fillIn = w => { let top = 0; const n = w.y.length; for (let i = 0; i < n / 3; i++) if (w.y[i] > w.y[top]) top = i; for (let i = 0; i < top; i++) w.y[i] = w.y[top]; w.slope(); };

  // A link that opens the game with something in it, and a line about how it went: copied, or handed to the phone's own sheet.
  async function send(b, url, { copied, send: again, brag = '' }) { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: brag, url }); else { await navigator.clipboard.writeText(brag ? brag + '\n' + url : url); b.textContent = copied; setTimeout(() => { b.textContent = again; }, 2400); } return true; } catch (e) { return false; /* the reader closed the sheet */ } }

  // ---------- The stage at the head of an essay ----------
  // The line under the title goes down and makes room; the game plays on it. The date and the film step aside for its words.
  const UNDER = 74; // how much of the stage lies under the line
  function stage(head, draw, live) {
    const ground = head.querySelector('.stand__ground'), cv = el('canvas', 'stand__stage'), bar = el('div', 'env__bar stand__bar'); cv.setAttribute('role', 'img'); ground.append(cv); ground.after(bar); head.classList.add('is-played');
    const s = new Sheet(cv, (p, t, S) => { const b = bar.getBoundingClientRect(), c = cv.getBoundingClientRect(), G = { x0: b.left - c.left, cw: b.width, y: S.H - UNDER, W: S.W, H: S.H, small: b.width < 600, X: u => b.left - c.left + u * b.width }; if (S.dt) live(S.dt, G); p.flat(0, S.W, G.y); draw(p, G, t, S); }); s.gap = 8; s.keen = true;
    const eye = new IntersectionObserver(e => { if (e[0].isIntersecting) s.play(); else s.stop(); }, { threshold: .3 }); eye.observe(cv); const after = () => dispatchEvent(new Event('resize')); ground.addEventListener('transitionend', after); s.play(); // the contents in the margin start under the line, wherever it is
    return { s, cv, bar, ground, close() { eye.disconnect(); s.stop(); cv.remove(); bar.remove(); head.classList.remove('is-played'); setTimeout(after, 500); } };
  }

  window.GameKit = { write, wide, cross, tick, arrow, box, fmt, fill, el, panel, sides, rider, fillIn, send, stage };
})();
