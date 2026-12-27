// Trassa: segmentlardan markaziy chiziq, balandliklar, yer funksiyasi va shturman yozuvlari
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export { smooth, lerp };
// 2D value-gradient shovqin
function hash(ix, iz, s) { let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(s, 144269); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function vnoise(x, z, s = 0) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  return lerp(lerp(hash(ix, iz, s), hash(ix + 1, iz, s), u), lerp(hash(ix, iz + 1, s), hash(ix + 1, iz + 1, s), u), v) * 2 - 1;
}
export function fbm(x, z, o, s) { let a = 1, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * vnoise(x, z, s + i); n += a; a *= .5; x = x * 2.03 + 11.3; z = z * 2.03 - 7.1; } return r / n; }

const S = (len, o = {}) => ({ len, ang: 0, ...o });
const R = (ang, r, o = {}) => ({ len: ang * Math.PI / 180 * r, ang, r, ...o });
const L = (ang, r, o = {}) => ({ len: ang * Math.PI / 180 * r, ang: -ang, r, ...o });

export const TRACKS = {
  forest: {
    id: 'forest', half: 4.4, seed: 11, heading: 0, treeDensity: 1, sunAz: 2.45,
    segs: [S(150), R(38, 70), S(60), L(55, 45), S(40), R(72, 34), S(110, { jump: 60 }), L(40, 80), S(50), L(95, 22), S(45), R(48, 30), L(52, 30), R(50, 28), L(40, 34), S(120),
      R(165, 13, { hp: 1 }), S(95), L(60, 40), S(130, { jump: 70 }), L(80, 26), S(55), R(45, 60), S(45), L(150, 14, { hp: 1 }), S(70), R(62, 24), L(58, 24), R(60, 26), S(180, { jump: 95 }), R(35, 110), S(60), R(88, 21), S(60), L(46, 48), S(220, { jump: 80 }), L(70, 36), S(50), R(110, 18), S(70), L(42, 65), S(150),
      R(60, 90), S(90), R(75, 30), S(60), L(34, 60), S(320, { jump: 200 }), R(66, 26), S(45), L(48, 30), R(50, 30), L(46, 32), S(140, { jump: 80 }), L(92, 20), S(70), R(170, 13.5, { hp: 1 }), S(110), L(38, 75), S(60), R(58, 34), S(260, { jump: 150 }), L(64, 28), S(50), R(84, 24), S(80), L(55, 55), S(130, { jump: 60 }), L(100, 19), S(60), R(52, 32), L(52, 32), R(48, 36), S(240, { jump: 140 }), R(40, 90), S(70), L(78, 27), S(330), L(26, 140), S(150)],
    natural: (x, z) => fbm(x / 210, z / 210, 4, 11) * 15 + fbm(x / 45, z / 45, 3, 40) * 1.7,
    edge: (d, x, z) => smooth(70, 260, d) * (24 + 26 * fbm(x / 160, z / 160, 3, 77)),
  },
  mountain: {
    id: 'mountain', half: 4.0, seed: 23, heading: 0, treeDensity: .72, sunAz: 3.35,
    segs: [S(130), L(30, 60), R(30, 60), S(90), R(178, 13, { hp: 1 }), S(95), L(24, 60), R(24, 60), S(40), L(178, 12.5, { hp: 1 }), S(110, { jump: 60 }), R(35, 38), L(35, 38), S(35), R(178, 13, { hp: 1 }), S(60), L(42, 26), R(42, 26), S(70), L(176, 12, { hp: 1 }),
      S(80), R(50, 30), L(74, 24), R(52, 28), S(90, { jump: 50 }), L(28, 80), S(70), R(95, 20), S(60), L(65, 26), S(45), R(172, 13, { hp: 1 }), S(120, { jump: 65 }), L(38, 55), R(44, 40), S(80), L(60, 24), R(38, 60), S(150, { jump: 80 }), L(82, 22), S(50), R(70, 30), S(210), L(30, 90), S(120),
      L(62, 34), S(70), R(48, 26), L(52, 26), S(190, { jump: 110 }), L(168, 13, { hp: 1 }), S(110, { jump: 60 }), R(36, 60), S(80), L(44, 36), S(50), R(174, 13, { hp: 1 }), S(100), L(30, 70), R(56, 28), S(150, { jump: 85 }), R(64, 24), S(55), L(90, 20), S(80), R(46, 44), S(60), L(172, 12.5, { hp: 1 }), S(90), R(40, 48), L(40, 48), S(120, { jump: 60 }), R(96, 19), S(60), L(58, 30), S(260, { jump: 150 }), R(32, 90), S(150)],
    natural: (x, z) => x * .33 + 26 * Math.sin(x / 260) * 0 + fbm(x / 230, z / 230, 4, 23) * 26 + fbm(x / 38, z / 38, 3, 51) * 2.4,
    edge: (d, x, z) => smooth(90, 320, d) * 34 * fbm(x / 190, z / 190, 3, 99),
  },
  rain: {
    id: 'rain', half: 4.9, seed: 37, heading: 0, treeDensity: .95, sunAz: 1.2, weather: 'rain', grip: .84, boost: 1.3,
    segs: [S(140), R(48, 55), S(70), L(95, 30), S(60), R(120, 26), S(90, { jump: 50 }), L(60, 40), R(60, 40), L(60, 38), S(110), R(172, 17, { hp: 1 }), S(120), L(52, 34), S(70), L(80, 28), S(60), R(100, 24), S(150, { jump: 85 }), R(46, 60), S(60), L(135, 22), S(80), R(66, 30), L(66, 30), S(180, { jump: 100 }), L(48, 70), S(60), R(92, 25),
      S(90), L(168, 17, { hp: 1 }), S(130), R(70, 32), S(60), R(58, 30), S(70), L(110, 24), S(160, { jump: 90 }), R(50, 45), L(50, 45), R(50, 45), S(120), L(88, 26), S(80), R(60, 36), S(380), R(30, 90), S(720)],
    natural: (x, z) => fbm(x / 240, z / 240, 4, 37) * 22 + fbm(x / 48, z / 48, 3, 71) * 1.8,
    edge: (d, x, z) => smooth(70, 260, d) * (20 + 24 * fbm(x / 170, z / 170, 3, 83)),
  },
  // yo'lsiz hudud: tekislanmagan yer, ketma-ket do'ngliklar (whoops), toshlar, suv kechuvlari, keng erkin hudud
  offroad: {
    id: 'offroad', half: 5.2, seed: 71, heading: 0, treeDensity: .42, sunAz: 2.0, grip: .95, rough: 1, smoothY: 7, slope: .30, jumpH: 1.3,
    segs: [S(160), R(35, 90), S(140, { whoop: 120 }), L(70, 45), S(90, { water: 60 }), R(95, 30), S(180, { jump: 90 }), L(40, 80), S(150, { whoop: 130 }), R(150, 22, { hp: 1 }), S(120), L(55, 55), S(110, { water: 70 }), R(60, 40), L(60, 40),
      S(200, { jump: 110 }), R(80, 35), S(130, { whoop: 110 }), L(110, 28), S(100, { water: 55 }), R(45, 70), S(160, { jump: 80 }), L(160, 20, { hp: 1 }), S(140), R(70, 50), S(220, { whoop: 180 }), L(35, 120), S(180)],
    natural: (x, z) => fbm(x / 190, z / 190, 4, 71) * 26 + fbm(x / 42, z / 42, 3, 73) * 2.8 + vnoise(x / 9, z / 9, 75) * .32,
    edge: (d, x, z) => smooth(70, 260, d) * (18 + 26 * fbm(x / 160, z / 160, 3, 79)),
  },
  // qorli trassa: bosilgan qor, yo'l chetida qor uyumlari, archazor, tashlandiq beton bino ichidan o'tish
  snow: {
    id: 'snow', half: 5.0, seed: 97, heading: 0, treeDensity: .9, sunAz: 2.7, weather: 'snow', grip: .86, boost: 1.12, bankH: .42, hall: [640, 730],
    segs: [S(220), R(42, 70), S(110), L(58, 48), S(160), L(20, 160), S(230), R(70, 42), S(80), L(64, 40), S(170, { jump: 95 }), R(105, 30), S(120), L(48, 70), S(140), R(150, 21, { hp: 1 }), S(160), L(62, 44), R(62, 44), S(210, { jump: 120 }),
      L(92, 32), S(100), R(38, 90), S(190), L(150, 22, { hp: 1 }), S(130), R(66, 46), S(260, { jump: 140 }), L(44, 80), S(120), R(80, 36), S(420)],
    natural: (x, z) => fbm(x / 230, z / 230, 4, 97) * 20 + fbm(x / 52, z / 52, 3, 101) * 1.9,
    edge: (d, x, z) => smooth(70, 260, d) * (24 + 28 * fbm(x / 170, z / 170, 3, 103)),
  },
  // cho'l: keng yo'l, qum tepalar (shamolga qarshi yotiq, orqasi tik), uzun to'g'rilar va katta sakrashlar
  desert: {
    id: 'desert', half: 6.2, seed: 53, heading: 0, treeDensity: 0, sunAz: .55, weather: 'dry', grip: .93, sand: .30, boost: 1.35, jumpH: 1.5, slope: .11, smoothY: 22, flat: .45,
    segs: long([S(220), R(30, 160), S(180, { jump: 95 }), L(45, 90), S(150), R(70, 55), S(240, { jump: 125 }), L(25, 200), S(160), R(110, 32), S(140), L(60, 70), S(270, { jump: 135 }), R(40, 120), S(120), L(150, 24, { hp: 1 }), S(210, { jump: 105 }), R(55, 80), L(35, 110), S(240),
      R(80, 45), S(190, { jump: 95 }), L(70, 60), S(140), R(45, 100), S(310, { jump: 155 }), L(95, 38), S(160), R(30, 150), S(230, { jump: 115 }), L(60, 65), R(60, 65), S(200), L(28, 180), S(560)]),
    natural: (x, z) => dune(x, z, 53) * 15 + fbm(x / 420, z / 420, 3, 57) * 18,
    edge: (d, x, z) => smooth(60, 240, d) * (14 + 22 * dune(x * .6, z * .6, 61)),
  },
};
// cho'l: uzun to'g'rilar (tezlik 180+ ga chiqishi uchun)
function long(L) { return L.map(g => g.ang ? g : { ...g, len: g.len * 1.6, ...(g.jump ? { jump: g.jump * 1.6 } : {}) }); }
// qum tepasi: shamol yo'nalishiga ko'ndalang, yotiq tomoni uzun, orqa tomoni tik; fbm bilan egiladi
function dune(x, z, s) { const u = (x * .80 + z * .60) / 95 + fbm(x / 330, z / 330, 3, s) * 2.2, p = u - Math.floor(u), h = p < .78 ? smooth(0, .78, p) : 1 - smooth(.78, 1, p), a = .55 + .45 * fbm(x / 260, z / 260, 2, s + 5); return h * a * a; }
export const TRACK_IDS = Object.keys(TRACKS);

