// Cho'l marafoni rejimi: umumiy o'yin yadrosi (Game) ustiga yo'lsiz navigatsiya, jarima va qumga botish
import * as THREE from 'three';
import { Game } from '../src/game.js';
import { ensureAssets } from '../src/assets.js';
import { Particles, Trails } from '../src/particles.js';
import { settings, save, times, fmt, isTouch, view } from '../src/settings.js';
import { t, lang } from '../src/i18n.js';
import { stats, saveP, raceCoins } from '../src/progress.js';
import { buildStage, settle, sand, dug, tune } from './stage.js';
import { DesertWorld } from './world.js';
import { Fans } from '../src/fans.js';
import { Life } from './life.js';
import { COLORS } from '../src/car.js';
import { x, inM, num, cyr } from './text.js';
const $ = id => document.getElementById(id), DT = 1 / 120, cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), DEG = 180 / Math.PI;
export const HIT = 95, SEE = 300, PEN = { miss: 30, reset: 10 }, DIG = 4;
const cache = {};
// cho'lga yaraydigan mashinalar: o'yinchi shulardan birini tanlagan bo'lsa o'zinikida, aks holda Prototipda yuradi
const DUNE = ['raid', 'trophy', 'truck', 'buggy', 'ssv', 'jeep'], veh = () => DUNE.includes(settings.vehicle) ? settings.vehicle : 'raid';

