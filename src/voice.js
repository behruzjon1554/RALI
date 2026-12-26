// Ovozli chat: har juftlik uchun WebRTC audio ulanish, signalizatsiya Firebase orqali. Mikrofon faqat tugma bosilib, ruxsat berilganda yoqiladi
import { iceServers } from './firebase-config.js';
export class VoiceChat {
  constructor(room) { this.room = room; this.peers = {}; this.muted = {}; this.mic = false; this.track = null; this.level = {}; this.sync(); this.iv = setInterval(() => this.levels(), 200); }
  sync() { const me = this.room.slot, P = this.room.players; for (const k of Object.keys(P)) if (+k !== me && (!this.peers[k] || this.peers[k].uid !== P[k].uid)) { this.drop(k); this.open(+k, P[k].uid); } for (const k of Object.keys(this.peers)) if (!P[k]) this.drop(k); }
  open(k, uid) {
    const pc = new RTCPeerConnection({ iceServers: this.room.ice || iceServers }), p = this.peers[k] = { pc, uid, q: [], off: null, polite: this.room.slot > k }, au = p.au = document.createElement('audio'); au.autoplay = true; au.playsInline = true; au.muted = !!this.muted[k]; pc.ontrack = e => { au.srcObject = new MediaStream([e.track]); au.play().catch(() => { p.blocked = true; }); }; pc.onicecandidate = e => { if (e.candidate) this.room.signal(k, { c: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && !p.polite) this.offer(k, true); }; p.off = this.room.onSignal(k, m => { p.chain = (p.chain || Promise.resolve()).then(() => this.recv(k, p, m)).catch(() => { }); }); if (!p.polite) { p.tx = pc.addTransceiver('audio', { direction: 'sendrecv' }); if (this.track) p.tx.sender.replaceTrack(this.track); setTimeout(() => this.offer(k), 400); }
  }
  async offer(k, restart) { const p = this.peers[k]; if (!p || p.pc.signalingState === 'closed') return; try { await p.pc.setLocalDescription(await p.pc.createOffer({ iceRestart: !!restart })); this.room.signal(k, { d: p.pc.localDescription.toJSON() }); } catch { } }
  async recv(k, p, m) { const pc = p.pc; if (pc.signalingState === 'closed') return; if (m.d) { await pc.setRemoteDescription(m.d); if (m.d.type === 'offer') { p.tx = pc.getTransceivers()[0]; p.tx.direction = 'sendrecv'; if (this.track) await p.tx.sender.replaceTrack(this.track); await pc.setLocalDescription(await pc.createAnswer()); this.room.signal(k, { d: pc.localDescription.toJSON() }); } for (const c of p.q.splice(0)) await pc.addIceCandidate(c).catch(() => { }); } else if (m.c) { if (pc.remoteDescription) await pc.addIceCandidate(m.c).catch(() => { }); else p.q.push(m.c); } }
  async setMic(on) { // foydalanuvchi tugmani bosganda
    if (on) { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); this.track = s.getAudioTracks()[0]; } else { this.track?.stop(); this.track = null; } this.mic = on; for (const p of Object.values(this.peers)) { p.tx?.sender.replaceTrack(this.track).catch(() => { }); if (p.blocked) p.au.play().then(() => { p.blocked = false; }).catch(() => { }); } this.room.setMe({ mic: on });
  }
  setMuted(k, m) { this.muted[k] = m; if (this.peers[k]) this.peers[k].au.muted = m; }
  levels() { for (const [k, p] of Object.entries(this.peers)) { const s = p.pc.getReceivers?.()[0]?.getSynchronizationSources?.()[0]; this.level[k] = s?.audioLevel || 0; } }
  state(k) { return this.peers[k]?.pc.connectionState || 'none'; }
  drop(k) { const p = this.peers[k]; if (!p) return; p.off?.(); p.pc.close(); p.au.srcObject = null; delete this.peers[k]; }
  close() { clearInterval(this.iv); this.track?.stop(); this.track = null; for (const k of Object.keys(this.peers)) this.drop(k); }
}
