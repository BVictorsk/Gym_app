// Escultor: modela a figura em 3D com volumes que se fundem (como argila) e a fotografa em baixa
// resolução com poucos tons por cor. É a técnica de sprites pré-renderizados, com contorno e limpeza de pixel.
// Eixos: x para a direita, y para cima, z para quem olha. Uma pessoa tem cerca de 100 de altura.
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => V.mul(a, 1 / (V.len(a) || 1)),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
// Eixos de uma peça: 'up' é o eixo y dela, 'front' o z aproximado
const frame = (up, front = [0, 0, 1]) => { const y = V.norm(up); let x = V.cross(y, front); if (V.len(x) < .01) x = V.cross(y, [1, 0, 0]); x = V.norm(x); return [x, y, V.cross(x, y)]; };
const WORLD = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// Peças: e elipsoide, c cone arredondado, b caixa. k = quanto se funde com a vizinha, cut = escava
const ball = (c, r, m, o = {}) => ({ t: 'e', c, r: typeof r === 'number' ? [r, r, r] : r, ax: WORLD, m, k: 1.2, ...o });
const bone = (a, b, ra, rb, m, o = {}) => ({ t: 'c', a, b, ra, rb, m, k: 1.2, ...o });
const tri = (a, b, c, m, o = {}) => ({ t: 't', p: [a, b, c], th: .5, m, k: .4, ...o });
const box = (c, r, m, o = {}) => ({ t: 'b', c, r, ax: WORLD, rd: .3, m, k: .4, ...o });

