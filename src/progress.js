// Missiyalar, titullar (vinil) va reyting. Hammasi telefonda saqlanadi; reyting onlayn xonada do'stlar bilan almashiladi, Firebase ulansa - butun dunyo
import { lang } from './i18n.js';
import { times, settings } from './settings.js';
import { TRACK_IDS } from './track.js';
import { FLEET_DATA } from './fleet.js';
import { CARS } from './cars.js';
const K = 'ralli.prog', B = 'ralli.board', rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const st = { drift: 0, driftBest: 0, jumps: 0, air: 0, vmax: 0, clean: 0, wins: 0, online: 0, mud: 0, fins: {}, done: {}, title: 'rookie', ...rd(K, {}) }; if (!st.id) st.id = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
let hook = null; export const onSave = f => { hook = f; };
export const stats = st, saveP = () => { st.ts = Date.now(); wr(K, st); hook?.(); };
// ---- akkaunt uchun: yutuqlarni berish va bulutdagisi bilan birlashtirish ----
export const dumpProg = () => { const { acc, day, ...o } = st; return o; };
export function mergeProg(p, replace) {
  if (!p) return; const N = v => typeof v === 'number' && isFinite(v) && v >= 0, same = st.acc && !replace, newer = same && (p.ts || 0) > (st.ts || 0); if (replace) for (const k of Object.keys(st)) if (!['id', 'day', 'paints', 'vehs', 'fins', 'done', 'title'].includes(k)) typeof st[k] === 'number' ? st[k] = 0 : delete st[k];
  for (const k of ['drift', 'driftBest', 'jumps', 'air', 'vmax', 'clean', 'wins', 'online', 'mud', 'races', 'fanN', 'dDone', 'streakMax']) if (N(p[k])) st[k] = Math.max(st[k] || 0, p[k]); if (N(p.coins)) st.coins = replace || newer ? p.coins : same ? st.coins : Math.max(st.coins || 0, p.coins);
  const un = (k, d, ok) => { const l = Array.isArray(p[k]) ? p[k].filter(ok) : []; st[k] = [...new Set([...(replace ? d : st[k] || d), ...l])]; }; un('paints', [0], v => Number.isInteger(v) && v >= 0 && v < 32); un('vehs', ['car', 'trophy', 'truck'], v => /^[a-z0-9]{2,12}$/.test(v)); const ob = (k, f) => { const o = replace ? {} : { ...st[k] }; for (const [a, v] of Object.entries(p[k] || {})) if (/^[a-z0-9]{2,14}$/.test(a) && N(v)) o[a] = f(o[a], v); st[k] = o; }; ob('fins', (a, v) => Math.max(a || 0, v)); ob('done', (a, v) => a || v);
  if ((replace || newer || !st.title) && typeof p.title === 'string') st.title = p.title.slice(0, 14); if ((replace || newer) && typeof p.bonusD === 'string') { st.bonusD = p.bonusD; st.streak = p.streak | 0; st.streakTot = p.streakTot | 0; } }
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
  { id: 'wolf', c: ['#1f5d2e', '#ffffff'], ...timeM('forest', 180), uz: ["O'rmon bo'risi", "O'rmon yo'lini 3:00 dan tez o't"], ru: ['Лесной волк', 'Лесная дорога быстрее 3:00'], en: ['Forest wolf', 'Forest road under 3:00'] },
  { id: 'eagle', c: ['#3b4a5a', '#ffd34d'], ...timeM('mountain', 190), uz: ["Tog' burguti", "Tog' yo'lini 3:10 dan tez o't"], ru: ['Горный орёл', 'Горная дорога быстрее 3:10'], en: ['Mountain eagle', 'Mountain road under 3:10'] },
  { id: 'storm', c: ['#0e8fa8', '#ffffff'], ...timeM('rain', 125), uz: ["Bo'ron ustasi", "Yomg'irli yo'lni 2:05 dan tez o't"], ru: ['Повелитель бури', 'Дождевая трасса быстрее 2:05'], en: ['Storm rider', 'Rain road under 2:05'] },
  { id: 'captain', c: ['#e0318c', '#ffffff'], need: 1, val: () => st.online, uz: ["Do'stlar sardori", "Onlayn poygada do'stingdan oldin marraga yet"], ru: ['Капитан', 'Обогнать друга в онлайн-гонке'], en: ['Captain', 'Beat a friend in an online race'] },
  { id: 'legend', c: ['#0d0d10', '#f2d13c'], need: 12, val: () => MISSIONS.filter(m => m.need && m.id !== 'legend' && st.done[m.id]).length, uz: ['Afsona', 'Qolgan 12 ta missiyani bajar'], ru: ['Легенда', 'Выполнить остальные 12 миссий'], en: ['Legend', 'Complete the other 12 missions'] },
];
// reytingda birinchi turgan odamgagina beriladi; o'zib ketishsa yo'qoladi
export const FASTEST = { id: 'fastest', c: ['#f2d13c', '#b80d12'], uz: ["Eng tez o'yinchi", "Istalgan trassa reytingida 1-o'rinda tur"], ru: ['Самый быстрый', 'Быть первым в рейтинге любой трассы'], en: ['Fastest player', 'Hold 1st place on any stage ranking'] };
// kunlik va do'kon titullari (Afsona hisobiga kirmaydi)
export const EXTRA = [
  { id: 'loyal', c: ['#ffffff', '#d8141a'], how: 'streak', uz: ['Sodiq haydovchi', "7 kun ketma-ket kirib bonus ol"], ru: ['Верный гонщик', 'Забирать бонус 7 дней подряд'], en: ['Loyal driver', 'Claim the bonus 7 days in a row'] },
  { id: 'daily', c: ['#2bb3ff', '#0d1a26'], how: 'daily', uz: ['Har kunlik qahramon', '15 ta kunlik missiyani bajar'], ru: ['Герой дня', 'Выполнить 15 ежедневных миссий'], en: ['Daily hero', 'Complete 15 daily missions'] },
  { id: 'flame', c: ['#ff7a00', '#2a0a00'], price: 1200, uz: ['Olov', "Do'kondan sotib ol"], ru: ['Пламя', 'Купить в магазине'], en: ['Flame', 'Buy in the shop'] },
  { id: 'tiger', c: ['#f2a900', '#14181a'], price: 2000, uz: ["Yo'lbars", "Do'kondan sotib ol"], ru: ['Тигр', 'Купить в магазине'], en: ['Tiger', 'Buy in the shop'] },
  { id: 'king', c: ['#5a0f8f', '#f2d13c'], price: 3500, uz: ["Yo'l shohi", "Do'kondan sotib ol"], ru: ['Король дороги', 'Купить в магазине'], en: ['Road king', 'Buy in the shop'] },
];
const ALL = [...MISSIONS, ...EXTRA, FASTEST]; export const titleOf = id => ALL.find(m => m.id === id) || null; export const tName = id => titleOf(id)?.[lang()]?.[0] || '', tDesc = m => m[lang()][1]; export const okTitle = id => titleOf(id) ? id : '';
export const isFastest = () => TRACK_IDS.some(t => { const l = board(t); return l.length > 1 && l[0].me; });
export const unlocked = id => id === 'fastest' ? isFastest() : !!st.done[id]; export const myTitle = () => unlocked(st.title) ? st.title : '';
export const setTitle = id => { st.title = id; saveP(); };
export const progress = m => Math.min(1, m.val() / m.need);
export function check() { const n = []; if (!st.done.loyal && (st.streakMax || 0) >= 7) { st.done.loyal = Date.now(); n.push(titleOf('loyal')); } if (!st.done.daily && (st.dDone || 0) >= 15) { st.done.daily = Date.now(); n.push(titleOf('daily')); } for (let r = 0; r < 2; r++) for (const m of MISSIONS) if (!st.done[m.id] && m.val() >= m.need) { st.done[m.id] = Date.now(); n.push(m); } if (n.length) { if (!myTitle() && st.title !== 'none') st.title = n[0].id; saveP(); } return n; }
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

