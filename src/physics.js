// Avtomobil fizikasi: 4 g'ildirak osmasi, ishqalanish aylanasi, drift, sakrash, to'qnashuv. three'siz - node'da ham sinaladi
import { FLEET_DATA, TROPHY_DATA as TD } from './fleet.js';
const G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const GEARS = [44, 74, 108, 146, 182, 214];       // har uzatmaning eng yuqori tezligi, km/soat
export const CAR = { id: 'car', mass: 1020, Ix: 1250, Iy: 1180, Iz: 460, power: 97000, fmax: 5300, drag: .335, vmax: 235, roll: 175, hx: .70, hz: 1.19, R: .30, top: .60, rest: .36, kS: 30000, cS: 2700, maxSteer: .62,
  gears: GEARS, wb: 2.38, wy: [.10, .50], bump: .20, ly: .319, sink: 1.05, body: { x: .72, z: [-1.7, 0, 1.7], top: 1.38, bot: .20 }, bx: .80, bz: 1.80, cz: [-1.05, 0, 1.05], cr: .78 };
// ralli-reyd yuk mashinasi: og'ir, uzun osma, katta g'ildirak - qumda kam botadi (sink), lekin burilishda og'irroq
export const TRUCK = { id: 'truck', mass: 2300, Ix: 4200, Iy: 6400, Iz: 1500, power: 275000, fmax: 14200, vmax: 230, drag: 1.15, roll: 430, agil: 1.02, mu: .97, steerRate: 10, hx: 1.0, hz: 2.0, R: .62, top: 1.07, rest: .56, kS: 52000, cS: 9600, maxSteer: .62,
  gears: [48, 82, 118, 156, 194, 232], wb: 4.0, wy: [.36, .86], bump: .34, ly: .45, sink: .22, body: { x: 1.15, z: [-3.2, 0, 3.2], top: 2.9, bot: .55 }, bx: 1.25, bz: 3.45, cz: [-2.6, -1.3, 0, 1.3, 2.6], cr: 1.22 };
// trophy truck (Baja pikap): yengilroq va chaqqon, juda uzun osma, qumda yaxshi; eng tez cho'l mashinasi
export const TROPHY = { id: 'trophy', mass: 1750, Ix: 2100, Iy: 2900, Iz: 800, power: 182000, fmax: 9400, drag: .60, vmax: 245, roll: 300, agil: .96, mu: .96, sandGrip: 1.06, hx: TD.hx, hz: TD.hz, R: TD.R, top: .91, rest: .50, kS: 38000, cS: 6300, maxSteer: .60,
  gears: [46, 78, 112, 148, 182, 212], wb: 2 * TD.hz, wy: [.22, .80], bump: .32, ly: .36, sink: .38, body: { x: .95, z: [-2.15, 0, 2.4], top: 1.9, bot: .5 }, bx: 1.1, bz: 2.55, cz: [-1.9, -.65, .65, 1.9], cr: .98, droop: .14 };
TRUCK.sandGrip = 1.08; TRUCK.droop = .10; TRUCK.sandPow = 1.22; TROPHY.sandPow = 1.10; export const SPECS = { car: CAR, trophy: TROPHY, truck: TRUCK };
// garajdagi qo'shimcha transportlar: o'lcham va asosiy ko'rsatkichlardan to'liq fizika
for (const [id, d] of Object.entries(FLEET_DATA)) { const p = d.phys, m = p.mass, K = m / 1020, L = d.L, w = d.hw / .81, tv = Math.pow(p.trav, .6);
  SPECS[id] = { id, mass: m, Ix: 1250 * K * w * w, Iy: 1180 * K * (L / 3.65) ** 2, Iz: 460 * K * w * w, power: p.power, fmax: p.fmax, drag: p.drag * (p.top > 200 ? .76 : .9), vmax: p.top > 200 ? 250 : 230, roll: 175 * K, agil: p.agil, mu: p.mu, sandGrip: p.sandGrip || 1, hx: d.hx, hz: d.hz, R: d.R, rest: p.rest, kS: p.kS, cS: p.cS * (d.R >= .38 ? 1.4 : 1), top: d.R + p.rest - m * G / 4 / p.kS, maxSteer: p.steer,
    gears: GEARS.map(g => Math.round(g * p.top / 214)), wb: 2 * d.hz, wy: [d.R - .2 * tv, d.R + .2 * tv], bump: .20 * Math.sqrt(p.trav), ly: .319 + (d.R - .3) * .4, sandPow: p.sink < .6 ? 1.06 : 1, sink: p.sink, droop: .02 + .055 * (p.trav - .8), body: { x: d.hw - .08, z: [-(L / 2 - .35), 0, L / 2 - .35], top: d.zt, bot: d.zb + .05 }, bx: d.hw + d.flare * .5, bz: L / 2, cz: [-L * .3, 0, L * .3], cr: d.hw + .05 }; }
