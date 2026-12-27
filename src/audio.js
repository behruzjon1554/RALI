// WebAudio sintez: dvigatel, shag'al, shamol, urilish; shturman ovozi - Web Speech API
import { t, lang } from './i18n.js';
import { Engine } from './engine.js';
export class Sound {
  constructor(set) { this.set = set; this.ok = false; this.last = 0; }
  init() {
    if (this.ok) { this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C(); this.ok = true; const M = this.master = c.createGain(); const cp = c.createDynamicsCompressor(); M.connect(cp).connect(c.destination); this.sfx = c.createGain(); this.sfx.connect(M); this.vol();
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const noise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(this.sfx); s.start(0, Math.random()); return { f: b.frequency, g: g.gain }; };
    if (this.want) this.engine(this.want); this.intake = noise('bandpass', 500, 1.2); this.gravel = noise('bandpass', 1500, .5); this.slide = noise('bandpass', 700, .9); this.wind = noise('highpass', 900, .3); this.rainN = noise('bandpass', 2600, .35); this.rainL = noise('lowpass', 420, .4); this.low = noise('lowpass', 120, .7);
  }
  // har mashinaning o'z motori; oldindan tayyorlanadi, poyga boshida qotib qolmaydi
  engine(id) { this.want = id; if (!this.ok || this.eng?.id === id) return; this.eng?.close(); this.eng = new Engine(this.ctx, this.sfx, id); }
  vol() { if (this.ok) { this.master.gain.value = this.set.volume; } }
  update(v, inside, on) {
    if (!this.ok) return; const T = this.ctx.currentTime, s = (p, x, k = .05) => p.setTargetAtTime(x, T, k), k = on ? 1 : 0, thr = v.shift > 0 ? .1 : v.throttle; this.engine(v.C?.id || 'car'); this.eng.set(v.rpm, thr, v.throttle, inside, on); s(this.intake.f, 260 + v.rpm * .18); s(this.intake.g, k * thr * .012 * (v.rpm / 7000)); const gr = v.nC ? Math.min(1, v.speed / 32) : 0, sl = v.nC ? v.slip * Math.min(1, v.speed / 8) : 0; s(this.gravel.g, k * gr * .055 * (1 - .4 * v.offroad)); s(this.gravel.f, 900 + v.speed * 40); s(this.slide.g, k * sl * .13); s(this.wind.g, k * (Math.min(1, v.speed / 70) ** 2 * .016 + (this.storm || 0) * .03)); s(this.rainN.g, this.wet ? (inside ? .05 : .11) * (on || this.wet ? 1 : 0) : 0, .2); s(this.rainL.g, this.wet ? (inside ? .16 : .06) : 0, .2); s(this.low.g, k * gr * (.35 + v.offroad * .7));
    if (v.gear !== this.gear) { if (on && v.gear > (this.gear || 1) && v.throttle > .2) this.eng.shift(v.rpm, v.throttle, inside); this.gear = v.gear; }
  }
  hit(vol, freq, dur, type = 'lowpass') { if (!this.ok) return; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = freq; const g = c.createGain(), T = c.currentTime; g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(.001, T + dur); s.connect(b).connect(g).connect(this.sfx); s.start(T, Math.random()); s.stop(T + dur); }
  // vertolyot parragi: past, bo'lib-bo'lib keladigan shovqin
  heli(k) { if (!this.ok) return; const c = this.ctx; if (!this.hl) { if (!k) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), g = c.createGain(), o = c.createOscillator(), d = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 230; f.Q.value = .8; a.gain.value = .5; o.type = 'sine'; o.frequency.value = 13; d.gain.value = .5; o.connect(d).connect(a.gain); g.gain.value = 0; s.connect(f).connect(a).connect(g).connect(this.sfx); s.start(); o.start(); this.hl = g; } this.hl.gain.setTargetAtTime(k * .16, c.currentTime, .15); }
  thunder() { if (!this.ok) return; setTimeout(() => { this.hit(.55, 120, 2.6); this.hit(.22, 420, 1.1); }, 500 + Math.random() * 900); }
  crash(k) { this.hit(.9 * k, 420, .45); this.hit(.35 * k, 2600, .18, 'bandpass'); this.tone(70, .25, .5 * k, 'sine', 30); }
  tone(f, d, v = .2, ty = 'square', f2) { if (!this.ok) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), T = c.currentTime; o.type = ty; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.001, T + d); o.connect(g).connect(this.master); o.start(T); o.stop(T + d); }
  // ---- shturman ----
  voice() { const S = window.speechSynthesis; if (!S) return null; const L = S.getVoices(), by = p => L.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(p)); const l = lang(); if (l === 'uz') { const v = by('uz'); if (v) return [v, 'uz']; const r = by('ru'); if (r) return [r, 'cyr']; const k = by('tr'); return k ? [k, 'uz'] : [L[0], 'uz']; } return [by(l) || null, l]; } // o'zbek ovozi yo'q bo'lsa: rus ovozi kirillcha matnni o'qiydi
  say(key, urgent, arg) {
    if (!this.set.codriver) return; if (this.ok) { this.tone(1250, .05, .05); this.hit(.05, 2500, .12, 'highpass'); } const S = window.speechSynthesis; if (!S) return; const vo = this.voice(); if (!vo) return; const txt = t(key, vo[1] === 'cyr' ? 'cyr' : undefined, arg); if (urgent || S.pending) S.cancel(); const u = new SpeechSynthesisUtterance(txt.toLowerCase()); if (vo[0]) { u.voice = vo[0]; u.lang = vo[0].lang; } else u.lang = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-US' }[lang()]; u.rate = 1.22; u.pitch = 1.05; u.volume = Math.min(1, this.set.volume * 1.2); S.speak(u); this.lastSaid = txt;
  }
  silence() { if (!this.ok) return; this.eng?.mute(); this.heli(0); this.storm = 0; for (const g of [this.intake.g, this.gravel.g, this.slide.g, this.wind.g, this.low.g, this.rainN.g, this.rainL.g]) g.setTargetAtTime(0, this.ctx.currentTime, .05); window.speechSynthesis?.cancel(); }
}
