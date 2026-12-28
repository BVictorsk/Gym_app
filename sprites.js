// Figuras do jogo: herói (corpo + peças de figuras.js), monstros, mapa muscular, ícones e cenários.
// Os monstros são pixel art no traço do herói: veja sprites/tools/monstros.py (gera monstros.js). baked.js tem só o mapa muscular (tools/bake.js).
// O herói é pixel art em camadas: veja sprites/tools/sets.py (desenho) e exportar.py (gera figuras.js).
const OUT = '#1c0a12';
const SKIN = mat('#d08557', { ramp: ['#3d1626', '#6f2f33', '#a4553f', '#d08557', '#ecb07c', '#ffdcae'] });
const DARK = mat('#241420'), GOLD = metal('#dca540'), WOOD = mat('#80502e'), STEEL = '#a9b6c6', BONE = mat('#e2d6ba'), WHITE = mat('#f2e8da');

// Poses: hips/chest/head em radianos, pulsos (lh, rh), cotovelos (lp, rp), tornozelos (lf, rf), sentido em que a mão segura (lg, rg)
const POSE = {
  base: { hips: { x: 1.2, roll: .035, yaw: -.05 }, chest: { yaw: .1, roll: -.04, pitch: -.02 }, head: { yaw: -.16, roll: -.02 }, lh: [-19, 53.5, 4], rh: [20, 63, 15], lp: [-1, 0, -.6], rp: [.7, -.7, -.7], lf: [-9, 4.3, 5], rf: [10, 4.3, -3], lt: .3, rt: .5, rg: [.15, 1, .1] },
  dual: { hips: { x: .5, y: -1.4, yaw: -.05 }, chest: { yaw: .06, pitch: .07 }, head: { yaw: -.12, pitch: .02 }, lh: [-23, 61, 14], rh: [23, 62, 14], lp: [-1, -.4, -.7], rp: [.9, -.4, -.7], lf: [-12, 4.3, 5], rf: [13, 4.3, -4], lt: .4, rt: .6, lg: [-.2, 1, .2], rg: [.2, 1, .2] },
  fist: { hips: { x: .5, y: -1.2, yaw: -.08 }, chest: { yaw: .1, pitch: .06 }, head: { yaw: -.12, pitch: .03 }, lh: [-9, 76, 21], rh: [12, 80, 19], lp: [-1, -.9, -.3], rp: [1, -.9, -.2], lf: [-11, 4.3, 6], rf: [12, 4.3, -5], lt: .3, rt: .6, lg: [.3, 1, 0], rg: [-.2, 1, 0] },
};
const isB = (b, ...l) => l.some(x => b.startsWith(x));
// Quanto do antebraço ou da canela já passou, de 0 na junta a 1 na ponta
const along = (B, a, b) => (x, y, z) => { const s = x > 0 ? 'L' : 'R', p = B.J[a + s], d = V.sub(B.J[b + s], p); return V.dot(V.sub([x, y, z], p), d) / V.dot(d, d); };
const WEAR = {
  pants: (B, m, o = {}) => layer(B, (i, x, y, z, b) => isB(b, 'hip', 'thig', 'bell') ? Math.min(59 - y, 9) : isB(b, 'shin', 'foot') ? y - (o.to ?? 6) : -9, o.baggy ? (i, x, y) => 1 + 2.2 * lim((52 - y) / 14) * lim((y - 6) / 9) : .45, o.baggy ? 9 : 3, m, (x, y, z) => o.baggy ? .32 * Math.sin(Math.atan2(z - 1, Math.abs(x) - 8.5) * 5 + y * .12) * lim((54 - y) / 8) : .16 * Math.sin(y * 1.5 + x * .8) * (hump(y, 31, 3) + hump(y, 53, 3) + hump(y, 9, 4))),
  boots: (B, m, top = 21) => layer(B, (i, x, y, z, b) => isB(b, 'shin', 'foot') ? top - y : -9, (i, x, y) => .75 + .3 * lim((3 - y) / 2), y => y < 7 ? 9 : 2, m, (x, y) => .22 * Math.sin(y * 1.3) * hump(y, 6.5, 3) - .3 * hump(y, 1.9, .5)),
  cuff: (B, m, top = 21) => layer(B, (i, x, y, z, b) => isB(b, 'shin') ? Math.min(top + 1.4 - y, y - top + 1.6) : -9, 1.5, 3, m),
  belt: (B, m) => layer(B, (i, x, y, z, b) => isB(b, 'hip', 'bell', 'thig') && Math.abs(x) < 13 ? Math.min(60.2 - y, y - 57) : -9, 1.35, 3, m),
  brace: (B, m) => { const t = along(B, 'E', 'W'); return layer(B, (i, x, y, z, b) => isB(b, 'farm', 'wris', 'hand') ? Math.min(t(x, y, z) - .42, .97 - t(x, y, z)) * 14 : -9, .6, 3, m); },
  rims: (B, m) => { const t = along(B, 'E', 'W'); return layer(B, (i, x, y, z, b) => isB(b, 'farm', 'wris', 'hand') ? Math.max(.045 - Math.abs(t(x, y, z) - .46), .045 - Math.abs(t(x, y, z) - .93)) * 14 : -9, .9, 3, m); },
  // Blusa: open deixa o peito à mostra, sleeve cobre o braço até a fração dada
  top: (B, m, o = {}) => { const t = along(B, 'S', 'E'); return layer(B, (i, x, y, z, b) => { const nz = B.rn[i * 3 + 2], ax = Math.abs(x); if (isB(b, 'uarm')) return ((o.sleeve ?? .08) - t(x, y, z)) * 14; if (!isB(b, 'chest', 'clav', 'bell', 'hip')) return -9; const neck = 87.2 - y - (nz > 0 ? lim(5 - ax, 0, 5) * (o.v ?? .5) : 0); return Math.min(neck, y - (o.from ?? 57), o.open && nz > 0 ? ax - o.open - Math.max(0, 80 - y) * .02 : 9); }, o.off ?? .5, o.smooth ?? 2, m, o.bump || ((x, y) => .12 * Math.sin(y * 1.1 + Math.abs(x) * .9) * hump(y, 62, 5))); },
  plate: (B, m) => WEAR.top(B, m, { off: 1.1, smooth: 3, from: 66, v: .1, sleeve: -.05, bump: (x, y, z, nz) => (nz > 0 ? .35 * hump(x, 0, .5) : 0) - .5 * hump(y, 67.4, .4) }),
  faulds: (B, m) => WEAR.top(B, m, { off: .9, smooth: 5, from: 56, sleeve: -.6, bump: (x, y) => -.55 * (hump(y, 64.4, .45) + hump(y, 61.2, .45) + hump(y, 67.4, .45)) }),
  hair: (B, m, o = {}) => layer(B, (i, x, y, z, b) => b === 'head' ? y - (z > 7.4 ? 100.3 - Math.abs(x) * .1 : z > 2 ? 96.2 + (z - 2) * .76 : o.short ? 94.5 : 93 + lim(z, 0, 2) * 1.6) : -9, (i, x, y, z) => o.short ? .45 : .75 + .55 * lim((y - 98) / 5) * lim(1.3 - Math.abs(x) / 4) + .3 * Math.sin(x * 2.1 + z * 1.3), 1, m, (x, y, z) => .3 * Math.sin(x * 2.6 + z * 1.7 + y * .5)),
  beard: (B, m) => layer(B, (i, x, y, z, b) => isB(b, 'head', 'neck') && z > 2.2 ? Math.min(93.9 + lim(5.5 - z, 0, 3) * .9 - y, y - 89.6, Math.abs(x) + Math.abs(y - 92.4) * 1.6 - 1.7) : -9, .6, 1, m, (x, y) => .25 * Math.sin(x * 3 + y)),
  band: (B, m) => layer(B, (i, x, y, z, b) => b === 'head' ? Math.min(100.6 - y, y - 98.9) : -9, .75, 2, m),
  mask: (B, m) => layer(B, (i, x, y, z, b) => isB(b, 'head', 'neck') ? Math.min(95.3 - y, y - 86) : -9, .5, 3, m, (x, y) => .2 * Math.sin(y * 2)),
};