export class DesertGame extends Game {
  constructor(base) { super(base.r, base.a, { ...base.q, post: false }, base.input, base.sound, base.ui); this.q = base.q; this.post = base.post; this.scale = base.scale; this.base = base; this.desert = true; this.mapS = .42; this.mapN = 300; this.menuCam = false; }
  async load(id, onp) {
    await ensureAssets(this.a, this.r, this.q, { models: [...new Set([veh(), 'raid', 'buggy'])], desert: true }, onp); if (this.world) return; const T = this.track = cache[id] || (cache[id] = buildStage(id)); this.trackId = id; const w = this.world = new DesertWorld(this.r, this.a, this.q); await w.build(T, { start: t('start'), finish: t('finish') }, onp);
    this.wet = false; this.dry = true; this.fogD = .00042; this.cam.far = 60000; this.snow = false; this.rain = null; this.lensM = null; this.flash = 0; this.parts = new Particles(w.scene, this.a.tex.puff, Math.max(170, Math.round(this.q.parts * 2.4)), false, true, false); this.parts.m.uniforms.dc.value.set(.95, .66, .40); this.trails = new Trails(w.scene, this.q.mini ? 700 : this.q.lite ? 1500 : 3000, .55, 0x6b3a16);
    this.life = new Life(this); this.fans = new Fans(this, this.life.fanSpots(), { lo: 22, hi: 31, dodge: [17, 7] }); this.start(); w.updateVeg(this.cam); try { await this.r.compileAsync(w.scene, this.cam); } catch { } this.render(0);
  }
  start() {
    this.showVeh = veh(); super.start('solo'); this.showVeh = null; this.mode = 'desert'; const v = this.me.v, T = this.track; v.assist = false; v.C = tune(v.C, T); v.bog = v.free = 0; dug(v, T); v.free = 0;
    this.world.me = v; this.wi = 0; this.s = 0; this.pen = 0; this.missed = 0; this.digs = 0; this.digT = 0; this.odo = 0; this.lostT = 0; this.lostCd = 0; this.lost = false; this.said3 = -1; this.saidD = new Set(); this.howT = 9; this.hf = 0; this.upT = 0;
    // 5 raqib: oldinda ketadi, birma-bir quvib o'tiladi
    ['Botir', 'Sardor', 'Lola', 'Jasur', 'Aziz'].forEach((name, i) => { const kind = i % 2 ? 'buggy' : 'raid', c = this.addCar({ slot: i + 1, color: COLORS[[1, 5, 2, 4, 6][i]], name, kind, bot: true }); c.rival = true; c.lane = [-26, 18, -8, 30, 4][i]; c.meet = [1100, 3900, 6900, 9900, 13000][i]; c.v.C = { ...tune(c.v.C, T), vmax: 246 }; c.top = 68.4; c.v.player = true; c.v.assist = false; c.ai = { update: dt => { this.life.rival(c, dt); return false; } }; }); this.life.grid();
  }
  speak(txt, urgent = true) { const vo = this.sound.voice?.(); this.sound.say(vo && vo[1] === 'cyr' ? cyr(txt) : txt, urgent); this.talk(1.6); }
  penalty(sec, why) { this.pen += sec; this.clock += sec; this.ui.note(`${why}  +0:${String(sec).padStart(2, '0')}`, 'bad'); this.ui.noteT = 3; }
  // yo'lga emas, turgan joyida oyoqqa turg'azadi
  reset(c = this.me) { if (!c?.me || this.state === 'done') return; const v = c.v, T = this.track, h = Math.atan2(-v.R[2], v.R[8]); v.place(v.p[0], 0, v.p[2], h); v.p[1] = T.ground(v.p[0], v.p[2]) + .15; dug(v, T); this.digT = 0; this.snapPrev(c); this.cut = true; this.upT = 0; if (this.state === 'race') this.penalty(PEN.reset, x('reset')); }
  dig() { if (this.me?.v.bog >= 1 && !this.digT && this.state === 'race') { this.digT = DIG; this.digs++; } }
  step() {
    const v = this.me.v; if (this.pilot) this.drive(v); super.step(); if (this.state !== 'race') return; settle(v, this.track, DT); sand(v, this.track, DT, this.digT ? 0 : v.throttle); this.life.rivalStep(DT);
    if (this.digT && (this.digT -= DT) <= 0) { this.digT = 0; dug(v, this.track); this.ui.note(x('out'), 'good'); this.speak(x('out')); }
  }
  // sinov uchun avtomat haydovchi (keyingi bosqichda raqiblar shu asosda)
  drive(v) { const w = this.track.wps[Math.min(this.wi, this.track.wps.length - 1)], dx = w.x - v.p[0], dz = w.z - v.p[2], R = v.R, a = Math.atan2(dx * R[0] + dz * R[6], -(dx * R[2] + dz * R[8])); this.input.steer = cl(a * 2.4, -1, 1); this.input.th = 1; this.input.br = 0; if (v.bog >= 1) this.dig(); }
  logic(dt) {
    const T = this.track, me = this.me, v = me.v, L = T.legs[Math.min(this.wi, T.legs.length - 1)], rx = v.p[0] - L.x, rz = v.p[2] - L.z, al = rx * L.dx + rz * L.dz; this.s = L.s0 + al; me.prog = cl(this.s, 0, T.total); for (const c of this.cars) if (c.rival && c.fin == null && c.prog >= T.total - 20) c.fin = this.clock; this.order = [...this.cars].sort((p, q) => (p.fin ?? 1e9) - (q.fin ?? 1e9) || q.prog - p.prog); const pl = me.place; this.order.forEach((c, i) => { c.place = i + 1; }); if (this.state === 'race' && pl > me.place) this.sound.tone(700, .10, .10); this.off = -rx * L.dz + rz * L.dx; this.hdg = Math.atan2(-v.R[2], v.R[8]);
    if (this.state !== 'race' || this.paused) { if (v.impact) v.impact = 0; return; }
    const w = T.wps[this.wi], dx = w.x - v.p[0], dz = w.z - v.p[2], D = this.D = Math.hypot(dx, dz), br = this.br = Math.atan2(dx, -dz); this.odo += v.speed * dt; this.howT -= dt;
    stats.vmax = Math.max(stats.vmax, v.vf * 3.6); stats.dv = Math.max(stats.dv || 0, v.vf * 3.6); if (v.air > 0) this.airT = Math.max(this.airT, v.air); else if (this.airT) { if (this.airT > .22) { this.fans.ev('jump', Math.min(3, .5 + this.airT)); stats.jumps++; stats.air = Math.max(stats.air, this.airT); } this.airT = 0; } this.chkT += dt; if (this.chkT > .7) { this.chkT = 0; this.newMissions(); }
    // ---- nuqta: yaqinida o'tsa hisob, yonidan o'tib ketsa jarima ----
    this.world.marker(w, 1, D); if (D < HIT) { this.passed(w, true); } else if (al > L.len + 150 && !w.fin) this.passed(w, false);
    if (this.state !== 'race') return; this.call(v);
    // ---- adashish: nuqtadan uzoqlashyaptimi ----
    const dir = v.speed > 5 ? Math.atan2(v.v[0], -v.v[2]) : this.hdg, e = wrap(br - dir); this.lostT = v.speed > 4 && (Math.abs(e) > 1.25 || Math.abs(this.off) > 260) ? this.lostT + dt : Math.max(0, this.lostT - dt * 2); this.lostCd -= dt; this.lost = this.lostT > 2.5; if (this.lost && this.lostCd <= 0) { this.lostCd = 9; const s = wrap(br - this.hdg) > 0 ? 'R' : 'L'; this.ui.note(`${x('lost')}: ${x(s)}`, 'warn', s + '3'); this.speak(`${x('lost')}, ${x(s)}`); me.view.point = 1; }
    if (v.impact > .04) { this.sound.crash(v.impact * .7); this.shake = Math.max(this.shake, v.impact * 1.1); navigator.vibrate?.(30 + v.impact * 130); } if (v.impact > .3) { this.badN++; this.fans.ev('crash'); } v.impact = 0; if (v.landing) { this.shake = Math.max(this.shake, v.landing * .8); this.sound.hit(.5 * v.landing, 130, .35); this.puff(v, v.landing); v.landing = 0; }
    this.upT = v.R[4] < .25 && v.speed < 4 ? this.upT + dt : 0; if (this.upT > 1.5 || !isFinite(v.p[0])) this.reset();
    if (v.bog >= 1 && !this.bogged) { this.ui.note(x('bog'), 'bad'); this.speak(x('bog')); } this.bogged = v.bog >= 1;
  }
  // shturman: 300 m oldin burilish, dyuna oldidan ogohlantirish
  call(v) {
    const T = this.track, w = T.wps[this.wi], d = w.s - this.s; if (this.said3 !== this.wi && d < Math.max(300, v.speed * 6) && d > 60) { this.said3 = this.wi; const m = d > 240 ? 300 : d > 150 ? 200 : 100, near = T.notes.find(n => n.kind === 'dune' && Math.abs(n.s - w.s) < 110 && n.g > 1); if (w.fin) { this.ui.note(`${m} m: ${x('fin')}`, '', 'S'); this.speak(inM(m) + x('fin')); } else { this.ui.note(`${m} m ${x(w.dir)} ${w.g}`, w.g < 3 ? 'warn' : '', w.dir + w.g); this.speak(`${inM(m)}${x(w.dir)} ${num(w.g)}${near ? ', ' + x('d2') : ''}`); } if (near) this.saidD.add(near); this.me.view.point = 1; return; }
    if (Math.abs(this.off) > 130) return; for (const n of T.notes) if (n.kind === 'dune' && n.g > 1 && !this.saidD.has(n)) { const q = n.s - this.s; if (q > 20 && q < Math.max(90, v.speed * 3.2)) { this.saidD.add(n); this.ui.note(x(n.g > 2 ? 'd3' : 'd2'), 'warn', 'J'); this.speak(x(n.g > 2 ? 'd3' : 'd2')); } }
  }
  passed(w, ok) {
    if (ok) { this.sound.tone(880, .12, .15); setTimeout(() => this.sound.tone(1320, .18, .15), 90); this.splits.push(this.clock); const b = this.best?.sp?.[w.i]; this.ui.split(w.i + 1, this.clock, b != null ? this.clock - b : null); this.fans.ev(b == null || this.clock < b ? 'checkpointFast' : 'checkpoint'); } else { this.missed++; this.splits.push(this.clock); this.penalty(PEN.miss, x('miss')); this.speak(x('miss')); }
    if (w.fin) return this.finished(); this.wi++; this.lostT = 0; this.lostCd = 3; const n = this.track.wps[this.wi]; if (ok) { this.ui.note(`${x('cp')} ${w.i + 1}/${this.track.wps.length - 0}`, 'good', w.dir + w.g); this.ui.noteT = 2.2; } this.world.marker(n, 1, 900);
  }
  finished() {
    this.state = 'done'; this.doneT = 0; const T = this.track, me = this.me; me.fin = this.clock; const old = this.best?.t; this.rank = times.add(this.trackId, { t: me.fin, sp: this.splits, n: settings.name || t('you'), d: Date.now() }); this.record = old == null || me.fin < old; for (const k of [this.trackId, 'desert']) stats.fins[k] = (stats.fins[k] || 0) + 1; if (!this.badN && !this.pen) stats.clean++; me.place = 1 + this.cars.filter(c => c.rival && c.fin != null && c.fin < me.fin).length; if (me.place === 1) stats.wins++; this.coinsGot = raceCoins({ first: me.place === 1, record: this.record, clean: !this.pen, rivals: true }); this.fans.finish(); this.newMissions(); saveP(); this.speak(t('n_fin')); this.ui.note('n_fin', 'good'); this.input.layout(false); const g = this; setTimeout(() => { if (g.state === 'done' && g.app.desert === g) g.results(); }, 1600);
  }
  results() {
    const U = this.ui, me = this.me, n = this.track.wps.length, bd = times.get(this.trackId), row = (a, b) => `<li><b>${a}</b><span>${b}</span></li>`; U.page('mid res', `<h2>${me.place}. ${t('pos')}</h2><div class="big">${fmt(me.fin)}</div>${this.record ? `<p class="rec">${x('first')}</p>` : `<p class="mt">${x('best')} ${fmt(bd[0]?.t)}</p>`}<p class="cg">${U.cn(this.coinsGot, 1)}</p><ul class="dr">${row(x('time'), fmt(me.fin - this.pen))}${row(x('pen'), '+' + fmt(this.pen))}${row(x('wps'), `${n - this.missed} / ${n}`)}${row(x('digs'), this.digs)}${row(t('fanHits'), this.fans.hits)}${row(t('fansN'), `${this.fans.num()} (${this.fans.gained >= 0 ? '+' : ''}${this.fans.gained})`)}</ul><div class="rowb"><button class="go" data-a="re">${x('again')}</button><button class="ln" data-a="menu">${x('menu')}</button></div>`, { re: () => this.app.playDesert(), menu: () => { this.app.idle(); U.menu(); } });
  }
  // ---- ko'rinish: qalin qum buluti ----
  render(dt) { super.render(dt); if (!this.life || !this.world || !this.me || this.state === 'idle' || this.paused || this.state === 'done' && this.time - (this.doneT ||= this.time) > 1.4) return; const e = $('dCam'); if (e?.offsetWidth) this.life.camera(view.rect(e), this.vw, this.vh); }
  zoneIn(i, k) { $('dHow').innerHTML = `<b>${i + 1}/4</b> ${x('z_' + k)}`; this.howT = 3.2; }
  view(dt) { super.view(dt); if (this.me && this.life) this.life.update(dt); for (const c of this.cars) if (c.rival) { const d = this.cam.position.distanceToSquared(c.view.root.position), sh = d < 4900; c.view.root.visible = d < (this.q.mini ? 28900 : this.q.lite ? 36100 : 96100); if (c.sh !== sh) { c.sh = sh; c.view.root.traverse(o => { if (o.isMesh) { o.userData.cs ??= o.castShadow; o.castShadow = sh && o.userData.cs; } }); } } if (dt) for (const c of this.cars) if (c.rival && c.v.nC && c.v.speed > 8 && this.cam.position.distanceToSquared(c.view.root.position) < 160 * 160 && Math.random() < dt * 34 * Math.max(.5, this.q.dust)) { const r = Math.random, w = c.v.wheels[2 + (r() * 2 | 0)]; this.parts.emit(w.gx, w.gy + .3, w.gz, c.v.v[0] * .25 + (r() - .5) * 3, 1.6 + r() * 2.4, c.v.v[2] * .25 + (r() - .5) * 3, 1.1, 5 + r() * 3, 1.6 + r() * 1.2, .34, 0); } const v = this.me?.v; if (!v || !dt || v.nC === 0 || v.speed < 5) return; const k = Math.min(1, v.speed / 34), r = Math.random; this.de = (this.de || 0) + dt * Math.max(.45, this.q.dust) * (14 + 60 * k + v.slip * 50); while (this.de > 1) { this.de--; const w = v.wheels[2 + (r() * 2 | 0)]; this.parts.emit(w.gx + (r() - .5) * .7, w.gy + .15, w.gz + (r() - .5) * .7, v.v[0] * .62 + (r() - .5) * 3, 1.2 + r() * 2.6 * k, v.v[2] * .62 + (r() - .5) * 3, .7 + r() * .5, 3.4 + r() * 3 + v.slip * 2, 1.0 + r() * 1.5, .42 + .25 * r(), 0); } }
  puff(v, k) { const r = Math.random; for (let i = 0; i < 26 * Math.min(1, k) * Math.max(.4, this.q.dust); i++) { const a = r() * 6.28; this.parts.emit(v.p[0] + Math.cos(a) * 1.2, v.p[1] - .1, v.p[2] + Math.sin(a) * 1.8, v.v[0] * .4 + Math.cos(a) * 4, 1 + r() * 2.4, v.v[2] * .4 + Math.sin(a) * 4, .4, 3.2 + r() * 2, 1 + r() * 1.2, .28, 0); } }
  // kamera dyuna qirrasi ortida qolib ketmaydi: mashinaga qarash chizig'ini qum to'ssa, kamera ko'tariladi
  placeCam(dt, snap) {
    super.placeCam(dt, snap); if (this.menuCam || settings.cam < 2 || !this.me) return; const C = this.cam, r = this.me.view.root.position, P = C.position, T = this.track; let up = 0; for (let i = 0; i <= 9; i++) { const t = i / 11, y = T.ground(P.x + (r.x - P.x) * t, P.z + (r.z - P.z) * t) + .9 - (P.y + (r.y + .7 - P.y) * t); if (y > 0) up = Math.max(up, y / (1 - t)); }
    up = Math.min(up, 14); const o = this.camUp || 0; this.camUp = up > o ? Math.min(up, o + Math.max(dt * 60, (up - o) * .75)) : o + (up - o) * Math.min(1, dt * 2.2); if (snap || this.cut) this.camUp = up; if (this.camUp < .02) return; P.y += this.camUp; const f = this.tmp.set(r.x - P.x, 0, r.z - P.z).normalize(); C.lookAt(r.x + f.x * 2.2, r.y + this.me.view.S.chase[2], r.z + f.z * 2.2); C.updateMatrixWorld();
  }
  // ---- HUD: xarita va start-marra chizig'i umumiy (ui.js), bu yerda faqat qazish tugmasi, jarima va yo'riqnoma ----
  hud() {
    if ((this.hf = (this.hf || 0) + 1) % 3) return; const v = this.me.v, bog = v.bog >= 1 && this.state === 'race', d = $('dDig'); if (d.hidden === bog) d.hidden = !bog; if (bog) { d.firstElementChild.style.transform = `scaleX(${this.digT ? 1 - this.digT / DIG : 0})`; const s = x(this.digT ? 'digging' : 'dig'); if (d.lastElementChild.textContent !== s) d.lastElementChild.textContent = s; }
    const h = $('dHow'), on = this.howT > 0; if (h.hidden === on) h.hidden = !on; const pn = $('dPen'), ps = this.pen ? `${x('pen')} +${fmt(this.pen).slice(0, -3)}` : ''; if (pn.textContent !== ps) pn.textContent = ps;
  }
  close() { document.body.classList.remove('desert'); for (const id of ['dBox', 'dDig']) $(id)?.remove(); removeEventListener('keydown', this.key); this.fans?.dispose(); this.fans = null; this.clearCars(); this.world?.dispose(); this.world = null; this.track = null; }
}
function dom(g) {
  if (!$('dCss')) { const l = document.createElement('link'); l.id = 'dCss'; l.rel = 'stylesheet'; l.href = new URL('./desert.css', import.meta.url).href; document.head.appendChild(l); } if ($('dBox')) return; const b = document.createElement('div'); b.id = 'dBox'; b.innerHTML = `<div id="dCam"><b>LIVE</b></div><p id="dPen"></p><p id="dHow"><b>${x('stage')}</b> ${x('how')}</p>`; $('hud').appendChild(b); const d = document.createElement('button'); d.id = 'dDig'; d.hidden = true; d.innerHTML = '<i></i><span></span>'; const f = e => { e.preventDefault(); e.stopPropagation(); g.dig(); }; d.addEventListener('touchstart', f, { passive: false }); d.addEventListener('click', f); $('hud').appendChild(d); addEventListener('keydown', g.key = e => { if (e.code === 'KeyE') g.dig(); });
}
export async function enter(app) {
  let g = app.desert; if (!g) { const base = app.game; g = app.desert = new DesertGame(base); g.app = app; base.clearCars(); base.world?.dispose(); base.world = null; app.game = g; app.resize(); dom(g); await g.load('dunes', p => app.progress(.05 + p * .9, 'building')); }
  g.menuCam = false; app.sound.engine(veh()); g.start(); app.playing = true; app.ui.view = null; app.ui.clear(); app.ui.hud(true); app.input.layout(true); app.input.calibrate(); document.body.classList.add('desert', 'drive'); g.placeCam(0, true); g.world.updateVeg(g.cam); g.render(0); g.fs = []; $('load').classList.add('off');
}
