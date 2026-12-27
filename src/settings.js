import { guessLang } from './i18n.js';
export const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
export const PRESETS = {
  low: { post: false, lite: 1, mini: 1, minScale: .55, fps: 60, res: 720, dpr: 3, trees: .42, grass: .2, grassFar: 22, view: 185, lod: .34, shadow: 0, pom: 0, groundNormals: 0, msaa: 0, ssao: 0, bloom: 0, god: 0, mblur: 0, haze: 0, clearcoat: 0, bakeSize: 1024, aniso: 2, skyLow: 1, parts: 60, dust: .3 },
  medium: { post: true, lite: 1, minScale: .7, fps: 60, res: 1080, dpr: 3, trees: .9, grass: .75, grassFar: 46, view: 330, lod: .58, shadow: 1, shadowSize: 1536, shadowFar: 60, pom: 6, groundNormals: 1, msaa: 4, ssao: 0, bloom: 5, god: 1, mblur: 5, haze: 0, clearcoat: 1, bakeSize: 2048, aniso: 8, skyLow: 1, parts: 240, dust: .75 },
  high: isTouch
    ? { post: true, lite: 1, minScale: .7, fps: 60, res: 1080, dpr: 3, trees: 1, grass: 1, grassFar: 56, view: 400, lod: .85, shadow: 1, shadowSize: 2048, shadowFar: 85, pom: 9, groundNormals: 1, msaa: 4, ssao: 1, bloom: 5, god: 1, mblur: 7, haze: 1, clearcoat: 1, bakeSize: 2048, aniso: 8, parts: 320, dust: 1 }
    : { post: true, minScale: .75, res: 1440, dpr: 2, trees: 1.08, grass: 1.15, grassFar: 68, view: 440, lod: 1.15, shadow: 2, shadowSize: 3072, shadowFar: 150, pom: 16, groundNormals: 1, msaa: 4, ssao: 2, bloom: 6, god: 1, mblur: 9, haze: 1, clearcoat: 1, bakeSize: 4096, aniso: 16, parts: 600, mirror: 1, dust: 1.1 },
};
export function autoQuality() {
  const g = document.createElement('canvas').getContext('webgl2'); let n = ''; try { const e = g.getExtension('WEBGL_debug_renderer_info'); n = (e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) + ''; } catch { } g?.getExtension('WEBGL_lose_context')?.loseContext(); const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (isTouch) return mem < 4 || /Adreno \(TM\) ([3-5]\d\d|6[01]\d)|Mali-(4|T|G3|G5[127]\b)|PowerVR/i.test(n) ? 'low' : 'medium'; if (/SwiftShader|llvmpipe|Basic Render/i.test(n)) return 'low'; return /Intel(?!.*Arc)|UHD|HD Graphics/i.test(n) ? 'medium' : 'high';
}
const KEY = 'ralli.v2', def = { lang: guessLang(), quality: 'auto', control: isTouch ? 'arrows' : 'keys', volume: .8, codriver: true, fps: false, sens: 1.3, cam: 0, name: '', color: 0, vehicle: 'car', assist: true, crowd: 'auto', track: 'forest', fx: {} };
let s; try { s = { ...def, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; const o = JSON.parse(localStorage.getItem('ralli.v1') || 'null'); if (o && !localStorage.getItem(KEY)) for (const k of ['lang', 'name', 'track', 'cam', 'volume', 'codriver']) if (o[k] !== undefined) s[k] = o[k]; } catch { s = { ...def }; }
const P = new URLSearchParams(location.search); if (!s.bench3) { delete s.autoTier; delete s.autoLow; } if (s.quality === 'ultra') s.quality = 'high'; if (P.get('q')) s.quality = P.get('q'); if (P.get('lang')) s.lang = P.get('lang');
export const settings = s, params = P; export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { } };
// natijalar jadvali (qurilmada). SEASON oshsa hamma rekordlar 0 dan boshlanadi (tanga, mashina, titullar qoladi)
export const SEASON = 2; try { if (+localStorage.getItem('ralli.season') !== SEASON) { for (const k of Object.keys(localStorage)) if (k.startsWith('ralli.times.') || k === 'ralli.board') localStorage.removeItem(k); localStorage.setItem('ralli.season', SEASON); } } catch { }
export const times = { get: tr => { try { return JSON.parse(localStorage.getItem('ralli.times.' + tr) || '[]'); } catch { return []; } }, add: (tr, r) => { const l = times.get(tr); l.push(r); l.sort((a, b) => a.t - b.t); const o = l.slice(0, 10); try { localStorage.setItem('ralli.times.' + tr, JSON.stringify(o)); } catch { } return o.indexOf(r); } };
export const fmt = t => { if (t == null || !isFinite(t)) return '--:--.--'; const m = Math.floor(t / 60), x = t - m * 60; return m + ':' + (x < 10 ? '0' : '') + (Math.floor(x * 100 + 1e-6) / 100).toFixed(2); };

// Telefon tik tursa (avtoburilish qulflangan bo'lsa ham) butun o'yin 90 gradusga buriladi
// iPhone: Safari oddiy sahifaga to'liq ekran bermaydi, faqat "Ekranga qo'shish" orqali ochilganda butun ekran bo'ladi
export const iosWeb = isTouch && /iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
export const view = { rot: false, w: innerWidth, h: innerHeight, toLocal: (x, y) => view.rot ? [y, innerWidth - x] : [x, y], rect: e => { const r = e.getBoundingClientRect(); if (!view.rot) return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; const l = r.top, t = innerWidth - r.right; return { left: l, top: t, width: r.height, height: r.width, right: l + r.height, bottom: t + r.width }; },
  update() { if (document.activeElement?.tagName === 'INPUT' && isTouch) return; const W = innerWidth, H = innerHeight; view.rot = isTouch && H > W; view.w = view.rot ? H : W; view.h = view.rot ? W : H; const b = document.body; b.classList.toggle('rot', view.rot); b.classList.toggle('short', view.h < 470); b.classList.toggle('tiny', view.h < 400); b.style.width = view.rot ? H + 'px' : ''; b.style.height = view.rot ? W + 'px' : ''; } };