// Partes de roupa reaproveitadas. h = corpo devolvido por human()
const skirt = (h, m, len, n = 13, flare = 1.6) => ({ prims: Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, s = Math.sin(a), c = Math.cos(a), long = len > 30, L = long ? len : len * (.86 + .22 * ((i * 7) % 5) / 4); return bone(h.sp(s * 8.4, 51.4, c * 6 - .2), h.sp(s * (8.4 + flare * 1.3), 51.4 - L, c * (6.4 + flare) + .4), long ? 1.9 : 1.6, long ? 2.3 : 1.3, m, { k: long ? 2.6 : 1.1 }); }) });
const cape = (h, m, end = 11, wind = -7) => ({ prims: Array.from({ length: 8 }, (_, i) => { const x = (i - 3.5) * 3.1; return [bone(h.sp(x * .95, 83.4 - Math.abs(x) * .12, -5.2), [x * 1.35 + wind * .35, 50, -10 - (i % 2)], 1.7, 2.1, m, { k: 1.5 }), bone([x * 1.35 + wind * .35, 50, -10 - (i % 2)], [x * 1.8 + wind, end + (i % 3), -14 - (i % 2) * 2], 2.1, 2.7, m, { k: 1.5 })]; }).flat().concat(ball(h.sp(-9.5, 83, 1), 2, m, { k: 2 }), ball(h.sp(9.5, 83, 1), 2, m, { k: 2 })) });
const pauldron = (h, m, r = 1) => ({ prims: [-1, 1].flatMap(s => { const S = V.add(h.arms[s].S, [s * .8, .6, 0]), f = frame([.45 * s, 1, 0]); return [ball(V.add(S, [s * 1.4, 1.6, 0]), [5.2 * r, 3.8 * r, 5.4 * r], m, { k: .3, ax: f }), ball(V.add(S, [s * 2.8, -1.8, 0]), [4.2 * r, 2.8 * r, 4.8 * r], m, { k: .3, ax: f })]; }) });
function weapon(kind, H, d, blade, side = [1, 0, 0]) {
  const at = (t, x = 0, z = 0) => V.add(V.add(H, V.mul(d, t)), V.add(V.mul(ax[0], x), V.mul(ax[2], z))), ax = frame(d, V.cross(side, d)), B = metal(blade), P = [];
  const flat = (a, b, w, tip) => { P.push(box(at((a + b) / 2), [w, (b - a) / 2, .55], B, { ax }), tri(at(b, -w + .3), at(b, w - .3), at(tip), B, { th: .5 }), box(at((a + b) / 2 - 1), [.35, (b - a) / 2 - 1.5, .75], mat('#6c7788'), { ax })); };
  if (kind === 'sword' || kind === 'great') { const g = kind === 'great' ? 1.5 : 1; P.push(bone(at(-5), at(3), .9, .9, WOOD), ball(at(-6), 1.4, GOLD), bone(at(3.6, -4.4 * g), at(3.6, 4.4 * g), 1, 1, GOLD)); flat(4, 28 * g, 1.8 * g, 33 * g); }
  if (kind === 'katana') { P.push(bone(at(-7), at(3), .95, .95, mat('#3a3f58')), ball(at(3.4), [2.2, .6, 2.2], GOLD, { ax })); let p = at(4); for (let i = 1; i <= 7; i++) { const n = at(4 + i * 4.6, -i * i * .1); P.push(bone(p, n, 1.05, i === 7 ? .4 : 1.05, B, { k: .2 })); p = n; } }
  if (kind === 'dagger') { P.push(bone(at(-3), at(3), .8, .8, WOOD), bone(at(3.2, -2.4), at(3.2, 2.4), .8, .8, GOLD)); flat(4, 12, 1.3, 17); }
  if (kind === 'axe' || kind === 'hatchet') { const g = kind === 'axe' ? 1 : .72, t = kind === 'axe' ? 25 : 14; P.push(bone(at(kind === 'axe' ? -26 : -7), at(t + 6 * g), 1.05, 1.05, WOOD), ball(at(t), [1.8, 3, 1.6], GOLD, { ax })); for (const s of kind === 'axe' ? [-1, 1] : [1]) for (let i = -3; i < 3; i++) P.push(tri(at(t + i * .5, s), at(t + i * 2.8 * g, s * (9.4 - i * i * .24) * g), at(t + (i + 1) * 2.8 * g, s * (9.4 - (i + 1) ** 2 * .24) * g), B, { th: .55, k: .3 })); }
  if (kind === 'hammer') { P.push(bone(at(-24), at(26), 1.1, 1.1, WOOD), box(at(26), [8, 4.6, 4.4], B, { ax, rd: 1 }), box(at(26), [1.6, 5.2, 5], GOLD, { ax, rd: .6 }), ball(at(-25), 1.6, GOLD)); }
  if (kind === 'spear') { P.push(bone(at(-42), at(28), .9, .9, WOOD), ball(at(28), [1.7, 1.7, 1.7], GOLD)); P.push(tri(at(29, -2.8), at(29, 2.8), at(42), B, { th: .6 }), tri(at(29, -2.8), at(29, 2.8), at(26), B, { th: .6 })); }
  if (kind === 'orb') { P.push(bone(at(-42), at(24), 1, 1.2, WOOD)); for (const s of [-1, 1]) P.push(bone(at(23), at(28, s * 4), 1, .9, GOLD), bone(at(28, s * 4), at(33, s * 2.6), .9, .5, GOLD)); P.push(ball(at(29), 3.4, mat(blade === '#c4ccd8' ? '#58d0e8' : blade, { shine: 1 }))); }
  if (kind === 'root') { P.push(bone(at(-42), at(-8, 1), 1.3, 1.5, WOOD, { k: 1.6 }), bone(at(-8, 1), at(22, -.8), 1.5, 1.7, WOOD, { k: 1.6 }), bone(at(22, -.8), at(31, 4.6), 1.6, .8, WOOD), bone(at(22, -.8), at(32, -4), 1.5, .8, WOOD), bone(at(26, 2), at(35, .6), 1, .6, WOOD)); const l = mat(blade === '#c4ccd8' ? '#84c048' : blade); for (const [t, x, z] of [[32, 5, 0], [33, -4.6, 1], [36, .6, 0], [29, 6.4, 1], [30, -6, 0]]) P.push(ball(at(t, x, z), [2.8, 2.1, 2], l, { k: .4 })); }
  if (kind === 'club') P.push(bone(at(-6), at(8), 1.2, 1.7, WOOD), bone(at(8), at(26), 2, 4.6, WOOD, { k: 1 }), ...[[14, 3, 2], [18, -3.4, 2], [22, 4, 2.2], [25, -2.6, 3.4], [20, .4, 4.2], [28, 2, 2.6]].map(([t, x, z]) => bone(at(t, x * .8, z * .8), at(t + .6, x * 1.6, z * 1.6), .9, .3, BONE)));
  return { prims: P };
}

const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const put = (canvas, src) => { canvas.width = src.width; canvas.height = src.height; canvas.getContext('2d').drawImage(src, 0, 0); };

// Imagens prontas (classes e monstros)
const PICS = {};
const pic = (url, fn) => { const p = PICS[url] ||= (() => { const im = new Image(); im.src = url; return { im, ok: im.decode().then(() => im) }; })(); if (p.im.complete && p.im.naturalWidth) fn(p.im); else p.ok.then(fn, () => {}); };
const drawMonster = (canvas, i) => { canvas.style.setProperty('--w', FOES[i][1]); pic(FOES[i][0], im => put(canvas, im)); };

