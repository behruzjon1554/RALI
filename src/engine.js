// Motor ovozlari: har silindr zarbasi yonish tartibi bo'yicha hisoblanadi (yozib olingan fayl yo'q).
// Har motor uchun uch xil aylanishda tayyor halqa qilinadi va rpm bo'yicha aralashtiriladi
const TAU = 6.2832, BASE = [1300, 2900, 5400];
const even = n => Array.from({ length: n }, (_, i) => i / n);
// fire: 720 daraja ichida yonish lahzalari; bank: chiqish quvuri; g: quvurlar kuchi; f: quvur aks-sadosi; k: ohang; w: hushtak [nisbat, kuch]; hard: qattiqlik; pr: "prrrr" ohangi
const V8X = { fire: even(8), bank: [0, 1, 0, 1, 1, 0, 1, 0], g: [1, .70], f: [[96, 236, 550], [82, 205, 520]] };
export const ENG = {
  car: { vol: 1.12, fire: even(4), bank: [0, 0, 0, 0], g: [1], f: [[118, 300, 760]], k: 1, w: [.31, .5], hard: 1.15, pr: 1.15 },                                                    // R4 turbo
  trophy: { vol: 1.08, ...V8X, k: .92, w: [0, 0], hard: 1, pr: .85 },                                                                                                          // V8 6.3 atmosfera
  raid: { ...V8X, g: [1, .78], k: .97, w: [.235, 1], hard: 1.1, pr: .9 },                                                                                           // V8 5.5 kompressor
  truck: { vol: 1.18, fire: even(6), bank: [0, 0, 0, 1, 1, 1], g: [1, .88], f: [[66, 150, 390], [60, 138, 360]], k: .62, w: [.50, .9], hard: 1.25, pr: .62, knock: .5 },         // R6 dizel turbo
  wrc: { vol: 0.9, fire: even(4), bank: [0, 0, 0, 0], g: [1], f: [[132, 345, 880]], k: 1.1, w: [.34, .8], hard: 1.4, pr: 1.3 },                                               // R4 turbo, poyga
  sedan: { vol: 1.2, fire: even(4), bank: [0, 1, 1, 0], g: [1, .8], f: [[104, 262, 640], [96, 246, 600]], k: .98, w: [0, 0], hard: .95, pr: 1 },                               // R4 karbyurator
  coupe: { vol: 0.9, fire: even(5), bank: [0, 0, 0, 0, 0], g: [1], f: [[112, 278, 700]], k: 1.04, w: [.29, .8], hard: 1.3, pr: 1.1 },                                          // R5 turbo (B guruh)
  rallycross: { vol: 0.95, fire: even(4), bank: [0, 1, 0, 1], g: [1, .84], f: [[126, 322, 940], [118, 305, 900]], k: 1.16, w: [.38, 1], hard: 1.6, pr: 1.4 },                   // R4 katta turbo
  buggy: { vol: 1.03, fire: even(6), bank: [0, 1, 0, 1, 0, 1], g: [1, .74], f: [[106, 270, 660], [94, 240, 610]], k: 1, w: [.27, .7], hard: 1.2, pr: 1 },                       // V6 biturbo
  ssv: { vol: 1.35, fire: even(3), bank: [0, 0, 0], g: [1], f: [[124, 316, 790]], k: 1.12, w: [.33, .6], hard: 1.2, pr: 1.2 },                                                 // R3 turbo
  jeep: { vol: 0.96, fire: even(6), bank: [0, 0, 0, 0, 0, 0], g: [1], f: [[92, 224, 540]], k: .88, w: [0, 0], hard: .95, pr: .88 },                                            // R6 atmosfera
  estate: { vol: 1.24, fire: [0, .235, .5, .735], bank: [0, 1, 1, 0], g: [1, .62], f: [[102, 256, 620], [78, 198, 500]], k: 1.02, w: [.28, .6], hard: 1.15, pr: 1.05 },         // bokser 4, turbo
  mini: { vol: 1.04, fire: even(4), bank: [0, 0, 1, 1], g: [1, .9], f: [[138, 352, 840], [130, 336, 800]], k: 1.14, w: [0, 0], hard: 1.05, pr: 1.25 },                          // kichik R4
};
// bitta silindr zarbasi: bosim sakrashi + quvur aks-sadosi
const pulse = (sr, [f1, f2, f3], hi, knock, rnd) => { const m = (.055 * sr) | 0, o = new Float32Array(m); for (let i = 0; i < m; i++) { const t = i / sr; o[i] = Math.min(1, t / .0007) * (Math.exp(-t / .0032) * (1.1 - t / .004) + .62 * Math.exp(-t / .016) * Math.sin(TAU * f1 * t) + .30 * Math.exp(-t / .009) * Math.sin(TAU * f2 * t) + (.05 + .10 * hi) * Math.exp(-t / .0035) * Math.sin(TAU * f3 * t) + .035 * Math.exp(-t / .004) * (rnd() - .5) + knock * .4 * Math.exp(-t / .0016) * Math.sin(TAU * 1450 * t)); } return o; };
const lcg = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function loop(ctx, rpm, E) {
  const sr = ctx.sampleRate, T = 120 / rpm, N = E.fire.length, CYC = Math.max(14, Math.round(90 / N)), n = Math.round(T * CYC * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), rnd = lcg(5), P = E.f.map(f => [0, 1, 2].map(() => pulse(sr, f, rpm / 6000, E.knock || 0, rnd)));
  for (let c = 0; c < CYC; c++) for (let k = 0; k < N; k++) { const L = E.bank[k], p = P[L][rnd() * 3 | 0], A = E.g[L] * (.93 + rnd() * .14), i0 = Math.round(((c + E.fire[k]) * T + (rnd() - .5) * T * .004 + (L ? T * .012 : 0)) * sr); for (let i = 0; i < p.length; i++) d[((i0 + i) % n + n) % n] += p[i] * A; }
  let av = 0, e = 0; for (let i = 0; i < n; i++) av += d[i]; av /= n; for (let i = 0; i < n; i++) { d[i] -= av; e += d[i] * d[i]; } const g = .22 / Math.sqrt(e / n); for (let i = 0; i < n; i++) d[i] *= g; return b;
}
// uzatma almashganda "prrrr": tez-tez keladigan yumshoq otilishlar, oxiriga borib siyraklashadi va so'nadi
function prrr(ctx, E) {
  const sr = ctx.sampleRate, D = .42, n = (sr * D) | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), rnd = lcg(11), q = E.pr, F = [125 * q, 310 * q, 640 * q]; let t = .012, i = 0;
  while (t < D - .07) { const env = Math.min(1, .55 + i * .22) * Math.pow(1 - t / D, 1.15), A = env * (.85 + rnd() * .3), i0 = (t * sr) | 0, m = Math.min(n - i0, (.05 * sr) | 0); for (let j = 0; j < m; j++) { const x = j / sr; d[i0 + j] += A * Math.min(1, x / .0009) * (.75 * Math.exp(-x / .011) * Math.sin(TAU * F[0] * x) + 1.0 * Math.exp(-x / .0085) * Math.sin(TAU * F[1] * x) + .85 * Math.exp(-x / .005) * Math.sin(TAU * F[2] * x) + .16 * Math.exp(-x / .004) * (rnd() * 2 - 1)); } t += (.0235 + i * .0011) * (.94 + rnd() * .12); i++; }
  let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let j = 0; j < n; j++) d[j] *= .9 / pk; return b;
}
export class Engine {
  constructor(ctx, out, id) {
    this.ctx = ctx; this.id = id; const E = this.E = ENG[id] || ENG.wrc, sum = this.sum = ctx.createGain(), sh = ctx.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 2.6 * E.hard + .22) - Math.tanh(.22); } sh.curve = cv; sh.oversample = '2x';
    this.L = BASE.map(r => { const s = ctx.createBufferSource(); s.buffer = loop(ctx, r, E); s.loop = true; const g = ctx.createGain(); g.gain.value = 0; s.connect(g).connect(sum); s.start(); return { s, g, r }; });
    // body, pres: telefon karnayi past tovushni chiqarmaydi, motorni o'rta garmonikalari eshittiradi
    const f = (type, fr, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = fr; if (q) b.Q.value = q; if (g != null) b.gain.value = g; return b; }, z = this.z = ctx.createGain(); this.lp = f('lowpass', 900, .6); this.out = ctx.createGain(); this.out.gain.value = 0; [sum, sh, f('highpass', 34, .7), f('lowshelf', 130, 0, 1), f('peaking', 620, .8, 9), f('peaking', 1250, .9, 6), f('peaking', 3400, .9, -6), this.lp, this.out, z, out].reduce((a, b) => a.connect(b));
    this.bb = prrr(ctx, E); const n = (ctx.sampleRate * .16) | 0, pb = this.pb = ctx.createBuffer(1, n, ctx.sampleRate), d = pb.getChannelData(0); for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; d[i] = Math.exp(-t / .012) * (Math.random() * 2 - 1) * .8 + Math.exp(-t / .035) * Math.sin(TAU * 135 * E.pr * t) * .7 + Math.exp(-t / .02) * Math.sin(TAU * 540 * E.pr * t) * .4; } this.pg = ctx.createGain(); this.pg.connect(f('lowpass', 2400, .8)).connect(z);
    this.w = ctx.createOscillator(); this.w.type = 'sine'; this.wg = ctx.createGain(); this.wg.gain.value = 0; this.w.connect(this.wg).connect(z); this.w.start(); this.pop = 0; // turbina / kompressor hushtagi
  }
  play(b, at, v, r = 1) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(this.pg); s.start(this.ctx.currentTime + at); }
  // yuqori uzatma: "prrrr"; motor aylanishiga qarab ozgina baland-past
  shift(rpm, thr, inside) { this.pop = this.ctx.currentTime + .3; this.duck = this.ctx.currentTime + .24; this.play(this.bb, .015, (inside ? 1.25 : 1.7) * (.55 + .45 * thr), .92 + .16 * Math.min(1, rpm / 7000) + Math.random() * .05); }
  // thr: motorga tushayotgan yuk, gas: pedal (uzatma almashganda thr tushadi, gas emas)
  set(rpm, thr, gas, inside, on) {
    if (!isFinite(rpm) || !isFinite(thr)) return; const E = this.E, T = this.ctx.currentTime, s = (p, x, c = .05) => p.setTargetAtTime(x, T, c), r = Math.max(700, rpm) * E.k;
    if (on) { if (this.pt > .6 && gas < .25 && rpm > 3000 && T - this.pop > .35) { this.pop = T; const n = 2 + Math.random() * 4 * Math.min(1, rpm / 5500) | 0, V = inside ? .16 : .24; let a = .04; for (let i = 0; i < n; i++) { this.play(this.pb, a, V * (.5 + Math.random() * .6), .75 + Math.random() * .6); a += .045 + Math.random() * .10; } } this.pt = gas > (this.pt || 0) ? gas : (this.pt || 0) * .9 + gas * .1; }
    this.th = (this.th ?? 0) + (thr - (this.th ?? 0)) * .45; const q = this.th, x = Math.log(r), W = this.L.map((l, i) => { const a = Math.log(BASE[i - 1] ?? BASE[0] / 3), b = Math.log(l.r), c = Math.log(BASE[i + 1] ?? BASE[2] * 3); return x < b ? i ? Math.max(0, (x - a) / (b - a)) : 1 : i < 2 ? Math.max(0, (c - x) / (c - b)) : 1; });
    s(this.sum.gain, .75 + 1.15 * q, .04); this.L.forEach((l, i) => { s(l.s.playbackRate, r / l.r, .03); s(l.g.gain, Math.sin(Math.min(1, W[i]) * Math.PI / 2), .04); }); s(this.lp.frequency, (inside ? 1100 : 1500) + r * (inside ? .14 : .22) + q * (inside ? 900 : 1700), .06); const dk = T < (this.duck || 0) ? .20 : 1; s(this.out.gain, on ? dk * (.17 + .10 * q + .03 * Math.min(1, r / 6000)) * (inside ? .9 : 1) * (E.vol || 1) : 0, dk < 1 ? .018 : .06);
    s(this.w.frequency, 180 + r * (E.w[0] || .2), .04); s(this.wg.gain, on ? .0055 * E.w[1] * q * Math.min(1, r / 5000) : 0, .12);
  }
  mute() { for (const g of [this.out.gain, this.wg.gain]) g.setTargetAtTime(0, this.ctx.currentTime, .05); }
  close() { for (const l of this.L) l.s.stop(); this.w.stop(); this.z.disconnect(); }
}
