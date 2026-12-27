// Muxlislar qichqirig'i: ism harflarga ajratiladi, bir necha odam ovozi (formant sintezi) bir marta hisoblanib saqlanadi.
// Brauzer TTS ovozini 3D qilib bo'lmaydi, shuning uchun olomon qatlami shu yerda yasaladi, aniq ism esa TTS bilan ustiga qo'shiladi (fans.js)
import { lat } from './translit.js';
const V = { a: [760, 1250, 2550], e: [500, 1850, 2550], i: [310, 2150, 2900], o: [500, 880, 2500], u: [340, 760, 2350], "o'": [390, 820, 2400] };
// undosh: [tur, davomiyligi, shovqin chastotasi, F1, F2]
const C = { b: ['b', .055, 500, 250, 900], d: ['b', .05, 2600, 250, 1700], g: ['b', .055, 1500, 250, 1500], p: ['p', .07, 700], t: ['p', .065, 3400], k: ['p', .07, 1900], q: ['p', .07, 1200], s: ['s', .10, 5600], sh: ['s', .11, 2900], ch: ['p', .10, 3000], j: ['z', .08, 2700, 280, 1800], z: ['z', .085, 5000, 280, 1600], f: ['s', .08, 4200], v: ['z', .06, 1700, 300, 1000], x: ['s', .08, 1500], h: ['s', .06, 1100], m: ['n', .075, 0, 260, 1050], n: ['n', .07, 0, 260, 1500], r: ['r', .075, 0, 430, 1350], l: ['n', .065, 0, 350, 1150], y: ['g', .055, 0, 300, 2150], w: ['g', .055, 0, 320, 750] };
const parse = name => { const s = lat(name).replace(/[^a-z']/g, ''), o = []; for (let i = 0; i < s.length;) { const t = s.slice(i, i + 2); if (t === 'sh' || t === 'ch') { o.push(t); i += 2; } else if (t === "o'") { o.push(t); i += 2; } else { if (V[s[i]] || C[s[i]]) o.push(s[i]); i++; } } return o.length ? o : ['e', 'y']; };
// bitta odam: f0 - ohang, sp - tezlik, ft - ovoz yo'li kattaligi (erkak / ayol / bola)
function voice(out, sr, ph, at, f0, sp, ft, gain, rnd) {
  const nv = ph.filter(p => V[p]).length; let t = at, vi = 0, p0 = 0, F = [500, 1500, 2500]; const z = [0, 0, 0, 0, 0, 0], z2 = [0, 0, 0, 0]; const vib = 4.5 + rnd() * 1.5, jit = rnd() * 6;
  for (const p of ph) {
    const v = V[p], c = C[p], last = v && vi === nv - 1, D = (v ? last ? .30 : .15 : c[1]) / sp, n = D * sr | 0, tF = v || (c[3] ? [c[3], c[4], 2500] : F), i0 = t * sr | 0; if (v) vi++;
    for (let i = 0; i < n; i++) {
      const u = i / n, k = .0035; for (let q = 0; q < 3; q++) F[q] += (tF[q] - F[q]) * k * (v ? 1 : 1.6); const pr = (t - at + u * D) * sp, up = v && last ? 1.10 - .22 * u : 1 + .10 * Math.min(1, pr / .25), f = f0 * up * (1 + .018 * Math.sin(6.283 * vib * pr + jit)); p0 += f / sr; if (p0 >= 1) p0 -= 1;
      const g0 = p0 < .55 ? Math.sin(Math.PI * p0 / .55) ** 2 - .35 : -.35 - (p0 < .62 ? .5 * (1 - (p0 - .55) / .07) : 0), ns = rnd() * 2 - 1; let vo = 0, no = 0; const ed = Math.min(1, u * 8, (1 - u) * 8);
      if (v) { vo = Math.min(1, u * 14 + .4) * (last ? Math.min(1, (1 - u) * 3.2) : 1); no = .05; } else if (c[0] === 'b') { vo = .22 + .5 * u; no = u > .72 ? .5 : 0; } else if (c[0] === 'p') { no = u > .55 ? 1.0 * (1 - (u - .55) * 1.4) : 0; } else if (c[0] === 's') no = .55 * ed; else if (c[0] === 'z') { vo = .4; no = .30 * ed; } else if (c[0] === 'n') vo = .55; else if (c[0] === 'g') vo = .8; else vo = .35 + .45 * (Math.sin(6.283 * 27 * u * D * 1) > 0 ? 1 : .15);
      // uchta parallel rezonator (og'iz bo'shlig'i) + undosh shovqini uchun bittasi
      let y = 0; const e = g0 * vo + (v ? ns * .05 : 0); for (let q = 0; q < 3; q++) { const fr = Math.min(sr * .45, F[q] * ft), bw = [110, 130, 190][q] * 1.25, r = Math.exp(-Math.PI * bw / sr), a1 = 2 * r * Math.cos(6.283 * fr / sr), o = e * (1 - r) * 2.2 + a1 * z[q * 2] - r * r * z[q * 2 + 1]; z[q * 2 + 1] = z[q * 2]; z[q * 2] = o; y += o * [1, 1.15, .8][q]; }
      if (no && c) { const fr = Math.min(sr * .45, c[2]), r = Math.exp(-Math.PI * fr * .35 / sr), o = ns * no * (1 - r) * 1.6 + 2 * r * Math.cos(6.283 * fr / sr) * z2[0] - r * r * z2[1]; z2[1] = z2[0]; z2[0] = o; y += o * .8; }
      const j = i0 + i; if (j < out.length) out[j] += y * gain;
    } t += D;
  } return t;
}
const lcg = s => () => (s = (s * 16807) % 2147483647) / 2147483647, hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2147483629; return h + 1; };
// og'izdan nurlanish: past chastota pasayadi, unlilar (formantlar) ochiladi
const lips = d => { for (let k = 0; k < 2; k++) { let p = 0; const a = k ? .72 : .97; for (let i = 0; i < d.length; i++) { const v = d[i]; d[i] = v - a * p; p = v; } } let y = 0; for (let i = 0; i < d.length; i++) { y += (d[i] - y) * .62; d[i] = y; } return d; };
const norm = (d, pk = .85) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / m * 1.6) / Math.tanh(1.6) * pk; return d; };
// namunalar massivi: ism uchun k = 0..2 (ikki marta, uch marta tez, bitta cho'zilgan), qiyqiriq uchun k = 0..4
const SR = 22050;
export function nameData(nm, k) { const r = lcg(hash(nm + '|' + k)), ph = parse(nm), rep = [2, 3, 1][k], sp = [1.15, 1.5, .85][k], d = new Float32Array(SR * 3.4 | 0), base = Array.from({ length: 4 + k % 2 * 2 }, () => { const w = r() < .42; return { f: w ? 250 + r() * 90 : 150 + r() * 70, ft: w ? 1.17 : 1, d: r() * .07, g: .6 + r() * .5, s: .95 + r() * .1 }; }); for (const v of base) { let t = .02 + v.d; for (let i = 0; i < rep; i++) t = voice(d, SR, ph, t, v.f * (1 + .05 * i), sp * v.s, v.ft, v.g, r) + .09 / sp; } return norm(lips(d)); }
export function cheerData(k) { const r = lcg(97 + k * 13), sr = SR, d = new Float32Array(sr * (k === 2 ? 1.6 : 1.3) | 0); if (k < 2) for (let i = 0; i < 6; i++) voice(d, sr, k ? ['o', 'l', 'e', 'y'] : ['u', 'r', 'a', 'a'], r() * .16, 170 + r() * 200, .62 + r() * .2, 1 + r() * .18, .7, r); else if (k === 2) { for (let j = 0; j < 90; j++) { const a = r() * 1.5 * sr | 0, f = 900 + r() * 1400; for (let i = 0; i < 260 && a + i < d.length; i++) d[a + i] += (r() * 2 - 1) * Math.exp(-i / 38) * (.4 + .6 * Math.sin(6.283 * f * i / sr)); } } else if (k === 3) { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = t < .35 ? 1500 + 1700 * t / .35 : t < .5 ? 0 : 3100 - 1500 * Math.min(1, (t - .5) / .5); p += f / sr; d[i] = f && t < 1.1 ? Math.sin(6.283 * p) * .8 + (r() - .5) * .25 : 0; } } else for (let i = 0; i < 5; i++) voice(d, sr, ['v', 'o', 'y', 'y'], r() * .1, 200 + r() * 170, .8, 1.05, .7, r); if (k < 2 || k === 4) lips(d); return norm(d, k === 3 ? .4 : .8); }
// har ovoz bir marta hisoblanadi va saqlanadi; hisob alohida oqimda, o'yin kadrlari qotmaydi (tayyor bo'lmaguncha null)
export class Chants {
  constructor(ctx) { this.ctx = ctx; this.c = new Map(); this.q = new Set(); try { this.w = new Worker(new URL('./chantworker.js', import.meta.url), { type: 'module' }); this.w.onmessage = e => this.set(e.data.K, e.data.d); this.w.onerror = () => { this.w = null; for (const K of this.q) this.make(K); }; } catch { this.w = null; } for (let k = 0; k < 5; k++) this.cheer(k); }
  set(K, d) { const b = this.ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); this.c.set(K, b); this.q.delete(K); return b; }
  make(K) { return this.set(K, K[0] === '#' ? cheerData(+K[1]) : nameData(K.slice(0, -2), +K.slice(-1))); }
  get(K) { const b = this.c.get(K); if (b) return b; if (this.w === null) return this.make(K); if (!this.q.has(K)) { this.q.add(K); this.w.postMessage(K); } return null; }
  name(nm, k) { return this.get(`${nm}|${k % 3}`); }
  cheer(k) { return this.get('#' + k % 5); }
  prepare(names) { for (const n of names) for (let k = 0; k < 3; k++) this.name(n, k); }
}