// ---------- Herói ----------
// Cada item tem uma ou mais camadas já desenhadas para cada um dos 5 corpos. Aqui elas são empilhadas, com sombra de contato e contorno.
const FW_H = FIG.w, FH_H = FIG.h, LAYERS = ['capa', 'armaT', 'corpo', 'pernas', 'peito', 'cinturao', 'amuleto', 'bracos', 'ombros', 'cabeca', 'armaF', 'escudo'];
let atlas = null;
const atlasReady = (() => { const im = new Image(); im.src = FIG.png; return im.decode().then(() => { const c = newCanvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); atlas = { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width }; }); })();
const HAND_OVER = ['berserker-arma', 'ladino-arma']; // armas em que o punho da frente fecha por cima do cabo
function composeHero(body, gear, bare) {
  const W = FW_H, H = FH_H, img = new ImageData(W, H), p = img.data, P = {}, hair = gear.cabeca ? FIG.hair[gear.cabeca] ?? 1 : 0;
  if (!bare) P.corpo = FIG.map['corpo' + hair][body].corpo;
  for (const s in gear) Object.assign(P, FIG.map[gear[s]]?.[body]);
  if (gear.escudo) delete P.armaF; // o escudo ocupa a mão da frente
  if (bare && P.peito) delete P.capa; // no ícone a capa esconderia o tamanho da peça
  const blit = ([sx, sy, w, h, x0, y0], shade) => {
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && atlas.d[((sy + y) * atlas.w + sx + x) * 4 + 3] > 0;
    if (shade) for (let y = 0; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (on(x, y)) continue;
      const up = on(x, y - 1), k = up ? .45 : on(x + 1, y) || on(x - 1, y) ? .62 : 0, X = x + x0, Y = y + y0, i = (Y * W + X) * 4;
      if (k && X >= 0 && X < W && Y < H && p[i + 3]) for (let c = 0; c < 3; c++) p[i + c] *= k;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { const a = ((sy + y) * atlas.w + sx + x) * 4, i = ((y + y0) * W + x + x0) * 4; p[i] = atlas.d[a]; p[i + 1] = atlas.d[a + 1]; p[i + 2] = atlas.d[a + 2]; p[i + 3] = 255; }
  };
  for (const n of LAYERS) {
    if (n === 'amuleto' && gear.amuleto && !bare) { // cordão com a pedra na cor do amuleto
      const [cx, cy] = FIG.at[body].neck, col = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), dot = (x, y, c, k = 1) => { const i = ((cy + y) * W + cx + x) * 4; c.forEach((v, j) => p[i + j] = v * k); p[i + 3] = 255; }, c = col(ITEMS[gear.amuleto].color), g = col('#8a4a1e');
      for (let i = 0; i < 4; i++) { dot(-4 + i, i, g); dot(4 - i, i, g); }
      for (const [x, y, k] of [[0, 4, 1], [-1, 5, .75], [0, 5, 1], [1, 5, 1], [0, 6, .7], [-1, 4, .6], [1, 4, .6], [-1, 6, .4], [1, 6, .4]]) dot(x, y, c, k);
    }
    if (n === 'pernas' && !bare) RINGS.forEach((s, i) => { // anéis nos dedos da mão da frente
      if (!gear[s]) return;
      const [fx, fy] = FIG.at[body].fist, c = ITEMS[gear[s]].color, x = Math.round(fx) - 1 + i * 2, y = Math.round(fy) + 1;
      for (const [Y, k] of [[y, c], [y + 1, '#c98a2e']]) { const j = (Y * W + x) * 4; if (p[j + 3]) [1, 3, 5].forEach((q, m) => p[j + m] = parseInt(k.slice(q, q + 2), 16)); }
    });
    if (!P[n]) continue;
    blit(P[n], n !== 'corpo');
    if (n === 'armaF' && HAND_OVER.includes(gear.arma) && !bare) {
      const [fx, fy] = FIG.at[body].fist, [sx, sy, w, h, x0, y0] = P.corpo;
      for (let y = Math.ceil(fy - 3.3); y < fy + 3.3; y++) for (let x = Math.ceil(fx - 3.3); x < fx + 3.3; x++) { if ((x - fx) ** 2 + (y - fy) ** 2 >= 11 || x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) continue; const a = ((sy + y - y0) * atlas.w + sx + x - x0) * 4; if (atlas.d[a + 3]) for (let c = 0; c < 3; c++) p[(y * W + x) * 4 + c] = atlas.d[a + c]; }
    }
  }
  const full = new Uint8Array(W * H); for (let i = 0; i < full.length; i++) full[i] = p[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!full[i] && (x && full[i - 1] || x < W - 1 && full[i + 1] || y && full[i - W] || y < H - 1 && full[i + W])) p.set([28, 14, 18, 255], i * 4); }
  return img;
}
const looks = new Map();
function look(canvas, body, gear, bare, cut) {
  const key = body + '|' + (bare ? 'b' : '') + JSON.stringify(Object.entries(gear).filter(e => e[1]).sort());
  canvas.dataset.key = key;
  const go = () => {
    if (canvas.dataset.key !== key) return;
    let c = looks.get(key); if (!c) { const img = composeHero(body, Object.fromEntries(Object.entries(gear).filter(e => ITEMS[e[1]])), bare); c = newCanvas(img.width, img.height); c.getContext('2d').putImageData(img, 0, 0); if (looks.size > 160) looks.clear(); looks.set(key, c); }
    if (bare) { // só a peça: recorta a sobra e centraliza num quadrado
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 999, b = 999, r = 0, t = 0; for (let i = 0; i < d.length / 4; i++) if (d[i * 4 + 3]) { const x = i % c.width, y = i / c.width | 0; a = Math.min(a, x); r = Math.max(r, x + 1); b = Math.min(b, y); t = Math.max(t, y + 1); }
      const s = Math.max(r - a, t - b); canvas.width = canvas.height = s; canvas.getContext('2d').drawImage(c, a, b, r - a, t - b, (s - r + a) >> 1, (s - t + b) >> 1, r - a, t - b);
    } else if (cut) { [canvas.width, canvas.height] = [cut[2], cut[3]]; canvas.getContext('2d').drawImage(c, -cut[0], -cut[1]); } else put(canvas, c);
  };
  if (atlas) go(); else { if (!bare) { canvas.width = FW_H; canvas.height = FH_H; } atlasReady.then(go); }
}
const setOf = cls => Object.fromEntries(SET_SLOTS.map(s => [s, cls + '-' + s]));
const drawHero = (canvas, body, gear, cut) => look(canvas, body, gear, 0, cut);
const drawClass = (canvas, cls) => look(canvas, 3, setOf(cls));
const drawStage = (canvas, i) => look(canvas, i, {}, 0, [24, 18, 64, 112]); // recorte sem a sobra em volta
// Anéis e colares: ícone de 16x16 desenhado na hora, com a cor da pedra
function drawJewel(canvas, it) {
  const g = px(canvas, 16, 16), rgb = [1, 3, 5].map(i => parseInt(it.color.slice(i, i + 2), 16)), sh = k => `rgb(${rgb.map(v => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))})`, on = new Map(), dot = (x, y, c) => on.set(x + ',' + y, c);
  const gold = ['#7c451c', '#c98a2e', '#f0c04e', '#ffeaa0'];
  const gem = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r + (r > 1 ? 1 : 0)) dot(cx + x, cy + y, sh(x + y < -1 ? 1.6 : x + y < 1 ? 1 : x + y < 3 ? .75 : .5)); };
  if (it.slot === 'anel') {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 10); if (d <= 5.2 && d > 3) dot(x, y, gold[x - y < -7 ? 1 : x - y < -4 ? 2 : x - y < 0 ? 3 : 1]); }
    gem(7, 4, 2); dot(4, 6, gold[2]); dot(10, 6, gold[1]);
  } else {
    for (let x = 1; x < 15; x++) { const y = Math.round(1 + 8 * Math.sqrt(1 - ((x - 7.5) / 7) ** 2) * .95); for (let k = x === 1 || x === 14 ? 1 : y; k <= y; k++) dot(x, k, gold[1 + (x + k) % 2]); }
    dot(1, 3, gold[1]); dot(14, 3, gold[1]); dot(2, 5, gold[2]); dot(13, 5, gold[2]); gem(7, 11, 2); dot(7, 8, gold[3]);
  }
  for (const [k] of on) { const [x, y] = k.split(',').map(Number); g.fillStyle = OUT; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has((x + a) + ',' + (y + b))) g.fillRect(x + a, y + b, 1, 1); }
  for (const [k, c] of on) { const [x, y] = k.split(',').map(Number); g.fillStyle = c; g.fillRect(x, y, 1, 1); }
}
const drawItem = (canvas, id) => ['anel', 'amuleto'].includes(ITEMS[id].slot) ? drawJewel(canvas, ITEMS[id]) : look(canvas, 2, { [ITEMS[id].slot]: id }, 1);

