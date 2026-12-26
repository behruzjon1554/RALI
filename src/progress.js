// Missiyalar, titullar (vinil) va reyting. Hammasi telefonda saqlanadi; reyting onlayn xonada do'stlar bilan almashiladi, Firebase ulansa - butun dunyo
import { lang } from './i18n.js';
import { times, settings } from './settings.js';
import { TRACK_IDS } from './track.js';
const K = 'ralli.prog', B = 'ralli.board', rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const st = { drift: 0, driftBest: 0, jumps: 0, air: 0, vmax: 0, clean: 0, wins: 0, online: 0, mud: 0, fins: {}, done: {}, title: 'rookie', ...rd(K, {}) }; if (!st.id) st.id = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
export const stats = st, saveP = () => wr(K, st);
const best = t => times.get(t)[0]?.t ?? Infinity, mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, timeM = (tr, s) => ({ need: 1, val: () => +(best(tr) <= s), tr, s });
// c: vinil rangi [fon, yozuv]; kirill/lotin nomlari
export const MISSIONS = [
  { id: 'rookie', c: ['#e9ecec', '#14181a'], need: 1, val: () => +(Object.values(st.fins).some(v => v > 0)), uz: ['Yangi haydovchi', 'Istalgan trassada marraga yet'], ru: ['Новичок', 'Доехать до финиша на любой трассе'], en: ['Rookie', 'Finish any stage'] },
  { id: 'drift', c: ['#ff5a1f', '#ffffff'], need: 120, u: 's', val: () => st.drift, uz: ['Drift qiroli', 'Jami 120 soniya drift qil'], ru: ['Король дрифта', 'Всего 120 секунд заноса'], en: ['Drift king', 'Drift for 120 seconds in total'] },
  { id: 'slide', c: ['#7a2bd6', '#ffffff'], need: 4, u: 's', val: () => st.driftBest, uz: ['Sirpanish ustasi', "Bitta driftni 4 soniya ushlab tur"], ru: ['Мастер заноса', 'Удержать один занос 4 секунды'], en: ['Slide master', 'Hold one drift for 4 seconds'] },
  { id: 'fly', c: ['#1b7fe0', '#ffffff'], need: 40, val: () => st.jumps, uz: ['Uchar haydovchi', '40 marta sakra'], ru: ['Летун', 'Прыгнуть 40 раз'], en: ['High flyer', 'Make 40 jumps'] },
  { id: 'rocket', c: ['#d8141a', '#ffffff'], need: 140, u: 'km/h', val: () => st.vmax, uz: ['Raketa', '140 km/soat tezlikka chiq'], ru: ['Ракета', 'Разогнаться до 140 км/ч'], en: ['Rocket', 'Reach 140 km/h'] },
  { id: 'mud', c: ['#5b3a1e', '#ffe3b8'], need: 3, val: () => st.mud, uz: ['Loy botiri', "Yomg'irli yo'lda 3 marta marraga yet"], ru: ['Грязный Гарри', 'Трижды финишировать на дождевой трассе'], en: ['Mud hero', 'Finish the rain road 3 times'] },
  { id: 'clean', c: ['#12a05a', '#ffffff'], need: 1, val: () => st.clean, uz: ['Toza haydovchi', "Marraga YOMON! chiqarmay va tiklamay yet"], ru: ['Чистый проезд', 'Финиш без ПЛОХО! и без возврата'], en: ['Clean driver', 'Finish with no BAD! and no reset'] },
  { id: 'winner', c: ['#f2b705', '#14181a'], need: 3, val: () => st.wins, uz: ["G'olib", "Raqiblar ustidan 3 marta g'alaba qil"], ru: ['Победитель', 'Трижды обойти всех соперников'], en: ['Winner', 'Beat the rivals 3 times'] },
  { id: 'wolf', c: ['#1f5d2e', '#ffffff'], ...timeM('forest', 240), uz: ["O'rmon bo'risi", "O'rmon yo'lini 4:00 dan tez o't"], ru: ['Лесной волк', 'Лесная дорога быстрее 4:00'], en: ['Forest wolf', 'Forest road under 4:00'] },
  { id: 'eagle', c: ['#3b4a5a', '#ffd34d'], ...timeM('mountain', 310), uz: ["Tog' burguti", "Tog' yo'lini 5:10 dan tez o't"], ru: ['Горный орёл', 'Горная дорога быстрее 5:10'], en: ['Mountain eagle', 'Mountain road under 5:10'] },
  { id: 'storm', c: ['#0e8fa8', '#ffffff'], ...timeM('rain', 140), uz: ["Bo'ron ustasi", "Yomg'irli yo'lni 2:20 dan tez o't"], ru: ['Повелитель бури', 'Дождевая трасса быстрее 2:20'], en: ['Storm rider', 'Rain road under 2:20'] },
  { id: 'captain', c: ['#e0318c', '#ffffff'], need: 1, val: () => st.online, uz: ["Do'stlar sardori", "Onlayn poygada do'stingdan oldin marraga yet"], ru: ['Капитан', 'Обогнать друга в онлайн-гонке'], en: ['Captain', 'Beat a friend in an online race'] },
  { id: 'legend', c: ['#0d0d10', '#f2d13c'], need: 12, val: () => MISSIONS.filter(m => m.need && m.id !== 'legend' && st.done[m.id]).length, uz: ['Afsona', 'Qolgan 12 ta missiyani bajar'], ru: ['Легенда', 'Выполнить остальные 12 миссий'], en: ['Legend', 'Complete the other 12 missions'] },
];
// reytingda birinchi turgan odamgagina beriladi; o'zib ketishsa yo'qoladi
export const FASTEST = { id: 'fastest', c: ['#f2d13c', '#b80d12'], uz: ["Eng tez o'yinchi", "Istalgan trassa reytingida 1-o'rinda tur"], ru: ['Самый быстрый', 'Быть первым в рейтинге любой трассы'], en: ['Fastest player', 'Hold 1st place on any stage ranking'] };
const ALL = [...MISSIONS, FASTEST]; export const titleOf = id => ALL.find(m => m.id === id) || null; export const tName = id => titleOf(id)?.[lang()]?.[0] || '', tDesc = m => m[lang()][1]; export const okTitle = id => titleOf(id) ? id : '';
export const isFastest = () => TRACK_IDS.some(t => { const l = board(t); return l.length > 1 && l[0].me; });
export const unlocked = id => id === 'fastest' ? isFastest() : !!st.done[id]; export const myTitle = () => unlocked(st.title) ? st.title : '';
export const setTitle = id => { st.title = id; saveP(); };
export const progress = m => Math.min(1, m.val() / m.need);
export function check() { const n = []; for (let r = 0; r < 2; r++) for (const m of MISSIONS) if (!st.done[m.id] && m.val() >= m.need) { st.done[m.id] = Date.now(); n.push(m); } if (n.length) { if (!myTitle() && st.title !== 'none') st.title = n[0].id; saveP(); } return n; }
// ---- reyting ----
const bd = rd(B, {}), cleanN = s => String(s ?? '').trim().slice(0, 14); let world = {};
const good = (tr, r) => r && TRACK_IDS.includes(tr) && typeof r.t === 'number' && r.t > 60 && r.t < 3600 && cleanN(r.n);
export const myName = () => settings.name || 'Haydovchi'; export const mine = tr => { const b = times.get(tr)[0]; return b ? { n: myName(), t: b.t, ti: myTitleRaw() } : null; }; const myTitleRaw = () => st.done[st.title] || st.title === 'fastest' ? st.title : '';
export function board(tr) { const m = { ...(bd[tr] || {}), ...(world[tr] || {}) }, me = mine(tr); delete m[st.id]; const l = Object.values(m).map(r => ({ ...r })); if (me) l.push({ ...me, me: true }); return l.sort((a, b) => a.t - b.t).slice(0, 50); }
export const share = () => { const o = {}; for (const tr of TRACK_IDS) { const e = Object.entries(bd[tr] || {}).sort((a, b) => a[1].t - b[1].t).slice(0, 25).map(([k, r]) => [k, r.n, r.t, r.ti || '']), m = mine(tr); if (m) e.push([st.id, m.n, m.t, m.ti]); o[tr] = e; } return o; };
export function merge(o) { if (!o || typeof o !== 'object') return; for (const tr of TRACK_IDS) for (const e of Array.isArray(o[tr]) ? o[tr].slice(0, 40) : []) { if (!Array.isArray(e)) continue; const k = String(e[0]).slice(0, 60), r = { n: cleanN(e[1]), t: Math.round(e[2] * 1000) / 1000, ti: okTitle(e[3]) }; if (k === st.id || !good(tr, r)) continue; const m = bd[tr] = bd[tr] || {}, p = m[k]; m[k] = p && p.t < r.t ? { ...p, n: r.n, ti: r.ti || p.ti } : r; const ks = Object.keys(m); if (ks.length > 100) for (const x of ks.sort((a, b) => m[b].t - m[a].t).slice(0, ks.length - 100)) delete m[x]; } wr(B, bd); }
export const setWorld = (tr, l) => { world[tr] = {}; for (const r of l) { const q = { n: cleanN(r.n), t: r.t, ti: okTitle(r.ti) }; if (good(tr, q)) world[tr][r.me ? st.id : r.uid] = q; } };
// ---- vinil rasmi ----
export function sticker(id, w = 640, h = 120) {
  const m = titleOf(id), c = document.createElement('canvas'); c.width = w; c.height = h; if (!m) return c; const g = c.getContext('2d'), k = h * .16, tx = tName(id).toUpperCase(), P = d => { g.beginPath(); g.moveTo(k + d, d); g.lineTo(w - d, d); g.lineTo(w - k - d, h - d); g.lineTo(d, h - d); g.closePath(); }; P(1); g.fillStyle = '#fff'; g.fill(); P(h * .055); g.fillStyle = m.c[0]; g.fill(); g.save(); P(h * .055); g.clip(); g.globalAlpha = .18; g.fillStyle = m.c[1]; for (let i = 0; i < 3; i++) { g.beginPath(); const x = w * .02 + i * h * .26; g.moveTo(x + k, 0); g.lineTo(x + k + h * .13, 0); g.lineTo(x + h * .13, h); g.lineTo(x, h); g.fill(); } g.restore();
  g.fillStyle = m.c[1]; const cx = h * .62, cy = h * .5, R = h * .27; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .45 : R; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); g.textBaseline = 'middle'; g.textAlign = 'center'; let fs = h * .62; do { g.font = `italic 900 ${fs}px Rubik, sans-serif`; fs -= 2; } while (g.measureText(tx).width > w - h * 1.45 && fs > 10); g.fillText(tx, (w + h * .75) / 2, h * .54); return c;
}
