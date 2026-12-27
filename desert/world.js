// Ochiq cho'l: kamera atrofida quadtree bo'laklar bilan chiziladi (yaqinda 2 m katak, ufqda 64 m), qum materiali, belgilar
import * as THREE from 'three';
import { World } from '../src/world.js';
import { U, LITE } from '../src/materials.js';
import { makeColliders } from '../src/physics.js';
import { TILE, RES, tileData } from './stage.js';
import { mulberry, vnoise } from '../src/track.js';
const N = RES + 1, ROOT = 5, KEY = (l, a, b) => l + ':' + a + ':' + b;

// qum + qoya: bitta material. ex = (soya, qoya balandligi, marshrutdan yon masofa), es = marshrut bo'yicha masofa
function sandMaterial(tex, q) {
  const lite = !q.post, m = lite ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: .94, metalness: 0, envMapIntensity: .58 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { dC: { value: tex.dune_ch }, dN: { value: tex.dune_nra || tex.rock_nra }, kC: { value: tex.rock_ch }, kN: { value: tex.rock_nra }, uSunW: U.sun });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ex; varying vec4 vE; varying vec3 wP; varying vec3 wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=ex; wP=(modelMatrix*vec4(position,1.)).xyz; wN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vE; varying vec3 wP; varying vec3 wN; uniform sampler2D dC,dN,kC,kN; uniform vec3 uSunW; vec3 nW;
      float tr1(float l,float o,float s,float f){ float c=o+sin(s*.021+o*3.)*1.6+sin(s*.0067+o)*3.4, a=abs(abs(l-c)-.82); return (1.-smoothstep(.10,.24+f,a))*smoothstep(-.35,.35,sin(s*.0043+o*5.)+.25); }`)
      .replace('#include <map_fragment>', `
        vec3 G=normalize(wN); vec2 w=wP.xz; float dist=length(cameraPosition-wP), nr=1.-smoothstep(10.,60.,dist), md=1.-smoothstep(60.,420.,dist);
        vec4 a=texture2D(dC,w/3.7), b=texture2D(dC,mat2(.8,.6,-.6,.8)*w/47.), c3=texture2D(dC,mat2(.6,-.8,.8,.6)*w/310.); float st=1.-G.y, slip=smoothstep(.05,.13,st);
        vec3 col=mix(vec3(.52,.300,.118),vec3(.70,.455,.215),clamp(b.a*.65+c3.a*.6-.12,0.,1.)); col*=mix(1.,.74+.52*a.a,.15+.85*nr); col=mix(col,vec3(.60,.335,.130)*(.94+.12*b.a),slip*.7);
        float ph=dot(w,vec2(.2,.98))*8.+(b.a*2.+a.a*.22)*5.+sin(dot(w,vec2(.98,-.2))*.55)*.8, rp=sin(ph), rf=(1.-smoothstep(5.,30.,dist))*(1.-slip); col*=1.+rp*.045*rf;
        // oldinda o'tgan mashinalar izlari
        float tk=0.; if(abs(vE.z)<34.&&dist<260.){ float f=dist*.006, l=vE.z, z=vE.w; tk=max(max(tr1(l,-3.,z,f),tr1(l,4.5,z,f)),max(tr1(l,-12.,z,f),max(tr1(l,13.5,z,f),tr1(l,.8,z*1.07,f)))); tk*=(1.-smoothstep(120.,260.,dist))*(1.-smoothstep(24.,34.,abs(l))); col*=1.-.24*tk; }
        nW=G; ${lite ? 'nW.xz+=vec2(.2,.98)*cos(ph)*.09*rf;' : 'vec4 t1=texture2D(dN,w/3.7); nW.xz+=vec2(t1.x*2.-1.,-(t1.y*2.-1.))*(.10+.42*nr)*(1.-slip*.6)+vec2(.2,.98)*cos(ph)*.15*rf; nW.x+=tk*.16*sin(vE.z*40.);'} 
        // qoya: tik joylar ochiq tosh, yotiq joylarni qum bosgan
        float rk=smoothstep(.6,3.2,vE.y+(b.a-.5)*3.)*smoothstep(.02,.16,st+(a.a-.5)*.10+vE.y*.0012);
        if(rk>.01){ vec3 aw=pow(abs(G),vec3(3.)); aw/=aw.x+aw.y+aw.z; float R=mix(9.,30.,smoothstep(60.,500.,dist)); vec4 k=texture2D(kC,wP.zy/R)*aw.x+texture2D(kC,wP.xy/R)*aw.z+texture2D(kC,w/R)*aw.y; float ly=.5+.5*sin(wP.y*.55+b.a*5.+k.a*2.); vec3 kc=k.rgb*mix(vec3(.40,.29,.23),vec3(.92,.60,.40),ly*.5+c3.a*.35)*(.55+.75*k.a); col=mix(col,kc,rk); ${lite ? '' : 'vec4 n2=texture2D(kN,wP.zy/R)*aw.x+texture2D(kN,wP.xy/R)*aw.z+texture2D(kN,w/R)*aw.y; vec2 nx=(n2.xy*2.-1.)*1.1*rk; nW+=vec3(nx.x*(1.-aw.x),nx.y*(1.-aw.y),nx.x*aw.x);'} }
        nW=normalize(nW);
        ${lite ? '' : `vec2 gc=floor(w*230.); float gh=fract(sin(dot(gc,vec2(12.9898,78.233)))*43758.5); vec3 Vd=normalize(cameraPosition-wP); float gl=step(.9965,gh)*pow(max(dot(normalize(Vd+uSunW),normalize(nW+vec3(fract(gh*91.)-.5,0.,fract(gh*37.)-.5)*.9)),0.),40.)*(1.-smoothstep(4.,16.,dist))*(1.-rk); totalEmissiveRadiance+=vec3(1.,.86,.62)*gl*3.;`}
        diffuseColor.rgb=col;`)
      .replace('#include <aomap_fragment>', '{ float s=smoothstep(0.,1.,vE.x); reflectedLight.directDiffuse*=s; reflectedLight.directSpecular*=s; }')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);');
  };
  m.side = THREE.DoubleSide; m.customProgramCacheKey = () => 'dsand2' + lite; return m;
}
// xarsanglar: qoramtir, uch tomondan tekstura
function boulderMaterial(tex, q) {
  const lite = !q.post, m = lite ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: .6 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { kC: { value: tex.rock_ch } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aV; varying float vA; varying vec3 wP,wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aV.x; wP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; wN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA; varying vec3 wP,wN; uniform sampler2D kC;').replace('#include <map_fragment>', 'vec3 N0=normalize(wN), aw=pow(abs(N0),vec3(4.)); aw/=aw.x+aw.y+aw.z; vec4 k=texture2D(kC,wP.zy/3.)*aw.x+texture2D(kC,wP.xz/3.)*aw.y+texture2D(kC,wP.xy/3.)*aw.z; diffuseColor.rgb=mix(k.rgb*vec3(.60,.45,.36)*(.6+.7*k.a),vec3(.50,.31,.14),smoothstep(.80,.97,N0.y+(k.a-.5)*.4)*.55)*mix(.55,1.,vA);'); }; m.customProgramCacheKey = () => 'dbld' + lite; return m;
}

export class DesertWorld extends World {
  constructor(r, a, q) { super(r, a, q); this.tiles = new Map(); this.queue = []; this.act = new Set(); }
  async build(T, labels, progress = () => { }) {
    this.track = T; const sc = this.scene, q = this.q; this.sky(T); if (sc.fog) { sc.fog.density = q.mini ? .00052 : .00040; sc.fog.color.setRGB(.74, .66, .56); this.scene.environmentIntensity = .85; } this.dome.onBeforeRender = () => { };
    U.bakeOnly.value = 0; this.mat = sandMaterial(this.a.tex, q); this.LF = q.mini ? .72 : q.lite ? 1.2 : 2.1; this.far = q.mini ? 2800 : 3600; this.vmats = []; this.index(); this.workers(T.id); progress(.2);
    this.props(T, labels); this.boulders(T); const s = T.at(T.start); this.focus = new THREE.Vector3(s.x, s.y + 3, s.z); for (let i = 0; i < 900; i++) { this.select(this.focus, 6); progress(.2 + .8 * Math.min(1, this.tiles.size / (q.mini ? 100 : q.lite ? 260 : 420))); await new Promise(r => setTimeout(r, 8)); if (!this.queue.length && !this.pend.size) break; }
  }
  // umumiy indeks: 32x32 katak + yon etak (LOD tirqishlarini yopadi)
  index() { const I = []; for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) { const k = j * N + i; I.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); } let b = N * N; const edge = f => { for (let i = 0; i < RES; i++) { const p = f(i), q = f(i + 1); I.push(p, q, b + i, q, b + i + 1, b + i, p, b + i, q, q, b + i, b + i + 1); } b += N; }; this.edges = [i => i, i => RES * N + i, i => i * N, i => i * N + RES]; this.edges.forEach(edge); this.idx = new THREE.BufferAttribute(new Uint16Array(I), 1); }
  tile(l, a, b) { return this.add(tileData(this.track, l, a, b)); }
  add(r) {
    const { l, a, b } = r, K = KEY(l, a, b), S = TILE << l, old = this.tiles.get(K); if (old) return old; if (r.g) this.track.seed(a, b, r.g); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(r.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(r.M, 3)); G.setAttribute('ex', new THREE.BufferAttribute(r.Sh, 4)); G.setIndex(this.idx); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(S / 2, (r.lo + r.hi) / 2, S / 2), Math.hypot(S * .7072, (r.hi - r.lo) / 2 + r.sk));
    const m = new THREE.Mesh(G, this.mat); m.position.set(a * S, 0, b * S); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = l === 0 && this.q.shadow > 1; m.visible = false; m.renderOrder = 10; this.scene.add(m); const t = { m, u: this.fr || 0 }; this.tiles.set(K, t); return t;
  }
  // ikki yordamchi oqim; ochilmasa bo'laklar asosiy oqimda, kadriga bittadan hisoblanadi
  workers(id) { this.pend = new Set(); this.wk = []; try { for (let i = 0; i < 2; i++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.n = 0; w.onmessage = e => { w.n--; this.pend.delete(KEY(e.data.l, e.data.a, e.data.b)); if (this.wk) this.add(e.data); }; w.onerror = e => { e.preventDefault?.(); for (const x of this.wk || []) x.terminate(); this.wk = []; this.pend.clear(); }; w.postMessage({ id }); this.wk.push(w); } } catch { this.wk = []; } }
  need(l, a, b, d) { const t = this.tiles.get(KEY(l, a, b)); if (t) { t.u = this.fr; return t; } if (!this.pend.has(KEY(l, a, b))) this.queue.push([d - l * 40, l, a, b]); return null; }
  // mashina va kamera turgan joy har doim eng aniq bo'lakda: kerak bo'lsa shu zahoti hisoblanadi
  must(x, z) { for (let l = ROOT; l >= 0; l--) { const S = TILE << l, a = Math.floor(x / S), b = Math.floor(z / S); if (l === ROOT) { if (!this.tiles.get(KEY(l, a, b))) this.tile(l, a, b); continue; } const A = a & ~1, B = b & ~1; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const t = this.tiles.get(KEY(l, A + i, B + j)); if (t) t.u = this.fr; else this.tile(l, A + i, B + j); } } }
  select(p, budget) {
    this.fr = (this.fr || 0) + 1; this.queue.length = 0; const me = this.me; if (me) { this.must(me.p[0], me.p[2]); this.must(p.x, p.z); } const show = new Set(), S0 = TILE << ROOT, px = p.x, pz = p.z, dist = (l, a, b) => { const S = TILE << l, dx = Math.max(a * S - px, 0, px - (a + 1) * S), dz = Math.max(b * S - pz, 0, pz - (b + 1) * S); return Math.hypot(dx, dz); };
    const go = (l, a, b, t) => { const S = TILE << l; if (l && dist(l, a, b) < S * this.LF) { const c = []; let ok = true; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const d = dist(l - 1, a * 2 + i, b * 2 + j), q = this.need(l - 1, a * 2 + i, b * 2 + j, d); if (!q) ok = false; c.push([a * 2 + i, b * 2 + j, q]); } if (ok) { for (const [x, z, q] of c) go(l - 1, x, z, q); return; } } show.add(t.m); };
    const a0 = Math.floor((px - this.far) / S0), a1 = Math.floor((px + this.far) / S0), b0 = Math.floor((pz - this.far) / S0), b1 = Math.floor((pz + this.far) / S0); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const t = this.need(ROOT, a, b, 0); if (t) go(ROOT, a, b, t); }
    // mashina 1,2 soniyadan keyin boradigan joy oldindan so'raladi
    if (me && me.speed > 12) { const ax = me.p[0] + me.v[0] * 1.2, az = me.p[2] + me.v[2] * 1.2, dd = (l, a, b) => { const S = TILE << l, dx = Math.max(a * S - ax, 0, ax - (a + 1) * S), dz = Math.max(b * S - az, 0, az - (b + 1) * S); return Math.hypot(dx, dz); }, ask = (l, a, b) => { if (!l || dd(l, a, b) >= (TILE << l) * Math.min(1, this.LF)) return; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (this.need(l - 1, a * 2 + i, b * 2 + j, dd(l - 1, a * 2 + i, b * 2 + j) + 60)) ask(l - 1, a * 2 + i, b * 2 + j); }; ask(ROOT, Math.floor(ax / S0), Math.floor(az / S0)); }
    for (const m of this.act) if (!show.has(m)) m.visible = false; for (const m of show) m.visible = true; this.act = show;
    if (this.queue.length) { this.queue.sort((x, y) => x[0] - y[0]); let i = 0; if (this.wk.length) { for (; i < this.queue.length; i++) { const w = this.wk[0].n <= this.wk[1].n ? this.wk[0] : this.wk[1]; if (w.n >= 4) break; const [, l, a, b] = this.queue[i], K = KEY(l, a, b); if (this.pend.has(K)) continue; this.pend.add(K); w.n++; w.postMessage({ l, a, b }); } } else for (; i < budget && i < this.queue.length; i++) { const [, l, a, b] = this.queue[i]; this.tile(l, a, b); } }
    if (this.tiles.size > 420) for (const [k, t] of this.tiles) if (this.fr - t.u > 240 && !show.has(t.m)) { this.scene.remove(t.m); t.m.geometry.dispose(); this.tiles.delete(k); }
  }
  dispose() { for (const w of this.wk || []) w.terminate(); this.wk = null; super.dispose(); }
  updateVeg(cam) { this.select(cam.position, 1); this.scatter(cam.position); const R = this.q.mini ? 320 : 600; if (((this.bf = (this.bf || 0) + 1) & 7) === 1) for (const m of this.bl || []) m.visible = m.userData.c.distanceTo(cam.position) < R; }
  // quruq butalar va mayda toshlar: faqat kamera atrofida, joyi doim bir xil
  scatter(p) {
    if (!this.sc || (this.sp && this.sp.distanceToSquared(p) < 300)) return; this.sp = this.sp || new THREE.Vector3(); this.sp.copy(p); const C = 13, R = this.q.mini ? 120 : 210, n = Math.ceil(R / C), a0 = Math.floor(p.x / C), b0 = Math.floor(p.z / C), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3(), o = {}, T = this.track; const k = this.sc.map(() => 0);
    for (let b = b0 - n; b <= b0 + n; b++) for (let a = a0 - n; a <= a0 + n; a++) { const cx = (a + .5) * C, cz = (b + .5) * C; if ((cx - p.x) ** 2 + (cz - p.z) ** 2 > R * R) continue; const dn = vnoise(cx / 95, cz / 95, 77); if (dn < .02) continue; let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); const r = () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 1013904223 | 0; return (h >>> 0) / 4294967296; }; r(); r(); const cn = r() * dn * 7 | 0; for (let c = 0; c < cn; c++) { const x = (a + r()) * C, z = (b + r()) * C, v = r(), s0 = r(), an = r(); T.surface(x, z, o); if (o.ny < .975 || Math.abs(T.nearest(x, z).lat) < 5) continue; const t = v < .84 ? 0 : 1, m = this.sc[t]; if (k[t] >= m.userData.cap) continue; const s = t ? .35 + s0 * .6 : .5 + s0 * .7; Q.setFromAxisAngle(Y, an * 6.28); M.compose(P.set(x, o.h - .05, z), Q, Z.set(s, s * (t ? .8 : .75), s)); m.setMatrixAt(k[t]++, M); } }
    this.sc.forEach((m, i) => { m.count = k[i]; m.visible = k[i] > 0; m.instanceMatrix.needsUpdate = true; });
  }
  props(T, labels) {
    const sc = this.scene, q = this.q, V = this.a.veg, st = c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 }), bush = V.shrub_1 || V.bush_1;
    const tuft = (g, col, cap) => { const mt = q.post ? st(col) : new THREE.MeshLambertMaterial({ color: col }); mt.side = THREE.DoubleSide; mt.map = this.a.tex.veg_atlas; mt.alphaTest = .40; mt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float l=dot(sampledDiffuseColor.rgb,vec3(.35,.5,.15)); diffuseColor.rgb=diffuse*(.35+l*5.5); }'); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); }; const m = new THREE.InstancedMesh(g, mt, cap); m.userData.cap = cap; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.count = 0; sc.add(m); return m; };
    this.sc = [tuft(V.grass_0, 0x8a7040, q.mini ? 420 : 1300), tuft(bush, 0x5c5230, q.mini ? 90 : 260)];
    // start va marra darvozasi
    const gate = (w, text, bg) => { const h = w.h, g = new THREE.Group(), y = T.ground(w.x, w.z), P = st(0x23272b), W2 = 9; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, 8, .5), P); m.position.set(s * W2, 3.2, 0); m.castShadow = true; g.add(m); } const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#fff'; x.font = 'italic 900 92px Rubik, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text + '  ·  LOKDRIFT', 512, 70, 960); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.BoxGeometry(W2 * 2 + .5, 2.3, .3), [P, P, P, P, new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })]); b.position.set(0, 6.6, 0); b.castShadow = true; g.add(b); g.position.set(w.x, y, w.z); g.rotation.y = -h; sc.add(g); };
    const a = T.at(T.start + 8), e = T.wps[T.wps.length - 1], L = T.legs[T.legs.length - 1]; gate({ x: a.x, z: a.z, h: a.h }, labels.start, '#d8141a'); gate({ x: e.x, z: e.z, h: L.h }, labels.finish, '#111417');
    // nuqta belgisi: yorug'lik ustuni va bayroq, faqat 300 m dan yaqinda ko'rinadi
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { k: { value: 0 }, t: U.time }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k,t; void main(){ float a=pow(1.-u.y,1.6)*(.42+.12*sin(u.y*40.-t*5.)); gl_FragColor=vec4(vec3(1.,.62,.05),min(1.,a*k*1.9)); }' });
    const B = this.beam = new THREE.Group(), cy = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 70, 20, 1, true), bm); cy.position.y = 33; cy.renderOrder = 38; B.add(cy); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 5, 6), st(0xf0f0ea)); pole.position.y = 2; const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshStandardMaterial({ color: 0xf2d13c, side: THREE.DoubleSide, roughness: .8 })); fl.position.set(.95, 3.9, 0); B.add(pole, fl); B.visible = false; sc.add(B); this.beamM = bm;
  }
  // marshrut yonidagi tosh uyumlari va qoya ustunlari: joyi doim bir xil, urilish hisoblanadi
  boulders(T) {
    const rnd = mulberry(T.T.seed * 31), V = this.a.veg, mt = this.rockM = boulderMaterial(this.a.tex, this.q), col = [], so = {}, G = [V.rock_0, V.rock_1, V.rock_2], few = this.q.mini ? .55 : 1, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let s = 260; s < T.total - 150; s += 60 + rnd() * 150) { const side = rnd() < .5 ? -1 : 1, a = T.at(s, side * (T.stage.lane + 26 + rnd() ** 1.5 * 120)), pil = rnd() < .16, n = Math.round((pil ? 7 : 9 + rnd() * 20) * few) + 2, ar = 4 + rnd() * 13, ang = rnd() * 6.28, L = [[], [], []]; if (T.surface(a.x, a.z, so).ny < .965 || T.wps.some(w => Math.hypot(w.x - a.x, w.z - a.z) < 70)) continue;
      for (let i = 0; i < n; i++) { const big = i < 3, r = big ? 2 + rnd() * 3.4 : .45 + rnd() ** 2 * 2.2, d = Math.sqrt(rnd()) * ar * (big ? .5 : 1), t = rnd() * 6.28, dx = Math.cos(t) * d * 1.7, dz = Math.sin(t) * d * .7, x = a.x + dx * Math.cos(ang) - dz * Math.sin(ang), z = a.z + dx * Math.sin(ang) + dz * Math.cos(ang); if (T.near(x, z) < T.stage.lane) continue; const y = T.ground(x, z), h = pil && !i ? 9 + rnd() * 8 : r * (.7 + rnd() * .6), w = pil && !i ? 3.6 : r; E.set(pil && !i ? 0 : (rnd() - .5) * .9, rnd() * 6.28, pil && !i ? .06 : (rnd() - .5) * .9); L[rnd() * 3 | 0].push(M.compose(new THREE.Vector3(x, y - h * .18, z), Q.setFromEuler(E), new THREE.Vector3(w, h, w * (.8 + rnd() * .5))).clone()); if (w > .5) col.push([x, z, w * .82, y]); }
      L.forEach((l, i) => { if (!l.length) return; const m = new THREE.InstancedMesh(G[i], mt, l.length); l.forEach((q, j) => m.setMatrixAt(j, q)); m.computeBoundingSphere(); m.castShadow = this.q.shadow > 0; m.receiveShadow = true; m.userData.c = m.boundingSphere.center; this.scene.add(m); (this.bl = this.bl || []).push(m); }); }
    this.colliders = makeColliders(col);
  }
  marker(w, k, D = 0) { const B = this.beam; if (!w || k <= 0) { B.visible = false; return; } B.visible = true; { const f = Math.max(1, D / 260); this.beam.children[0].scale.set(f, Math.max(1, D / 700), f); } this.beamM.uniforms.k.value = k; if (this.mk !== w) { this.mk = w; B.position.set(w.x, this.track.ground(w.x, w.z), w.z); } }
}