function sculpt(W, H, scale, foot, groups, yaw = 0, pitch = 0, mid = W / 2, base = null) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const rot = p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [x, p[1] * cp - z * sp, p[1] * sp + z * cp]; };
  const G = groups.map(g => ({ paint: g.paint, prims: g.prims.map(q => {
    const n = { ...q };
    if (q.t === 'c') { n.a = rot(q.a); n.b = rot(q.b); const R = Math.max(q.ra, q.rb) + q.k; n.bb = [Math.min(n.a[0], n.b[0]) - R, Math.max(n.a[0], n.b[0]) + R, Math.min(n.a[1], n.b[1]) - R, Math.max(n.a[1], n.b[1]) + R, Math.max(n.a[2], n.b[2]) + R, Math.min(n.a[2], n.b[2]) - R]; n.ba = V.sub(n.b, n.a); n.l2 = V.dot(n.ba, n.ba) || 1e-6; }
    else if (q.t === 't') { n.p = q.p.map(rot); const f = (i, m) => m(...n.p.map(v => v[i])), R = q.th + q.k; n.bb = [f(0, Math.min) - R, f(0, Math.max) + R, f(1, Math.min) - R, f(1, Math.max) + R, f(2, Math.max) + R, f(2, Math.min) - R]; const [a, b, c] = n.p; n.e = [V.sub(b, a), V.sub(c, b), V.sub(a, c)]; n.nn = V.norm(V.cross(n.e[0], V.sub(c, a))); n.sd = n.e.map(e => V.cross(e, n.nn)); n.ll = n.e.map(e => V.dot(e, e) || 1e-6); }
    else { n.c = rot(q.c); n.ax = q.ax.map(rot); const e = [0, 1, 2].map(i => (q.t === 'e' ? Math.hypot(...n.ax.map((a, j) => a[i] * q.r[j])) : n.ax.reduce((s, a, j) => s + Math.abs(a[i]) * q.r[j], 0)) + q.k); n.bb = [n.c[0] - e[0], n.c[0] + e[0], n.c[1] - e[1], n.c[1] + e[1], n.c[2] + e[2], n.c[2] - e[2]]; }
    n.org = q; return n;
  }) }));
  const dist = (q, x, y, z) => {
    if (q.t === 'c') { const px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], t = Math.max(0, Math.min(1, (px * q.ba[0] + py * q.ba[1] + pz * q.ba[2]) / q.l2)); return Math.hypot(px - q.ba[0] * t, py - q.ba[1] * t, pz - q.ba[2] * t) - (q.ra + (q.rb - q.ra) * t); }
    if (q.t === 't') { let ins = true, m = 1e9, pl = 0; for (let i = 0; i < 3; i++) { const v = [x - q.p[i][0], y - q.p[i][1], z - q.p[i][2]]; if (!i) pl = V.dot(v, q.nn); if (V.dot(v, q.sd[i]) > 0) ins = false; const t = Math.max(0, Math.min(1, V.dot(v, q.e[i]) / q.ll[i])); m = Math.min(m, Math.hypot(v[0] - q.e[i][0] * t, v[1] - q.e[i][1] * t, v[2] - q.e[i][2] * t)); } return (ins ? Math.abs(pl) : m) - q.th; }
    const px = x - q.c[0], py = y - q.c[1], pz = z - q.c[2], A = q.ax, u = px * A[0][0] + py * A[0][1] + pz * A[0][2], v = px * A[1][0] + py * A[1][1] + pz * A[1][2], w = px * A[2][0] + py * A[2][1] + pz * A[2][2], r = q.r;
    if (q.t === 'b') { const a = Math.abs(u) - r[0] + q.rd, b = Math.abs(v) - r[1] + q.rd, c = Math.abs(w) - r[2] + q.rd; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - q.rd; }
    const a = u / r[0], b = v / r[1], c = w / r[2], k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.hypot(a / r[0], b / r[1], c / r[2]);
    return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
  };
  const T = 8, tw = Math.ceil(W / T), id = new Array(W * H).fill(null), dep = new Float32Array(W * H).fill(-1e3), lit = new Float32Array(W * H), tone = new Int8Array(W * H), cuts = new Set();
  let hitG = 0, hitQ = null;
  const field = (L, x, y, z, want) => {
    let best = 1e3;
    for (let g = 0; g < L.length; g++) {
      let d = 1e3, near = 1e3, who = null;
      for (const q of L[g].prims) {
        const e = dist(q, x, y, z);
        if (q.cut) { const h = Math.max(q.k - Math.abs(d + e), 0) / q.k, n = Math.max(d, -e) + h * h * q.k * .25; d = n; continue; }
        if (e < near) { near = e; who = q; }
        const h = Math.max(q.k - Math.abs(d - e), 0) / q.k; d = Math.min(d, e) - h * h * q.k * .25;
      }
      if (d < best) { best = d; if (want) { hitG = L[g]; hitQ = who; } }
    }
    return best;
  };
  const LX = -.5, LY = .62, LZ = .6;
  for (let ty = 0; ty * T < H; ty++) for (let tx = 0; tx < tw; tx++) {
    const x0 = (tx * T - mid) / scale, x1 = x0 + T / scale, y1 = (H - foot - ty * T) / scale, y0 = y1 - T / scale;
    const L = G.map(g => ({ paint: g.paint, prims: g.prims.filter(q => q.bb[0] < x1 + 2 && q.bb[1] > x0 - 2 && q.bb[2] < y1 + 2 && q.bb[3] > y0 - 2) })).filter(g => g.prims.some(q => !q.cut));
    if (!L.length) continue;
    const top = Math.max(...L.flatMap(g => g.prims.map(q => q.bb[4]))), low = Math.min(...L.flatMap(g => g.prims.map(q => q.bb[5])));
    for (let j = ty * T; j < Math.min(H, ty * T + T); j++) for (let i = tx * T; i < Math.min(W, tx * T + T); i++) {
      const x = (i + .5 - mid) / scale, y = (H - foot - j - .5) / scale; let z = top + .5, d = 1, n = 0;
      while (n++ < 56 && z > low - 1) { d = field(L, x, y, z); if (d < .06) break; z -= Math.max(.05, d * .82); }
      if (d >= .12) continue;
      field(L, x, y, z, 1); const g = hitG, q = hitQ, e = .22;
      let a = field(L, x + e, y - e, z - e), b = field(L, x - e, y - e, z + e), c = field(L, x - e, y + e, z - e), f = field(L, x + e, y + e, z + e);
      const N = V.norm([a - b - c + f, -a - b + c + f, -a + b - c + f]);
      let ao = 0; for (const s of [1.2, 2.8, 5]) ao += Math.max(0, s - field(L, x + N[0] * s, y + N[1] * s, z + N[2] * s)) / s;
      const k = j * W + i; let m = q.m;
      if (g.paint) { const ux = x * cy - (z * cp - y * sp) * sy, uz = x * sy + (z * cp - y * sp) * cy; m = g.paint([ux, y * cp + z * sp, uz], m, q.org) || m; }
      id[k] = m; dep[k] = z;
      const dif = N[0] * LX + N[1] * LY + N[2] * LZ, rim = Math.max(0, N[0] * .85 + N[1] * .1 - N[2] * .55);
      lit[k] = m.glow ? 2 : dif * .64 + .32 - ao * .3 + (rim > .45 ? .16 : 0) + (m.shine ? Math.max(0, dif - .78) * 1.6 : 0);
    }
  }
  // Junta com o corpo (malha) e escurece os vãos: dobras, axila, debaixo do queixo
  if (base) for (let k = 0; k < W * H; k++) if (base.id[k] && base.dep[k] > dep[k]) { id[k] = base.id[k]; dep[k] = base.dep[k]; lit[k] = base.lit[k]; }
  if (base) {
    const occ = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (!id[k] || id[k].glow) continue; let o = 0;
      for (const r of [2, 4, 7]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
        const X = Math.round(x + dx * r), Y = Math.round(y + dy * r); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const d = (dep[Y * W + X] - dep[k]) * scale / r; if (d > .7 && id[Y * W + X]) o += Math.min(1, (d - .7) * .8) * (dy < 0 ? 1.25 : .8);
      }
      occ[k] = o / 24;
    }
    for (let k = 0; k < W * H; k++) lit[k] -= Math.min(.42, occ[k] * .95);
  }
  // Reduz a poucos tons e limpa pixels soltos
  const step = STEPS;
  for (let k = 0; k < W * H; k++) if (id[k]) { let t = 0; while (t < TONES - 1 && lit[k] > step[t]) t++; tone[k] = t; }
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const k = y * W + x; if (!id[k]) continue;
    const nb = [k - 1, k + 1, k - W, k + W].filter(n => id[n] === id[k]); if (nb.length < 3) continue;
    if (!nb.some(n => tone[n] === tone[k])) tone[k] = nb.map(n => tone[n]).sort((a, b) => a - b)[nb.length >> 1];
  }
  for (const [x, y, z, m, t] of base?.dabs || []) { const k = y * W + x; if (id[k] && dep[k] < z) { id[k] = m; tone[k] = t; } }
  return { W, H, id, dep, tone };
}
// Pinta o que foi esculpido. swap troca materiais (mapa muscular) sem esculpir de novo
function develop(canvas, s, swap = m => m, ox = 0) {
  const { W, H, id, dep, tone } = s, g = canvas.getContext('2d'), im = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, nb = [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y ? k - W : -1, y < H - 1 ? k + W : -1].filter(n => n >= 0); let c;
    if (!id[k]) { const n = nb.find(n => id[n]); if (n === undefined) continue; c = mixRGB(swap(id[n]).ramp[0], [20, 6, 14], .55); }
    else { let t = tone[k]; if (nb.some(n => id[n] && dep[n] - dep[k] > 2.6)) t = Math.max(0, Math.min(t - 2, 1)); c = swap(id[k]).ramp[t]; }
    im.data.set([c[0], c[1], c[2], 255], k * 4);
  }
  g.putImageData(im, ox, 0);
}
const TONES = 8, STEPS = [.05, .18, .32, .47, .62, .78, .93];
const grow8 = R => Array.from({ length: TONES }, (_, i) => { const t = i / (TONES - 1) * (R.length - 1), k = Math.min(R.length - 2, Math.floor(t)); return mixRGB(R[k], R[k + 1], t - k); });
const mixRGB = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Material: 6 tons, sombra puxada para o vinho e luz para o dourado
const MATS = {};
const mat = (c, o = {}) => MATS[c + JSON.stringify(o)] ||= { ...o, c, ramp: grow8(o.ramp ? o.ramp.map(rgb) : [mixRGB(rgb(c), [38, 8, 34], .76), mixRGB(rgb(c), [52, 14, 46], .5), mixRGB(rgb(c), [80, 26, 50], .22), rgb(c), mixRGB(rgb(c), [255, 226, 170], .32), mixRGB(rgb(c), [255, 246, 220], .62)]) };
const metal = c => mat(c, { shine: 1 });

