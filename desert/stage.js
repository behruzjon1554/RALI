// Cho'l marafoni: bosqich ta'rifi, qumtepa relyefi, marshrut va yo'l kitobi. three.js'siz: node'da ham sinaladi
import { smooth, fbm, vnoise } from '../src/track.js';
export const TILE = 64, RES = 32, CELL = TILE / RES;      // eng aniq bo'lak: 64 m, 2 m katak
const RAD = Math.PI / 180;
const RND = .13;                                          // cho'qqi yumaloqligi: shamol silliqlagan, tramplin emas
// dyuna kesimi: yotiq tomoni uzun, cho'qqisi o'tkir, orqasi tik (sirpanish tomoni)
const prof = p => { const w = 1 - (p < .78 ? p / .78 : (1 - p) / .22), t = 1.0 - Math.sqrt(w * w + RND * RND); return t <= 0 ? 0 : t * t * (1.55 - .55 * t); };
// yarim oysimon (barxan) dyunalar qatori: cho'qqi chizig'i kuchli egiladi. a,b - shamol yo'nalishi, l - oraliq, w - egilish kengligi
const train = (x, z, a, b, l, w, k, s) => { const al = x * a + z * b, ac = x * -b + z * a, u = al / l + vnoise(ac / w, al / (l * 2.6), s) * k + vnoise(ac / (w * 2.7), al / (l * 4), s + 1) * k, f = Math.floor(u), am = .45 + .55 * smooth(-.6, .5, vnoise(ac / (w * 1.5) + f * 7.3, f * 3.1, s + 2)); return prof(u - f) * am; };
const smax = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * .25; };
export const STAGES = {
  dunes: {
    id: 'dunes', seed: 211, sun: { az: -.93, el: 19, col: 0xffd9a8, k: 5.7 }, car: { vmax: 230, power: 3.1, drag: .55, gears: 1.12 },
    // [uzunlik, burilish (daraja)]: burilish shu bo'lakdan OLDINGI nuqtada bo'ladi
    heading: 127, legs: [[900, 0], [1250, 30], [1050, -46], [1500, 24], [950, 40], [1450, -58], [1150, 22], [1300, 44], [1000, -32], [1500, -36], [1200, 56], [1150, -30]],
    lane: 52,                                                            // toshsiz yo'lak: markazdan har tomonga metr (oddiy trassaning 8 barobari)
    // dyunalar kuchi: hech qayerda tekis emas, faqat baland va pastroq joylar almashadi
    field(x, z) { return .42 + .58 * smooth(-.34, .22, vnoise(x / 760, z / 760, this.seed + 40) + .25 * vnoise(x / 260, z / 260, this.seed + 41)); },
    H(x, z) { const s = this.seed, f = this.field(x, z), base = fbm(x / 1500, z / 1500, 3, s + 33) * 46 + vnoise(x / 210, z / 210, s + 34) * 1.6; let h = 0; { const r1 = Math.sin((x * .35 + z * .94) / 34 + vnoise(x / 280, z / 240, s + 50) * 4), r2 = Math.sin((x * .9 - z * .43) / 50 + vnoise(x / 340, z / 300, s + 51) * 4); h = (r1 * 2.0 + r2 * 2.6) * (1.25 - f * .8); }   // silliq do'ngliklar: tezlikni yo'qotmay sakratadi
      { const A = train(x, z, .2, .98, 460, 260, .42, s) * 42, B = train(x, z, -.24, .97, 290, 170, .38, s + 7) * 22 + 2, C = train(x, z, .05, 1, 74, 60, .3, s + 14) * 1.2; h += (smax(A, B, 4) + C * (1 - Math.min(1, A / 42)) * .8) * f; } return base + h; },
    // qoyatog'lar: marshrutdan uzoqda baland, yaqinida past tosh chiqiqlari. d = marshrutgacha masofa
    // marshrut bo'yicha 4 xil joy: [boshlanishi, turi]
    zones: [[0, 'dunes'], [3500, 'canyon'], [7100, 'storm'], [10500, 'sunset']], canyon: [3500, 7000],
    R(x, z, d, at) { const s = this.seed + 60, [c0, c1] = this.canyon, m0 = smooth(c0, c0 + 420, at) * (1 - smooth(c1 - 420, c1, at));
      if (m0 > 0 && d > 74 && d < 950) { // qizil kanyon: yo'lakning ikki yonida pog'onali baland devorlar
        const w = 84 + 13 * vnoise(x / 75, z / 75, s + 20) + 5 * vnoise(x / 19, z / 19, s + 21), k = smooth(w, w + 30, d); if (k > 0) { let h = k * (52 + 26 * vnoise(x / 170, z / 170, s + 22) + 9 * (1 - Math.abs(vnoise(x / 44, z / 44, s + 23)))); const st = 12.5, q = h / st, f = q - Math.floor(q); h = h * .3 + (Math.floor(q) + smooth(.12, .62, f)) * st * .7; return Math.max(h * m0 * (1 - smooth(560, 950, d)), this.R0(x, z, d, s)); } }
      return this.R0(x, z, d, s); },
    R0(x, z, d, s) { if (d < 150) return 0; const m = vnoise(x / 820, z / 820, s) + .35 * vnoise(x / 300, z / 300, s + 1), k = smooth(.12, .55, m + smooth(320, 1500, d) * .46) * smooth(150, 420, d); if (k <= 0) return 0; let r = 0, a = 1, n = 0, X = x / 330 + .5 * vnoise(x / 190, z / 190, s + 9), Z = z / 330 + .5 * vnoise(x / 190, z / 190, s + 10); for (let i = 0; i < 5; i++) { const v = 1 - Math.abs(vnoise(X, Z, s + 5 + i)); r += a * v * v; n += a; a *= .52; const t = X * 1.62 - Z * 1.38; Z = X * 1.38 + Z * 1.62 + 7.7; X = t; } return k * (16 + 190 * smooth(240, 1100, d)) * (r / n) ** 1.5; },
  },
};
export function buildStage(id) {
  const T0 = STAGES[id], pts = [[0, 0]], hd = []; let h = T0.heading; for (const [l, a] of T0.legs) { h += a; hd.push(h * RAD); const q = pts[pts.length - 1]; pts.push([q[0] + Math.sin(h * RAD) * l, q[1] - Math.cos(h * RAD) * l]); }
  const legs = T0.legs.map(([len], i) => ({ i, len, h: hd[i], x: pts[i][0], z: pts[i][1], dx: Math.sin(hd[i]), dz: -Math.cos(hd[i]) })); let total = 0; for (const l of legs) { l.s0 = total; total += l.len; } const END = pts[pts.length - 1];
  const flat = [[0, 0], END].map(([x, z]) => [x, z, T0.H(x, z)]);      // start va marra maydoni tekis
  const near = (x, z) => { let b = 1e18; for (const l of legs) { const rx = x - l.x, rz = z - l.z, a = Math.max(0, Math.min(l.len, rx * l.dx + rz * l.dz)), e = rx - l.dx * a, f = rz - l.dz * a, d = e * e + f * f; if (d < b) { b = d; info.lat = rz * l.dx - rx * l.dz; info.s = l.s0 + a; } } return Math.sqrt(b); };
  const info = { rock: 0, lat: 0, s: 0 };                              // raw() ning qo'shimcha natijalari
  const raw = (x, z) => { const nd = near(x, z), r = T0.R(x, z, nd, info.s); info.rock = r; let y = T0.H(x, z) + r; for (const [fx, fz, fy] of flat) { const d = Math.hypot(x - fx, z - fz); if (d < 95) y += (fy - y) * (1 - smooth(22, 95, d)); } return y; };
  // ---- bo'laklar: fizika va eng yaqin ko'rinish bitta panjaradan oladi, shuning uchun g'ildirak qumga kirib ketmaydi ----
  const tiles = new Map(), N = RES + 1; let lastK = 0, lastT = null;
  const SA = T0.sun.az, SX = Math.cos(SA), SZ = Math.sin(SA), ST = Math.tan(T0.sun.el * RAD);
  // dyunaning uzun soyasi: quyosh tomonga 4 qadam (0 = soya, 1 = yorug')
  const shade = (x, z, y) => { let s = 1; for (const d of [12, 30, 58, 96]) { const q = (y + .4 + ST * d - raw(x + SX * d, z + SZ * d)) / (1.6 + d * .07); if (q < s) { s = q; if (s <= 0) return 0; } } return s; };
  const grid = (x0, z0, st) => { const W = N + 2, H = new Float32Array(W * W), ex = new Float32Array(N * N * 3); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { H[j * W + i] = raw(x0 + (i - 1) * st, z0 + (j - 1) * st); if (i && j && i <= N && j <= N) { const k = ((j - 1) * N + i - 1) * 3; ex[k] = info.rock; ex[k + 1] = Math.max(-90, Math.min(90, info.lat)); ex[k + 2] = info.s; } } const y = new Float32Array(N * N), n = new Float32Array(N * N * 3); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j + 1) * W + i + 1, k = j * N + i, a = (H[q - 1] - H[q + 1]) / (2 * st), c = (H[q - W] - H[q + W]) / (2 * st), l = 1 / Math.hypot(a, 1, c); y[k] = H[q]; n[k * 3] = a * l; n[k * 3 + 1] = l; n[k * 3 + 2] = c * l; } return { y, n, ex }; };
  const tile = (a, b) => { const k = (a + 32768) * 65536 + b + 32768; if (k === lastK) return lastT; let t = tiles.get(k); if (!t) { if (tiles.size > 700) { let i = 0; for (const q of tiles.keys()) { tiles.delete(q); if (++i > 250) break; } } tiles.set(k, t = grid(a * TILE, b * TILE, CELL)); } lastK = k; lastT = t; return t; };
  const sink = { x: 0, z: 0, k: 0 };                                    // botgan mashina ostidagi chuqurcha
  function ground(px, pz, out) {
    const a = Math.floor(px / TILE), b = Math.floor(pz / TILE), t = tile(a, b), gx = (px - a * TILE) / CELL, gz = (pz - b * TILE) / CELL, i = Math.min(RES - 1, gx | 0), j = Math.min(RES - 1, gz | 0), fx = gx - i, fz = gz - j, q = j * N + i, y = t.y; let h = fx + fz < 1 ? y[q] + (y[q + 1] - y[q]) * fx + (y[q + N] - y[q]) * fz : y[q + N + 1] + (y[q + N] - y[q + N + 1]) * (1 - fx) + (y[q + 1] - y[q + N + 1]) * (1 - fz);
    if (sink.k > 0) { const dx = px - sink.x, dz = pz - sink.z; if (dx * dx + dz * dz < 16) h -= sink.k * .24; } if (out) { out.h = h; out.d = 0; out.lat = 0; out.t = t; out.q = q; out.fx = fx; out.fz = fz; } return h;
  }
  function surface(px, pz, o) { ground(px, pz, o); const n = o.t.n, q = o.q * 3, fx = o.fx, fz = o.fz, A = (1 - fx) * (1 - fz), B = fx * (1 - fz), C = (1 - fx) * fz, D = fx * fz, N3 = N * 3; let x = n[q] * A + n[q + 3] * B + n[q + N3] * C + n[q + N3 + 3] * D, y = n[q + 1] * A + n[q + 4] * B + n[q + N3 + 1] * C + n[q + N3 + 4] * D, z = n[q + 2] * A + n[q + 5] * B + n[q + N3 + 2] * C + n[q + N3 + 5] * D; const l = 1 / Math.hypot(x, y, z); o.nx = x * l; o.ny = y * l; o.nz = z * l; return o; }
  // ---- marshrut (yo'l emas, faqat yo'nalish) ----
  const DS = 2, n = Math.floor(total / DS) + 1, res = { d: 0, lat: 0, s: 0, i: 0 }; const legAt = s => { let i = legs.length - 1; while (i > 0 && s < legs[i].s0) i--; return legs[i]; };
  function nearest(px, pz) { let best = 1e18; for (const l of legs) { const rx = px - l.x, rz = pz - l.z, al = Math.max(l.i ? 0 : -80, Math.min(l.i === legs.length - 1 ? l.len + 80 : l.len, rx * l.dx + rz * l.dz)), ex = rx - l.dx * al, ez = rz - l.dz * al, d2 = ex * ex + ez * ez; if (d2 < best) { best = d2; res.s = l.s0 + al; res.lat = -rx * l.dz + rz * l.dx; } } res.d = Math.sqrt(best); res.i = Math.max(0, Math.min(n - 1, Math.floor(res.s / DS))); return res; }
  const at = (s, lat = 0, o = {}) => { const l = legAt(s), a = s - l.s0; o.x = l.x + l.dx * a - l.dz * lat; o.z = l.z + l.dz * a + l.dx * lat; o.h = l.h; o.k = 0; o.i = Math.max(0, Math.min(n - 1, s / DS | 0)); o.y = ground(o.x, o.z); return o; };
  const X = new Float64Array(n), Z = new Float64Array(n), HD = new Float64Array(n); for (let i = 0; i < n; i++) { const l = legAt(i * DS), a = i * DS - l.s0; X[i] = l.x + l.dx * a; Z[i] = l.z + l.dz * a; HD[i] = l.h; }
  // ---- nuqtalar va yo'l kitobi ----
  const wps = legs.map((l, i) => { const e = legs[i + 1], a = e ? Math.round(T0.legs[i + 1][1]) : 0, m = Math.abs(a); return { i, x: pts[i + 1][0], z: pts[i + 1][1], s: l.s0 + l.len, turn: a, dir: a > 0 ? 'R' : 'L', g: m > 55 ? 2 : m > 40 ? 3 : m > 28 ? 4 : 5, cap: Math.round(((e || l).h / RAD % 360 + 360) % 360), fin: !e }; });
  const notes = wps.map(w => ({ s: w.s, kind: w.fin ? 'fin' : 'turn', w }));
  { let top = -1e9, ts = 0, y0 = raw(0, 0), low = 0; const drops = []; for (let s = 60; s < total - 60; s += 4) { const l = legAt(s), a = s - l.s0, y = raw(l.x + l.dx * a, l.z + l.dz * a), g = (y0 - y) / 4; if (g > .3) { if (!low) { top = y0; ts = s - 4; low = 1; } } else if (low) { const d = top - y0; if (d > 6) drops.push({ s: ts, kind: 'dune', drop: Math.round(d), g: d > 20 ? 3 : d > 12 ? 2 : 1 }); low = 0; } y0 = y; } notes.push(...drops); }
  notes.sort((a, b) => a.s - b.s); const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  return { id, T: { id, seed: T0.seed, weather: 'dry', sand: .22, grip: 1, boost: 1, hill: .12, haze: 1, free: 1e9, sunAz: T0.sun.az, sunEl: T0.sun.el, sunCol: T0.sun.col, sunK: T0.sun.k, treeDensity: 0 }, stage: T0, legs, wps, half: 8, n, total, x: X, z: Z, h: HD, start: 24, finish: total, checks: wps.slice(0, -1).map(w => w.s), notes, waters: [], seed: (a, b, g) => { const k = (a + 32768) * 65536 + b + 32768; if (!tiles.has(k)) tiles.set(k, g); }, nearest, ground, surface, at, raw, info, near, shade, grid, tile, sink, bounds: { minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs) } };
}
const GA = 14, GG = 3, GK = 10;   // havoda va g'ildirak yengillashganda qo'shimcha og'irlik (m/s2)
// qum yumshoq: qo'ngandan keyin mashina koptokdek sakramaydi (sakrashning o'zi qoladi)
const so = {};
export function settle(v, T, dt) {
  // havoda va qo'nishda kuzov qiyaligi yerga moslashadi: ag'darilish kamayadi
  if (v.speed > 8 && v.R[4] > .1) { T.surface(v.p[0] + v.v[0] * .35, v.p[2] + v.v[2] * .35, so); const R = v.R, k = (v.nC < 3 ? 9 : 4) * dt, ax = R[4] * so.nz - R[7] * so.ny, ay = R[7] * so.nx - R[1] * so.nz, az = R[1] * so.ny - R[4] * so.nx, f = v.nC < 3 ? Math.max(0, 1 - dt * 1.6) : 1; v.w[0] = v.w[0] * f + ax * k; v.w[1] += ay * k * .2; v.w[2] = v.w[2] * f + az * k; }
  // uchib ketmaydi: havoda tezda yerga tortiladi, do'nglik ustida esa g'ildirak yerdan oson uzilmaydi
  if (v.speed > 8 && v.R[4] > .3) { T.surface(v.p[0], v.p[2], so); const hgt = v.p[1] - so.h, up = v.v[0] * so.nx + v.v[1] * so.ny + v.v[2] * so.nz; if (v.nC < 4) { const g = dt * (v.fly > .25 ? GA : GG); if (hgt < 2.5) { v.v[0] -= so.nx * g; v.v[1] -= so.ny * g; v.v[2] -= so.nz * g; } else v.v[1] -= g; } if (hgt < 3 && up > 0) { const k = Math.min(up, dt * GK); v.v[0] -= so.nx * k; v.v[1] -= so.ny * k; v.v[2] -= so.nz * k; } }
  // g'ildirak ham, kuzov ham qum ichiga kirmaydi: o'qlar yer yuzasida ushlanadi, pastga urilish yer bo'ylab harakatga aylanadi
  if (!(T.sink.k > 0)) for (const z of [-1, 1]) { const lz = z * v.C.hz, x = v.p[0] + v.R[2] * lz, q = v.p[2] + v.R[8] * lz; T.surface(x, q, so); const pen = so.h - (v.p[1] + v.R[5] * lz) - .10; if (pen > 0) { v.p[1] += pen * .6; const n = v.v[0] * so.nx + v.v[1] * so.ny + v.v[2] * so.nz; if (n < 0) { v.v[0] -= so.nx * n; v.v[1] -= so.ny * n; v.v[2] -= so.nz * n; } const w = -z * Math.min(.5, pen) * 80 * dt; v.w[0] += v.R[0] * w; v.w[1] += v.R[3] * w; v.w[2] += v.R[6] * w; } }
  // dyuna etagiga tushganda tezlik yo'qolmaydi: gaz bosilgan bo'lsa urilishdan oldingi tezlik tez tiklanadi (yo'lakdan tashqarida toshga urilsa tiklanmaydi)
  { const sp = v.speed, M = v.mem = Math.max(sp, (v.mem || 0) - dt * 14); if (v.throttle < .4 || v.hand > .5 || v.R[4] < .5 || v.surf.d > T.stage.lane || v.bog > .1) v.mem = sp; else if (v.nC > 0 && sp > 6 && sp < M * .97) { const k = 1 + Math.min(M - sp, dt * 75) / sp; for (let i = 0; i < 3; i++) v.v[i] *= k; } }
  { const m = (v.C.vmax || T.stage.car.vmax) / 3.6; if (v.speed > m) { const k = 1 - Math.min(1, dt * 9) * (1 - m / v.speed); for (let i = 0; i < 3; i++) v.v[i] *= k; } }   // pastlikda ham chegaradan oshmaydi
  if (v.nC === 0) { v.fly = (v.fly || 0) + dt; } else { if (v.fly > .12) v.setT = .7; v.fly = 0; } if ((v.setT = (v.setT || 0) - dt) <= 0) return; T.surface(v.p[0], v.p[2], so); if (v.p[1] - so.h > 1.1) return; const n = v.v[0] * so.nx + v.v[1] * so.ny + v.v[2] * so.nz; if (n > .2) { const k = (n - .2) * Math.min(1, dt * 14); v.v[0] -= so.nx * k; v.v[1] -= so.ny * k; v.v[2] -= so.nz * k; } }
