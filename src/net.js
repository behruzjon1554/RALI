// Onlayn: Firebase Realtime Database. Xona, o'yinchilar (0..3 o'rin), holat uzatish, signalizatsiya
import { firebaseConfig, SEND_HZ } from './firebase-config.js';
import { params, settings } from './settings.js';
import { KINDS } from './physics.js';
import { myTitle } from './progress.js';
let cfg = firebaseConfig; const EMU = params.get('emu'); if (EMU && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) cfg = { apiKey: 'demo', projectId: 'demo-ralli', databaseURL: `http://127.0.0.1:9000?ns=demo-ralli-default-rtdb`, appId: '1:1:web:1' };
export const configured = () => !!(cfg.apiKey && cfg.databaseURL);
let F = null, conn = null, fb = null;
// Firebase ilovasi (akkaunt va reyting bitta ulanishdan foydalanadi)
export function fire() {
  if (fb) return fb; if (!configured()) return Promise.reject(new Error('noCfg'));
  fb = (async () => { const [A, U, D] = await Promise.all([import('../vendor/firebase/firebase-app.js'), import('../vendor/firebase/firebase-auth.js'), import('../vendor/firebase/firebase-database.js')]); const app = A.initializeApp(cfg), auth = U.initializeAuth(app, { persistence: EMU ? U.browserLocalPersistence : [U.indexedDBLocalPersistence, U.browserLocalPersistence], ...(EMU ? {} : { popupRedirectResolver: U.browserPopupRedirectResolver }) }), db = D.getDatabase(app); if (EMU) { U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(db, '127.0.0.1', 9000); } await auth.authStateReady(); return { U, D, auth, db }; })(); fb.catch(() => { fb = null; }); return fb;
}
export function connect() {
  if (conn) return conn;
  conn = (async () => { const { U, D, auth, db } = await fire(); let off = 0; D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { off = s.val() || 0; }); if (!auth.currentUser) await U.signInAnonymously(auth); F = { D, db, get uid() { return auth.currentUser?.uid; }, now: () => Date.now() + off }; return F; })(); conn.catch(() => { conn = null; }); return conn;
}
const wait = (p, ms = 12000) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('eNet')), ms))]);
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const errKey = e => { const m = (e?.code || '') + ' ' + (e?.message || ''); return /^(noCfg|eNoRoom|eFull|eStarted|eNet)$/.test(e?.message) ? e.message : /PERMISSION|permission|admin-restricted|operation-not-allowed|configuration-not-found/.test(m) ? 'ePerm' : 'eNet'; };
export class Room {
  constructor() { this.meta = null; this.players = {}; this.fin = {}; this.snap = {}; this.un = []; this.h = {}; }
  on(k, f) { this.h[k] = f; } emit(k, ...a) { this.h[k]?.(...a); }
  r(p) { return F.D.ref(F.db, `rooms/${this.code}/${p}`); }
  get now() { return F.now(); } get isHost() { return !!this.meta && this.meta.host === this.uid; } get uid() { return F.uid; }
  static async create(name, color, track) { await wait(connect()); const { D, db } = F; for (let i = 0; i < 6; i++) { const r = new Room(); r.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''); const s = await wait(D.get(D.ref(db, `rooms/${r.code}/players`))); if (s.exists()) continue; await wait(D.remove(D.ref(db, `rooms/${r.code}`))); await wait(D.set(r.r('meta'), { host: F.uid, track, state: 'lobby', created: D.serverTimestamp() })); await r.enter(name, color); return r; } throw new Error('eNet'); }
  static async join(code, name, color) { await wait(connect()); const { D, db } = F, r = new Room(); r.code = code; const s = await wait(D.get(D.ref(db, `rooms/${code}`))), v = s.val(); if (!v?.meta || !v.players) throw new Error('eNoRoom'); if (Object.keys(v.players).length >= 4) throw new Error('eFull'); if (v.meta.state !== 'lobby') throw new Error('eStarted'); await r.enter(name, color); return r; }
  async enter(name, color) {
    const { D } = F; let slot = -1; for (let i = 0; i < 4 && slot < 0; i++) { const res = await wait(D.runTransaction(this.r('players/' + i), c => c === null ? { uid: F.uid, name, color, ready: 0, mic: false, title: myTitle(), veh: (KINDS.includes(settings.vehicle) ? settings.vehicle : 'car') } : undefined, { applyLocally: false })).catch(e => { if (e.message === 'eNet') throw e; return null; }); if (res?.committed && res.snapshot.val()?.uid === F.uid) slot = i; } if (slot < 0) throw new Error('eFull'); this.slot = slot;
    this.od = [D.onDisconnect(this.r('pos/' + slot)), D.onDisconnect(this.r('sig/' + slot)), D.onDisconnect(this.r('players/' + slot))]; for (const o of this.od) o.remove(); const L = (p, f) => this.un.push(D.onValue(this.r(p), f, () => { })); D.remove(this.r('sig/' + slot)).catch(() => { });
    L('players', s => { const v = s.val() || {}, n = {}; for (const k of Object.keys(v)) if (v[k]?.uid) n[k] = v[k]; const old = this.players; this.players = n; if (!n[slot]) { if (!this.gone) { this.gone = true; this.emit('closed'); } return; } for (const k of Object.keys(old)) if (!n[k]) { delete this.snap[k]; this.emit('left', +k, old[k]); } this.migrate(); this.emit('players'); });
    L('meta', s => { const m = s.val(); if (!m) return; const p = this.meta; this.meta = m; this.migrate(); this.emit('meta', m, p); }); L('fin', s => { this.fin = s.val() || {}; this.emit('fin'); });
    const po = s => { if (+s.key === slot && !this.isBotSlot(slot)) return; const v = s.val(); if (typeof v !== 'string') return; this.push(+s.key, v); }; this.un.push(D.onChildAdded(this.r('pos'), po), D.onChildChanged(this.r('pos'), po));
  }
  isBotSlot(k) { return !this.players[k]; }
  migrate() { const m = this.meta, P = this.players; if (!m || !P[this.slot]) return; if (Object.values(P).some(p => p.uid === m.host)) return; const low = Math.min(...Object.keys(P).map(Number)); if (low === this.slot) F.D.set(this.r('meta/host'), F.uid).catch(() => { }); }
  setMeta(o) { return F.D.update(this.r('meta'), o); }
  setMe(o) { return F.D.update(this.r('players/' + this.slot), o).catch(() => { }); }
  // ---- holat: "t,x,y,z,qx,qy,qz,qw,vx,vy,vz,steer,rpm,brake,s" ----
  sync() { }
  encode(v) { const q = v.q; return [Math.round(this.now), ...v.p.map(a => a.toFixed(2)), ...q.map(a => Math.round(a * 1e4)), ...v.v.map(a => a.toFixed(1)), Math.round(v.steer * 100), Math.round(v.rpm), v.brake > .1 ? 1 : 0, v.surf.s.toFixed(1), Math.round(v.slip * 100)].join(','); }
  send(slot, v) { F.D.set(this.r('pos/' + slot), this.encode(v)).catch(() => { }); }
  push(k, str) { const a = str.split(',').map(Number); if (a.length < 16 || a.some(x => !isFinite(x))) return; const b = this.snap[k] = this.snap[k] || []; if (b.length && a[0] <= b[b.length - 1].t) return; b.push({ t: a[0], p: a.slice(1, 4), q: a.slice(4, 8).map(x => x / 1e4), v: a.slice(8, 11), steer: a[11] / 100, rpm: a[12], brake: a[13], s: a[14], slip: a[15] / 100 }); if (b.length > 20) b.shift(); }
  // interpolatsiya: 160 ms orqada, Hermit egri chizig'i; kechiksa 250 ms gacha oldindan hisoblash
  sample(k, out) {
    const b = this.snap[k]; if (!b?.length) return null; const T = this.now - 1000 / SEND_HZ - 80; let i = b.length - 1; while (i > 0 && b[i].t > T) i--; const A = b[i], B = b[i + 1]; if (B && A.t <= T) { const h = (B.t - A.t) / 1000, u = (T - A.t) / 1000 / h, u2 = u * u, u3 = u2 * u; const far = Math.hypot(B.p[0] - A.p[0], B.p[2] - A.p[2]) > 14 + h * 65; for (let j = 0; j < 3; j++) out.p[j] = far ? B.p[j] : (2 * u3 - 3 * u2 + 1) * A.p[j] + (u3 - 2 * u2 + u) * h * A.v[j] + (3 * u2 - 2 * u3) * B.p[j] + (u3 - u2) * h * B.v[j]; let d = 0; for (let j = 0; j < 4; j++) d += A.q[j] * B.q[j]; const s = d < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { out.q[j] = A.q[j] * (1 - u) + B.q[j] * s * u; l += out.q[j] ** 2; } l = Math.sqrt(l); for (let j = 0; j < 4; j++) out.q[j] /= l; for (const f of ['steer', 'rpm', 's', 'slip']) out[f] = A[f] + (B[f] - A[f]) * u; for (let j = 0; j < 3; j++) out.v[j] = A.v[j] + (B.v[j] - A.v[j]) * u; out.brake = B.brake; }
    else { const e = Math.max(0, Math.min(.25, (T - A.t) / 1000)); for (let j = 0; j < 3; j++) { out.p[j] = A.p[j] + A.v[j] * e; out.v[j] = A.v[j]; } for (let j = 0; j < 4; j++) out.q[j] = A.q[j]; for (const f of ['steer', 'rpm', 's', 'slip', 'brake']) out[f] = A[f]; } out.age = this.now - b[b.length - 1].t; return out;
  }
  finish(slot, t) { F.D.set(this.r('fin/' + slot), t).catch(() => { }); }
  async clearRace() { await Promise.all([...[0, 1, 2, 3].flatMap(i => [F.D.remove(this.r('pos/' + i)).catch(() => { }), F.D.remove(this.r('fin/' + i)).catch(() => { })])]); }
  // ---- WebRTC signalizatsiya ----
  signal(to, msg) { F.D.push(this.r(`sig/${to}/${this.slot}`), JSON.stringify(msg)).catch(() => { }); }
  onSignal(from, f) { const u = F.D.onChildAdded(this.r(`sig/${this.slot}/${from}`), s => { try { f(JSON.parse(s.val())); } catch { } F.D.remove(s.ref).catch(() => { }); }); this.un.push(u); return u; }
  async leave() { this.gone = true; for (const u of this.un) u(); this.un = []; for (const o of this.od || []) o.cancel().catch(() => { }); const last = Object.keys(this.players).length <= 1; await Promise.all(['pos/', 'sig/'].map(p => F.D.remove(this.r(p + this.slot)).catch(() => { }))); await F.D.remove(this.r('players/' + this.slot)).catch(() => { }); if (last) await F.D.remove(F.D.ref(F.db, 'rooms/' + this.code)).catch(() => { }); }
}
// dunyo natijalari
export async function pushScore(track, name, t, ti = '') { if (!configured()) return; await wait(connect()); const { D, db, uid } = F, r = D.ref(db, `scores2/${track}/${uid}`), s = await wait(D.get(r)); if (!s.exists() || s.val().t > t) await D.set(r, { n: name, t: Math.round(t * 1000) / 1000, ti }); }
export async function topScores(track) { await wait(connect()); const { D, db } = F, s = await wait(D.get(D.query(D.ref(db, 'scores2/' + track), D.orderByChild('t'), D.limitToFirst(50)))), o = []; s.forEach(c => { o.push({ ...c.val(), uid: c.key, me: c.key === F.uid }); }); return o; }