// ---------- Monstros ----------
const FW = 192, FH = 198, FK = 1.5; // FK: quanto maior que as medidas usadas em cada monstro
const eyeball = (c, r, col, look = [-.3, 0, 1]) => { const n = V.norm(look); return [ball(c, r, mat(col)), ball(V.add(c, V.mul(n, r * .72)), r * .5, DARK, { k: .01 })]; };
const FOE = {
  slime(A, B, C, m) {
    const a = mat(A, { shine: 1 }), c = mat(C, { shine: 1 }), G = [{ prims: [ball([0, 24, 0], [29, 25, 25], a, { k: 6 }), ball([0, 8, 0], [35, 8, 30], a, { k: 8 }), ball([5, 43, 0], [15, 13, 14], a, { k: 9 }), ...[[-32, 5, 8, 7], [30, 5, 12, 8], [-14, 4, 26, 8], [14, 4, 27, 7]].map(([x, y, z, r]) => ball([x, y, z], [r, 4.6, r], a, { k: 5 }))] }];
    G.push({ prims: [[18, 34, 19, 3], [-20, 14, 23, 2.6], [22, 16, 22, 3.6], [8, 50, 12, 2.4], [-24, 32, 12, 2.4]].map(([x, y, z, r]) => ball([x, y, z], r, c)) });
    for (const s of [-1, 1]) G.push({ prims: eyeball([s * 10.5 - 1, 31, 20.5], 6, '#fff4dc') }, { prims: [bone([s * 4, 37.4, 25], [s * 17, 40.6, 20], 1.9, 1.5, mat(B))] });
    G.push({ prims: [ball([-1, 17, 24.5], [12.5, 5.6, 4], mat('#4a1024'))] }, { prims: [-10, -5, 0, 5, 9].map((x, i) => bone([x - .6, 21.4, 28 - Math.abs(x) * .16], [x - .6, i % 2 ? 17.6 : 16, 29 - Math.abs(x) * .16], 1.6, .3, WHITE)) });
    if (m.crownFire) G.push({ prims: [[-12, 60, 13], [-5, 72, 10], [2, 80, 12], [9, 70, 10], [15, 60, 11]].map(([x, y, r]) => bone([x * .8 + 3, 46, -4], [x + 3, y, -5], r * .8, .6, mat('#ffa838'), { k: 3 })) }, { prims: [[-3, 62], [4, 67], [10, 59]].map(([x, y]) => bone([x * .8 + 3, 50, 5], [x + 3, y, 4], 4, .5, mat('#ffe07a'), { k: 2 })) });
    return { G, scale: 1.5, yaw: -.25, foot: 9 };
  },
  bat(A, B, C) {
    const a = mat(A), b = mat(B), c = mat(C), G = [{ prims: [ball([0, 44, 0], [10, 14, 9], a, { k: 4 }), ball([0, 62, 2], [10.5, 10, 9.6], a, { k: 3 }), ball([-4, 47, 6], [5, 6, 4], c, { k: 2 }), ball([4, 47, 6], [5, 6, 4], c, { k: 2 }), ...[0, 1, 2, 3, 4].map(i => bone([(i - 2) * 3, 55, 5], [(i - 2) * 4, 48, 10], 2.4, .5, c, { k: 1.4 }))] }];
    for (const s of [-1, 1]) {
      const S = [s * 9, 52, -3], E = [s * 24, 80, -6], T = [s * 49, 86, -2], f = [[s * 52, 56, 2], [s * 39, 40, 0], [s * 24, 34, -2]];
      G.push({ prims: [bone(S, E, 2.4, 1.6, a), bone(E, T, 1.6, .7, a), ...f.map(p => bone(E, p, 1.2, .5, a))] }, { prims: [[T, f[0]], [f[0], f[1]], [f[1], f[2]], [f[2], [s * 8, 42, -3]]].map(([p, q]) => tri(E, p, q, b, { th: .6, k: .2 })).concat(tri(E, S, [s * 8, 42, -3], b, { th: .6, k: .2 })) });
      G.push({ prims: [tri([s * 3, 69, 1], [s * 10, 65, 0], [s * 11, 84, -1], a, { th: 1.2 })] }, { prims: [tri([s * 5, 70, 2.6], [s * 9, 67.6, 2], [s * 10, 79, 1], mat('#e08aa0'), { th: .5 })] });
      G.push({ prims: eyeball([s * 4.6, 63.6, 9.4], 2.9, '#ffd84a') }, { prims: [bone([s * 1.6, 66.4, 12], [s * 8.4, 69, 8.6], 1.2, 1, b), bone([s * 2.4, 55.8, 12], [s * 2.8, 50.4, 12.4], 1.2, .3, WHITE), bone([s * 4, 31, 1], [s * 5, 23, 3], 1.4, .8, b), bone([s * 5, 23, 3], [s * 6.5, 20, 6], .8, .4, BONE), bone([s * 5, 23, 3], [s * 3.4, 20, 6], .8, .4, BONE)] });
    }
    G.push({ prims: [ball([0, 57.4, 10.4], [4.6, 2.4, 2.4], mat('#4a1024')), ball([0, 61, 12], [2, 1.4, 1.2], b)] });
    return { G, scale: 1.14, yaw: -.3, foot: 0 };
  },
  goblin(A, B, C, m) {
    const sk = mat(A), T = m.boss, lt = mat('#7a5034'), b = mat(B), yel = mat('#ffe05a');
    const h = person({ hips: { y: T ? -1.5 : -5, pitch: .06 }, chest: { yaw: -.12, pitch: T ? .12 : .3 }, head: { yaw: .1, pitch: T ? -.05 : -.22 }, lh: T ? [-24, 84, 16] : [-22, 76, 18], rh: T ? [21, 55, 8] : [19, 56, 15], lp: [-1, -.7, -.6], rp: [1, -.1, -.7], lf: [-12, 4.3, -3], rf: [13, 4.3, 6], lt: .5, rt: .5, lg: [-.4, 1, .1] }, () => T ? 1.12 : .22, { head: T ? 1 : 1.42 }), H = h.H, sp = h.sp, G = [];
    const W = [WEAR.belt(h, mat('#4a2e20')), layer(h, (i, x, y, z, q) => isB(q, 'chest', 'bell', 'clav', 'hip') ? 1.5 - Math.abs(x * .75 + y - 74) : -9, .7, 2, mat('#5a3826')), WEAR.brace(h, lt), layer(h, (i, x, y, z, q) => isB(q, 'shin') ? Math.min(17 - y, y - 6) : -9, .5, 3, lt, (x, y) => .25 * Math.sin(y * 2.2)), WEAR.pants(h, lt, { to: 38 })];
    G.push(skirt(h, lt, T ? 17 : 13), { prims: [ball(sp(0, 51.6, 7.8), [2.6, 2.2, 1.2], BONE)] });
    for (const s of [-1, 1]) {
      G.push({ prims: [tri(H(s * 4, 97, -1), H(s * 4, 93, -1), H(s * (T ? 10 : 11.5), T ? 98.4 : 99.6, -4), sk, { th: .8, k: 1 })] }, { prims: [bone(H(s * 1.8, 90.8, 5), H(s * (T ? 2.7 : 2.2), T ? 94.6 : 92.8, 5.9), T ? .95 : .55, .25, WHITE)] });
      if (T) G.push({ prims: [ball(V.add(h.arms[s].S, [s * 2, 2, 0]), [7.4, 5.4, 7.4], mat('#5f5060'), { ax: frame([.4 * s, 1, 0]) }), bone(V.add(h.arms[s].S, [s * 3, 6, 0]), V.add(h.arms[s].S, [s * 7, 13, 0]), 1.8, .4, BONE), bone(V.add(h.arms[s].S, [s * 7, 4, 1]), V.add(h.arms[s].S, [s * 14, 8, 2]), 1.6, .4, BONE)] });
    }
    if (!T) G.push({ prims: [bone(H(0, 95.4, 4.8), H(0, 92.8, 8.2), .8, 1, sk, { k: .6 })] });
    G.push(weapon('club', h.arms[-1].H, V.norm(T ? [-.35, 1, .1] : [-.5, 1, .2]), '#fff'));
    return { G, h, W, skin: sk, face: { skin: sk, eye: mat('#8a2a10'), white: yel, brow: b, angry: 1 }, scale: T ? 1.02 : 1, yaw: -.45, foot: 4 };
  },
  spider(A, B, C) {
    const a = mat(A), b = mat(B), c = mat(C), G = [{ prims: [ball([5, 42, -20], [25, 22, 26], a, { k: 3 }), bone([-1, 32, 2], [3, 36, -8], 6, 7, b, { k: 3 })] }, { prims: [ball([0, 30, 12], [13, 11, 12], a, { k: 2 }), ball([0, 34, 16], [9, 6, 7], a, { k: 2 })] }];
    G.push({ prims: [[4, 63, -16, 6, 3], [-3, 58, -2, 4.6, 3], [12, 58, -4, 4.6, 3], [4, 53, 4, 4, 3]].map(([x, y, z, r, k]) => ball([x, y, z], [r, k, r], c, { k: .4 })) });
    for (const s of [-1, 1]) {
      for (const [ex, ey, ez, fx, fz] of [[26, 52, 22, 36, 34], [35, 58, 9, 49, 16], [36, 60, -8, 52, -10], [28, 58, -24, 42, -34]]) { const S = [s * 8, 29, 8 + ez * .15], E = [s * ex, ey, ez], F = [s * fx, 1, fz], M = V.lerp(E, F, .55); G.push({ prims: [bone(S, E, 3, 2.3, b, { k: .8 }), ball(E, 2.9, c, { k: .8 }), bone(E, V.add(M, [s * 2.4, 3, 0]), 2.4, 1.6, a, { k: .8 }), bone(V.add(M, [s * 2.4, 3, 0]), F, 1.6, .5, b, { k: .8 })] }); }
      G.push({ prims: eyeball([s * 4.6, 34, 22.4], 3.2, '#ffe05a').concat(ball([s * 9.4, 36.6, 18], 2, mat('#ffe05a')), ball([s * 3.4, 39.6, 19.6], 1.5, mat('#ffe05a')), bone([s * 4.4, 25, 21], [s * 5.4, 19, 25], 3, 2.4, b), bone([s * 5.4, 19, 25], [s * 2.6, 10, 25], 1.8, .3, WHITE)) });
    }
    return { G, scale: 1.12, yaw: -.35, pitch: .22, foot: 16 };
  },
  skull(A, B, C, m) {
    const b = mat(A), K = m.crown, h = human({ lh: [-20, 68, 14], rh: [19, 58, 12], lp: [-1, -.7, -.6], rp: [1, 0, -.7], lf: [-9, 5, -4], rf: [10, 5, 5], twist: -.12, head: [-.2, 0], hip: -1 }, () => b, () => .5), { sp, H, arms, legs } = h, P = [], G = [{ prims: P }];
    for (let i = 0; i < 9; i++) P.push(ball(sp(0, 53 + i * 3.6, -2.4), [1.7, 1.5, 1.7], b, { k: .3 })); P.push(bone(sp(0, 85, -2), H(0, 93, -2), 1.3, 1.3, b));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = 79 - i * 3.3, r = 8.4 - Math.abs(i - 2) * .5; P.push(bone(sp(s * 1, y + 1.4, -3.4), sp(s * r, y, -1.6), .8, .9, b, { k: .4 }), bone(sp(s * r, y, -1.6), sp(s * (r - 1.4), y - 1.4, 3.6), .9, .8, b, { k: .4 }), bone(sp(s * (r - 1.4), y - 1.4, 3.6), sp(s * 1, y - .4 + i * .3, 5.4), .8, .6, b, { k: .4 })); }
    P.push(ball(sp(0, 73, 5.2), [1.4, 6, .8], b));
    for (const s of [-1, 1]) {
      P.push(bone(sp(s, 82.6, 4), arms[s].S, .8, 1, b), ball(arms[s].S, 2.5, b), tri(sp(s * 3, 81, -4.6), sp(s * 9, 81, -4), sp(s * 5, 70, -5), b, { th: .7 }), ball(sp(s * 4.4, 52, -.6), [4.6, 3.8, 3], b, { ax: frame([s * .5, 1, 0]), k: 1 }));
      for (const [a, c, r] of [[arms[s].S, arms[s].E, 1.4], [legs[s].H, legs[s].K, 1.8]]) P.push(bone(a, c, r, r * .8, b, { k: .6 }), ball(c, r * 1.55, b, { k: .6 }));
      const o = V.mul(arms[s].fx[0], .9); P.push(bone(V.add(arms[s].E, o), V.add(arms[s].W, o), .85, .8, b, { k: .2 }), bone(V.sub(arms[s].E, o), V.sub(arms[s].W, o), .85, .8, b, { k: .2 }), ball(arms[s].H, [1.7, 2.4, 2], b));
      P.push(bone(legs[s].K, legs[s].A, 1.6, 1.2, b), bone(V.add(legs[s].A, [0, -2.4, -1.4]), V.add(V.add(legs[s].A, [0, -3.8, 0]), V.mul(legs[s].toe, 6.4)), 1.8, 1, b));
    }
    const hb = (x, y, z, r, q, o = {}) => ball(H(x, y, z), r, q, { ax: h.hax, k: 1, ...o });
    G.push({ prims: [hb(0, 97.6, -.6, [5.2, 5.2, 6], b), hb(0, 92.6, 2.6, [3.4, 2.6, 3.2], b, { k: 1.4 }), hb(0, 90.2, 2.8, [3, 1.5, 3], b, { k: .4 }), ...[-1, 1].flatMap(s => [hb(s * 2.2, 95.8, 5.6, [1.7, 1.7, 2.2], b, { cut: 1, k: .3 }), hb(s * 3.4, 93.6, 3.4, [1.4, .8, 1.6], b, { k: .6 })]), hb(0, 93.4, 6, [.9, 1.1, 1.4], b, { cut: 1, k: .2 })] }, { prims: [-1, 1].flatMap(s => [hb(s * 2.1, 95.7, 3.6, [1.5, 1.5, .8], DARK), hb(s * 2.1, 95.6, 4.6, [.8, .8, .5], mat('#ff5a3c', { glow: 1, ramp: ['#ff5a3c', '#ff5a3c', '#ff5a3c', '#ff5a3c', '#ff8a4c', '#ffd070'] }), { k: .01 })]).concat([-2, -1, 0, 1, 2].map(i => box(H(i * 1, 91.3, 5.6), [.18, .8, .4], DARK, { ax: h.hax }))) });
    G.push(skirt(h, mat(K ? '#7a2440' : '#5c4452'), K ? 20 : 13, 11, 1)); if (K) G.push(cape(h, mat('#7a2440'), 10, 7), pauldron(h, GOLD, .95), { prims: Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; return bone(H(Math.sin(a) * 5, 100.4, Math.cos(a) * 5.8 - .6), H(Math.sin(a) * 5.6, 105 + (i % 2) * 2, Math.cos(a) * 6.4 - .6), 1.2, .5, GOLD, { k: .6 }); }) });
    G.push(weapon(K ? 'great' : 'sword', arms[-1].H, V.norm([-.35, 1, .1]), '#a8b0b8')); const c = V.add(arms[1].H, [0, 0, 3.4]), f = frame([0, 1, 0], [.3, 0, 1]);
    G.push({ prims: [ball(c, [9.4, 9.4, 1.8], mat('#7a5038'), { ax: f })] }, { prims: [ball(V.add(c, V.mul(f[2], .9)), [7, 7, 1.6], mat(K ? '#8c2c40' : '#4f7080'), { ax: f })] }, { prims: [ball(V.add(c, V.mul(f[2], 1.6)), [2.6, 2.6, 2], GOLD)] });
    return { G, scale: 1.1, yaw: -.4, foot: 4 };
  },
  golem(A, B, C) {
    const a = mat(A), b = mat(B), c = mat(C, { shine: 1 }), rock = (p, r, m = a, u = [0, 1, 0], f = [0, 0, 1]) => box(p, r, m, { ax: frame(u, f), rd: Math.min(...r) * .42, k: 1 }), G = [];
    G.push({ prims: [rock([0, 62, 0], [18, 13, 11], a, [.06, 1, 0]), rock([0, 45, 0], [12, 9, 9], b, [-.05, 1, 0]), rock([-9, 66, 9], [8.6, 7.4, 4], a, [.14, 1, 0], [-.2, 0, 1]), rock([9, 66, 9], [8.6, 7.4, 4], a, [-.14, 1, 0], [.2, 0, 1]), rock([-5, 51, 8], [4.6, 4, 2.6]), rock([5, 51, 8], [4.6, 4, 2.6]), rock([0, 35, 0], [11, 5, 8], b)] });
    G.push({ prims: [rock([-1, 81, 5], [8, 7, 7.4], a, [.05, 1, .1]), rock([-1, 84.6, 11], [7, 1.9, 2.6], b)] }, { prims: [-1, 1].map(s => box([s * 3.4 - 1, 81, 12.4], [1.9, 1, .8], mat('#fff0a0', { glow: 1 }))) }, { prims: [box([-1, 76, 12], [3.8, .7, .8], DARK)] });
    for (const s of [-1, 1]) G.push({ prims: [rock([s * 24, 71, 0], [9, 8, 9], a, [s * .3, 1, 0]), rock([s * 29, 55, 2], [6, 8.6, 6], b, [s * -.1, 1, .1]), rock([s * 31, 38, 6], [8.4, 9.4, 8], a, [s * -.08, 1, .1]), rock([s * 31, 26, 9], [7.6, 5, 7.4], b), rock([s * 10, 23, 0], [7, 9, 7], a, [s * -.1, 1, 0]), rock([s * 12, 8, 2], [8.6, 8, 9.6], b, [s * -.06, 1, 0])] });
    for (const [p, q, r] of [[[-20, 76, -5], [-30, 100, -8], 4.6], [[-14, 76, -8], [-17, 104, -12], 3.8], [[20, 77, -5], [31, 97, -8], 4.4], [[13, 77, -8], [15, 101, -12], 3.6], [[27, 74, 3], [40, 86, 2], 3], [[-28, 74, 3], [-40, 87, 2], 3], [[33, 48, 6], [43, 56, 6], 2.4]]) G.push({ prims: [bone(p, q, r, .5, c)] });
    G.push({ prims: [box([0, 63, 13.4], [3.4, 5, 2.6], c, { ax: frame([.5, 1, 0]), rd: .6 })] });
    return { G, scale: 1.14, yaw: -.35, pitch: .05, foot: 4 };
  },
  knight(A, B, C) {
    const a = metal(A), b = metal(B), c = metal(C), red = mat('#ff4a3c', { glow: 1, ramp: ['#c8261c', '#c8261c', '#ff4a3c', '#ff4a3c', '#ff7a5c', '#ffb08c'] });
    const h = person({ hips: { y: -1, yaw: .05 }, chest: { yaw: -.1, pitch: .05 }, head: { yaw: .08 }, lh: [-23, 74, 16], rh: [22, 57, 8], lp: [-1, -.7, -.6], rp: [1, 0, -.7], lf: [-12, 4.3, -4], rf: [12, 4.3, 5], lt: .5, rt: .4, lg: [-.3, 1, .05] }, () => 1, {}), { sp, H } = h, G = [];
    const W = [WEAR.pants(h, b, { to: 4 }), WEAR.top(h, b, { sleeve: .97, off: .5 }), WEAR.faulds(h, b), WEAR.plate(h, a), WEAR.belt(h, GOLD), WEAR.boots(h, a, 27), WEAR.cuff(h, c, 27), WEAR.brace(h, a), WEAR.rims(h, c)];
    G.push(skirt(h, b, 15, 9, 2.4), cape(h, mat('#6f1a2c'), 9, 8), pauldron(h, a, 1.3), { prims: [-1, 1].flatMap(s => { const S = h.arms[s].S, l = h.legs[s]; return [bone(V.add(S, [s * 2, 5, 0]), V.add(S, [s * 6, 16, -1]), 2, .4, c), bone(V.add(S, [s * 7, 3, 0]), V.add(S, [s * 14, 10, -1]), 1.8, .4, c), ball(V.add(l.K, V.mul(l.toe, 3.4)), [3.6, 4, 2.8], c), bone(h.arms[s].E, V.add(h.arms[s].E, [s * 3, -1, -6]), 2.6, .4, c)]; }) });
    const hb = (x, y, z, r, q, o = {}) => ball(H(x, y, z), r, q, { ax: h.hax, k: 1, ...o }); G.push({ prims: [hb(0, 97, -.2, [5.4, 6.4, 6.4], a), hb(0, 91.8, 2, [4.2, 4.2, 5], a, { k: 1.6 }), bone(H(0, 104, 0), H(0, 90, 7), .7, .7, a, { k: .5 })] }, { prims: [box(H(0, 95.8, 5.8), [3.9, 1, 1.5], DARK, { ax: h.hax }), ...[-2, 0, 2].map(x => box(H(x, 90.6, 6.4), [.3, 1.6, 1], DARK, { ax: h.hax }))] }, { prims: [-1, 1].map(s => hb(s * 1.9, 95.8, 7, [1.1, .6, .6], red)) }, { prims: [-1, 1].flatMap(s => [bone(H(s * 5, 99.6, 0), H(s * 10, 102, 1), 2, 1.5, BONE), bone(H(s * 10, 102, 1), H(s * 10.6, 109, 4), 1.5, .4, BONE)]) });
    const d = V.norm([-.3, 1, .05]), R = h.arms[-1].H; G.push(weapon('great', R, d, '#7c7090'), { prims: [bone(V.add(R, V.add(V.mul(d, 8), [0, 0, 1])), V.add(R, V.add(V.mul(d, 38), [0, 0, 1])), .5, .4, red)] });
    return { G, h, W, skin: a, scale: 1.08, yaw: -.42, foot: 4 };
  },
  demon(A, B, C) {
    const a = mat(A), b = mat(B), fur = mat('#4a2430'), fire = mat('#ffd24a', { glow: 1, ramp: ['#ff8a2c', '#ff8a2c', '#ffb83c', '#ffd24a', '#ffe88a', '#fff6c8'] });
    const h = person({ hips: { y: -1.8 }, chest: { yaw: -.08, pitch: .08 }, head: { yaw: .05, pitch: .05 }, lh: [-27, 68, 17], rh: [27, 65, 14], lp: [-1, -.4, -.7], rp: [1, -.4, -.7], lf: [-13, 4.3, -4], rf: [13, 4.3, 5], lt: .5, rt: .5, lg: [-.2, .4, 1] }, () => 1.12), { sp, H } = h, G = [];
    const W = [WEAR.pants(h, fur, { to: 8 }), WEAR.boots(h, DARK, 9), WEAR.belt(h, GOLD)];
    G.push({ prims: [-1, 1].flatMap(s => { const l = h.legs[s]; return Array.from({ length: 14 }, (_, i) => { const t = i / 14, p = V.lerp(l.H, l.K, t), k = 7 - t * 2.6, o = [Math.sin(i * 2.4) * k, 0, Math.cos(i * 2.4) * k]; return bone(V.add(p, o), V.add(V.add(p, V.mul(o, 1.1)), [0, -6, 0]), 1.6, .4, fur, { k: 1 }); }); }) }, skirt(h, mat('#2e1a24'), 11, 11, 1), { prims: [ball(sp(0, 52, 8.2), [3, 3, 1.4], GOLD)] });
    for (const s of [-1, 1]) {
      const S = sp(s * 5, 80, -7), E = [s * 24, 106, -14], T = [s * 47, 95, -14], f = [[s * 46, 66, -10], [s * 35, 50, -10], [s * 22, 42, -10]], w = mat('#701a2c');
      G.push({ prims: [bone(S, E, 2.6, 1.8, b), bone(E, T, 1.8, .7, b), ...f.map(p => bone(E, p, 1.3, .5, b)), bone(E, V.add(E, [0, 5, 1]), 1.4, .3, BONE)] }, { prims: [[T, f[0]], [f[0], f[1]], [f[1], f[2]], [f[2], [s * 8, 58, -8]], [[s * 8, 58, -8], S]].map(([p, q]) => tri(E, p, q, w, { th: .6, k: .2 })) });
      G.push({ prims: [bone(H(s * 3.4, 100, 0), H(s * 8.6, 103, .6), 1.9, 1.6, mat('#4e3a40')), bone(H(s * 8.6, 103, .6), H(s * 10.4, 109.6, 4), 1.6, .4, mat('#4e3a40'))] }, { prims: [tri(H(s * 4, 96, -1), H(s * 4, 93.4, -1), H(s * 9, 98.4, -4), a, { th: .7 })] });
    }
    G.push({ prims: [bone(H(0, 90.4, 4.6), H(0, 84.6, 6), 1.2, .3, DARK)] }, { prims: [bone(sp(2, 50, -5), [20, 34, -12], 2.4, 1.8, a, { k: 2 }), bone([20, 34, -12], [32, 38, -10], 1.8, 1.3, a, { k: 2 }), bone([32, 38, -10], [36, 47, -8], 1.3, .9, a, { k: 2 }), tri([32, 46, -8], [40, 46, -8], [37, 56, -8], b, { th: .9 })] });
    const l = h.arms[-1].H; G.push({ prims: [ball(V.add(l, [-1, 7, 3]), 4.4, fire, { k: 3 }), bone(V.add(l, [-1, 9, 3]), V.add(l, [1, 19, 3]), 3.4, .4, fire, { k: 3 }), bone(V.add(l, [-3, 9, 3]), V.add(l, [-6, 16, 3]), 2.4, .4, fire, { k: 3 })] });
    return { G, h, W, skin: a, face: { skin: a, eye: mat('#ff8a2c'), white: fire, brow: DARK, angry: 1 }, scale: 1.08, yaw: -.35, foot: 4 };
  },
  dragon(A, B, C) {
    const a = mat(A), b = mat(B), c = mat(C), G = [], P = [ball([6, 34, -6], [18, 21, 17], a, { k: 6 }), ball([2, 52, -1], [13, 14, 12], a, { k: 7 }), bone([0, 60, 0], [-3, 74, 3], 8.6, 7, a, { k: 5 }), bone([-3, 74, 3], [-6, 84, 9], 7, 6.4, a, { k: 5 })];
    G.push({ prims: P }, { prims: Array.from({ length: 9 }, (_, i) => { const t = i / 8, y = 20 + t * 54; return ball([4 - t * 7 - Math.sin(t * 3) * 1, y, 11.6 - t * 3 + Math.sin(t * 3.1) * 2.6], [9 - Math.abs(t - .3) * 6, 4, 4], c, { k: .5 }); }) });
    const h = (x, y, z) => [-7 + x, 88 + y, 12 + z];
    G.push({ prims: [ball(h(0, 0, 0), [7.6, 6.8, 8], a, { k: 3 }), bone(h(0, -1, 4), h(0, -3.4, 15), 6, 4, a, { k: 3 }), ball(h(0, -2, 16), [4.4, 3, 3.6], a, { k: 1.6 }), ...[-1, 1].flatMap(s => [bone(h(s * 4, 3.6, 3), h(s * 3, .8, 12), 1.6, 1, b, { k: .8 }), ball(h(s * 2, -.2, 18.6), [1.2, 1, 1.2], a, { k: .5 })])] }, { prims: [bone(h(0, -6, 3), h(0, -9.6, 13), 4.4, 2.8, a, { k: 2 })] }, { prims: [bone(h(0, -5, 5), h(0, -7, 14), 3.6, 2.6, mat('#5a1020'), { k: 1 }), bone(h(0, -6.4, 6), h(0, -7.6, 15.6), 1.6, 1, mat('#ff9a4c'))] });
    for (const s of [-1, 1]) {
      G.push({ prims: [ball(h(s * 5, 1.6, 7), [1.5, 1.6, 2], mat('#ffe05a', { glow: 1, ramp: ['#ffc040', '#ffc040', '#ffe05a', '#ffe05a', '#fff0a0', '#fffbd8'] })), ball(h(s * 6, 1.6, 7.8), [.7, 1.5, .7], DARK, { k: .01 })] }, { prims: [bone(h(s * 4, 5, -3), h(s * 8, 12, -12), 2.4, 1.6, BONE), bone(h(s * 8, 12, -12), h(s * 9, 20, -15), 1.6, .3, BONE), bone(h(s * 6.4, 0, -4), h(s * 12, 2, -11), 1.8, .3, BONE), bone(h(s * 6, -4, -3), h(s * 10.4, -5, -9), 1.5, .3, BONE), ...[8, 11, 14, 16.6].map((z, i) => bone(h(s * (3.9 - i * .3), -4.6, z), h(s * (3.7 - i * .3), -7.4, z + .2), .9, .2, WHITE))] });
      const S = [s * 10, 58, -8], E = [s * 28, 88, -18], T = [s * 51, 94, -16], f = [[s * 54, 62, -12], [s * 42, 44, -12], [s * 27, 36, -12]], w = mat('#a02f2c');
      G.push({ prims: [bone(S, E, 3.6, 2.4, a), bone(E, T, 2.3, .8, a), ...f.map(p => bone(E, p, 1.5, .6, a)), bone(E, V.add(E, [0, 6, 1]), 1.7, .3, BONE)] }, { prims: [[T, f[0]], [f[0], f[1]], [f[1], f[2]], [f[2], [s * 12, 44, -10]], [[s * 12, 44, -10], S]].map(([p, q]) => tri(E, p, q, w, { th: .7, k: .2 })) });
      G.push({ prims: [ball([s * 17 + 4, 22, 2], [9, 13, 11], a, { k: 4, ax: frame([-s * .2, 1, .3]) }), bone([s * 20 + 4, 14, 6], [s * 20 + 2, 6, 6], 6, 4, a, { k: 3 }), bone([s * 20 + 2, 4.4, 5], [s * 21 + 1, 3.6, 15], 4.4, 3.4, a, { k: 2 })] }, { prims: [-1, 0, 1].map(o => bone([s * 21 + 1 + o * 3, 3.4, 17], [s * 21 + 1 + o * 3.8, 1.4, 21], 1.4, .3, BONE)) });
      G.push({ prims: [ball([s * 13, 52, 4], [5, 7, 5.4], a, { k: 2 }), bone([s * 14, 50, 5], [s * 18, 40, 12], 4, 3, a, { k: 2 }), bone([s * 18, 40, 12], [s * 13, 36, 21], 3, 2.4, a, { k: 2 })] }, { prims: [-1, 0, 1].map(o => bone([s * 13 + o * 1.8, 35.6, 22], [s * 12 + o * 2.4, 32, 25.6], 1.1, .2, BONE)) });
    }
    G.push({ prims: [bone([16, 20, -14], [36, 10, -12], 8, 5, a, { k: 4 }), bone([36, 10, -12], [50, 14, -4], 5, 3, a, { k: 4 }), bone([50, 14, -4], [52, 26, 0], 3, 1.4, a, { k: 3 }), tri([47, 25, 0], [57, 25, 0], [53, 37, 0], b, { th: 1 })] }, { prims: Array.from({ length: 7 }, (_, i) => bone([-3 + i * .8, 92 - i * 7, -4 - i * 2.4], [-1 + i, 97 - i * 7, -11 - i * 2.4], 2, .3, b)) });
    return { G, scale: 1.1, yaw: -.55, pitch: .06, foot: 3 };
  },
};
function sculptFoe(canvas, m) {
  const r = FOE[m.art](...m.pal, m), k = r.scale * FK, foot = (r.foot ?? 4) * FK, p = r.pitch || 0; canvas.width = FW; canvas.height = FH;
  const shot = r.h && shoot(FW, FH, k, foot, r.h, r.W, () => r.skin, r.yaw, p, FW / 2); if (r.face) face(r.h, shot, r.face);
  develop(canvas, sculpt(FW, FH, k, foot, r.G, r.yaw, p, FW / 2, shot));
}

