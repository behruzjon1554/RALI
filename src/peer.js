// Sozlamasiz onlayn: telefonlar bir-biriga WebRTC orqali to'g'ridan-to'g'ri ulanadi (PeerJS ommaviy serveri faqat tanishtiradi).
// Firebase ulansa (src/firebase-config.js) o'yin o'sha Room sinfiga o'tadi. Bu sinf Room bilan bir xil interfeysga ega.
import { okAva } from './avatar.js';
import { Room } from './net.js';
import { params, settings } from './settings.js';
import { KINDS } from './physics.js';
import { myTitle, okTitle, share, merge } from './progress.js';
const TEST = params.get('peer') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? { host: 'localhost', port: 9100, path: '/', secure: false } : {};   // faqat mahalliy sinov uchun
import { TRACK_IDS as TRACKS } from './track.js';
const DOOR = 'lokdrift-ralli-v1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }];
let lib; const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs/peerjs.min.js', import.meta.url).href; s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; no(new Error('eNet')); }; document.head.appendChild(s); }));
const open = async id => { const Peer = await load(); return new Promise((ok, no) => { const o = { config: { iceServers: ICE }, debug: 0, ...TEST }, p = id ? new Peer(id, o) : new Peer(o), t = setTimeout(() => { p.destroy(); no(new Error('eNet')); }, 12000); p.once('open', () => { clearTimeout(t); p.on('disconnected', () => setTimeout(() => { if (!p.destroyed) try { p.reconnect(); } catch { } }, 1500)); ok(p); }); p.on('error', e => { clearTimeout(t); no(Object.assign(new Error(e.type === 'unavailable-id' ? 'busy' : 'eNet'), { type: e.type })); }); }); };
const cleanName = n => String(n ?? '').trim().slice(0, 14) || 'Lokdrift';
export class PeerRoom extends Room {
  constructor() { super(); this.id = crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now(); this.off = 0; this.rtt = 1e9; this.con = {}; this.last = {}; this.sigH = {}; this.sigQ = {}; this.ice = ICE; }
  get now() { return Date.now() + this.off; } get uid() { return this.id; } get hostSlot() { const k = Object.keys(this.players).find(k => this.players[k].uid === this.meta?.host); return k === undefined ? -1 : +k; }
  static async create(name, color, track) {
    const r = new PeerRoom(); r.peer = await open(); for (let i = 0; ; i++) { r.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''); try { await r.openDoor(); break; } catch (e) { if (e.message !== 'busy' || i > 4) { r.peer.destroy(); throw e; } } }
    r.slot = 0; r.meta = { host: r.id, track, state: 'lobby', n: 0 }; r.players = { 0: r.me(name, color) }; r.run(); return r;
  }
  static async join(code, name, color) {
    if (!/^[A-Z0-9]{5}$/.test(code)) throw new Error('eNoRoom'); const r = new PeerRoom(); r.code = code; r.peer = await open();
    try {
      const m = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('eNet')), 15000), end = f => x => { clearTimeout(t); f(x); }; r.peer.on('error', e => { if (e.type === 'peer-unavailable') end(no)(new Error('eNoRoom')); }); const c = r.peer.connect(DOOR + code, { reliable: true, serialization: 'json' }); c.on('open', () => c.send({ k: 'hello', p: r.me(name, color) })); c.on('data', x => { if (x?.k === 'ok') end(ok)(x); else if (x?.k === 'no') end(no)(new Error(x.e)); setTimeout(() => c.close(), 400); }); });
      r.slot = m.slot; r.meta = m.meta; r.players = m.players; r.off = m.now - Date.now(); r.run(); for (const k of Object.keys(r.players)) if (+k !== r.slot) for (const label of ['c', 'p']) r.bind(+k, r.peer.connect(r.players[k].pid, { label, reliable: label === 'c', serialization: 'json', metadata: { slot: r.slot, uid: r.id } }), label); return r;
    } catch (e) { r.peer.destroy(); throw e; }
  }
  me(name, color) { return { uid: this.id, name: cleanName(name), color, ready: 0, mic: false, pid: this.peer.id, title: myTitle(), ava: okAva(settings.avaImg), veh: (KINDS.includes(settings.vehicle) ? settings.vehicle : 'car') }; }
  // xona "eshigi": kod bo'yicha topiladigan manzil, uni boshlovchi ushlab turadi
  async openDoor() { const d = await open(DOOR + this.code); if (this.gone) return d.destroy(); this.door = d; d.on('connection', c => c.on('data', m => { if (m?.k === 'hello') this.hello(c, m.p || {}); })); }
  hello(c, p) { const no = e => c.send({ k: 'no', e }); if (!this.isHost) return no('eNoRoom'); if (this.meta.state !== 'lobby') return no('eStarted'); let s = 0; while (s < 4 && this.players[s]) s++; if (s > 3) return no('eFull'); const q = { uid: String(p.uid).slice(0, 60), name: cleanName(p.name), color: Math.max(0, Math.min(10, p.color | 0)), ready: 0, mic: false, pid: String(p.pid).slice(0, 80), title: okTitle(p.title), ava: okAva(p.ava), veh: KINDS.includes(p.veh) ? p.veh : 'car' }; this.players = { ...this.players, [s]: q }; this.last[s] = performance.now(); c.send({ k: 'ok', slot: s, meta: this.meta, players: this.players, now: this.now }); this.all({ k: 'join', s, p: q }, false, s); this.emit('players'); }
  run() {
    this.peer.on('connection', c => { const s = c.metadata?.slot, u = c.metadata?.uid; let n = 0; const go = () => { if (this.players[s]?.uid === u) this.bind(s, c, c.label); else if (n++ < 40 && !this.gone) setTimeout(go, 150); else c.close(); }; go(); }); this.iv = setInterval(() => this.beat(), 1000); this.bye = () => { this.all({ k: 'bye' }); this.peer.destroy(); this.door?.destroy(); }; addEventListener('pagehide', this.bye);
  }
  bind(s, c, label) { const k = this.con[s] = this.con[s] || {}; k[label] = c; this.last[s] = performance.now(); c.on('data', m => { if (this.con[s]?.[label] === c) { this.last[s] = performance.now(); this.recv(s, m); } }); c.on('close', () => { if (label === 'c' && this.con[s]?.c === c) this.lost(s); }); c.on('error', () => { }); if (label === 'c') { const hi = () => c.send({ k: 'bd2', b: share() }); c.open ? hi() : c.on('open', hi); } }
  raw(s, m, fast) { const k = this.con[s], ch = fast && k?.p?.open ? k.p : k?.c?.open ? k.c : null; if (ch) { if (!fast || (ch.dataChannel?.bufferedAmount || 0) < 6000) ch.send(m); return; } const h = this.hostSlot; if (h !== s && h !== this.slot && this.con[h]?.c?.open) this.con[h].c.send({ k: 'fwd', to: s, m }); } // to'g'ri yo'l yopiq bo'lsa boshlovchi orqali
  all(m, fast, skip) { for (const k of Object.keys(this.players)) if (+k !== this.slot && +k !== skip) this.raw(+k, m, fast); }
  recv(s, m) {
    if (!m || typeof m !== 'object') return; const host = s === this.hostSlot, P = this.players; switch (m.k) {
      case 'fwd': if (this.isHost && P[m.to] && m.m) this.raw(+m.to, { k: 'via', from: s, m: m.m }, m.m.k === 'p'); break;
      case 'via': if (host && m.m && !['fwd', 'via', 'meta', 'left', 'join', 'clr'].includes(m.m.k)) this.recv(+m.from, m.m); break;
      case 'ping': this.raw(s, { k: 'pong', t: m.t, n: this.now }); break;
      case 'pong': if (host) { const r = Date.now() - m.t; if (r >= 0 && r <= this.rtt * 1.25) { this.rtt = Math.min(this.rtt, r); this.off += (m.n + r / 2 - Date.now() - this.off) * (this.sy ? .4 : 1); this.sy = true; } } break;
      case 'p': if (typeof m.d === 'string' && m.d.length < 220 && (m.s === s || (host && !P[m.s]))) this.push(+m.s, m.d); break;
      case 'me': if (P[s]) { this.players = { ...P, [s]: { ...P[s], ready: Number(m.o.ready ?? P[s].ready), mic: !!(m.o.mic ?? P[s].mic), fans: Math.max(0, Math.min(9999999, (m.o.fans ?? P[s].fans) | 0)), title: okTitle(m.o.title ?? P[s].title), ava: okAva(m.o.ava ?? P[s].ava), veh: KINDS.includes(m.o.veh) ? m.o.veh : P[s].veh, color: Math.max(0, Math.min(10, (m.o.color ?? P[s].color) | 0)) } }; this.emit('players'); } break;
      case 'meta': if (host && TRACKS.includes(m.m?.track)) { const p = this.meta; this.meta = m.m; this.emit('meta', this.meta, p); } break;
      case 'join': if (host) { this.players = { ...P, [m.s]: { ...m.p, name: cleanName(m.p.name), title: okTitle(m.p.title), ava: okAva(m.p.ava) } }; this.emit('players'); } break;
      case 'left': if (host && +m.s !== this.slot) this.drop(+m.s); break;
      case 'fin': if ((m.s === s || (host && !P[m.s])) && isFinite(m.t)) { this.fin = { ...this.fin, [m.s]: m.t }; this.emit('fin'); } break;
      case 'bd2': merge(m.b); this.emit('board'); break;
      case 'clr': if (host) { this.fin = {}; this.snap = {}; } break;
      case 'sig': if (this.sigH[s]) this.sigH[s](m.m); else (this.sigQ[s] = this.sigQ[s] || []).push(m.m); break;
      case 'bye': this.lost(s, true); break;
    }
  }
  beat() { this.all({ k: 'ping', t: Date.now() }); const n = performance.now(); if (n - (this.lb || n) > 5000) for (const k in this.last) this.last[k] = n; this.lb = n; for (const k of Object.keys(this.players)) if (+k !== this.slot && n - (this.last[k] || n) > (this.meta?.state === 'load' ? 45000 : 8000)) this.lost(+k);   // trassa qurilayotganda telefon bir necha soniya javob bermasligi mumkin
    }
  lost(s, bye) { if (!this.players[s]) return; if (this.isHost || bye || s === this.hostSlot) { if (this.isHost) this.all({ k: 'left', s }, false, s); this.drop(s); } }
  drop(s) { const old = this.players[s]; if (!old) return; const k = this.con[s]; delete this.con[s]; delete this.last[s]; delete this.snap[s]; delete this.sigQ[s]; k?.c?.close(); k?.p?.close(); const n = { ...this.players }; delete n[s]; this.players = n; this.emit('left', s, old); this.migrate(); this.emit('players'); }
  migrate() { const P = this.players, m = this.meta; if (!m || this.hostSlot >= 0) return; const low = Math.min(...Object.keys(P).map(Number)), prev = m; this.meta = { ...m, host: P[low].uid }; this.rtt = 1e9; if (low === this.slot) { let i = 0; const go = () => { if (this.gone || !this.isHost) return; this.openDoor().catch(() => { if (i++ < 12) setTimeout(go, 5000); }); }; setTimeout(go, 1500); } this.emit('meta', this.meta, prev); }
  setMeta(o) { if (!this.isHost) return Promise.resolve(); const p = this.meta; this.meta = { ...p, ...o }; this.all({ k: 'meta', m: this.meta }); setTimeout(() => this.emit('meta', this.meta, p), 0); return Promise.resolve(); }
  setMe(o) { this.players = { ...this.players, [this.slot]: { ...this.players[this.slot], ...o } }; this.all({ k: 'me', o }); if (!('fans' in o)) this.emit('players'); return Promise.resolve(); }
  send(slot, v) { this.all({ k: 'p', s: slot, d: this.encode(v) }, true); }
  finish(slot, t) { this.fin = { ...this.fin, [slot]: t }; this.all({ k: 'fin', s: slot, t }); this.emit('fin'); }
  async clearRace() { this.fin = {}; this.snap = {}; this.all({ k: 'clr' }); }
  sync() { this.all({ k: 'bd2', b: share() }); }
  signal(to, msg) { this.raw(to, { k: 'sig', m: msg }); }
  onSignal(from, f) { this.sigH[from] = f; for (const m of (this.sigQ[from] || []).splice(0)) f(m); return () => { if (this.sigH[from] === f) delete this.sigH[from]; }; }
  async leave() { this.gone = true; clearInterval(this.iv); removeEventListener('pagehide', this.bye); this.all({ k: 'bye' }); await new Promise(r => setTimeout(r, 250)); this.peer.destroy(); this.door?.destroy(); }
}
