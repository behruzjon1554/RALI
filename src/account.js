// Akkaunt: Google, Apple, pochta yoki telefon raqami bilan kirish; tanga, mashina, titul va rekordlar bulutda saqlanadi.
// Firebase Authentication + Realtime Database (users/<uid>/save). Kalitlar: src/firebase-config.js
import { fire, configured } from './net.js';
import { loginWith } from './firebase-config.js';
import { settings, save, times, params } from './settings.js';
import { stats, saveP, dumpProg, mergeProg, onSave } from './progress.js';
import { TRACK_IDS } from './track.js';
import { okAva } from './avatar.js';
const EMU = !!params.get('emu') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const account = {
  user: null, ready: false, on: () => { }, ways: EMU ? ['google', 'apple', 'phone', 'email'] : loginWith, get enabled() { return configured(); },
  async init() { if (!configured() || this._i) return this._i; return this._i = (async () => { try { const { U, auth } = await fire(); U.onAuthStateChanged(auth, u => { this.set(u && !u.isAnonymous ? u : null); }); } catch (e) { console.warn(e); this._i = null; } this.ready = true; })(); },
  set(u) { const ch = this.user?.uid !== u?.uid; this.user = u ? { uid: u.uid, name: u.displayName || '', mail: u.email || u.phoneNumber || '', via: u.providerData[0]?.providerId || '' } : null; this.fail = false; if (u && ch) this.pull().catch(e => { console.warn(e); this.fail = true; this.on(); }); this.on(); },
  // ---- kirish usullari ----
  async popup(id) { const { U, auth } = await fire(), P = id === 'google' ? new U.GoogleAuthProvider() : new U.OAuthProvider('apple.com'); await U.signInWithPopup(auth, P, U.browserPopupRedirectResolver); },
  async email(m, p, neu) { const { U, auth } = await fire(); neu ? await U.createUserWithEmailAndPassword(auth, m, p) : await U.signInWithEmailAndPassword(auth, m, p); },
  async forgot(m) { const { U, auth } = await fire(); auth.languageCode = settings.lang === 'uz' ? 'uz' : settings.lang; await U.sendPasswordResetEmail(auth, m); },
  async sms(num, box) { const { U, auth } = await fire(); if (EMU) auth.settings.appVerificationDisabledForTesting = true; this.rv?.clear?.(); this.rv = new U.RecaptchaVerifier(auth, box, { size: 'invisible' }); this.cf = await U.signInWithPhoneNumber(auth, num, this.rv); },
  async code(c) { if (!this.cf) throw new Error('auth/code-expired'); await this.cf.confirm(c); this.cf = null; },
  async logout() { const { U, auth } = await fire(); await this.push(true).catch(() => { }); await U.signOut(auth); },
  // akkaunt va bulutdagi ma'lumotni butunlay o'chirish (telefondagi yutuqlar qoladi)
  async remove() { const { U, D, auth, db } = await fire(), u = auth.currentUser; if (!u) return; await D.remove(D.ref(db, 'users/' + u.uid)); await U.deleteUser(u); delete stats.acc; saveP(); },
  // ---- bulut ----
  pack() { const o = { v: 1, at: Date.now(), prog: dumpProg(), set: { name: settings.name, color: settings.color, vehicle: settings.vehicle, ava: settings.ava || 0, avaImg: okAva(settings.avaImg) }, times: {} }; for (const t of [...TRACK_IDS, 'dunes']) { const l = times.get(t); if (l.length) o.times[t] = l.slice(0, 5); } return JSON.stringify(o); },
  // birinchi kirish: telefondagi va bulutdagi yutuqlar birlashadi; boshqa odamning akkaunti bo'lsa - bulutdagisi qo'yiladi
  async pull() {
    const { D, db } = await fire(), uid = this.user?.uid; if (!uid) return; const s = (await D.get(D.ref(db, `users/${uid}/save`))).val(), other = stats.acc && stats.acc !== uid; let o = null; try { o = s && JSON.parse(s); } catch { } if (this.user?.uid !== uid) return; mergeProg(o?.prog || (other ? {} : null), other); stats.acc = uid; this.pulled = uid; if (o) { if (o.set && (other || !settings.name || settings.name === 'Haydovchi' || stats.races === 0)) Object.assign(settings, o.set); else if (o.set?.name) { settings.name = o.set.name; settings.ava = o.set.ava || 0; if ('avaImg' in o.set) settings.avaImg = okAva(o.set.avaImg); } for (const [t, l] of Object.entries(o.times || {})) if (/^[a-z]{2,12}$/.test(t) && Array.isArray(l)) { if (other) times.clear?.(t); times.put(t, l); } } else if (other) { settings.name = ''; settings.ava = 0; settings.avaImg = ''; for (const t of [...TRACK_IDS, 'dunes']) times.clear?.(t); } if (this.user.name && !settings.name) settings.name = this.user.name.split(' ')[0].slice(0, 14); save(); saveP(); await this.push(true); this.on(); },
  async push(now) { if (!this.user) return; clearTimeout(this.tm); if (!now) { this.tm = setTimeout(() => this.push(true).catch(() => { }), 5000); return; } const { D, db } = await fire(), uid = this.user.uid; if (this.pulled !== uid) return this.pull().catch(e => { this.fail = true; throw e; });   /* avval bulutdagisini o'qiymiz: ustidan yozib yubormaslik uchun */ try { await D.set(D.ref(db, `users/${uid}/save`), this.pack()); this.saved = Date.now(); if (this.fail) { this.fail = false; this.on(); } } catch (e) { this.fail = true; throw e; } },
};
onSave(() => { if (account.user) account.push(); });