// Mapa muscular, frente e costas. Cada músculo é um material separado, trocado na hora de pintar
const BODY_W = 96, BODY_H = 184;
function sculptBody(back) {
  const by = {}, h = person({ lh: [-24, 57, 4], rh: [24, 57, 4], lp: [-1, 0, -.6], rp: [1, 0, -.6], lf: [-9.5, 4.3, 1], rf: [9.5, 4.3, 1], lt: .35, rt: .35 }, () => .8), yaw = back ? Math.PI : 0;
  const s = shoot(BODY_W, BODY_H, 1.7, 4, h, [], m => by[m] ||= mat('#8a6472', { mus: m }), yaw, 0, BODY_W / 2, { muscles: 1 });
  return sculpt(BODY_W, BODY_H, 1.7, 4, [], yaw, 0, BODY_W / 2, s);
}

// Lê a figura pronta e pinta os músculos pedidos. hot: {musculo: cor}
const bodies = {};
function bodyData(side) {
  if (bodies[side]) return bodies[side];
  const [ids, tones] = BAKED.body[side], n = BODY_W * BODY_H, id = new Array(n).fill(null), tone = new Int8Array(n), dep = new Float32Array(n), M = BAKED.mus.map(m => mat('#8a6472', { mus: m })), un = s => s.replace(/([^\d])(\d+)/g, (_, c, k) => c.repeat(k));
  const a = un(ids), b = un(tones); for (let i = 0; i < n; i++) if (a[i] !== '.') { id[i] = M[a.charCodeAt(i) - 97]; tone[i] = b.charCodeAt(i) - 97; }
  return bodies[side] = { W: BODY_W, H: BODY_H, id, tone, dep };
}
function drawBody(canvas, hot, side) {
  canvas.width = side ? BODY_W : BODY_W * 2; canvas.height = BODY_H;
  const swap = m => hot[m.mus] ? mat(hot[m.mus]) : m;
  (side ? [side] : ['front', 'back']).forEach((k, i) => develop(canvas, bodyData(k), swap, i * BODY_W));
}