// ---- tanga, kunlik bonus, kunlik missiyalar, garaj ----
// telefon vaqti bo'yicha mahalliy sana: YYYY-MM-DD
const today = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.toLocaleDateString('sv'); };
st.coins = st.coins || 0; st.paints = st.paints || [0]; st.vehs = st.vehs || ['car', 'trophy', 'truck']; st.races = st.races || 0;
// 7 kunlik zanjir: har kuni kattaroq; 3-kuni ikki baravar tanga, 7-kuni katta sovg'a va "Sodiq haydovchi"
export const STREAK = [{ c: 50 }, { c: 75 }, { c: 100, x2: 1 }, { c: 150 }, { c: 200, paint: 7 }, { c: 300 }, { c: 500, x2: 1, title: 'loyal' }];
const DPOOL = [
  { k: 'drift', need: 30, u: 's', coins: 80, val: b => st.drift - b.drift, uz: 'Bugun jami 30 soniya drift qil', ru: 'Сегодня 30 секунд заноса', en: 'Drift for 30 seconds today' },
  { k: 'jumps', need: 8, coins: 70, val: b => st.jumps - b.jumps, uz: 'Bugun 8 marta sakra', ru: 'Сегодня 8 прыжков', en: 'Make 8 jumps today' },
  { k: 'races', need: 3, coins: 100, val: b => st.races - b.races, uz: '3 marta marraga yet', ru: 'Финишировать 3 раза', en: 'Finish 3 races' },
  { k: 'speed', need: 150, u: 'km/h', coins: 60, val: () => st.dv || 0, uz: '150 km/soatga chiq', ru: 'Разогнаться до 150 км/ч', en: 'Reach 150 km/h' },
  { k: 'win', need: 1, coins: 120, val: b => st.wins - b.wins, uz: "Raqiblar bilan poygada 1-o'rin ol", ru: 'Победить соперников', en: 'Win a race against rivals' },
  { k: 'clean', need: 1, coins: 110, val: b => st.clean - b.clean, uz: "YOMON! chiqarmay marraga yet", ru: 'Финиш без ПЛОХО!', en: 'Finish with no BAD!' },
  { k: 'forest', need: 1, coins: 90, val: b => (st.fins.forest || 0) - (b.f?.forest || 0), uz: "O'rmon yo'lida marraga yet", ru: 'Финиш на лесной дороге', en: 'Finish the forest road' },
  { k: 'mountain', need: 1, coins: 110, val: b => (st.fins.mountain || 0) - (b.f?.mountain || 0), uz: "Tog' yo'lida marraga yet", ru: 'Финиш на горной дороге', en: 'Finish the mountain road' },
  { k: 'rain', need: 1, coins: 90, val: b => (st.fins.rain || 0) - (b.f?.rain || 0), uz: "Yomg'irli yo'lda marraga yet", ru: 'Финиш на дождевой трассе', en: 'Finish the rain road' },
  { k: 'desert', need: 1, coins: 110, val: b => (st.fins.desert || 0) - (b.f?.desert || 0), uz: "Cho'l yo'lida marraga yet", ru: 'Финиш в пустыне', en: 'Finish the desert road' },
  { k: 'snow', need: 1, coins: 110, val: b => (st.fins.snow || 0) - (b.f?.snow || 0), uz: "Qorli yo'lda marraga yet", ru: 'Финиш на снежной дороге', en: 'Finish the snow road' },
  { k: 'slide', need: 3, u: 's', coins: 90, val: () => st.db || 0, uz: 'Bitta driftni 3 soniya ushla', ru: 'Удержать занос 3 секунды', en: 'Hold one drift for 3 seconds' },
];
export const DAY_ALL = 150; // uchalasi bajarilsa qo'shimcha sovg'a
const snap = () => ({ drift: st.drift, jumps: st.jumps, races: st.races, wins: st.wins, clean: st.clean, f: { ...st.fins } });
function roll() { const d = today(); if (st.day?.d === d) return st.day; let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; const ks = DPOOL.map(m => m.k), pick = []; while (pick.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const k = ks[(h >>> 8) % ks.length]; if (!pick.includes(k) && !(pick.some(x => TRACK_IDS.includes(x)) && TRACK_IDS.includes(k))) pick.push(k); } st.dv = 0; st.db = 0; st.day = { d, b: snap(), ks: pick, got: {}, all: 0, x2: 0 }; saveP(); return st.day; }
export const daily = () => { const D = roll(); return D.ks.map(k => { const m = DPOOL.find(x => x.k === k), v = Math.max(0, m.val(D.b)); return { ...m, v, p: Math.min(1, v / m.need), done: !!D.got[k], txt: m[lang()] }; }); };
export const x2 = () => roll().x2 === 1, coins = () => st.coins;
const earn = n => { n = Math.round(n * (x2() ? 2 : 1)); st.coins += n; return n; };
// bugungi bonus: olinmagan bo'lsa {day, ...sovg'a}
export function bonusToday() { const d = today(); if (st.bonusD === d) return null; const s = st.bonusD === today(-1) ? (st.streak || 0) % 7 : 0; return { day: s + 1, ...STREAK[s] }; }
export function claimBonus() { const b = bonusToday(); if (!b) return null; st.bonusD = today(); st.streak = b.day; st.streakTot = b.day > 1 ? (st.streakTot || 0) + 1 : 1; st.streakMax = Math.max(st.streakMax || 0, st.streakTot); roll(); if (b.x2) st.day.x2 = 1; b.got = earn(b.c); if (b.paint != null && !st.paints.includes(b.paint)) st.paints.push(b.paint); else if (b.paint != null) b.got += earn(150); saveP(); return { ...b, unl: check() }; }
// kunlik missiyalarni tekshiradi: yangi bajarilganlar ro'yxati
export function checkDaily() { const D = roll(), out = []; for (const m of daily()) if (!m.done && m.v >= m.need) { D.got[m.k] = 1; st.dDone = (st.dDone || 0) + 1; out.push({ txt: m.txt, got: earn(m.coins) }); } if (!D.all && D.ks.every(k => D.got[k])) { D.all = 1; out.push({ all: 1, got: earn(DAY_ALL) }); } if (out.length) saveP(); return out; }
// poyga uchun tanga: marra + o'rin + rekord + toza
export function raceCoins({ first, record, clean, rivals }) { st.races++; return earn(20 + (first && rivals ? 30 : 0) + (record ? 25 : 0) + (clean ? 15 : 0)); }
// garaj: ranglar (car.js COLORS bilan bir xil tartib)
export const PAINT_PRICE = [0, 300, 300, 300, 300, 300, 300, 900, 900, 1200, 1500];
export const ownPaint = i => st.paints.includes(i);
export const ownVeh = id => st.vehs.includes(id) || !vehPrice(id), vehPrice = id => CARS[id]?.price ?? FLEET_DATA[id]?.price ?? 0;
export function buy(kind, id) { const price = kind === 'paint' ? PAINT_PRICE[id] : kind === 'veh' ? vehPrice(id) : titleOf(id)?.price; if (price == null || st.coins < price || (kind === 'paint' ? ownPaint(id) : kind === 'veh' ? ownVeh(id) : st.done[id])) return false; st.coins -= price; if (kind === 'paint') st.paints.push(id); else if (kind === 'veh') st.vehs.push(id); else st.done[id] = Date.now(); saveP(); return true; }
