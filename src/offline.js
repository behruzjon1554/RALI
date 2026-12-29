// Ilova bo'lib o'rnatilganda o'yinni to'liq telefonga yuklaydi. Yangi versiyada faqat o'zgargan fayllar olinadi.
// Nusxa butun bo'lgandagina ishlatiladi: files.json keshga eng oxirida yoziladi, eski nusxa shundan keyin o'chadi.
const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
const wait = ms => new Promise(r => setTimeout(r, ms));
export const offline = {
  pct: 0, state: '', on: null, busy: null, run: null,   // state: '' | 'load' | 'ready' | 'err'
  start(busy) { if (busy) this.busy = busy; return this.run = this.run || this.sync().catch(() => { this.set(this.have ? 'ready' : 'err'); setTimeout(() => this.start(), 60000); }).finally(() => { this.run = null; }); },
  set(s, p = this.pct) { if (s === this.state && p === this.pct) return; this.state = s; this.pct = p; this.on?.(); },
  async sync() {
    if (!window.caches || !crypto.subtle) return; const names = (await caches.keys()).filter(k => k.startsWith('ralli-')); let old = null, oldL = null;
    for (const k of names) { const r = await (await caches.open(k)).match('files.json'); if (r) { old = k; oldL = await r.json(); } } this.have = !!old; if (old) this.set('ready', 100);
    const r = await fetch('files.json', { cache: 'no-cache' }); if (!r.ok) throw 0; const txt = await r.text(), M = JSON.parse(txt), name = 'ralli-' + M.v; if (old === name) return;
    try { navigator.storage?.persist?.(); } catch { }
    const C = await caches.open(name), O = old && await caches.open(old), was = new Map(oldL ? oldL.files.map(f => [f[0], f[2]]) : []), Q = [...M.files]; let got = 0; if (!old) this.set('load', 0);
    const one = async () => {
      for (let f; f = Q.shift();) {
        const [p, size, h] = f; while (this.busy?.()) await wait(2000);   // poyga paytida internetni band qilmaydi
        if (!await C.match(p)) { const o = O && was.get(p) === h && await O.match(p); if (o) await C.put(p, o); else { const q = await fetch(p, { cache: 'no-cache' }); if (!q.ok) throw 0; const b = await q.arrayBuffer(); if (await hash(b) !== h) throw 0; await C.put(p, new Response(b, { headers: { 'content-type': q.headers.get('content-type') || 'application/octet-stream' } })); } }
        got += size; if (!old) this.set('load', Math.min(99, got / M.size * 100 | 0));
      }
    };
    await Promise.all([one(), one(), one(), one()]); await C.put('files.json', new Response(txt, { headers: { 'content-type': 'application/json' } })); this.have = true;
    for (const k of names) if (k !== name) await caches.delete(k); this.set('ready', 100);
  }
};