// Ícones 8x8 dos atributos e do equipamento
const ICONS = {
  config: ['.kkkkkk.', 'kwkwwkwk', 'kkwwwwkk', 'kwwkkwwk', 'kwwkkwwk', 'kkwwwwkk', 'kwkwwkwk', '.kkkkkk.'],
  luva: ['.kkkkk..', '.kwwwkk.', '.kwwwkwk', '.kwwwwwk', '.kwwwwk.', '..kkkk..', '.kwwwwk.', '.kkkkkk.'],
  bota: ['.kkkk...', '.kwwk...', '.kwwk...', '.kwwk...', '.kwwkkk.', '.kwwwwwk', '.kwwwwwk', '.kkkkkkk'],
  heroi: ['..kkkk..', '..kwwk..', '..kwwk..', '.kkkkkk.', 'kwwwwwwk', 'kwkwwkwk', '.kkwwkk.', '..kkkk..'],
  anel: ['..kkkk..', '..kwwk..', '..kkkk..', '.kw..wk.', 'kw....wk', 'kw....wk', '.kw..wk.', '..kkkk..'],
  forca: ['......kk', '.....kww', '....kwwk', 'k..kwwk.', 'kkkwwk..', '.kkwk...', '.kkkk...', 'kk..kk..'],
  hp: ['.kk..kk.', 'kwwkkwwk', 'kwwwwwwk', 'kwwwwwwk', '.kwwwwk.', '..kwwk..', '...kk...', '........'],
  energia: ['....kkk.', '...kwwk.', '..kwwk..', '.kwwwwk.', '.kkkwwk.', '..kwwk..', '..kwk...', '..kk....'],
  chama: ['...k....', '..kwk...', '..kwwk..', '.kwwwwk.', 'kwwwwwwk', 'kwwkkwwk', '.kwkkwk.', '..kkkk..'],
  arvore: ['..kkkk..', '.kwwwwk.', 'kwwwwwwk', 'kwwwwwwk', '.kwwwwk.', '..kwwk..', '...ww...', '..kwwk..'],
  alvo: ['..kkkk..', '.kwwwwk.', 'kwwkkwwk', 'kwkwwkwk', 'kwkwwkwk', 'kwwkkwwk', '.kwwwwk.', '..kkkk..'],
  escudo: ['kkkkkkkk', 'kwwkkwwk', 'kwwkkwwk', 'kwkkkkwk', 'kwwkkwwk', '.kwkkwk.', '..kwwk..', '...kk...'],
  cinturao: ['........', 'kkkkkkkk', 'kwkkkkwk', 'kwkwwkwk', 'kwkwwkwk', 'kwkkkkwk', 'kkkkkkkk', '........'],
  arma: null, armadura: ['kk.kk.kk', 'kwkwwkwk', 'kwwwwwwk', '.kwwwwk.', '.kwwwwk.', '.kwwwwk.', '.kwwwwk.', '.kkkkkk.'],
  amuleto: ['.kkkkkk.', 'kk....kk', 'k......k', '.k.kk.k.', '..kwwk..', '.kwwwwk.', '..kwwk..', '...kk...'],
};
ICONS.arma = ICONS.forca; ICONS.aventura = ICONS.energia; ICONS.agilidade = ICONS.bota;
// Habilidades
Object.assign(ICONS, {
  'golpe-pesado': ['.kkkkkk.', 'kwwwwwwk', 'kwwwwwwk', '.kkwwkk.', '...kk...', '..kwwk..', '..kwwk..', '..kkkk..'],
  'quebra-armadura': ['kkk.kkk.', 'kwwk.kwk', 'kwk.kwwk', 'kwwk.kwk', 'kwk.kwwk', '.kwk.kk.', '..kk.k..', '........'],
  terremoto: ['...kk...', '..kwwk..', '...kk...', 'kkkkkkkk', 'kwwkwwwk', 'kkwkwkkk', '.kwkwwk.', '..kkkk..'],
  'golpes-rapidos': ['k....k.k', 'wk..kwkw', 'kwkkwkwk', '.kwkkwk.', 'kwkkwk..', 'wkkwk...', 'kkwk....', '.kk.....'],
  'passo-de-sombra': ['..kkkk..', '.kwwwwk.', 'kwkwwkwk', 'kwwwwwwk', 'kwwwwwwk', 'kwwwwwwk', 'kwkwkwwk', '.k.k.kk.'],
  tempestade: ['k..k..k.', 'wk.wk.wk', 'kwkkwkkw', '.kwkkwkk', 'k.kwk.kk', 'wk.kwk.k', 'kwk.kk..', '.kk.....'],
  'postura-firme': ['kkkkkkkk', 'kwwkkwwk', 'kwwkkwwk', 'kkkkkkkk', 'kwwkkwwk', '.kwkkwk.', '..kkkk..', '...kk...'],
  'contra-ataque': ['kkkkk..k', 'kwwwk.kw', 'kwwwkkwk', 'kwwwkwk.', 'kwwkkk..', '.kwkwk..', '..kk.k..', '........'],
  'ultimo-esforco': ['.kk..kk.', 'kwwkkwwk', 'kwwkkwwk', 'kwkkkkwk', '.kwkkwk.', '..kwwk..', '...kk...', '........'],
  respirar: ['...kk...', '...kwk..', 'kkkkwk..', 'wwwwk.k.', 'kkkkkkwk', 'wwwwwwk.', 'kkkkkk..', '........'],
  raio: ICONS.energia,
  'explosao-estelar': ['k..kk..k', '.kkwwkk.', '.kwwwwk.', 'kwwwwwwk', 'kwwwwwwk', '.kwwwwk.', '.kkwwkk.', 'k..kk..k'],
});
const ATTR_COLOR = { hp: '#ff8fa0', forca: '#ff6b4a', agilidade: '#4fd8c4', energia: '#b79bff', chama: '#ff8fc0', aventura: '#ffc94d', arvore: '#8fd46a' };
function icon(k, color, size = 24) {
  const col = color || ATTR_COLOR[k] || '#fff';
  let s = '';
  ICONS[k].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s += `<path d="M${x} ${y}h1v1h-1z" fill="${c === 'k' ? OUT : col}"/>`; }));
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}

