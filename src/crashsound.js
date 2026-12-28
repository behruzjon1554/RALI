// Avariya ovozlari: faqat haqiqiy ovoz fayllari (sounds/crash/*.mp3), kod bilan ovoz yasalmaydi.
// Fayl qo'shish: shu papkaga quyidagi nom bilan mp3 qo'yiladi (masalan metall_kuchli_1.mp3) - kodni o'zgartirish shart emas.
export const FILES = { // guruh: nechta variantgacha
  gup: 3, metall_yengil: 4, metall_orta: 4, metall_kuchli: 4, oyna: 3, bolak: 3, agdarilish: 3, qism: 3, ishqalanish_loop: 1 };
// qatlamlar: [guruh, balandlik, kechikish (s), [eng past, eng baland pitch], guruh bo'sh bo'lsa o'rnini bosuvchi]
const LAYERS = {
  1: [['metall_yengil', .55, 0, [.92, 1.12]]],
  2: [['gup', .75, 0, [1.05, 1.25]], ['metall_orta', .8, 0, [.92, 1.08]]],
  3: [['gup', 1, 0, [.85, 1]], ['metall_kuchli', 1, .01, [.9, 1.06]], ['oyna', .7, .05, [.92, 1.1]], ['bolak', .55, .38, [.92, 1.08]]],
  roll: [['agdarilish', .7, 0, [.9, 1.1], 'gup']], part: [['qism', .5, 0, [.9, 1.15]]], glass: [['oyna', .7, 0, [.92, 1.1]]] };
const COOL = { hit: .4, roll: .45, part: .38 }, MAX = 10, FAR = 130, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const cache = new Map(); let loading = null;
export class CrashSound {
  constructor(g) { this.g = g; this.last = {}; this.live = new Set(); this.pick = {}; this.scr = 0; this.log = []; }
  get S() { return this.g.sound; }
  // fayllar bir marta, poyga paytida fonda yuklanadi. list.json dagilar darrov, yangi qo'yilganlari kuniga bir marta tekshiriladi
  load() {
    const S = this.S; if (!S?.ok || loading) return; loading = (async () => { const at = new URL('../sounds/crash/', import.meta.url).href, get = async n => { try { const r = await fetch(at + n + '.mp3'); if (!r.ok) return false; const b = await S.ctx.decodeAudioData(await r.arrayBuffer()), k = n.replace(/_\d+$/, ''); if (!cache.has(k)) cache.set(k, []); cache.get(k).push(b); return true; } catch { return false; } }; let list = []; try { list = await (await fetch(at + 'list.json', { cache: 'no-cache' })).json(); } catch { } await Promise.all(list.map(get)); const day = new Date().toDateString(), seen = JSON.parse(localStorage.getItem('ralli.snd') || '{}'), rest = seen.day === day ? seen.ok || [] : Object.entries(FILES).flatMap(([k, n]) => k.endsWith('loop') ? [k] : Array.from({ length: n }, (_, i) => `${k}_${i + 1}`)), ok = []; for (const n of rest) if (!list.includes(n) && await get(n)) ok.push(n); try { localStorage.setItem('ralli.snd', JSON.stringify({ day, ok })); } catch { } })(); }
  // kameraga nisbatan joylashuv: masofa -> balandlik va bo'g'iqlik, tomoni -> chap/o'ng
  place(x, y, z) { const e = this.g.cam.matrixWorldInverse.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], d = Math.hypot(X, Y, Z); return { d, k: d > FAR ? 0 : Math.min(1, 9 / (9 + Math.max(0, d - 6))) * (1 - d / FAR), pan: cl(X / (Math.hypot(X, Z) + 3), -1, 1), lp: 1200 + 18000 * Math.exp(-d / 28) }; }
  // bitta voqea = bitta ovoz: cooldown va bir vaqtdagi ovozlar chegarasi. key - mashina, lvl - 1..3 | 'roll' | 'part' | 'glass'
  play(lvl, pos, key = 0, gain = 1) {
    const S = this.S, kind = typeof lvl === 'number' ? 'hit' : lvl, now = this.g.crash?.wall ?? 0, id = kind + key, L = this.last[id]; if (L && now - L.t < (COOL[kind] || .3)) return false; if (kind === 'hit') { const A = this.last.any; if (A && now - A.t < .15 && Math.hypot(A.x - pos.x, A.z - pos.z) < 8) return false; this.last.any = { t: now, x: pos.x, z: pos.z }; } this.last[id] = { t: now }; const P = this.place(pos.x, pos.y, pos.z); if (P.k < .02) return false; this.log.push({ t: now, lvl }); if (this.log.length > 60) this.log.shift(); if (!S?.ok) return true;
    const c = S.ctx, slow = this.g.crash?.k < .6 ? .62 : 1; for (const [grp, vol, delay, [a, b], alt] of LAYERS[lvl]) { const set = cache.get(grp) || (alt && cache.get(alt)); if (!set?.length || this.live.size >= MAX) continue; let i = Math.random() * set.length | 0; if (set.length > 1 && i === this.pick[grp]) i = (i + 1) % set.length; this.pick[grp] = i; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner?.(); s.buffer = set[i]; s.playbackRate.value = (a + Math.random() * (b - a)) * slow; g.gain.value = vol * gain * P.k * (.85 + Math.random() * .3); f.type = 'lowpass'; f.frequency.value = P.lp; s.connect(f).connect(g); if (p) { p.pan.value = P.pan * .8; g.connect(p).connect(S.lp); } else g.connect(S.lp); s.start(c.currentTime + delay); this.live.add(s); s.onended = () => { this.live.delete(s); g.disconnect(); p?.disconnect(); }; } return true; }
  // sudralish: uzluksiz aylanma ovoz, tezlik balandlik va ohangni o'zgartiradi
  scrape(k, speed, pos) { const S = this.S; if (!S?.ok) return; const set = cache.get('ishqalanish_loop'); if (!this.lp) { if (!set || k < .02) return; const c = S.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = set[0]; s.loop = true; g.gain.value = 0; s.connect(g); p ? g.connect(p).connect(S.lp) : g.connect(S.lp); s.start(); this.lp = { s, g, p }; } const P = pos ? this.place(pos.x, pos.y, pos.z) : { k: 0, pan: 0 }, T = S.ctx.currentTime; this.lp.g.gain.setTargetAtTime(k * P.k * .38, T, .05); this.lp.s.playbackRate.setTargetAtTime((.7 + Math.min(.7, speed / 45)) * (this.g.crash?.k < .6 ? .62 : 1), T, .08); this.lp.p?.pan.setTargetAtTime(P.pan * .8, T, .05); }
  stop() { for (const s of this.live) try { s.stop(); } catch { } this.live.clear(); if (this.lp) { try { this.lp.s.stop(); } catch { } this.lp = null; } this.last = {}; }
}
