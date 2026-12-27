// V8 ovozi: krestsimon tirsakli val yonish tartibi (1-5-4-8-6-3-7-2), ikki qator chiqish quvuri alohida.
// Yozib olingan fayl yo'q: har silindr zarbasi hisoblanadi, uch xil aylanishda tayyor halqa qilinib, rpm bo'yicha aralashtiriladi
const BANK = [0, 1, 0, 1, 1, 0, 1, 0], BASE = [1300, 2900, 5400], CYC = 14;
function loop(ctx, rpm) {
  const sr = ctx.sampleRate, T = 120 / rpm, n = Math.round(T * CYC * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, hi = rpm / 6000;
  for (let c = 0; c < CYC; c++) for (let k = 0; k < 8; k++) { // zarba: bosim sakrashi + quvur aks-sadosi
    const L = BANK[k], t0 = (c + k / 8) * T + (rnd() - .5) * T * .004 + (L ? T * .012 : 0), A = (L ? .70 : 1) * (.93 + rnd() * .14), f1 = L ? 82 : 96, f2 = L ? 205 : 236, f3 = 520 + rnd() * 60, m = Math.min(n, (.055 * sr) | 0), i0 = Math.round(t0 * sr);
    for (let i = 0; i < m; i++) { const t = i / sr, at = Math.min(1, t / .0007), y = at * A * (Math.exp(-t / .0032) * (1.1 - t / .004) + .62 * Math.exp(-t / .016) * Math.sin(6.2832 * f1 * t) + .30 * Math.exp(-t / .009) * Math.sin(6.2832 * f2 * t) + (.05 + .10 * hi) * Math.exp(-t / .0035) * Math.sin(6.2832 * f3 * t) + .035 * Math.exp(-t / .004) * (rnd() - .5)); d[(((i0 + i) % n) + n) % n] += y; } }
  let av = 0, pk = 0; for (let i = 0; i < n; i++) av += d[i]; av /= n; let e = 0; for (let i = 0; i < n; i++) { d[i] -= av; e += d[i] * d[i]; } const g = .22 / Math.sqrt(e / n); for (let i = 0; i < n; i++) { d[i] *= g; pk = Math.max(pk, Math.abs(d[i])); } return b;
}
export class V8 {
  constructor(ctx, out) {
    this.ctx = ctx; const sum = ctx.createGain(), sh = ctx.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 2.6 + .22) - Math.tanh(.22); } sh.curve = cv; sh.oversample = '2x';
    this.L = BASE.map(r => { const s = ctx.createBufferSource(); s.buffer = loop(ctx, r); s.loop = true; const g = ctx.createGain(); g.gain.value = 0; s.connect(g).connect(sum); s.start(); return { s, g, r }; });
    const f = (type, fr, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = fr; if (q) b.Q.value = q; if (g != null) b.gain.value = g; return b; }; this.lp = f('lowpass', 900, .6); const hp = f('highpass', 34, .7), warm = f('lowshelf', 130, 0, 1), harsh = f('peaking', 3400, .9, -6), body = f('peaking', 620, .8, 9), pres = f('peaking', 1250, .9, 6);   // body, pres: telefon karnayi past tovushni chiqarmaydi, V8 ni o'rta garmonikalari eshittiradi
    this.out = ctx.createGain(); this.out.gain.value = 0; sum.connect(sh).connect(hp).connect(warm).connect(body).connect(pres).connect(harsh).connect(this.lp).connect(this.out).connect(out);
    this.sum = sum;
    // otilish: quvurda yonib ketgan yoqilg'i (gaz qo'yib yuborilganda, uzatma almashganda)
    const n = (ctx.sampleRate * .16) | 0, pb = this.pb = ctx.createBuffer(1, n, ctx.sampleRate), d = pb.getChannelData(0); for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; d[i] = Math.exp(-t / .012) * (Math.random() * 2 - 1) * .8 + Math.exp(-t / .035) * Math.sin(6.2832 * 135 * t) * .7 + Math.exp(-t / .02) * Math.sin(6.2832 * 540 * t) * .4; } const pf = f('lowpass', 2400, .8); this.pg = ctx.createGain(); this.pg.connect(pf).connect(out);
    this.w = ctx.createOscillator(); this.w.type = 'sine'; this.wg = ctx.createGain(); this.wg.gain.value = 0; this.w.connect(this.wg).connect(out); this.w.start(); this.pop = 0; // kompressor hushtagi
  }
  bang(at, v) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.pb; s.playbackRate.value = .75 + Math.random() * .6; g.gain.value = v; s.connect(g).connect(this.pg); s.start(this.ctx.currentTime + at); }
  // k: tovush balandligi koeffitsienti (yuk mashinasi yo'g'onroq), blow: kompressor bormi
  set(rpm, thr, inside, on, k = 1, blow = 1) { if (!isFinite(rpm) || !isFinite(thr)) return;
    const now = this.ctx.currentTime; if (on) { if (this.pt > .6 && thr < .25 && rpm > 3000 && now - this.pop > .35) { this.pop = now; const n = 2 + Math.random() * 4 * Math.min(1, rpm / 5500) | 0, V = inside ? .16 : .24; let a = .04; for (let i = 0; i < n; i++) { this.bang(a, V * (.5 + Math.random() * .6)); a += .045 + Math.random() * .10; } } this.pt = thr > (this.pt || 0) ? thr : (this.pt || 0) * .9 + thr * .1; }
    const T = now, s = (p, x, c = .05) => p.setTargetAtTime(x, T, c), r = Math.max(700, rpm) * k; this.th = (this.th ?? 0) + (thr - (this.th ?? 0)) * .45; const q = this.th; this.sum.gain.setTargetAtTime(.75 + 1.15 * q, T, .04); const x = Math.log(r), W = this.L.map((l, i) => { const a = Math.log(BASE[i - 1] ?? BASE[0] / 3), b = Math.log(l.r), c = Math.log(BASE[i + 1] ?? BASE[2] * 3); return x < b ? i ? Math.max(0, (x - a) / (b - a)) : 1 : i < 2 ? Math.max(0, (c - x) / (c - b)) : 1; });
    this.L.forEach((l, i) => { s(l.s.playbackRate, r / l.r, .03); s(l.g.gain, Math.sin(Math.min(1, W[i]) * Math.PI / 2), .04); }); s(this.lp.frequency, (inside ? 1100 : 1500) + r * (inside ? .14 : .22) + q * (inside ? 900 : 1700), .06); s(this.out.gain, on ? (.17 + .10 * q + .03 * Math.min(1, r / 6000)) * (inside ? .9 : 1) : 0, .07);
    s(this.w.frequency, 180 + r * .235, .04); s(this.wg.gain, on && blow ? .0055 * q * Math.min(1, r / 5000) : 0, .12);
  }
}