function px(c, w, h) { c.width = w; c.height = h; const g = c.getContext('2d'); g.clearRect(0, 0, w, h); return g; }

// Cenários em baixa resolução, um por região
function drawScene(c, kind) {
  const W = Math.max(90, Math.round(100 * c.clientWidth / Math.max(1, c.clientHeight))), H = 100, g = px(c, W, H);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const ridge = (base, amp, step, k, lit) => { let y = base; for (let x = 0; x < W; x += step) { y += (r() - .5) * amp; y = Math.max(base - amp * 2, Math.min(base + amp, y)); R(x, y, step, H - y, k); if (lit) R(x, y, step, 1, lit); } };
  if (kind === 'forest') {
    ['#6d2a52', '#8f3557', '#b5465a', '#d9605a', '#f0845c', '#fbab6c', '#ffd08c'].forEach((k, i) => R(0, i * 10, W, 11, k));
    const sx = Math.round(W * .62); for (let y = -13; y <= 13; y++) { const w = Math.round(Math.sqrt(169 - y * y)); R(sx - w, 48 + y, w * 2, 1, y > 4 && y % 3 === 0 ? '#ffd08c' : '#fff2c4'); }
    for (const [x, y, w] of [[.08, 14, 26], [.4, 22, 20], [.8, 12, 30]]) { R(x * W, y, w, 3, '#e98a72'); R(x * W + 4, y - 2, w - 11, 2, '#f7a883'); }
    ridge(58, 5, 3, '#a8445c'); ridge(67, 4, 2, '#7a2f50');
    for (let x = -4; x < W; x += 7 + r() * 7) { const h = 16 + r() * 16, b = 82; for (let i = 0; i < h; i++) { const w = 1 + (i % 6) + i / 5; R(x + 6 - w, b - h + i, w * 2, 1, '#43203f'); R(x + 6 + w * .4, b - h + i, w * .6, 1, '#6a2f4c'); } }
    R(0, 80, W, 20, '#3d6a4a'); R(0, 80, W, 2, '#8fbf62'); for (let i = 0; i < W / 2; i++) R(r() * W, 84 + r() * 14, 2 + r() * 3, 1, r() > .5 ? '#2c5040' : '#5a8a52');
  } else if (kind === 'mine') {
    ['#14303c', '#173844', '#1b424e', '#1f4c58', '#235662', '#27606b'].forEach((k, i) => R(0, i * 14, W, 15, k));
    ridge(60, 5, 3, '#1b3f4c'); for (let x = 0; x < W; x += 6 + r() * 9) { const h = 10 + r() * 28; for (let i = 0; i < h; i++) { const w = (1 - i / h) * 5; R(x - w, i, w * 2, 1, '#0e222c'); } }
    for (let i = 0; i < W / 12; i++) { const x = r() * W, h = 8 + r() * 16, k = r() > .4; for (let j = 0; j < h; j++) { const w = Math.min(3, j * .6 + 1); R(x - w, 82 - h + j, w, 1, k ? '#b8fff0' : '#ffb0c0'); R(x, 82 - h + j, w, 1, k ? '#4fc8b8' : '#d8607c'); } }
    R(0, 80, W, 20, '#3a3444'); R(0, 80, W, 2, '#6f6880'); for (let i = 0; i < W / 3; i++) R(r() * W, 84 + r() * 14, 3, 1, '#28222f');
  } else if (kind === 'legend') {
    ['#1b1440', '#2c1c56', '#4a2a68', '#7a3f70', '#b8646a', '#e89a5c', '#ffd27a'].forEach((k, i) => R(0, i * 11, W, 12, k));
    for (let i = 0; i < W / 4; i++) R(r() * W, r() * 30, 1, 1, r() > .5 ? '#fff2c4' : '#b8a0e0');
    const m = Math.round(W * .5);
    ridge(66, 4, 3, '#6a3a62'); ridge(73, 3, 3, '#4a2850');
    // templo ao fundo
    for (let i = 0; i < 9; i++) R(m - 3 - i * 3, 34 + i, 6 + i * 6, 1, i % 4 ? '#e8cf9c' : '#fff0c8'); R(m - 30, 43, 60, 4, '#c8a878'); R(m - 30, 43, 60, 1, '#fff0c8'); R(m - 26, 47, 52, 27, '#5a3458');
    for (let x = -26; x <= 22; x += 8) { R(m + x, 47, 4, 27, '#d8bc8c'); R(m + x, 47, 1, 27, '#fff0c8'); R(m + x + 3, 47, 1, 27, '#a07c68'); } R(m - 3, 55, 6, 19, '#ffd46a'); R(m - 1, 57, 2, 17, '#fff6d0');
    for (let i = 0; i < 3; i++) { R(m - 32 - i * 3, 74 + i * 2, 64 + i * 6, 2, ['#e8cf9c', '#c8a878', '#a88868'][i]); }
    // colunas e tochas da frente
    for (let x = m % 46 - 46; x < W + 8; x += 46) { if (Math.abs(x + 5 - m) < 36) continue;
      R(x - 3, 12, 16, 3, '#f4e4c0'); R(x - 1, 15, 12, 3, '#c0a084'); R(x, 18, 10, 58, '#d8c4a4'); R(x, 18, 2, 58, '#fff4dc'); R(x + 4, 18, 1, 58, '#a88c7c'); R(x + 7, 18, 3, 58, '#9c7c78'); R(x - 2, 76, 14, 4, '#e0ccaa'); R(x - 2, 76, 14, 1, '#fff4dc');
      R(x + 19, 64, 8, 3, '#8a5a34'); R(x + 22, 67, 2, 13, '#5e3c38'); R(x + 20, 59, 6, 5, '#ff8a34'); R(x + 21, 55, 4, 7, '#ffc94d'); R(x + 22, 57, 2, 5, '#fff6d0'); }
    R(0, 80, W, 20, '#8c7078'); R(0, 80, W, 2, '#f0dcb4'); R(0, 88, W, 1, '#6c5464'); for (let x = -6; x < W; x += 17) { R(x, 82, 1, 6, '#6c5464'); R(x + 8, 89, 1, 11, '#6c5464'); R(x + 2, 83, 5, 1, '#b0929a'); }
  } else if (kind === 'lab') {
    ['#0d2024', '#102a2c', '#143633', '#18423a', '#1e5042', '#26604a'].forEach((k, i) => R(0, i * 14, W, 15, k));
    for (let x = 0; x < W; x += 22) { R(x, 0, 1, 80, '#0b1a1e'); R(x + 1, 0, 1, 80, '#235046'); } R(0, 27, W, 1, '#0b1a1e'); R(0, 54, W, 1, '#0b1a1e');
    R(0, 8, W, 4, '#3f5a56'); R(0, 8, W, 1, '#7fa89a'); R(0, 12, W, 1, '#0b1a1e'); for (let x = 9; x < W; x += 31) { R(x, 6, 4, 8, '#57756e'); R(x, 6, 1, 8, '#9cc4b4'); if (r() > .4) for (let y = 14; y < 24 + r() * 22; y += 3) R(x + 1, y, 1, 2, '#a8f04a'); }
    // tanques com vultos dentro
    for (let x = 7 + r() * 6; x < W - 16; x += 27 + r() * 12) {
      const v = r() > .28, a = v ? '#4f9e2e' : '#24443c', b = v ? '#8fe03c' : '#33594e';
      R(x - 1, 30, 18, 5, '#4b635f'); R(x - 1, 30, 18, 1, '#93b5a8'); R(x, 35, 16, 38, a); R(x + 1, 35, 5, 38, b); R(x + 3, 36, 1, 34, v ? '#d8ff9a' : '#4f7a6c');
      if (v) { R(x + 6, 43, 6, 6, '#1f4a22'); R(x + 4, 49, 10, 10, '#1f4a22'); R(x + 5, 59, 3, 9, '#1f4a22'); R(x + 10, 59, 3, 9, '#1f4a22'); R(x + 10, 45, 1, 1, '#fff27a'); for (let i = 0; i < 4; i++) R(x + 2 + r() * 12, 37 + r() * 32, 1, 1, '#e8ffb8'); }
      else { R(x + 9, 40, 1, 9, '#0b1a1e'); R(x + 7, 47, 2, 6, '#0b1a1e'); R(x + 10, 50, 3, 1, '#0b1a1e'); }
      R(x - 2, 73, 20, 7, '#384c4a'); R(x - 2, 73, 20, 1, '#7fa89a'); R(x + 3, 76, 2, 1, '#ff6b4a'); R(x + 7, 76, 2, 1, '#ffc94d');
    }
    R(0, 80, W, 20, '#2b3a3c'); R(0, 80, W, 2, '#6f8f86'); for (let x = -4; x < W; x += 12) R(x, 82, 6, 2, '#c8a030');
    for (let i = 0; i < W / 16; i++) { const x = r() * W, y = 88 + r() * 8, w = 6 + r() * 10; R(x, y, w, 2, '#5fb030'); R(x + 1, y, w * .5, 1, '#b8f060'); } for (let i = 0; i < W / 4; i++) R(r() * W, 85 + r() * 14, 3, 1, '#1e2a2c');
  } else {
    ['#2a0c18', '#3f101c', '#5a1620', '#7c2022', '#a83424', '#d85a2c'].forEach((k, i) => R(0, i * 13, W, 14, k));
    const vx = Math.round(W * .5); for (let y = 0; y < 46; y++) { const w = 7 + y * .95; R(vx - w, 34 + y, w * 2, 1, '#2c1018'); R(vx - w, 34 + y, w * .5, 1, '#451a20'); }
    for (let y = 0; y < 44; y++) { R(vx - 2 + Math.sin(y / 4) * 3, 34 + y, 3, 1, y % 5 ? '#ff8a34' : '#ffe080'); if (y > 12) R(vx + 6 + y * .3, 34 + y, 2, 1, '#ff6a2c'); }
    for (let i = 0; i < 40; i++) R(vx + (r() - .5) * 40, r() * 34, 1, 1, '#ffb040');
    ridge(72, 4, 3, '#1f0a12'); R(0, 80, W, 20, '#3a1a20'); R(0, 80, W, 2, '#c8502c'); for (let i = 0; i < W / 5; i++) R(r() * W, 85 + r() * 13, 4 + r() * 5, 1, r() > .6 ? '#ff7a30' : '#260e14');
  }
}
