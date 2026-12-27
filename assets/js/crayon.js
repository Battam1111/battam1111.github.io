/*!
Required Notice: Copyright 2026 Yanjun Chen (https://battam1111.github.io)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
*/
// The crayon: what a film, a picture and a web page have in common.
// A shape is filled flat on a 2D canvas, which every stroke here takes first. A shader then turns the flat shapes into
// crayon: the edge goes ragged, the grain of the paper runs across, and the stroke never quite covers.
// Nothing here is random: the same numbers give the same crooked line every time.
(function (root) {
  'use strict';

  // ---------- Arithmetic ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  const seg = (t, a, b) => clamp((t - a) / (b - a)); // how far t has got from a to b
  const E = { // easings
    lin: x => x, in2: x => x * x, in3: x => x * x * x,
    out2: x => 1 - (1 - x) ** 2, out3: x => 1 - (1 - x) ** 3, out5: x => 1 - (1 - x) ** 5,
    io2: x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2, io3: x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2,
    back: x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2, exp: x => x >= 1 ? 1 : 1 - 2 ** (-10 * x),
  };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const rng = a => { a |= 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // ---------- Colours: one colour, one meaning ----------
  // body is a person, hot is the one being talked about, agent is an AI and nothing else; dark is the card.
  const INKS = {
    dark: { line: '#7a7164', faint: '#514a41', body: '#f3ecdf', eye: '#23201c', hot: '#e08a5e', agent: '#8fbccb', dark: '#23201c', paper: '#f3ecdf', moss: '#7f8f7a', leaf: '#a9b89f', shell: '#4c5a48', sun: '#dba545' },
    light: { line: '#8f877a', faint: '#b9b1a4', body: '#2b2723', eye: '#fdfdfb', hot: '#cf6a3b', agent: '#5b9ab3', dark: '#23201c', paper: '#efe6d3', moss: '#6f8a6c', leaf: '#93a888', shell: '#4f6250', sun: '#dba545' },
  };

  // ---------- Strokes ----------
  function bar(g, a, b, w, col, o = {}) { // one crayon stick from a to b, both ends cut a little askew; p0 and p1: how much of it is drawn
    const p0 = o.p0 ?? 0, p1 = o.p1 ?? 1; if (p1 <= p0) return;
    const s = mix(a, b, p0), e = mix(a, b, p1), dx = e[0] - s[0], dy = e[1] - s[1], l = Math.hypot(dx, dy) || 1e-6, ux = dx / l, uy = dy / l, nx = -uy * w / 2, ny = ux * w / 2;
    const k = w * .16, h = (hash((o.seed || 1) * 3.7) - .5) * 2 * k, m = (hash((o.seed || 1) * 9.1 + 5) - .5) * 2 * k;
    g.fillStyle = col; g.beginPath(); g.moveTo(s[0] + nx + ux * h, s[1] + ny + uy * h); g.lineTo(e[0] + nx + ux * m, e[1] + ny + uy * m); g.lineTo(e[0] - nx - ux * m, e[1] - ny - uy * m); g.lineTo(s[0] - nx - ux * h, s[1] - ny - uy * h); g.closePath(); g.fill();
  }
  function limb(g, a, k, b, w, col) { // one bent stick from a to b, through k
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(a[0], a[1]);
    g.quadraticCurveTo(2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2, b[0], b[1]); g.stroke();
  }
  const dot = (g, x, y, r, col) => { if (r > 0) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
  const box = (g, x, y, w, h, col, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }; // (x, y) is its middle
  const along = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  const path = (g, P, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; along(g, P); g.stroke(); };
  const fill = (g, P, col) => { g.fillStyle = col; along(g, P); g.closePath(); g.fill(); };

  // Characters made of straight sticks, in the order they are written, so that one can be written stroke by stroke and
  // taken apart again. A stroke is [x1, y1, x2, y2] in units of the size; p is how much of it is written.
  const GLYPH = {
    正: [[-.42, -.42, .42, -.42], [.03, -.42, .03, .42], [.03, -.03, .37, -.03], [-.25, -.06, -.25, .42], [-.50, .42, .50, .42]],
    上: [[.02, -.50, .02, .42], [.04, -.06, .40, -.09], [-.50, .44, .50, .44]],
    不: [[-.46, -.40, .46, -.40], [.06, -.36, -.42, .12], [0, -.18, 0, .46], [.12, -.08, .44, .16]],
    中: [[-.36, -.28, -.36, .18], [-.36, -.28, .36, -.28], [.36, -.28, .36, .18], [-.36, .16, .36, .16], [0, -.52, 0, .52]],
    八: [[-.08, -.34, -.42, .30], [.08, -.38, .44, .30]],
    刀: [[-.30, -.30, .32, -.30], [.32, -.30, .24, .40], [.24, .40, .06, .30], [.02, -.28, -.34, .42]],
    口: [[-.34, -.34, -.34, .34], [-.34, -.34, .34, -.34], [.34, -.34, .34, .34], [-.34, .32, .34, .32]],
    卌: [[-.36, -.42, -.36, .42], [-.12, -.42, -.12, .42], [.12, -.42, .12, .42], [.36, -.42, .36, .42], [-.56, .30, .56, -.30]], // a tally of five: four strokes and one across
  };
  function glyph(g, c, x, y, s, col, p = 1, w = .11) { // col may be one colour per stroke
    GLYPH[c].forEach((k, i, all) => { const u = clamp(p * all.length - i); if (u > 0) bar(g, [x + k[0] * s, y + k[1] * s], [x + k[2] * s, y + k[3] * s], s * w, Array.isArray(col) ? col[i] : col, { p1: E.io2(u), seed: i + 2 }); });
  }

  // ---------- What the shaders share ----------
  // The noise everything is roughened with: 256 x 256 texels, four channels, to be bound as uN and repeated.
  const noise = () => { const a = new Uint8Array(65536 * 4); for (let i = 0, s = 20261225; i < a.length; i++) { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; a[i] = (t ^ t >>> 14) >>> 24; } return a; }; // rng(20261225) * 256, written out because every page waits for it
  // cray(s, px, q, k, w, b) reads the flat layer s at the pixel px as crayon. q is where that pixel lies on the paper and k
  // how many units of paper it is wide; w is how far the line wanders, how ragged its edge is and how much grain shows; b
  // is which drawing of the line this is, for it is drawn again a few times a second.
  // The numbers are those of one crayon at two sizes: on a frame 1080 wide, and in a drawing a hundred pixels tall.
  const GRAIN = {
    film: { wander: [.0105, 2], edge: [.10, 1.1, .47, 1.3], grain: [.115, .60, .02], cover: 3.05, uneven: true },
    page: { wander: [.021, 2.2], edge: [.16, 1.5, .60, 1.5], grain: [.13, .62, .03], cover: 3 },
  };
  const cray = o => { const n = x => x.toFixed(4), [f0, a0] = o.wander.map(n), [f1, a1, f2, a2] = o.edge.map(n), [gx, gy, gw] = o.grain.map(n); return `
vec4 n4(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uN,(i+f+.5)/256.); }
float fbm(vec2 p){ return (n4(p).r*.5+n4(p*2.03+17.3).g*.27+n4(p*4.1+41.7).b*.15)/.92; }
vec4 cray(sampler2D s, vec2 px, vec2 q, float k, vec3 w, float b){
  vec2 d=(n4(q*${f0}+b*vec2(13.1,7.7)).rg-.5)*w.x*${a0};
  d+=(n4(q*${f1}+b*vec2(3.1,5.3)).ba-.5)*w.y*${a1};
  d+=(n4(q*${f2}).rg-.5)*w.y*${a2};
  vec4 c=texture(s,(px+d/k)/uRes);
  float g=fbm(q*vec2(${gx},${gy})+vec2(0.,n4(q*${gw}).r*2.));
  c*=mix(1.,clamp(${n(o.cover)}-3.9*g,0.,1.),w.z);${o.uneven ? '\n  c.rgb*=.93+.14*n4(q*.05+7.).g;' : ''}
  return c;
}`; };

  root.Crayon = { clamp, lerp, mix, seg, E, hash, rng, INKS, bar, limb, dot, box, path, fill, GLYPH, glyph, noise, GRAIN, cray };
})(typeof window !== 'undefined' ? window : globalThis);

/*!
Wonky Crayon, the two leads. Copyright 2026 Yanjun Chen (https://battam1111.github.io)
CC BY-NC-ND 4.0: https://creativecommons.org/licenses/by-nc-nd/4.0/
SPDX-License-Identifier: CC-BY-NC-ND-4.0
*/
// The two who are in every picture. ren is a person: the character 人, "human", in two strokes, with two eyes in the
// long one. agent is an AI: a blue dot with two eyes.
// These files are drawings that happen to be written down as code: pass them on whole, and do not change them.
// `on` says what they are drawn on and how: { g, fine, body, eye, agent, size }, the canvas, a finer one for the eyes so
// that the grain does not eat them, three colours, and one of SIZE.
(function (root) {
  'use strict';
  const { clamp, lerp, mix, E, bar, limb, dot } = root.Crayon;

  // Small on a page the strokes are a little heavier and the eyes a little larger, as small type is.
  const SIZE = {
    film: { w: .124, arm: .84, eye: [.125, .0215, .031, 1.1], ball: [.34, .24, .155, .17, .13] },
    page: { w: .13, arm: .8, eye: [.14, .024, .034, 1], ball: [.36, .26, .17, .18, .14] },
  };
  const STRIDE = .30; // half a step; one turn of the legs carries a person 4 * STRIDE

  // A person h tall. At rest, in units of h: the head at (.10, -1), the feet at (-.49, 0) and (.494, 0).
  //   x, y, hop      where the feet are, and how high off the ground
  //   feet           [a, b]: stand on these two points instead. The head of the one below is a foothold for the one above.
  //   walk           the phase of the legs, one turn being two steps, and st how long a step is
  //   dir            1 faces right, -1 left. lean: how far the head hangs over, in degrees. sp: how wide the legs are apart
  //   sq, rot, py    squashed, turned, and about which height. kick: the right foot, moved
  //   arms, up       arms out, how far, and how high they are lifted
  //   look, blink    where the eyes go, [x, y] from -1 to 1. eyes: 0 leaves them out
  //   inset          drawn a little smaller than it stands, so that a crowd shows a gap between its people
  // Gives back the head T, the hip K, the feet A and B, and the middle between the feet M. Without `on` that is all it does.
  function ren(on, o) {
    const h = o.h, D = o.dir ?? 1, th = (o.lean ?? 30.5) * Math.PI / 180; let FL, FR, K, Q, T, M, ex = [1, 0], s = o.sp ?? 1;
    if (o.feet) { const [a, b] = o.feet, l = Math.hypot(b[0] - a[0], b[1] - a[1]), al = Math.atan2(b[1] - a[1], b[0] - a[0]); M = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; ex = [Math.cos(al), Math.sin(al)]; s = l / (.984 * h); }
    else M = [o.x, o.y - (o.hop || 0)];
    if (o.walk != null) { // like a pair of compasses: the long stroke stays straight, the short one swings from the hip. At phase 0 it is a plain 人
      const S = o.st ?? STRIDE, f = p => { p -= Math.floor(p); return p < .5 ? [lerp(S, -S, p * 2), 0] : [lerp(-S, S, E.io2(p * 2 - 1)), -.11 * Math.sin((p * 2 - 1) * Math.PI)]; }, b = Math.cos(o.walk * 4 * Math.PI);
      FL = f(o.walk + .5); FR = f(o.walk); T = [.10 + .02 * b, -(.985 - .04 * b)]; K = mix(FL, T, .5); Q = [K[0] + .15 * clamp((FR[0] - FL[0]) / S, -1, 1), K[1] + .02];
    } else {
      const of = .305 * s; FL = [-.49 * s, 0]; FR = [.494 * s, 0]; K = [-.185 * s, -Math.sqrt(Math.max(.05, .3602 - of * of))]; Q = [K[0] + .19 * Math.min(1, s), K[1]]; T = [K[0] + .561 * Math.sin(th), K[1] - .561 * Math.cos(th)];
      if (o.kick) FR = [FR[0] + o.kick[0], FR[1] + o.kick[1]];
    }
    const sq = o.sq ?? 1, r = o.rot || 0, cr = Math.cos(r), sr = Math.sin(r), py = o.py ?? 0;
    const at = p => { const x = p[0] * D * (1 + (1 - sq) * .35), y = p[1] * sq - py, X = x * cr - y * sr, Y = x * sr + y * cr + py; return [M[0] + (X * ex[0] - Y * ex[1]) * h, M[1] + (X * ex[1] + Y * ex[0]) * h]; };
    const t = at(T), k = at(K), a = at(FL), b = at(FR), q = at(Q), body = { T: t, K: k, A: a, B: b, M };
    if (!on) return body;
    const { g, size: Z } = on, w = (o.w ?? Z.w) * h, col = o.col || on.body;
    if (o.inset) { const c = [(t[0] * 2 + a[0] + b[0]) / 4, (t[1] * 2 + a[1] + b[1]) / 4]; for (const p of [t, k, a, b, q]) { p[0] = lerp(c[0], p[0], o.inset); p[1] = lerp(c[1], p[1], o.inset); } body.T = at(T); }
    if (o.arms) { // a person with one more stroke is 大, "big"
      const m = mix(k, t, .52), d = .5 * h * o.arms, c = (o.up ?? 0) * 1.1;
      if (Math.abs(c) < .06) bar(g, [m[0] - d, m[1] + .02 * h], [m[0] + d, m[1] - .02 * h], w * .92, col, { seed: 5 }); else for (const s of [-1, 1]) bar(g, m, [m[0] + s * Math.cos(c) * d, m[1] - Math.sin(c) * d], w * Z.arm, col, { seed: 5 + s });
    }
    bar(g, q, b, w, col, { seed: o.seed || 2 }); limb(g, a, k, t, w, col);
    if (o.eyes !== 0) { // the pupils move along the body more than across it, so they never leave the face
      const [down, R, gap, lid] = Z.eye, dx = k[0] - t[0], dy = k[1] - t[1], l = Math.hypot(dx, dy), u = [dx / l, dy / l], n = [-u[1] * Math.sign(D), u[0] * Math.sign(D)], look = o.look || [0, 0];
      const la = (look[0] * u[0] + look[1] * u[1]) * .024, ln = clamp(look[0] * n[0] + look[1] * n[1], -1, 1) * .009, c = [t[0] + (u[0] * (down + la) + n[0] * ln) * h, t[1] + (u[1] * (down + la) + n[1] * ln) * h];
      for (const s of [-1, 1]) { const X = c[0] - n[0] * s * gap * h, Y = c[1] - n[1] * s * gap * h; o.blink > .5 ? bar(on.fine, [X - R * lid * h, Y], [X + R * lid * h, Y], R * .8 * h, on.eye) : dot(on.fine, X, Y, R * h, on.eye); }
    }
    return body;
  }

  function agent(on, x, y, r, o = {}) { // an AI, r from its middle to its edge
    const [gap, move, R, lid, thick] = on.size.ball, k = o.look || [0, 0]; dot(on.g, x, y, r, o.col || on.agent); if (o.eyes === 0) return;
    for (const s of [-1, 1]) { const X = x + s * r * gap + k[0] * r * move, Y = y - r * .06 + k[1] * r * move; o.blink ? bar(on.fine, [X - r * lid, Y], [X + r * lid, Y], r * thick, on.eye) : dot(on.fine, X, Y, r * R, on.eye); }
  }

  Object.assign(root.Crayon, { SIZE, STRIDE, ren, agent });
})(typeof window !== 'undefined' ? window : globalThis);

/*!
Required Notice: Copyright 2026 Yanjun Chen (https://battam1111.github.io)
PolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
*/
// Drawings on a web page. Everything but the strokes is left transparent, so a drawing sits on the page itself, light or
// dark. One WebGL context serves every canvas of the page.
// Load it after crayon.js and cast/leads.js.
//   Crayon.studio(sheet, draw, boil) draws one picture. sheet: { g, w, h, r, ink }, the 2D context of a canvas, its size
//   in pixels, how many of them make one CSS pixel, and the colours (Crayon.INKS has a set for either theme). draw gets a
//   pen, and the pen works in CSS pixels. boil says which drawing of the lines this is: step it eight times a second and
//   the picture is alive, leave it and it stands still.
//   Crayon.studio.ready() says whether it can draw yet: the shader is compiled in the background and nothing waits for it.
(function (root) {
  'use strict';
  const K = root.Crayon, { hash } = K;

  // ---------- The studio: two flat layers and one shader ----------
  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uA,uB,uN; uniform vec2 uRes; uniform float uK,uBoil; out vec4 o;${K.cray(K.GRAIN.page)}
void main(){ vec2 px=gl_FragCoord.xy; px.y=uRes.y-px.y; vec2 q=px*uK; vec4 a=cray(uA,px,q,uK,vec3(2.6,2.6,.92),uBoil), b=cray(uB,px,q,uK,vec3(.9,.9,.35),uBoil); o=a*(1.-b.a)+b; }`;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true }); let P, U, tex, plain = !gl; // plain: no WebGL, or it was lost; the shapes are then shown as they are
  cv.addEventListener('webglcontextlost', () => { plain = true; });
  if (gl) {
    const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
  }
  const later = gl && gl.getExtension('KHR_parallel_shader_compile');
  const ready = () => { // the first time this is true, the program is set up
    if (plain || U) return true; if (later && !gl.getProgramParameter(P, later.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { plain = true; return true; }
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['uA', 'uB', 'uN', 'uRes', 'uK', 'uBoil'].map(n => [n, gl.getUniformLocation(P, n)]));
    const mk = (i, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap); return t; };
    tex = [mk(0, gl.CLAMP_TO_EDGE), mk(1, gl.CLAMP_TO_EDGE)]; gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uN, 2);
    mk(2, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, K.noise());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); return true;
  };
  // The two layers of each size of canvas, the six sizes used last.
  const layers = new Map(), pair = (w, h) => { const k = w + 'x' + h, p = layers.get(k) || [0, 1].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); }); layers.delete(k); layers.set(k, p); if (layers.size > 6) layers.delete(layers.keys().next().value); return p; };
  const studio = (sheet, draw, boil = 0) => {
    const { w, h, r, g } = sheet, [A, B] = pair(w, h); for (const c of [A, B]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(r, 0, 0, r, 0, 0); }
    draw(pen(A, B, sheet.ink)); g.clearRect(0, 0, w, h);
    if (plain) { g.drawImage(A.canvas, 0, 0); g.drawImage(B.canvas, 0, 0); return; }
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); [A, B].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); });
    gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uK, 2.1 / r); gl.uniform1f(U.uBoil, boil); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
  };

  // ---------- The pen ----------
  // The strokes of crayon.js on the two layers: A is coarse, B is fine and for what must stay clean (eyes, small marks).
  function pen(A, B, C) {
    const on = { g: A, fine: B, body: C.body, eye: C.eye, agent: C.agent, size: K.SIZE.page }, dark = { ...on, eye: C.dark };
    const p = {
      C, A, B,
      bar: (a, b, w, col, o = {}) => K.bar(o.on || A, a, b, w, col, o), limb: (a, k, b, w, col) => K.limb(A, a, k, b, w, col), dot: (x, y, r, col, g = A) => K.dot(g, x, y, r, col),
      path: (P, w, col, g = A) => K.path(g, P, w, col), fill: (P, col, g = A) => K.fill(g, P, col), glyph: (c, x, y, s, col, w = .125, p = 1) => K.glyph(A, c, x, y, s, col, p, w),
      turn: (x, y, a, fn) => { for (const g of [A, B]) { g.save(); g.translate(x, y); g.rotate(a); } fn(); A.restore(); B.restore(); },
      agent: (x, y, r, o) => K.agent(dark, x, y, r, o), ren: o => K.ren(o.dry ? null : on, o), // the two leads; ren({ ..., dry: 1 }) only says where the head and the feet are
      flat: (x0, x1, y, s = 1) => { p.path([[x0, y], [x1, y]], 4.2 * s, C.line); for (let x = x0 + 9; x < x1 - 8; x += 31) { const h = hash(x * .13); if (h > .35) p.bar([x + h * 12, y + 9 + h * 9], [x + h * 12 - 8, y + 16 + h * 9], 2, C.faint, { seed: x }); } }, // the ground
      stick: (x, y) => { p.bar([x + 1, y - 2], [x + 6, y - 11], 5, C.hot, { seed: 2 }); p.bar([x + 5, y - 9], [x + 19, y - 35], 10, C.hot, { seed: 5 }); p.bar([x + 9, y - 13], [x + 15, y - 24], 10.5, C.paper, { seed: 6 }); }, // the crayon itself, its tip at (x, y)
    };
    return p;
  }

  K.studio = Object.assign(studio, { ready });
})(window);

/*!
Wonky Crayon, the characters of the essays. Copyright 2026 Yanjun Chen (https://battam1111.github.io)
CC BY-NC-ND 4.0: https://creativecommons.org/licenses/by-nc-nd/4.0/
SPDX-License-Identifier: CC-BY-NC-ND-4.0
*/
// Every essay has a character that is the essay in one gesture: Crayon.CAST.<name>(p, u, t). So have a paper that got in, an
// engine and the page that is not there. Held still they stand for it; look at one and it does its act. They are drawn with
// the pen of src/page.js.
// These files are drawings that happen to be written down as code: pass them on whole, and do not change them.
(function (root) {
  'use strict';
  const { lerp, seg, hash, E: { io2: io, out3: out } } = root.Crayon;
  const there = (u, a = .22, b = .72) => io(seg(u, 0, a)) * (1 - io(seg(u, b, 1))); // goes there, stays, comes back

  // About 100 units tall, standing at (0, 0).
  // u is how far its act has got (0 at rest); t is the clock, for whatever moves meanwhile.
  const BOOKS = ['hot', 'agent', 'body', 'moss', 'line', 'hot', 'agent'];
  const CAST = {
    // "Crooked" is "not" sitting on "straight". Look at it and it straightens up for a moment.
    crooked(p, u) { const k = there(u), C = p.C; p.turn(32, 0, .19 * (1 - k), () => { p.glyph('正', -32, -29.5, 62, C.body); p.glyph('不', -31, -82 - 9 * k, 53, C.hot, .13); }); p.agent(52, -9, 9, { look: [-.8, -.7], blink: u > .5 && u < .56 }); },
    // A picture that is written, not drawn.
    picture(p, u, t) {
      const C = p.C, k = u ? u * 1.9 : 0, a = -2.2 + k * .8; p.bar([-26, -26], [-36, 0], 4.5, C.line); p.bar([26, -26], [36, 0], 4.5, C.line); p.fill([[-52, -112], [51, -110], [52, -27], [-51, -26]], C.paper);
      const X = Math.cos(a) * 32, Y = -62 + Math.sin(a) * 26; p.dot(X, Y, 8, C.sun); p.dot(X + 3.6, Y - 2, 6.6, C.paper); p.path([[-50, -58], [-30, -76], [-14, -60], [8, -80], [28, -58], [50, -68]], 4.6, C.moss); p.path([[-50, -50], [-24, -62], [4, -52], [30, -60], [50, -54]], 3.6, C.moss);
      for (let r = 0; r < 2; r++) for (let i = -3; i < 4; i++) { const x = i * 14 + (r ? 7 : 0) + (k * 12) % 14; if (Math.abs(x) < 44) p.bar([x - 4, -40 + r * 6], [x + 4, -40 + r * 6], 2, C.agent, { seed: i + 9 }); } const b = -16 + k * 14; p.bar([b - 10, -43], [b + 10, -43], 4, C.dark, { on: p.B }); p.fill([[b + 1, -60], [b + 11, -47], [b + 1, -47]], C.hot, p.B); p.agent(-60, -11, 11, { look: [.9, -.7], blink: u > .8 && u < .86 });
    },
    // Pushing it up the slope; it slips back.
    uphill(p, u) {
      const C = p.C, k = u < .62 ? io(seg(u, 0, .6)) : 1 - io(seg(u, .66, .95)), s = 46 + 24 * k, r = 23, bx = -26 + .87 * s - .493 * r, by = -.493 * s - .87 * r, x = bx - 47, y = Math.min(0, -.567 * (x + 26));
      p.bar([-26, 0], [70, -54.4], 4.2, C.line); const q = p.ren({ x, y, h: 62, lean: 38 + 6 * k, look: [1, -.3], seed: 4 }); p.bar([q.T[0] - 7, q.T[1] + 18], [bx - r + 2, by + 3], 6.2, C.body, { seed: 7 }); p.agent(bx, by, r, { look: [.7, -.5] });
    },
    // One score, split: the knife comes down and "divide" opens.
    split(p, u, t) { const C = p.C, k = there(u, .16, .7), y = 5 * k; p.bar([-5 - 9 * k, -112], [-28 - 9 * k, -72], 8, C.hot, { seed: 2 }); p.bar([5 + 9 * k, -114], [29 + 9 * k, -72], 8, C.hot, { seed: 3 }); p.glyph('刀', 0, -50 + y, 58, C.body); for (let i = 0; i < 6; i++) { const X = (i - 2.5) * 18, h = u ? 7 * Math.max(0, Math.sin((u * 5 - i * .35) * Math.PI)) * (u < .8) : 0; p.fill([[X - 7.5, -13 - h], [X + 7.5, -13.4 - h], [X + 7.2, -h], [X - 7.2, -h]], C.body); for (const s of [-1, 1]) p.dot(X + s * 2.9, -8 - h, 1.3, C.eye, p.B); } },
    // It gets to where the turtle was. The turtle has moved on.
    chase(p, u, t) {
      const C = p.C, k = io(seg(u, .05, .4)), m = io(seg(u, .3, .6)), z = 1 - io(seg(u, .82, 1)), rx = -46 + 24 * k * z, tx = 26 + 20 * m * z, ry = -15 - 26 * Math.sin(Math.PI * seg(u, .05, .4)), w = 30, y = -9;
      for (const s of [-1, 1]) { const a = -Math.PI / 2 + s * .27 - .25; p.bar([rx + Math.cos(a) * 10, ry + Math.sin(a) * 10], [rx + Math.cos(a) * 32, ry + Math.sin(a) * 32], 6.6, C.agent, { seed: s + 3 }); } p.agent(rx, ry, 14.5, { look: [1, 0] });
      [-20, -8, 10, 21].forEach((X, i) => { const a = Math.sin(u * 26 + i * 1.7) * .55 * (m > 0 && m < 1); p.bar([tx + X, y - 1], [tx + X + Math.sin(a) * 11, y - 1 + Math.cos(a) * 10], 6.4, C.leaf, { seed: i }); }); p.dot(tx + w + 6, y - 7, 8, C.leaf); p.dot(tx + w + 8.4, y - 9, 1.5, C.dark, p.B); A2(p, tx, y, w); p.ren({ x: tx - 2, y: y - w + 2, h: 50, sp: .7, lean: 26, look: [-.8, .3], seed: 3 });
    },
    // Ten years of books on one head, and no way to copy them to another.
    books(p, u, t) { const C = p.C, on = u > 0 && u < .96, r = p.ren({ x: 0, y: 0, h: 46, walk: on ? u * 3 : .0, look: [.6, -1], blink: u > .4 && u < .46 }); let X = r.T[0], Y = r.T[1] - 1; for (let i = 0; i < 9; i++) { const s = on ? Math.sin(t * 5 + i * .28) * (i / 8) ** 1.4 * 5 : (hash(i) - .5) * 2, w = 30 * (.84 + .3 * hash(i * 3.3)); p.turn(X + s, Y - 3.9 - i * 7.7, (hash(i + 2) - .5) * .06 + s * .012, () => { p.fill([[-w / 2, -3.6], [w / 2, -3.6], [w / 2, 3.6], [-w / 2, 3.6]], C[BOOKS[i % 7]]); }); } },
    // "Crowd" is one person standing on two. Look at it and the one on top comes down.
    crowd(p, u) {
      const C = p.C, h = 57, w = .118, L = { x: -31, y: 0, h, w, seed: 3, look: [0, -1] }, R = { x: 31, y: 0, h, w, seed: 5, look: [0, -1] }, a = p.ren({ ...L, dry: 1 }).T, b = p.ren({ ...R, dry: 1 }).T, k = there(u, .3, .74), d = k * k * 24;
      if (k > .02) { const q = 1 - (1 - k) ** 2; p.ren({ ...L, x: -31 - d, look: [k, 0] }); p.ren({ ...R, x: 31 - d, look: [k, 0] }); p.ren({ x: lerp((a[0] + b[0]) / 2, 68, k), y: lerp((a[1] + b[1]) / 2, 0, q) - 60 * k * (1 - k), h, w, col: C.hot, sp: lerp(1.1, 1, k), look: [-k, 0] }); }
      else { p.ren(L); p.ren(R); p.ren({ feet: [a, b], h, w, col: C.hot }); }
    },
    // What is this one worth? The tag swings.
    price(p, u, t) { const C = p.C, sw = u ? .42 * Math.sin(u * 22) * (1 - u) : 0, r = p.ren({ x: -20, y: 0, h: 92, look: [1, u ? .8 : .4], blink: u > .7 && u < .76 }), X = r.T[0] + 20, Y = r.T[1] + 40; p.path([[r.T[0] + 3, r.T[1] + 9], [r.T[0] + 14, r.T[1] + 25], [X, Y]], 1.8, C.body); p.turn(X, Y, .12 + sw, () => { p.fill([[-9, -8], [8, -22], [42, -22], [42, 22], [8, 22], [-9, 8]], C.hot); p.dot(0, 0, 3.2, C.eye); p.path([[17, -8], [20, -13], [27, -14], [31, -9], [29, -3], [24, 1], [24, 6]], 3.6, C.dark, p.B); p.dot(24, 12.5, 2.3, C.dark, p.B); }); },
    // The ground itself has eyes: the environment that learns along.
    ground(p, u) { const C = p.C, k = u ? there(u, .3, .7) : 0, h = 34 + 26 * k, P = []; for (let i = 0; i <= 24; i++) { const x = -44 + i * 3.4; P.push([x, 1.5 - h * Math.exp(-(((x + 4) / 20) ** 2))]); } p.fill([...P, [38, 6], [-44, 6]], C.line); for (const s of [-1, 1]) u > .84 && u < .9 ? p.bar([-4 + s * 6 - 3, 14 - h], [-4 + s * 6 + 3, 14 - h], 2, C.eye, { on: p.B }) : p.dot(-4 + s * 6 + 1.5, 14 - h, 2.6, C.eye, p.B); p.agent(50 + 3 * k, -14, 14, { look: [-.9, -.3 * k] }); },
    // Measured before anything else.
    ruler(p, u) { const C = p.C, k = u ? there(u, .3, .72) : 0, r = 20 + 9 * k; p.fill([[-34, -108], [-16, -108], [-16, 0], [-34, 0]], C.paper); for (let i = 1; i < 11; i++) p.bar([-15, -i * 10], [i % 5 ? -23.5 : -29.5, -i * 10], 3.6, C.dark, { on: p.B, seed: i }); p.bar([-14, -2 * r], [26, -2 * r], 2.6, C.hot); p.agent(12, -r, r, { look: [-.8, -.5] }); p.ren({ x: 58, y: 0, h: 56, dir: -1, look: [-1, .1], seed: 6 }); },
    // Eight runs of one experiment inside a single program: one frame, eight legs hopping at once.
    eight(p, u, t) {
      const C = p.C, k = Math.sin(Math.PI * u), X = 62, T = -112, B = -20; for (const s of [-1, 1]) p.bar([s * 40, B], [s * 44, 0], 4.5, C.line, { seed: s + 5 });
      for (const x of [-31, 0, 31]) p.bar([x, T + 4], [x, B - 4], 2.4, C.line, { seed: x }); p.bar([-X + 4, (T + B) / 2], [X - 4, (T + B) / 2], 2.4, C.line, { seed: 8 });
      for (let i = 0; i < 8; i++) { const x = (i % 4 - 1.5) * 31, y = B - 6 - (i < 4 ? 46 : 0), h = k * 9 * Math.abs(Math.sin(t * 7 + i * 1.3)), b = 3 + 4 * (1 - h / 9); p.bar([x - 5, y - h], [x + 6, y - h], 4, C.agent, { seed: i }); p.bar([x - 3, y - h], [x - 3 + b, y - 15 - h], 5, C.agent, { seed: i + 3 }); p.bar([x - 3 + b, y - 14 - h], [x - 1, y - 32 - h], 7, C.agent, { seed: i + 6 }); }
      p.bar([-X, T], [X, T], 5, C.hot, { seed: 1 }); p.bar([-X, B], [X, B], 5, C.hot, { seed: 2 }); p.bar([-X, T - 2], [-X, B + 2], 5, C.hot, { seed: 3 }); p.bar([X, T - 2], [X, B + 2], 5, C.hot, { seed: 4 });
    },
    // A page that is not there: the line breaks off, and the agent has walked up to look. It draws its own ground.
    gap: Object.assign((p, u, t, half) => {
      const C = p.C, k = u ? there(u, .3, .74) : 0; p.flat(-half, -34, 0); p.flat(88, half, 0); p.agent(lerp(-104, -52, k), -14, 14, { look: [.5 + .4 * k, .1 + .9 * k], blink: u > .5 && u < .54 });
      if (u) for (let i = 0; i < 4; i++) { const f = seg(u, .34 + i * .05, .72 + i * .05); if (f > 0 && f < 1) p.bar([-38 + i * 6, 2 + f * f * 70], [-33 + i * 6, 5 + f * f * 70], 3.4, C.line, { seed: i }); }
    }, { own: true }),
    // A paper that got in: the arrow through the target.
    hit(p, u) { const C = p.C, k = u ? out(seg(u, .12, .3)) : 1, y = lerp(-90, 0, k), q = u > .3 ? Math.sin((u - .3) * 40) * Math.exp(-(u - .3) * 14) * 3 : 0; p.glyph('中', q, -50, 92, C.body, .115, .8); p.bar([q, -108 + y], [q, -14 + y], 8, C.hot); p.fill([[q - 11, -17 + y], [q + 11, -17 + y], [q, y]], C.hot); for (const s of [-1, 1]) p.bar([q, -96 + y], [q + s * 11, -106 + y], 4, C.hot, { seed: s + 4 }); },
  };
  function A2(p, x, y, w) { const C = p.C, g = p.A; g.fillStyle = C.moss; g.beginPath(); g.arc(x, y, w, Math.PI, 0); g.closePath(); g.fill(); for (const k of [-.5, 0, .5]) p.bar([x + k * w * .7, y - w * .82 * (1 - k * k)], [x + k * w * 1.3, y - 2], 2.2, C.shell, { seed: k * 4 + 5 }); p.bar([x - w, y - 1], [x + w, y - 1], 3.6, C.shell); }

  root.Crayon.CAST = CAST;
})(window);