// ---------- Corpo humano ----------
// Cotovelo ou joelho a partir das duas pontas. pole = para onde a junta aponta
function joint(a, b, la, lb, pole) {
  const d = V.sub(b, a), L = Math.min(V.len(d), (la + lb) * .999), n = V.norm(d), x = (la * la - lb * lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - x * x));
  const p = V.norm(V.sub(pole, V.mul(n, V.dot(pole, n)))); return V.add(V.add(a, V.mul(n, x)), V.mul(p, h));
}
// pose: posições dos pulsos, pés e inclinações. mt(músculo) dá o material, big(músculo) vai de 0 a 1
function human(pose, mt, big, o = {}) {
  const P = [], q = (m, a = .84, b = 1.16) => a + (b - a) * big(m), w = o.wide || 1, sk = mt('');
  const lean = pose.lean || 0, tw = pose.twist || 0, hipX = pose.hip || 0;
  // Coluna: o quadril desloca para um lado e os ombros compensam
  const sp = (x, y, z) => { const t = Math.max(0, (y - 52) / 32), c = Math.cos(tw * t), s = Math.sin(tw * t); return [hipX * (1 - t) + lean * t * t * .3 + x * c * w + z * s, y + (pose.tilt || 0) * x * t * .1 - (pose.hipTilt || 0) * x * (1 - Math.min(1, t)) * .1, -x * s * w + z * c + (pose.crouch || 0) * t]; };
  const tor = (x, y, z, r, m, k, up, a = .84, b = 1.16) => { const g = q(m, a, b), ax = up ? frame([up[0] * Math.sign(x || 1), up[1], up[2]]) : frame([0, 1, 0]); return ball(sp(x, y, z * (.85 + .15 * g)), [r[0] * g, r[1] * (.7 + .3 * g), r[2] * g], mt(m), { k, ax: ax.map(v => { const c = Math.cos(tw), s = Math.sin(tw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }) }); };
  P.push(ball(sp(0, 72, -.6), [9.8 * w, 12.5, 7], sk, { k: 4 }), ball(sp(0, 80.4, -.6), [11.4 * w, 4.6, 4.8], sk, { k: 3.4 }), ball(sp(0, 60, -.2), [7.2 * w, 10, 5.3], sk, { k: 4 }), ball(sp(0, 52.5, -.4), [8.4 * w, 6.4, 5.8], sk, { k: 4 }));
  for (const s of [-1, 1]) {
    P.push(tor(s * 8.4, 70.5, -2.2, [3.7, 10, 4.6], 'dorsal', 2.6, [.24, 1, 0], .72, 1.2), tor(s * 5.4, 79, -4.8, [5, 6, 3], 'dorsal', 2.4));
    P.push(tor(s * 2.4, 60, -4.6, [2, 9.5, 2], 'lombar', 1.4), tor(s * 3.6, 78, -5.6, [3.6, 7.6, 2.2], 'trapezio', 1.6, [.3, 1, 0]));
    P.push(tor(s * 6.2, 58.4, 1.8, [2.3, 5.8, 3.2], 'obliquos', 1.4, [.12, 1, 0]));
    for (let i = 0; i < 3; i++) P.push(tor(s * (8.7 - i * .35), 69.4 - i * 2.9, 3.4 - i * .1, [1.5, 1.3, 2.2], 'obliquos', 1.3, [-.5, 1, 0], .7, 1.1));
    [[67.4, 6.1, 1.75], [63.7, 5.7, 1.75], [60, 5.3, 1.7]].forEach(([y, z, h]) => P.push(tor(s * 2.15, y, z, [2.05, h + .1, 1.15], 'abdomen', .85, null, .8, 1.12)));
    P.push(tor(s * 1.8, 54.6, 4.9, [2, 3.8, 1.2], 'abdomen', .8, null, .82, 1.1));
    P.push(tor(s * 4.5, 76.3, 4.4, [5.5, 4.6, 3.3], 'peito', 1, [-.3, 1, .16], .76, 1.2), tor(s * 5.6, 79.6, 3.4, [5, 2.8, 2.6], 'peito', 1.8, [-.7, 1, 0], .8, 1.12));
    P.push(bone(sp(s * 2.6, 88, -2), sp(s * 10.4, 82.4, -1.6), 2.9 * q('trapezio', .75, 1.3), 1.8, mt('trapezio'), { k: 2.6 }), bone(sp(s * 1.2, 82.2, 3.6), sp(s * 9.6, 83.4, 1.6), .8, .8, sk, { k: 2 }));
    P.push(tor(s * 4.4, 50.8, -3.8, [4.9, 5.3, 4.2], 'gluteo', 1.6, [.1, 1, 0]));
  }
  // Pescoço e cabeça
  const hd = pose.head || [0, 0], hy = o.headY || 0, hs = o.head || 1, H = (x, y, z) => { const c = Math.cos(hd[0]), s = Math.sin(hd[0]), X = x * hs, Y = (y - 91) * hs, Z = z * hs, z2 = Z + Y * -hd[1]; return V.add(sp(0, 91 + hy, .8), [X * c + z2 * s, Y + Z * hd[1], -X * s + z2 * c]); };
  P.push(bone(sp(0, 83, -1.4), H(0, 92, -.8), 4.2 * q('trapezio', .86, 1.16), 3.5, sk, { k: 2.2 }));
  for (const s of [-1, 1]) P.push(bone(sp(s * 1.2, 83.6, 3), H(s * 3.2, 92.6, -.6), .9, 1, sk, { k: 1 }));
  const head = [], hax = [[Math.cos(hd[0]), 0, -Math.sin(hd[0])], [0, 1, 0], [Math.sin(hd[0]), 0, Math.cos(hd[0])]], hb = (x, y, z, r, k = 1.4, e = {}) => head.push(ball(H(x, y, z), r.map(v => v * hs), e.m || sk, { k, ax: hax, ...e }));
  if (!o.noHead) {
    hb(0, 97.2, -.4, [4.5, 5, 5.5]); hb(0, 92.8, 1.4, [3.6, 3.8, 3.8], 2.2); hb(0, 90.4, 3.3, [1.9, 1.4, 1.5], 1.6);
    for (const s of [-1, 1]) { hb(s * 2.5, 94.4, 3.2, [1.4, 1, 1.4], 1); hb(s * 1.9, 97, 4.3, [1.9, .7, .9], .8); hb(s * 1.85, 95.7, 5.2, [1.25, .85, 1], .5, { cut: 1 }); hb(s * 4.5, 95.2, -.6, [.8, 1.6, 1.1], .4); }
    head.push(bone(H(0, 96.6, 4.8), H(0, 93.8, 6.1), .55 * hs, .85 * hs, sk, { k: .7 })); hb(0, 91.9, 4.7, [1.5, .7, .8], .5);
  }
  let mark = P.length; const tag = n => { for (; mark < P.length; mark++) P[mark].part = n; }; mark = 0; tag('tor');
  // Braços
  const arms = {}, legs = {};
  for (const s of [-1, 1]) {
    const S = sp(s * 12.6, 79.6, -.6), Wr = s < 0 ? pose.lh : pose.rh, E = joint(S, Wr, 15.5, 14.2, (s < 0 ? pose.lp : pose.rp) || [s * .8, -.4, -1]);
    arms[s] = { S, E, W: Wr }; const up = V.sub(E, S), un = V.norm(up), fo = V.sub(Wr, E), fn = V.norm(fo);
    // Frente do braço: lado para onde o antebraço dobra
    let fr = V.sub(fn, V.mul(un, V.dot(fn, un))); fr = V.len(fr) < .25 ? V.norm([-s * .35, 0, 1]) : V.norm(fr); const sd = V.norm(V.cross(un, fr)), A = (t, f, x) => V.add(V.add(V.lerp(S, E, t), V.mul(fr, f)), V.mul(sd, x));
    const ax = [V.cross(V.mul(un, -1), fr), V.mul(un, -1), fr], M = (t, f, x, r, m, k = .9, a = .8, b = 1.42) => { const g = q(m, a, b); P.push(ball(A(t, f * g, x), [r[0] * g, r[1], r[2] * g], mt(m), { k, ax })); };
    P.push(bone(S, E, 3, 2.4, sk, { k: 1.6 }));
    M(.55, 1.5, 0, [2.5, 6, 2.5], 'biceps'); M(.42, -1.5, 1, [2.2, 6.2, 2.4], 'triceps'); M(.46, -1.5, -1, [2.2, 6.4, 2.4], 'triceps');
    const g = q('ombro', .84, 1.28), D = (x, y, z, r, u) => P.push(ball(V.add(S, [s * x, y, z]), r.map(v => v * g), mt('ombro'), { k: 1, ax: frame([u[0] * s, u[1], u[2]]) }));
    P.push(ball(V.add(S, [0, .4, 0]), [3.8, 3.8, 3.8], sk, { k: 2.4 })); D(1.4, -1.6, .2, [2.9, 5.8, 3.4], [.42, 1, 0]); D(-.7, -1.4, 2.2, [2.8, 5.2, 2.3], [-.3, 1, .1]); D(-.4, -1.4, -2.2, [2.8, 5, 2.3], [-.24, 1, -.1]);
    const f2 = V.norm(V.cross(fn, sd)), F = (t, f, x) => V.add(V.add(V.lerp(E, Wr, t), V.mul(f2, f)), V.mul(sd, x)), fx = [sd, V.mul(fn, -1), V.cross(sd, V.mul(fn, -1))], ga = q('antebraco', .86, 1.36);
    P.push(bone(E, Wr, 2.5, 1.55, sk, { k: 1.4 }), ball(F(.3, .5, .9), [2 * ga, 5.6, 2.1 * ga], mt('antebraco'), { k: 1, ax: fx }), ball(F(.32, -.5, -.9), [2 * ga, 5.8, 2.1 * ga], mt('antebraco'), { k: 1, ax: fx }));
    // Mão fechada
    const hc = V.add(Wr, V.mul(fn, 2.6)), hm = o.hands || sk;
    P.push(ball(hc, [2, 2.8, 2.4], hm, { k: .9, ax: fx })); for (let i = 0; i < 4; i++) P.push(ball(V.add(V.add(hc, V.mul(fn, 1.5 - i * 1)), V.add(V.mul(f2, 1.3), V.mul(sd, 0))), [1.5, .68, 1.2], hm, { k: .25, ax: fx }));
    arms[s].H = hc; arms[s].fx = fx;
  }
  tag('arm');
  // Pernas
  for (const s of [-1, 1]) {
    const Hp = sp(s * 4.9, 49.5, 0), An = s < 0 ? pose.lf : pose.rf, K = joint(Hp, An, 23, 22, (s < 0 ? pose.lk : pose.rk) || [s * .3, 0, 1]);
    legs[s] = { H: Hp, K, A: An }; const un = V.norm(V.sub(K, Hp)), fr0 = V.norm([s * .28, 0, 1]), fr = V.norm(V.sub(fr0, V.mul(un, V.dot(fr0, un)))), sd = V.mul(V.norm(V.cross(fr, un)), s * Math.sign(V.cross(fr, un)[0] || 1)), ax = [sd, V.mul(un, -1), fr];
    const M = (t, f, x, r, m, k = 1.2, a = .86, b = 1.36) => { const g = q(m, a, b); P.push(ball(V.add(V.add(V.lerp(Hp, K, t), V.mul(fr, f * g)), V.mul(sd, x * g)), [r[0] * g, r[1], r[2] * g], mt(m), { k, ax })); };
    P.push(bone(V.lerp(Hp, K, .04), K, 5, 2.9, sk, { k: 2 }));
    M(.42, 2.4, .5, [2.7, 9.4, 2.6], 'quadriceps'); M(.5, .9, 2.7, [2.5, 9.4, 3.2], 'quadriceps'); M(.79, 1.6, -2, [2.1, 3.9, 2.2], 'quadriceps', .9); M(.26, .2, -2.6, [2.6, 7.4, 3.6], 'adutores', 2);
    M(.52, -2.5, 1.5, [2.3, 9, 2.6], 'posterior', 1); M(.52, -2.5, -1.5, [2.3, 9, 2.6], 'posterior', 1);
    P.push(ball(V.add(K, V.mul(fr, 2)), [1.7, 2, 1.5], sk, { k: .9, ax }));
    const cn = V.norm(V.sub(An, K)), cf = V.norm(V.sub(fr0, V.mul(cn, V.dot(fr0, cn)))), cs = V.mul(V.norm(V.cross(cf, cn)), s * Math.sign(V.cross(cf, cn)[0] || 1)), cx = [cs, V.mul(cn, -1), cf], C = (t, f, x, r, m, k = 1.1) => { const g = q(m, .86, 1.36); P.push(ball(V.add(V.add(V.lerp(K, An, t), V.mul(cf, f)), V.mul(cs, x)), [r[0] * g, r[1], r[2] * g], mt(m), { k, ax: cx })); };
    P.push(bone(K, An, 2.7, 1.6, sk, { k: 1.4 })); C(.27, -1.4, 1.2, [2, 6.2, 2.5], 'panturrilha'); C(.31, -1.4, -1.2, [2.1, 6.8, 2.6], 'panturrilha'); C(.36, .9, .9, [1.4, 7.4, 1.6], 'panturrilha', 1.4);
    const to = V.norm([s * (pose.toe ?? .35), 0, 1]); P.push(ball(V.add(An, [0, -2.6, -.9]), [1.9, 1.9, 2.4], sk, { k: 1.4 }), bone(V.add(An, [0, -2.4, 0]), V.add(V.add(An, [0, -3.7, 0]), V.mul(to, 6)), 1.9, 1.2, sk, { k: 1.4 }));
    legs[s].fr = fr; legs[s].toe = to; legs[s].ax = ax;
  }
  tag('leg');
  return { body: { prims: P }, head: { prims: head }, H, sp, arms, legs, hax, q };
}
const REST = { lh: [-22, 55, 4], rh: [22, 55, 4], lp: [-1, 0, -.5], rp: [1, 0, -.5], lf: [-8, 5, 0], rf: [8, 5, 0] };