// yumshoq qum: tik joyga tezlik bilan chiqiladi, sekin kirsang g'ildirak botadi. v.bog 0..1 (1 = botdi)
export function sand(v, T, dt, gas) {
  if (v.bog >= 1) { T.sink.x = v.p[0]; T.sink.z = v.p[2]; T.sink.k = Math.min(1, T.sink.k + dt * 1.5); const k = Math.max(0, 1 - dt * 7); v.v[0] *= k; v.v[2] *= k; return; }
  const up = -v.R[5] * Math.sign(v.vf || 1), sp = v.speed; if (v.nC > 1 && up > .24 && sp > .1) { const a = 17 * Math.min(1, (up - .24) / .24) * Math.max(0, 1 - sp / 24) * dt, k = Math.max(0, 1 - a / sp); v.v[0] *= k; v.v[1] *= k; v.v[2] *= k; }
  // tepaliklarda ham tezlik saqlansin: gaz bosilganda qo'shimcha tortish, 260 ga yaqin so'nadi (sekin mashinaga yordam bermaydi, u botishi mumkin)
  if (v.nC > 0 && gas > .4 && v.vf > 12 && up < .42) { const a = 15 * gas * Math.min(1, (v.vf - 12) / 8) * Math.max(0, Math.min(1, ((v.C.vmax || 230) / 3.6 - sp) / 7)) * dt; v.v[0] -= v.R[2] * a; v.v[1] -= v.R[5] * a; v.v[2] -= v.R[8] * a; }
  if (v.nC > 1 && gas > .4 && sp < 2.4 && up > .10 && !(v.free > 0)) v.bog = Math.min(1, (v.bog || 0) + dt / 1.5); else v.bog = Math.max(0, (v.bog || 0) - dt * .8); if (v.free > 0) v.free -= dt;
}
export const dug = (v, T) => { v.bog = 0; v.free = 5; T.sink.k = 0; };
// bu rejimda mashina kuchliroq: qattiq qumda 230+ km/soat
export const tune = (C, T) => { const k = T.stage.car; return { ...C, vmax: k.vmax, power: C.power * k.power, fmax: C.fmax * 1.15, drag: C.drag * k.drag, gears: C.gears.map(g => Math.round(g * k.gears)) }; };
// ko'rinadigan bo'lak massivlari (uch.js'siz: worker'da ham, asosiy oqimda ham bir xil). l - daraja, S = 64 m << l
const EDGE = [i => i, i => RES * (RES + 1) + i, i => i * (RES + 1), i => i * (RES + 1) + RES];
export function tileData(T, l, a, b) {
  const N = RES + 1, S = TILE << l, st = S / RES, x0 = a * S, z0 = b * S, g = l ? T.grid(x0, z0, st) : T.tile(a, b), V = N * N + 4 * N, P = new Float32Array(V * 3), M = new Float32Array(V * 3), Sh = new Float32Array(V * 4); let lo = 1e9, hi = -1e9;
  // soya har ikkinchi nuqtada hisoblanadi, orasi o'rtacha (3 barobar arzon)
  const q = new Float32Array(N * N); for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) q[j * N + i] = T.shade(x0 + i * st, z0 + j * st, g.y[j * N + i]); for (let j = 0; j < N; j += 2) for (let i = 1; i < N; i += 2) q[j * N + i] = (q[j * N + i - 1] + q[j * N + i + 1]) / 2; for (let j = 1; j < N; j += 2) for (let i = 0; i < N; i++) q[j * N + i] = (q[(j - 1) * N + i] + q[(j + 1) * N + i]) / 2;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const y = g.y[k]; P[k * 3] = i * st; P[k * 3 + 1] = y; P[k * 3 + 2] = j * st; Sh[k * 4] = q[k]; Sh[k * 4 + 1] = g.ex[k * 3]; Sh[k * 4 + 2] = g.ex[k * 3 + 1]; Sh[k * 4 + 3] = g.ex[k * 3 + 2]; if (y < lo) lo = y; if (y > hi) hi = y; }
  M.set(g.n); let o = N * N; const sk = 1 + st * .55; for (const f of EDGE) for (let i = 0; i < N; i++, o++) { const k = f(i); P[o * 3] = P[k * 3]; P[o * 3 + 1] = P[k * 3 + 1] - sk; P[o * 3 + 2] = P[k * 3 + 2]; for (let c = 0; c < 3; c++) M[o * 3 + c] = M[k * 3 + c]; for (let c = 0; c < 4; c++) Sh[o * 4 + c] = Sh[k * 4 + c]; }
  return { l, a, b, P, M, Sh, lo, hi, sk, g: l ? null : g };
}