export const DS = 2;
export function buildTrack(id) {
  const T = TRACKS[id], half = T.half;
  // 1) egrilik profili -> silliqlash -> integrallash
  let total = 0; for (const s of T.segs) { s.s0 = total; total += s.len; s.s1 = total; }
  const n = Math.floor(total / DS) + 1, k0 = new Float64Array(n), jumps = [], whoops = [], waters = [];
  for (const s of T.segs) {
    if (s.ang) for (let i = Math.ceil(s.s0 / DS); i * DS < s.s1; i++) k0[i] = Math.sign(s.ang) / s.r;
    if (s.jump) jumps.push(s.s0 + s.jump); if (s.whoop) whoops.push([s.s0 + 10, s.s0 + 10 + s.whoop]); if (s.water) waters.push({ s0: s.s0 + (s.len - s.water) / 2, s1: s.s0 + (s.len + s.water) / 2 });
  }
  const gauss = (a, sig) => { const m = Math.ceil(sig * 3), o = new Float64Array(a.length); let W = []; for (let j = -m; j <= m; j++) W.push(Math.exp(-j * j / 2 / sig / sig)); for (let i = 0; i < a.length; i++) { let q = 0, w = 0; for (let j = -m; j <= m; j++) { const b = Math.min(a.length - 1, Math.max(0, i + j)); q += a[b] * W[j + m]; w += W[j + m]; } o[i] = q / w; } return o; };
  const k = gauss(k0, 2.6), x = new Float64Array(n), z = new Float64Array(n), h = new Float64Array(n); h[0] = T.heading;
  for (let i = 1; i < n; i++) { h[i] = h[i - 1] + (k[i - 1] + k[i]) * .5 * DS; const m = (h[i] + h[i - 1]) * .5; x[i] = x[i - 1] + Math.sin(m) * DS; z[i] = z[i - 1] - Math.cos(m) * DS; }  // yo'nalish: h=0 -> -Z
  // 2) balandlik
  const raw = new Float64Array(n); for (let i = 0; i < n; i++) raw[i] = T.natural(x[i], z[i]);
  const y = gauss(raw, T.smoothY || 11);
  for (let i = 0; i < n; i++) { const e = Math.min(smooth(0, 60, i * DS - 20), smooth(0, 60, total - i * DS - 10)); y[i] = lerp(gaussFlat(y, i, n), y[i], e); }
  function gaussFlat(a, i) { return i * DS < 90 ? a[10] : a[n - 12]; }
  { const g = (T.slope || .20) * DS, a = Float64Array.from(y), b = Float64Array.from(y); for (let i = 1; i < n; i++) a[i] = Math.max(a[i - 1] - g, Math.min(a[i - 1] + g, a[i])); for (let i = n - 2; i >= 0; i--) b[i] = Math.max(b[i + 1] - g, Math.min(b[i + 1] + g, b[i])); for (let i = 0; i < n; i++) y[i] = (a[i] + b[i]) / 2; }   // nishablik chegarasi
  const y2 = gauss(y, T.smoothY ? 2.5 : 6); y.set(y2);
  if (T.flat) { const m = y.reduce((a, b) => a + b, 0) / n; for (let i = 0; i < n; i++) y[i] = m + (y[i] - m) * T.flat; }
  for (const [a, b] of whoops) for (let i = Math.ceil(a / DS); i * DS < b && i < n; i++) { const d = i * DS - a; y[i] += .26 * (.5 - .5 * Math.cos(d / 12 * Math.PI * 2)) * smooth(0, 15, d) * smooth(0, 15, b - a - d); }
  for (const w of waters) { const i0 = Math.ceil((w.s0 - 30) / DS), i1 = Math.min(n - 1, Math.floor((w.s1 + 30) / DS)); let m = 0; for (let i = i0; i <= i1; i++) m += y[i]; m /= i1 - i0 + 1; for (let i = i0; i <= i1; i++) { const d = Math.min(i * DS - (w.s0 - 30), w.s1 + 30 - i * DS); y[i] = lerp(y[i], m, smooth(0, 16, d)) - 1.15 * smooth(10, 26, d); } w.level = m - 1.15 + .52; }
  for (const j of jumps) for (let i = 0; i < n; i++) { const d = i * DS - j; if (d > -20 && d < 11) { const J = T.jumpH || 1.25; y[i] += d < 0 ? J * smooth(-20, 1, d) ** 1.25 : J * (1 - smooth(0, 11, d)); } }
  const bank = gauss(k0.map(v => Math.max(-.075, Math.min(.075, -v * 2.1))), 4);

  // 3) qidiruv panjarasi
  const C = 16, grid = new Map(), key = (a, b) => (a + 4096) * 8192 + b + 4096;
  for (let i = 0; i < n; i++) { const q = key(Math.floor(x[i] / C), Math.floor(z[i] / C)); let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(i); }
  const REACH = 32, res = { d: 1e9, lat: 0, s: 0, i: 0, h: 0, idw: 0, on: false };
  function nearest(px, pz, reach = REACH, hint = -1, win = 40) {
    let best = 1e18, bi = -1, sw = 0, sh = 0; const r = Math.ceil(reach / C), cx = Math.floor(px / C), cz = Math.floor(pz / C), R2 = reach * reach;
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      const l = grid.get(key(cx + a, cz + b)); if (!l) continue;
      for (const i of l) { const dx = px - x[i], dz = pz - z[i], d2 = dx * dx + dz * dz; if (d2 > R2) continue; const w = 1 / ((d2 + 3) * (d2 + 3)); sw += w; sh += w * y[i]; if (hint >= 0 && Math.abs(i - hint) > win) continue; if (d2 < best) { best = d2; bi = i; } }
    }
    if (bi < 0) { res.i = -1; res.d = 1e9; return res; }
    const sx = Math.sin(h[bi]), cz2 = -Math.cos(h[bi]), dx = px - x[bi], dz = pz - z[bi]; let al = dx * sx + dz * cz2; al = Math.max(-DS, Math.min(DS, al));
    const lat = dx * -cz2 + dz * sx;     // o'ngga musbat
    const f = bi + al / DS, i0 = Math.max(0, Math.min(n - 2, Math.floor(f))), t = f - i0;
    res.i = bi; res.s = f * DS; res.lat = lat; res.d = Math.max(Math.abs(lat), Math.sqrt(Math.max(0, best - al * al))); res.h = lerp(y[i0], y[i0 + 1], t) + lerp(bank[i0], bank[i0 + 1], t) * -lat; res.idw = sh / sw; return res;
  }
  // Yer balandligi. d - yo'l markazigacha masofa
  const rn = T.seed; let T0 = {};
  function ground(px, pz, out) {
    const q = nearest(px, pz); let nat = T.natural(px, pz), hh;
    if (q.i < 0) hh = nat + (out && out.far !== undefined ? T.edge(out.far, px, pz) : 0), T0.outer && !(out && out.far !== undefined) && (hh = T0.outer(px, pz));
    else {
      const d = q.d, near = q.h, e = smooth(half + 2, half + 9, d), base = lerp(near, q.idw, e);
      const ditch = -.30 * smooth(half + .5, half + 1.7, d) * (1 - smooth(half + 2.2, half + 4, d));
      const rough = smooth(half - .5, half + 2, d) * vnoise(px / 2.3, pz / 2.3, rn) * .09, crown = -.05 * Math.min(1, (d / half) ** 2), rut = -.05 * Math.exp(-((Math.abs(q.lat) - .95) ** 2) / .10) * (d < half ? 1 : 0);
      hh = lerp(base, nat, smooth(half + 4, REACH - 1, d)) + (T.rough ? .25 * rough : ditch + rough + crown + rut) + (d < half ? vnoise(px / 5, pz / 5, rn + 3) * .035 : 0) + (T.bankH ? T.bankH * smooth(half - .1, half + 1.1, d) * (1 - smooth(half + 1.7, half + 4.2, d)) * (.75 + .5 * vnoise(px / 3.4, pz / 3.4, rn + 5)) : 0) + (T.rough ? (vnoise(px / 3.6, pz / 3.6, rn + 7) * .11 + vnoise(px / 1.3, pz / 1.3, rn + 9) * .022) * T.rough : 0);
    }
    if (out) { out.d = q.i < 0 ? 1e3 : q.d; out.lat = q.lat; out.s = q.s; out.i = q.i; out.h = hh; }
    return hh;
  }
  const o1 = {};
  function surface(px, pz, out) { // fizika uchun: balandlik + normal
    const e = .35, a = ground(px, pz, out), b = ground(px + e, pz), c = ground(px, pz + e); let nx = (a - b) / e, nz = (a - c) / e; const l = 1 / Math.hypot(nx, 1, nz); out.nx = nx * l; out.ny = l; out.nz = nz * l; out.h = a; return out;
  }
  // 4) shturman yozuvlari
  const notes = [];
  for (const s of T.segs) {
    if (s.ang) {
      const a = Math.abs(s.ang), dir = s.ang > 0 ? 'R' : 'L'; let g = s.r < 17 ? 1 : s.r < 25 ? 2 : s.r < 35 ? 3 : s.r < 50 ? 4 : s.r < 85 ? 5 : 6; if (a < 32 && g < 5) g++;
      notes.push({ s: s.s0, e: s.s1, dir, g, hp: !!s.hp, r: s.r, long: a > 85 && !s.hp });
    } else if (s.jump) notes.push({ s: s.s0 + s.jump - 12, e: s.s0 + s.jump + 10, jump: true });
  }
  notes.sort((a, b) => a.s - b.s);
  for (let i = 0; i < notes.length; i++) { const a = notes[i], b = notes[i + 1]; a.next = b && !b.jump && !a.jump && b.s - a.e < 22 ? b : null; a.gap = b ? b.s - a.e : total - a.e; }
  const start = 24, finish = Math.floor(total - 62), checks = []; const nc = 5; for (let i = 1; i < nc; i++) { let c = Math.round(start + (finish - start) * i / nc); for (let q = 0; q < 60 && Math.abs(k[Math.floor(c / DS)]) > .004; q++) c += 2; checks.push(c); }
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9; for (let i = 0; i < n; i++) { minx = Math.min(minx, x[i]); maxx = Math.max(maxx, x[i]); minz = Math.min(minz, z[i]); maxz = Math.max(maxz, z[i]); }
  // AI tezlik profili
  const v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = Math.min(50, Math.sqrt(7.5 / Math.max(1e-4, Math.abs(k[i])))); for (const j of jumps) for (let i = Math.floor((j - 16) / DS); i < j / DS; i++) v[i] = Math.min(v[i], 27);
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 4.6 * DS));
  const at = (s, lat = 0, o = {}) => { const f = Math.max(0, Math.min(n - 1.001, s / DS)), i = Math.floor(f), t = f - i, hd = lerp(h[i], h[i + 1], t); o.x = lerp(x[i], x[i + 1], t) + Math.cos(hd) * lat; o.z = lerp(z[i], z[i + 1], t) + Math.sin(hd) * lat; o.h = hd; o.k = k[i]; o.i = i; o.y = ground(o.x, o.z); return o; };
  return T0 = { id, T, half, n, total, x, y, z, h, k, bank, v, jumps, waters, notes, start, finish, checks, nearest, ground, surface, at, bounds: { minx, maxx, minz, maxz }, REACH };
}
