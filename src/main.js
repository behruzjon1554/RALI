import * as THREE from 'three';
import { settings, save, params, PRESETS, autoQuality, isTouch, iosWeb, view } from './settings.js';
import { t, setLang } from './i18n.js';
import { loadAssets } from './assets.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { check } from './progress.js';
import { offline } from './offline.js';
import { account } from './account.js';
import { loadCars } from './cars.js';
import { KINDS } from './physics.js';
const $ = id => document.getElementById(id); setLang(settings.lang);
const app = window.ralli = { settings, params };
class App {
  async boot() {
    this.input = new Input(); this.sound = new Sound(settings); this.ui = new UI(this); view.update(); check(); this.ui.texts(); this.progress(0, 'loading');
    await loadCars(); if (!KINDS.includes(settings.vehicle)) settings.vehicle = 'car'; await this.graphics(); await document.fonts?.load("italic 900 40px Rubik").catch(() => { }); addEventListener('resize', () => this.resize()); for (const e of ['orientationchange', 'focusout', 'pageshow']) addEventListener(e, () => { for (const d of [60, 400, 1100]) setTimeout(() => this.resize(), d); });   // iOS o'lchamni kechikib beradi
    this.input.on.KeyC = () => this.camera(); this.input.on.KeyR = () => this.game.state === 'race' && this.game.reset(); this.input.on.Escape = () => this.ui.pause(); document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing && this.game.mode !== 'net') this.ui.pause(true); });
    account.on = () => { if (this.ui.u.classList.contains('prof')) this.ui.profile(); else if (this.ui.u.classList.contains('home') && !this.ui.u.classList.contains('sp')) this.ui.menu(); }; account.init(); { const get = () => offline.start(() => this.playing || this.ui.room); if (window.ralliApp || localStorage.getItem('ralli.inst')) setTimeout(get, 4000); addEventListener('appinstalled', get); } await this.menuScene(); if (await this.bench()) return; await window.ralliIntro; $('load').classList.add('off'); const j = params.get('room'); const open = () => j ? this.ui.online(j.toUpperCase().slice(0, 5)) : this.ui.menu(); if (isTouch && window.ralliFS && !document.fullscreenElement && !params.get('manual')) this.ui.splash(open); else if (iosWeb && !sessionStorage.getItem('ralli.ios')) this.ui.iosFull(open); else open(); this.back(); this.last = performance.now(); if (params.get('manual')) { app.app = this; app.ready = true; return; } app.app = this; app.ready = true; requestAnimationFrame(x => this.loop(x));
  }
  progress(p, k) { $('load').classList.remove('off'); $('loadT').textContent = t(k); $('loadB').firstElementChild.style.transform = `scaleX(${p})`; }
  async graphics() {
    this.qName = settings.quality === 'auto' ? (this._auto = this._auto || (settings.autoLow ? 'low' : settings.autoTier || autoQuality())) : settings.quality; const q = this.q = { ...(PRESETS[this.qName] || PRESETS.medium), name: this.qName };
    // alpha:false - ba'zi telefonlar (Samsung Xclipse) alpha=0 piksellarni qora qilib ko'rsatadi
    const cv = $('view'), gl = cv.getContext('webgl2', { alpha: false, antialias: !q.post, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2');
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: !q.post, stencil: false }); r.shadowMap.enabled = q.shadow > 0; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0x9fb8cc); $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); $('view').addEventListener('webglcontextrestored', () => location.reload());
    this.assets = await loadAssets(r, q, p => this.progress(p * .6, 'loading')); this.game = new Game(r, this.assets, q, this.input, this.sound, this.ui); this.resize();
  }
  // birinchi ochilishda videokarta sinovi: "Past" juda yengil kelsa, avtomatik "O'rta" ga o'tamiz
  async bench() {
    if (!isTouch || settings.quality !== 'auto' || settings.bench3 || params.get('manual') || params.get('q')) return false; const g = this.game, gl = this.r.getContext(), px = new Uint8Array(4); let a = 0; g.update(1 / 60);
    for (let i = 0; i < 9; i++) { const t0 = performance.now(); g.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 2) a += (performance.now() - t0) / 6; await new Promise(r => setTimeout(r, 0)); }
    settings.bench3 = Math.round(a * 10) / 10; if (this.qName === 'low') { settings.startScale = Math.max(.55, Math.min(1, Math.sqrt(15 / a))); if (a < 4) settings.autoTier = 'medium'; } save(); if (this.qName === 'low' && settings.autoTier === 'medium' && !params.get('q')) { location.reload(); return true; } if (settings.startScale < 1 && this.qName === 'low') { g.scale = settings.startScale; this.resize(); } return false;
  }
  resize() { view.update(); this.game?.resize(view.w, view.h); }
  async menuScene() { await this.game.load(settings.track, p => this.progress(.6 + p * .4, 'building')); $('load').classList.add('off'); this.idle(); }
  idle(show) { if (this.desert) return this.leaveDesert(); document.body.classList.remove('drive'); const g = this.game; g.menuCam = true; g.showVeh = show || null; g.start('solo'); g.showVeh = null; g.state = 'idle'; this.playing = false; this.ui.hud(false); this.input.layout(false); this.sound.silence(); g.world.updateVeg(g.cam, true); }
  // Cho'l marafoni (desert/): alohida modul, faqat kirilganda yuklanadi
  async playDesert() { this.sound.init(); if (isTouch) this.fullscreen(); this.progress(.02, 'loading'); try { const { enter } = await import('../desert/game.js'); await enter(this); } catch (e) { console.error(e); this.ui.toast(t('eNet')); if (this.desert) this.leaveDesert(); else $('load').classList.add('off'); } }
  async leaveDesert() { const d = this.desert; this.desert = null; d.close(); this.game = d.base; this.playing = false; this.ui.hud(false); this.input.layout(false); this.sound.silence(); this.resize(); await this.menuScene(); }
  async play(mode, room) { if (mode === 'desert') return this.playDesert(); this.sound.init(); if (isTouch) this.fullscreen(); await this.game.load(room ? room.meta.track : settings.track, p => this.progress(p, 'building'), room ? Object.values(room.players).map(p => p?.veh) : [settings.vehicle]); this.mode = mode; const g = this.game; this.sound.engine(settings.vehicle); g.menuCam = false; g.start(mode, room); this.playing = true; this.ui.clear(); this.ui.hud(true); this.input.layout(true); this.input.calibrate(); g.placeCam(0, true); g.world.updateVeg(g.cam, true); g.render(0); g.fs = []; $('load').classList.add('off'); document.body.classList.add('drive'); }
  // orqaga surish: birinchisi pauza/ogohlantirish, 2.5 s ichida ikkinchisi chiqaradi
  back() { if (!isTouch) return; try { history.pushState({ r: 1 }, ''); } catch { return; } let t0 = 0; addEventListener('popstate', () => { const n = Date.now(), bk = document.querySelector('#ui.show [data-a=back]'); if (bk && !this.ui.room) { try { history.pushState({ r: 1 }, ''); } catch { } bk.click(); return; } if (n - t0 < 2500) { history.back(); return; } t0 = n; try { history.pushState({ r: 1 }, ''); } catch { } if (this.playing) this.ui.pause(true); this.ui.toast(t('exit')); }); }
  fullscreen() { }   // index.html boshidagi skript har teginishda bajaradi
  camera() { settings.cam = (settings.cam + 1) % 3; this.game.cut = true; this.game.world?.updateVeg(this.game.cam, true); save(); }
  applyQuality() { save(); const u = new URL(location.href); u.searchParams.delete('q'); location.replace(u); }   // renderer sifat bilan birga qayta quriladi
  loop(now) { requestAnimationFrame(x => this.loop(x)); // 120 Hz ekranda ham 60 kadr (menyuda 30): telefon qizimasin, batareya tejalsin
    const cap = document.hidden ? 1 : !this.playing ? 30 : this.game.half ? 30 : this.q.fps || 0; if (cap && now - this.last < 1000 / cap - 2.5) return; const ms = now - this.last; this.last = now; if (this.lost || document.hidden || !this.game.world || !$('load').classList.contains('off')) return; this.tick(ms / 1000); this.game.adapt(ms); }
  tick(dt) { const g = this.game; dt = Math.min(dt, .1); if (g.photos?.busy && g.state === 'done') g.photos.tick(); g.update(dt); this.sound.wet = g.wet; this.sound.flying = !!g.me?.crash && !g.me.crash.touch; if (this.playing && g.me) this.sound.update(g.me.v, settings.cam === 0, !g.paused && g.state !== 'idle'); this.ui.frame(dt); g.render(dt); }
}
new App().boot().catch(e => { console.error(e); $('loadT').textContent = (/webgl/i.test(e.message) ? 'WebGL2 kerak / WebGL2 required. ' : '') + e.message; });