export const KINDS = Object.keys(SPECS);
// o'yinchi mashinasining boshqaruvi: burilish kuchi, rulga javob tezligi, yo'l chetidagi ushlash (0-1), qattiq burilganda sekinlashish (m/s2) va u boshlanadigan tezlik (m/s),
// tormoz kuchi (m/s2, g'ildiraklarnikiga qo'shimcha), gaz qo'yib yuborilganda sekinlashish, notekis yerda g'ildirak uzilganda ushlash (0-1), sirg'alishdan chiqish tezligi, qo'ngandan keyin yerga yopishish vaqti (s)
export const HANDLING = { turn: 1.35, response: 26, offroad: .7, scrub: 4, scrubFrom: 30, brake: 17, coast: 3.2, hold: .9, grip: 7, land: .7 };
const slipCurve = a => { a = Math.abs(a); return a < .17 ? Math.sin(a / .17 * Math.PI / 2) : Math.max(.80, 1 - (a - .17) * .42); };
const o = {}, o2 = {};
// katta g'ildirak yerni uzun yuza bilan bosadi: oldi-orqasidagi balandliklar o'rtachasi (mayda chuqurlarni yutadi)
function patch(T, x, z, f, L, o) { let h = o.h * 2, nx = o.nx * 2, ny = o.ny * 2, nz = o.nz * 2; for (const k of [-1, 1]) { T.surface(x + f[0] * L * k, z + f[2] * L * k, o2); h += o2.h; nx += o2.nx; ny += o2.ny; nz += o2.nz; } o.h = Math.max(h / 4, o.h - .03); const l = Math.hypot(nx, ny, nz); o.nx = nx / l; o.ny = ny / l; o.nz = nz / l; }
export class Vehicle {
  constructor(track, spec = CAR) {
    this.track = track; this.C = spec; this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.steer = 0; this.throttle = 0; this.brake = 0; this.hand = 0; this.inSteer = 0;
    this.gear = 1; this.rpm = 900; this.shift = 0; this.speed = 0; this.vf = 0; this.vr = 0; this.air = 0; this.impact = 0; this.impactAcc = 0; this.landing = 0; this.surf = { d: 0, lat: 0, s: 0, i: 0 }; this.offroad = 0; this.power = 1; this.grip = 1; this.upside = 0; this.assist = false; this.pace = 1; this.colliders = null;
    this.wheels = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => ({ sx, sz, comp: 0, y: 0, spin: 0, om: 0, fz: 0, slip: 0, contact: false, d: 0, gx: 0, gy: 0, gz: 0 }));
    this.R = new Float64Array(9); this.rot();
  }
  rot() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  place(x, y, z, h) { this.p = [x, y + .06, z]; const n = this.track.surface(x, z, {}); // yo'nalish + yer normali
    const f = [Math.sin(h), 0, -Math.cos(h)], u = [n.nx, n.ny, n.nz]; const d = f[0] * u[0] + f[2] * u[2]; for (let i = 0; i < 3; i++) f[i] -= u[i] * d; const l = Math.hypot(...f); for (let i = 0; i < 3; i++) f[i] /= l; const b = [-f[0], -f[1], -f[2]], r = [u[1] * b[2] - u[2] * b[1], u[2] * b[0] - u[0] * b[2], u[0] * b[1] - u[1] * b[0]];
    const m = [r[0], u[0], b[0], r[1], u[1], b[1], r[2], u[2], b[2]], t = m[0] + m[4] + m[8]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } else if (m[4] > m[0] && m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } else { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
    this.q = q; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.gear = 1; this.rot(); this.upside = 0; }
  // yo'lning qaysi joyida ekanini topadi
  locate() { const T = this.track, p = this.p; const S = this.surf, set = r => { S.d = r.d; S.lat = r.lat; S.s = r.s; S.i = r.i; }, nr = T.nearest(p[0], p[2], 48, S.i > 0 ? S.i : -1, 60); if (nr.i >= 0) set(nr); else S.d = 1e3; if (S.d > T.half + 8) { const a = T.nearest(p[0], p[2], 48); if (a.i >= 0 && (S.d > 900 || a.d < T.half)) set(a); } }
  addImpulse(jx, jy, jz, rx, ry, rz) { const m = this.C.mass; this.v[0] += jx / m; this.v[1] += jy / m; this.v[2] += jz / m; this.torque(ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx, 1); }
  torque(tx, ty, tz, dt) { const R = this.R, I = this.C, a = (R[0] * tx + R[3] * ty + R[6] * tz) / I.Ix * dt, b = (R[1] * tx + R[4] * ty + R[7] * tz) / I.Iy * dt, c = (R[2] * tx + R[5] * ty + R[8] * tz) / I.Iz * dt; this.w[0] += R[0] * a + R[1] * b + R[2] * c; this.w[1] += R[3] * a + R[4] * b + R[5] * c; this.w[2] += R[6] * a + R[7] * b + R[8] * c; }
  step(dt) {
    const { p, v, w, R, wheels } = this, T = this.track, C = this.C, m = C.mass, K = m / 1020, GEARS = C.gears;
    const f = [-R[2], -R[5], -R[8]], r = [R[0], R[3], R[6]], u = [R[1], R[4], R[7]];
    const vf = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], vr = v[0] * r[0] + v[1] * r[1] + v[2] * r[2], sp = Math.hypot(v[0], v[1], v[2]); this.vf = vf; this.vr = vr; this.speed = sp;
    // rul: tezlikka qarab cheklov + sirpanishga qarshi yordam
    const beta = vf > 3 ? Math.atan2(vr, vf) : 0, lim = C.maxSteer / (1 + Math.max(0, vf - 5) * .030), target = clamp(this.inSteer * lim + clamp(beta * .70, -.42, .42) * clamp((vf - 4) / 6, 0, 1), -C.maxSteer, C.maxSteer); const sr = (C.steerRate || 7.5) * dt; this.steer += clamp(target - this.steer, -sr, sr);
    // uzatma / dvigatel
    const kmh = Math.abs(vf) * 3.6; if (this.shift > 0) this.shift -= dt; else if (vf > 0) { if (this.gear < 6 && kmh > GEARS[this.gear - 1] * .955) { this.gear++; this.shift = .20; } else if (this.gear > 1 && kmh < GEARS[this.gear - 2] * .70) { this.gear--; this.shift = .10; } } else this.gear = 1;
    const rt = 950 + 6100 * clamp(kmh / GEARS[this.gear - 1], 0, 1.05); let spin = 0;
    let rev = this.brake > .1 && vf < 1.0 && this.throttle < .1, drive = 0;
    if (rev) drive = vf > -9 ? -3600 * K * this.brake : 0; else if (this.shift <= 0) drive = this.throttle * Math.min(C.fmax * 1.32 * (1 - .07 * this.gear + .07), C.power * 1.62 / Math.max(vf, 6)) * this.power * (C.vmax ? clamp((C.vmax - kmh) / 4, 0, 1) : 1) * (this.cut || 1);
    if (this.throttle < .05 && !rev) drive -= clamp(vf, -1, 1) * 420 * K;
    if (!rev && this.player && this.throttle > .3 && f[1] > 0) drive += m * G * Math.min(.45, f[1]) * .8 * (T.T.hill ?? 1);   // tikka tepalikda tezlik o'lib qolmasin
    const brk = rev ? 0 : this.brake * 9800 * K; let nC = 0, off = 0, slipSum = 0, gx = 0, gy = 0, gz = 0; const F = [0, -m * G, 0];
    let tx = 0, ty = 0, tz = 0; this.maxd = 0;
    for (let i = 0; i < 4; i++) {
      const wh = wheels[i], lx = wh.sx * C.hx, ly = C.top, lz = wh.sz * C.hz, rx = R[0] * lx + R[1] * ly + R[2] * lz, ry = R[3] * lx + R[4] * ly + R[5] * lz, rz = R[6] * lx + R[7] * ly + R[8] * lz, hx = p[0] + rx, hy = p[1] + ry, hz = p[2] + rz;
      T.surface(hx, hz, o); if (C.R > .36) patch(T, hx, hz, f, C.R * .6, o); const up = Math.max(.25, u[1]), dist = (hy - o.h) * o.ny / Math.max(.3, u[0] * o.nx + u[1] * o.ny + u[2] * o.nz), L = C.rest + C.R, comp = L - dist; wh.d = o.d; this.maxd = Math.max(this.maxd, o.d);
      const cvel = clamp((comp - wh.comp) / dt, -6, 6); wh.comp = comp; wh.gx = hx - u[0] * Math.min(dist, L); wh.gy = hy - u[1] * Math.min(dist, L); wh.gz = hz - u[2] * Math.min(dist, L);
      wh.y = clamp(C.top - C.rest + Math.max(comp, -(C.droop || .02)), C.wy[0], C.wy[1]); // ko'rinish: g'ildirak markazi balandligi
      if (comp <= 0 || u[1] < .1) { wh.contact = false; wh.fz = 0; wh.slip = 0; wh.om += (this.throttle * 60 - wh.om) * dt; wh.spin += wh.om * dt; continue; }
      let fz = C.kS * comp + C.cS * cvel + (comp > C.bump ? (comp - C.bump) * 130000 * K : 0); fz = clamp(fz, 0, 26000 * K); wh.contact = true; wh.fz = fz; nC++; gx += o.nx; gy += o.ny; gz += o.nz;
      const road = clamp((T.half + .9 - o.d) / 1.2, 0, 1), mu = (.76 + .40 * road) * this.grip; off += (1 - road) / 4;
      const cx = wh.gx - p[0], cy = wh.gy - p[1], cz = wh.gz - p[2]; const ax = v[0] + w[1] * cz - w[2] * cy, ay = v[1] + w[2] * cx - w[0] * cz, az = v[2] + w[0] * cy - w[1] * cx;
      const st = wh.sz < 0 ? this.steer : 0, cs = Math.cos(st), sn = Math.sin(st); let dx = f[0] * cs + r[0] * sn, dy = f[1] * cs + r[1] * sn, dz = f[2] * cs + r[2] * sn; let dn = dx * o.nx + dy * o.ny + dz * o.nz; dx -= o.nx * dn; dy -= o.ny * dn; dz -= o.nz * dn; let l = 1 / Math.hypot(dx, dy, dz); dx *= l; dy *= l; dz *= l;
      const sx = dy * o.nz - dz * o.ny, sy = dz * o.nx - dx * o.nz, sz = dx * o.ny - dy * o.nx;    // yon yo'nalish (o'ng)
      const vl = ax * dx + ay * dy + az * dz, vs = ax * sx + ay * sy + az * sz, cap = Math.max(1, mu * fz * 1.02); const rear = wh.sz > 0;
      let fx = drive * (rear ? .29 : .21) - Math.sign(vl) * Math.min(brk * (rear ? .19 : .31), Math.abs(vl) * m / 4 / dt) - vl * (1 - road) * 16 - Math.sign(vl) * Math.min(C.roll / 4 * (1 + 2.6 * (1 - road)), Math.abs(vl) * m / 4 / dt), fy; const locked = this.hand > .5 && rear; let sl = 0;
      if (locked) { const s = Math.hypot(vl, vs) + .3; const q = Math.min(cap * (this.player ? .34 : .74), s * m / 4 / dt * .5); fx = -vl / s * q; fy = -vs / s * q; sl = clamp(s / 8, 0, 1); }
      else { const over = Math.abs(fx) / cap; if (over > 1) { fx = Math.sign(fx) * cap * .92; sl = clamp((over - 1) * 1.5, .25, 1); } const al = Math.atan2(vs, Math.abs(vl) + 1.0), av = Math.sqrt(Math.max(.16, 1 - (fx / cap) ** 2 * .82)); fy = -Math.sign(vs) * Math.min(cap * slipCurve(al) * av * (rear ? 1.02 : 1.05), Math.abs(vs) * m / 4 / dt * .6); sl = Math.max(sl, clamp((Math.abs(al) - .12) * 2.6 * clamp(sp / 6, 0, 1), 0, 1)); }
      wh.slip = sl; slipSum += sl; const tw = locked ? 0 : vl / C.R * (1 + (sl > .3 && this.throttle > .3 && sp < 20 ? sl * .6 : 0)); wh.om += (tw - wh.om) * Math.min(1, dt * 25); wh.spin += wh.om * dt;
      const Fx = o.nx * fz + dx * fx + sx * fy, Fy = o.ny * fz + dy * fx + sy * fy, Fz = o.nz * fz + dz * fx + sz * fy; F[0] += Fx; F[1] += Fy; F[2] += Fz;
      const Tx = dx * fx + sx * fy, Ty = dy * fx + sy * fy, Tz = dz * fx + sz * fy, hF = .42;    // ag'darilishni yumshatish: yelka qisqartirilgan
      const qx = cx - u[0] * -(1 - hF) * .0, by = cy + C.ly; tx += cy * o.nz * fz - cz * o.ny * fz + by * Tz - cz * Ty; ty += cz * o.nx * fz - cx * o.nz * fz + cz * Tx - cx * Tz; tz += cx * o.ny * fz - cy * o.nx * fz + cx * Ty - by * Tx;
    }
    this.locate(); this.offroad = off; this.slip = slipSum / 4;
    // og'irlik markazi balandligi ~.45: kuzov nuqtalari yerga tegsa
    const cg = .42; tx += 0;
    for (let i = 0; i < 6; i++) { const B = C.body, lx = (i % 2 ? 1 : -1) * B.x, lz = B.z[i >> 1], top = u[1] < .5, ly = top ? B.top : B.bot, rx = R[0] * lx + R[1] * ly + R[2] * lz, ry = R[3] * lx + R[4] * ly + R[5] * lz, rz = R[6] * lx + R[7] * ly + R[8] * lz, g = T.ground(p[0] + rx, p[2] + rz), pen = g - (p[1] + ry); if (pen > 0) { const vy = v[1] + w[2] * rx - w[0] * rz, N = clamp((pen * 60000 - vy * 4000) * K, 0, 40000 * K), vx = v[0] + w[1] * rz - w[2] * ry, vz = v[2] + w[0] * ry - w[1] * rx, s = Math.hypot(vx, vz) + .5; F[0] -= vx / s * N * .4; F[1] += N; F[2] -= vz / s * N * .4; tx += ry * (-vz / s * N * .4) - rz * N; ty += rz * (-vx / s * N * .4) - rx * (-vz / s * N * .4); tz += rx * N - ry * (-vx / s * N * .4); if (N > 14000 * K) this.impactAcc = Math.max(this.impactAcc, N / 60000 / K); } }
    // aerodinamika
    const dr = C.drag * sp * (1 + (T.T.sand || 0) * C.sink * Math.min(1, nC / 2)); F[0] -= dr * v[0]; F[1] -= dr * v[1] + sp * sp * .35 * K; F[2] -= dr * v[2];
    if (nC === 0) { this.air += dt; tx -= w[0] * 900 * C.Ix / 1250; tz -= w[2] * 900 * C.Iz / 460; const lx = u[2] * 0 - 0; tx += -(-u[2]) * -900 * 0; } else { if (this.air > .22) this.landing = Math.min(1, this.air * .8); if (this.air > .15 && !(this.landT > 0)) this.landT = HANDLING.land; this.air = 0; }
    this.nC = nC;
    // qo'ngandan keyin prujinadek qaytib sakramaydi: yerdan uzoqlashish tezligi so'ndiriladi, rul shu zahoti ishlaydi
    if (nC) { const l = Math.hypot(gx, gy, gz) || 1; this.gn = [gx / l, gy / l, gz / l]; } if (this.landT > 0) { this.landT -= dt; const g = this.gn; if (g) { const up = v[0] * g[0] + v[1] * g[1] + v[2] * g[2]; if (up > .25) { const q = (up - .25) * Math.min(1, dt * 22); for (let i = 0; i < 3; i++) v[i] -= g[i] * q; } } }
    // havoda burun uchish yo'nalishiga qaraydi: qiyshiq qo'nmaydi
    if (!nC && this.player && vf > 6) { const yr = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], t2 = C.Iy * clamp(-beta * 3 - yr, -3, 3) * 7; tx += u[0] * t2; ty += u[1] * t2; tz += u[2] * t2;
      // sakraganda ham yo'l egriligi bo'ylab uchadi: do'nglikdan keyin chetga tushib qolmaydi
      if (this.assist && T.k && this.hand < .5 && this.surf.d < T.half + 12) { const ln = this.help(dt, vf, sp, 0, this.grip, 0, false, 0), k = T.k[Math.max(0, Math.min(T.n - 1, this.surf.i))], a = clamp(vf * k * .85 - ln * .6, -1.3, 1.3) * dt, c = Math.cos(a), n = Math.sin(a), x = v[0], z = v[2]; v[0] = x * c - z * n; v[2] = x * n + z * c; } }
    // yo'nalish bo'yicha barqarorlik
    if (this.loose > 0) this.loose -= dt; else if ((nC || this.landT > 0 && !this.assist) && this.player) this.arcade(dt, beta, vf, vr, sp, f, r, Math.max(nC, 1) / 4, 1 - off, t => { tx += u[0] * t; ty += u[1] * t; tz += u[2] * t; });
    else if (nC) { const yr = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], hb = this.hand > .5, lim = (hb ? 2.9 : 13.8 / Math.max(vf, 5)), want = -clamp(Math.max(vf, 0) * Math.tan(this.steer) / C.wb, -lim, lim), over = clamp((Math.abs(beta) - (hb ? 1.0 : .48)) * 2.2, 0, 1) * Math.sign(beta), k = (hb ? 1.8 : 9) * clamp(sp / 5, 0, 1) * nC / 4, ty2 = C.Iy * ((want - yr) * k - over * 7 * (hb ? .5 : 1)); tx += u[0] * ty2; ty += u[1] * ty2; tz += u[2] * ty2; }
    for (let i = 0; i < 3; i++) v[i] += F[i] / m * dt; this.torque(tx, ty, tz, dt); const damp = 1 - (nC ? 1.0 : .25) * dt; const wy = w[1]; w[0] *= damp - .8 * dt; w[2] *= damp - .8 * dt; w[1] = wy * (1 - .35 * dt); for (let i = 0; i < 3; i++) w[i] = clamp(w[i], -6, 6);
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt; const [qx, qy, qz, qw] = this.q, hx = w[0] * dt / 2, hy = w[1] * dt / 2, hz = w[2] * dt / 2; const q = [qx + hx * qw + hy * qz - hz * qy, qy + hy * qw + hz * qx - hx * qz, qz + hz * qw + hx * qy - hy * qx, qw - hx * qx - hy * qy - hz * qz], l = 1 / Math.hypot(...q); this.q = q.map(a => a * l); this.rot();
    if (this.colliders) this.collide(); this.upside = this.R[4] < .3 && sp < 3 ? this.upside + dt : 0;
    // aylanishlar (rpm)
    const wheelspin = slipSum > 1.4 && this.throttle > .5 && sp < 14; const want = this.shift > 0 ? rt * .8 : Math.max(this.throttle > .1 && kmh < 14 ? 3400 * this.throttle : 950, wheelspin ? Math.min(6900, rt * 1.35 + 900) : rt); this.rpm += (Math.min(7100, want) - this.rpm) * Math.min(1, dt * 11);
    if (this.impactAcc > 0) { this.impact = Math.max(this.impact, this.impactAcc); this.impactAcc = 0; }
  }
  // O'yinchi mashinasi uchun arkada qatlami: rulga darrov bo'ysunish + boshqariladigan drift
  arcade(dt, beta, vf, vr, sp, f, r, gnd, road, yawTorque) {
    let S = this.inSteer; if (this.wear > 0) { this.sS = (this.sS || 0) + (S - (this.sS || 0)) * Math.min(1, dt * (16 - 12.5 * this.wear)); S = Math.max(-1, Math.min(1, this.sS * (1 - .45 * this.wear) + (this.pull || 0) * Math.min(1, vf / 12))); } if (!this.assist && gnd > 0) gnd = Math.max(HANDLING.hold, gnd); const aS = Math.abs(S), { v, w, R } = this, hb = this.hand > .5, g = this.grip; if (vf < 1) { this.drift = 0; const yr = w[0] * R[1] + w[1] * R[4] + w[2] * R[7]; yawTorque(this.C.Iy * (-vf * Math.tan(this.steer) / this.C.wb - yr) * 6 * gnd); return; }
    // drift holati: qo'l tormozi yoki katta burchak + gaz bilan yoqiladi, rul qo'yib yuborilsa so'nadi
    let D = this.drift || 0; if (hb && vf > 6 && aS > .2) D += 7 * dt; else if (Math.abs(beta) > .46 && this.throttle > .4 && aS > .35 && beta * S < 0) D += 1.6 * dt; else D -= (aS < .2 ? 3.2 : .9) * dt; D = this.drift = clamp(D, 0, 1);
    // tezlikka mos burilish: tezlik oshgani sari yon kuch ham oshadi, o'rta burilish 160-170 da, shpilka ~100 da o'tiladi
    const latA = 26 + clamp(vf - 12, 0, 24) * 1.6; let lane = 0, gain = 1; this.cut = 1; const T = this.track;
    if (this.assist && T.v) { lane = this.help(dt, vf, sp, latA, g, D, hb, gnd);
      // rul ortiqcha ushlab turilsa ham mashina yo'lga ko'ndalang bo'lib qolmaydi (qo'l tormozi bosilsa cheklov yo'q)
      if (!hb && this.surf.d < T.half + 12 && vf > 10) { const h = T.h[Math.max(0, Math.min(T.n - 1, Math.floor((this.surf.s + vf * .22) / 2)))], e = Math.atan2(f[0] * Math.cos(h) + f[2] * Math.sin(h), f[0] * Math.sin(h) - f[2] * Math.cos(h)), q = clamp((vf - 10) / 10, 0, 1); if (Math.abs(e) < 1.4) { if (e * S > 0) S *= 1 - q * clamp((Math.abs(e) - .16) / .26, 0, 1); else if (S) { gain = 1 + q * clamp(Math.abs(e) - .2, 0, .8) * 1.1; const x = vf - Math.max(14, this.limV * (1 - .45 * clamp(Math.abs(e) - .35, 0, 1))); if (x > 0) { const a = Math.min(14, x * 3) * dt / sp; for (let i = 0; i < 3; i++) v[i] -= v[i] * a; } } lane -= q * Math.sign(e) * clamp((Math.abs(e) - .34) * 3.2, 0, 1.6); } } }
    const ag = this.C.agil || 1, TURN = this.assist ? 1 : HANDLING.turn, yMax = Math.min(vf * .32, 2.5 * (this.assist ? 1 : 1.12), 46 * TURN / (vf + 7)) * (1 + .22 * D) * ag, kc = T.k && this.surf.d < T.half + 12 ? T.k[Math.min(T.n - 1, Math.floor((this.surf.s + vf * .14) / 2))] : 0, yT = S * kc > 0 ? Math.max(yMax, Math.min(3.1, vf * Math.abs(kc) * 1.25)) * gain : yMax, bMax = .40 + .42 * D, yr = w[0] * R[1] + w[1] * R[4] + w[2] * R[7], over = clamp((Math.abs(beta) - bMax) * 3, 0, 1.4) * Math.sign(beta), rec = -beta * (3.4 - 2.9 * Math.min(1, aS * 1.6)); // rul qo'yilsa mashina o'zi to'g'rilanadi
    yawTorque(this.C.Iy * clamp(-S * yT * (S * lane > 0 ? 1 - Math.min(.9, Math.abs(lane) * 1.5) : 1) + lane + rec - over * 2.4 - yr, -5, 5) * (this.assist ? 13 : HANDLING.response) * gnd);
    // harakat yo'nalishini mashina qaragan tomonga burish: tezlik yo'qolmaydi, burilish radiusi kichrayadi
    const rate = Math.min(Math.abs(beta) * ((this.assist ? 2.9 : HANDLING.grip * (1 - .68 * D)) + 4.6 * clamp((vf - 14) / 18, 0, 1) - .9 * D), latA * TURN * g * ag / Math.max(vf, 5)) * (this.assist ? .62 + .38 * road : HANDLING.offroad + (1 - HANDLING.offroad) * road) * Math.max(.65, gnd), d = Math.sign(beta) * Math.min(Math.abs(beta), rate * dt), c = Math.cos(d), n = Math.sin(d), pf = vf * c + vr * n, pr = vr * c - vf * n; for (let i = 0; i < 3; i++) v[i] += f[i] * (pf - vf) + r[i] * (pr - vr);
    // kuchli tormoz: yo'lga bog'liq emas, faqat pedalga
    if (!this.assist && vf > 1.5) { const a = (this.brake * HANDLING.brake * (.7 + .3 * road) + (this.throttle < .05 && this.brake < .1 && vf > 7 ? HANDLING.coast : 0)) * gnd; if (a > 0) { const q = Math.min(1, a * dt / sp); for (let i = 0; i < 3; i++) v[i] -= v[i] * q; } }
    // rul qattiq burilganda old g'ildiraklar tormozlaydi: tezlik biroz tushib, mashina burilishga kiradi (yo'lga bog'liq emas, faqat rulga)
    if (!this.assist && aS > .4 && vf > HANDLING.scrubFrom && !hb) { const a = Math.min(HANDLING.scrub, (vf - HANDLING.scrubFrom) * .9) * ((aS - .4) / .6) * gnd * dt / sp; for (let i = 0; i < 3; i++) v[i] -= v[i] * a; }
    if (Math.abs(beta) > .18 && this.throttle > .3 && sp > 5) { const a = 3.4 * this.throttle * Math.min(1, (Math.abs(beta) - .18) * 4) * road * dt / sp; for (let i = 0; i < 3; i++) v[i] += v[i] * a; }
  }
  // burilish yordami: 1) oldindagi burilishga sig'adigan tezlikkacha o'zi sekinlashadi, 2) yo'l chetiga olib ketayotganda yumshoq qaytaradi
  help(dt, vf, sp, latA, g, D, hb, gnd) {
    const T = this.track, S = this.surf, v = this.v; if (S.d > T.half + 14 || vf < 8) return 0; const DEC = 15, A = (T.T.rough ? 34 : T.half < 4.2 ? 48 : 64) * .76 * g * Math.min(1, this.C.agil || 1); let lim = 1e9; const far = Math.min(170, vf * vf / (2 * DEC) + vf * .2), N = T.n - 1, K = x => T.k[Math.max(0, Math.min(N, Math.floor(x / 2)))];
    for (let d = 0; d < far; d += 5) { const x = S.s + d, k = Math.abs(K(x - 8) + 2 * K(x - 4) + 2 * K(x) + 2 * K(x + 4) + K(x + 8)) / 8; if (k < .003) continue; const l = Math.sqrt(A * (1 / k + T.half * .5) + 2 * DEC * Math.max(0, d - vf * .08)); if (l < lim) lim = l; } lim *= this.pace; this.limV = lim;
    if (vf > lim) this.cut = clamp(1 - (vf - lim) * .6, .05, 1); if (vf > lim && gnd > .2) { const a = Math.min(19, (vf - lim) * 3.6) * dt / sp; for (let i = 0; i < 3; i++) v[i] -= v[i] * a; }
    if (hb || D > .8) return 0;  const q = Math.min(T.n - 1, Math.floor((S.s + vf * .25) / 2)), h = T.h[q], vl = v[0] * Math.cos(h) + v[2] * Math.sin(h), lp = S.lat + vl * .60, e = T.half * .50, o = lp > e ? lp - e : lp < -e ? lp + e : 0; return clamp(o * .34, -1.3, 1.3) * clamp((vf - 8) / 10, 0, 1);
  }
  hitCircle(cx, cz, rad, rest = .22, vx0 = 0, vz0 = 0, mshare = 1, kind = 'obj') { // XZ tekislikda quti-aylana
    const { p, R, v, w } = this, dx = cx - p[0], dz = cz - p[2]; const C = this.C; if (dx * dx + dz * dz > (C.bz + .3 + rad) ** 2) return 0; let rx = R[0], rz = R[6], l = 1 / Math.hypot(rx, rz); rx *= l; rz *= l; let bx = -rz, bz = rx; // orqa yo'nalish ~ +Z lokal
    if (bx * R[2] + bz * R[8] < 0) { bx = -bx; bz = -bz; } const lx = dx * rx + dz * rz, lz = dx * bx + dz * bz, qx = clamp(lx, -C.bx, C.bx), qz = clamp(lz, -C.bz, C.bz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), pen; if (d > rad) return 0;
    if (d < 1e-4) { const a = C.bx - Math.abs(lx), b = C.bz - Math.abs(lz); if (a < b) { ex = Math.sign(lx); ez = 0; pen = a + rad; } else { ex = 0; ez = Math.sign(lz); pen = b + rad; } } else { ex /= d; ez /= d; pen = rad - d; }
    const nx = -(ex * rx + ez * bx), nz = -(ex * rz + ez * bz), cxw = qx * rx + qz * bx, czw = qx * rz + qz * bz; p[0] += nx * pen * mshare; p[2] += nz * pen * mshare; const vx = v[0] + w[1] * czw - vx0, vz = v[2] - w[1] * cxw - vz0, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const rn = czw * nx - cxw * nz, im = 1 / C.mass + rn * rn / C.Iy, j = -(1 + rest) * vn / im * mshare, tx = vx - vn * nx, tz = vz - vn * nz, tl = Math.hypot(tx, tz) + 1e-6, jf = Math.min(.35 * j, tl * C.mass * .3); this.addImpulse(nx * j - tx / tl * jf, Math.min(-vn, 6) * 40, nz * j - tz / tl * jf, cxw * .8, 0, czw * .8); const H = this.hitLog; if (!H || -vn > H.vn) this.hitLog = { vn: -vn, nx, nz, x: p[0] + cxw, z: p[2] + czw, y: p[1] + (C.body.bot + C.body.top) * .4, lx: qx, lz: qz, tan: tl, kind, sp: Math.max(Math.hypot(vx + vx0, vz + vz0), Math.hypot(vx0, vz0)) }; if (tl > 2) this.rub = { t: .12, v: tl, x: p[0] + cxw, z: p[2] + czw }; const s = Math.min(1, -vn / 13); this.impactAcc = Math.max(this.impactAcc, s); return s;
  }
  collide() { const { grid, C } = this.colliders, a = Math.floor(this.p[0] / C), b = Math.floor(this.p[2] / C); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get((a + i + 4096) * 8192 + b + j + 4096); if (l) for (const c of l) if (Math.abs(c[3] - this.p[1]) < 3.4) this.hitCircle(c[0], c[1], c[2]); } }
}
export function makeColliders(list) { const C = 8, grid = new Map(); for (const c of list) { const k = (Math.floor(c[0] / C) + 4096) * 8192 + Math.floor(c[1] / C) + 4096; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(c); } return { C, grid }; }
export function collideCars(a, b, bKinematic) { // b: Vehicle yoki {p,R,v}
  if (Math.abs(a.p[1] - b.p[1]) > 2.2) return 0; let m = 0; const share = bKinematic ? 1 : .5, A = a.C || CAR, Bc = b.C || CAR; for (const z of Bc.cz) { const bx = b.p[0] + b.R[2] * z, bz = b.p[2] + b.R[8] * z; m = Math.max(m, a.hitCircle(bx, bz, Bc.cr, .12, b.v[0], b.v[2], share, 'car')); } if (!bKinematic) for (const z of A.cz) { const ax = a.p[0] + a.R[2] * z, az = a.p[2] + a.R[8] * z; m = Math.max(m, b.hitCircle(ax, az, A.cr, .12, a.v[0], a.v[2], share, 'car')); } return m;
}
