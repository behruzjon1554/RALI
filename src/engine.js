// V8 ovozi: krestsimon tirsakli val yonish tartibi (1-5-4-8-6-3-7-2), ikki qator chiqish quvuri alohida.
// Yozib olingan fayl yo'q: har silindr zarbasi hisoblanadi, uch xil aylanishda tayyor halqa qilinib, rpm bo'yicha aralashtiriladi
const BANK = [0, 1, 0, 1, 1, 0, 1, 0], BASE = [1300, 2900, 5400], CYC = 14;
function loop(ctx, rpm) {
  const sr = ctx.sampleRate, T = 120 / rpm, n = Math.round(T * CYC * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, hi = rpm / 6000;
  for (let c = 0; c < CYC; c++) for (let k = 0; k < 8; k++) { // zarba: bosim sakrashi + quvur aks-sadosi
    const L = BANK[k], t0 = (c + k / 8) * T + (rnd() - .5) * T * .004 + (L ? T * .012 : 0), A = (L ? .86 : 1) * (.93 + rnd() * .14), f1 = L ? 82 : 96, f2 = L ? 205 : 236, f3 = 520 + rnd() * 60, m = Math.min(n, (.055 * sr) | 0), i0 = Math.round(t0 * sr);
    for (let i = 0; i < m; i++) { const t = i / sr, at = Math.min(1, t / .0007), y = at * A * (Math.exp(-t / .0032) * (1.1 - t / .004) + .62 * Math.exp(-t / .016) * Math.sin(6.2832 * f1 * t) + .30 * Math.exp(-t / .009) * Math.sin(6.2832 * f2 * t) + (.05 + .10 * hi) * Math.exp(-t / .0035) * Math.sin(6.2832 * f3 * t) + .035 * Math.exp(-t / .004) * (rnd() - .5)); d[(((i0 + i) % n) + n) % n] += y; } }
  let av = 0, pk = 0; for (let i = 0; i < n; i++) av += d[i]; av /= n; let e = 0; for (let i = 0; i < n; i++) { d[i] -= av; e += d[i] * d[i]; } const g = .22 / Math.sqrt(e / n); for (let i = 0; i < n; i++) { d[i] *= g; pk = Math.max(pk, Math.abs(d[i])); } return b;
}
export class V8 {
  constructor(ctx, out) {
    this.ctx = ctx; const sum = ctx.createGain(), sh = ctx.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 1.5 + .10) - Math.tanh(.10); } sh.curve = cv; sh.oversample = '2x';
    this.L = BASE.map(r => { const s = ctx.createBufferSource(); s.buffer = loop(ctx, r); s.loop = true; const g = ctx.createGain(); g.gain.value = 0; s.connect(g).connect(sum); s.start(); return { s, g, r }; });
    const f = (type, fr, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = fr; if (q) b.Q.value = q; if (g != null) b.gain.value = g; return b; }; this.lp = f('lowpass', 900, .6); const hp = f('highpass', 34, .7), warm = f('lowshelf', 130, 0, 5), harsh = f('peaking', 2600, .9, -7); this.out = ctx.createGain(); this.out.gain.value = 0; sum.connect(sh).connect(hp).connect(warm).connect(harsh).connect(this.lp).connect(this.out).connect(out);
    this.w = ctx.createOscillator(); this.w.type = 'sine'; this.wg = ctx.createGain(); this.wg.gain.value = 0; this.w.connect(this.wg).connect(out); this.w.start(); this.pop = 0; // kompressor hushtagi
  }
  // k: tovush balandligi koeffitsienti (yuk mashinasi yo'g'onroq), blow: kompressor bormi
  set(rpm, thr, inside, on, k = 1, blow = 1) { if (!isFinite(rpm) || !isFinite(thr)) return;
    const T = this.ctx.currentTime, s = (p, x, c = .05) => p.setTargetAtTime(x, T, c), r = Math.max(700, rpm) * k; this.th = (this.th ?? 0) + (thr - (this.th ?? 0)) * .25; const q = this.th; const x = Math.log(r), W = this.L.map((l, i) => { const a = Math.log(BASE[i - 1] ?? BASE[0] / 3), b = Math.log(l.r), c = Math.log(BASE[i + 1] ?? BASE[2] * 3); return x < b ? i ? Math.max(0, (x - a) / (b - a)) : 1 : i < 2 ? Math.max(0, (c - x) / (c - b)) : 1; });
    this.L.forEach((l, i) => { s(l.s.playbackRate, r / l.r, .03); s(l.g.gain, Math.sin(Math.min(1, W[i]) * Math.PI / 2), .04); }); s(this.lp.frequency, (inside ? 420 : 620) + r * (inside ? .10 : .17) + q * (inside ? 700 : 1500), .06); s(this.out.gain, on ? (.15 + .17 * q + .05 * Math.min(1, r / 6000)) * (inside ? .9 : 1) : 0, .07);
    s(this.w.frequency, 180 + r * .235, .04); s(this.wg.gain, on && blow ? .0055 * q * Math.min(1, r / 5000) : 0, .12);
  }
}
