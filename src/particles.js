// Chang, tutun, shag'al parchalari: bitta instanced billboard tizimi
import * as THREE from 'three';
import { U } from './materials.js';
export class Particles {
  constructor(scene, tex, n, wet, dry, snow) {
    this.wet = wet; this.dry = dry || snow; this.n = n; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pA', this.a); g.setAttribute('pB', this.b); g.instanceCount = 0;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: tex }, sun: U.sun, cc: { value: snow ? new THREE.Vector3(.80, .85, .91) : new THREE.Vector3(.10, .072, .046) }, dc: { value: snow ? new THREE.Vector3(.80, .85, .91) : dry ? new THREE.Vector3(.80, .56, .33) : new THREE.Vector3(.60, .475, .335) } }, vertexShader: `attribute vec4 pA,pB; varying vec2 u; varying vec4 vC; varying float vK; uniform vec3 sun,dc,cc; void main(){ u=position.xy*.5+.5; float r=pB.x,c=cos(r),s=sin(r); vec4 mv=viewMatrix*vec4(pA.xyz,1.); mv.xy+=mat2(c,-s,s,c)*position.xy*pA.w; vK=pB.z; vec3 V=normalize(cameraPosition-pA.xyz); float bk=pow(max(dot(-V,sun),0.),3.); vec3 dust=dc*(1.05+bk*1.4), sm=vec3(.72,.73,.76)*(1.+bk); vC=vec4(pB.z<.5?dust:pB.z<1.5?sm:pB.z<2.5?cc:vec3(.46,.48,.50),pB.y*smoothstep(.4,2.2,-mv.z)); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 u; varying vec4 vC; varying float vK; uniform sampler2D t; void main(){ float a; vec3 c=vC.rgb; if(vK>1.5&&vK<2.5){ a=step(length(u-.5),.42); } else { vec4 x=texture2D(t,u); a=x.a; c*=.72+.45*x.r*u.y; } a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const mesh = this.mesh = new THREE.Mesh(g, this.m); mesh.frustumCulled = false; mesh.renderOrder = 40; scene.add(mesh); this.p = []; for (let i = 0; i < n; i++) this.p.push({ l: 0 }); this.k = 0; this.cam = new THREE.Vector3();
  }
  emit(x, y, z, vx, vy, vz, size, grow, life, alpha, kind) { const p = this.p[this.k]; this.k = (this.k + 1) % this.n; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.g = grow; p.l = p.L = life; p.a = alpha; p.kd = kind; p.r = Math.random() * 6.28; p.w = (Math.random() - .5) * 1.2; }
  // g'ildirakdan chang
  wheels(v, dt, scale = 1) {
    if (v.speed < 2) return; for (let i = 0; i < 4; i++) { const w = v.wheels[i]; if (!w.contact) continue; const rear = i > 1; const rate = (rear ? 1 : .45) * (Math.min(1, v.speed / 26) * 15 + w.slip * 40) * scale * (this.dry ? 1.7 : 1) * (v.C?.R > .5 ? 1.4 : 1); w.pe = (w.pe || 0) + rate * dt; while (w.pe > 1) { w.pe--; const r = Math.random; const dk = this.dry ? 1.6 : 1; this.emit(w.gx + (r() - .5) * .3, w.gy + .08, w.gz + (r() - .5) * .3, v.v[0] * .22 + (r() - .5) * 1.6, .5 + r() * 1.3, v.v[2] * .22 + (r() - .5) * 1.6, .16 + r() * .2, (1.0 + w.slip * 1.5 + r() * .8) * dk, (.8 + r() * 1.3) * dk, (.10 + .20 * w.slip) * (.6 + r() * .5), 0); if (r() < .30 + w.slip * .4) this.emit(w.gx, w.gy + .08, w.gz, v.v[0] * .35 + (r() - .5) * 4, 1.5 + r() * 3.4, v.v[2] * .35 + (r() - .5) * 4, .012 + r() * .022, 0, .7, 1, 2); } }
  }
  // ho'l yo'l: g'ildirakdan suv changi va loy parchalari
  splash(v, dt, scale = 1, pud = 0) {
    if (v.speed < 2.5) return; const r = Math.random; for (let i = 0; i < 4; i++) { const w = v.wheels[i]; if (!w.contact) continue; const k = Math.min(1, v.speed / 24), rate = ((i > 1 ? 1 : .6) * k * 22 + w.slip * 34) * scale * (1 + pud); w.pe = (w.pe || 0) + rate * dt; while (w.pe > 1) { w.pe--; const sx = v.R[0] * w.sx, sz = v.R[6] * w.sx;
      this.emit(w.gx + (r() - .5) * .25, w.gy + .10, w.gz + (r() - .5) * .25, v.v[0] * .35 + sx * r() * 2 + (r() - .5), 1.1 + r() * 2.2 * k, v.v[2] * .35 + sz * r() * 2 + (r() - .5), .10 + r() * .14, 1.3 + r() * 1.1, .45 + r() * .45, (.16 + .12 * w.slip) * (.6 + r() * .6), 3);
      for (let q = 0; q < 2; q++) if (r() < .75) this.emit(w.gx, w.gy + .12, w.gz, v.v[0] * (.45 + r() * .3) + sx * r() * 3.2 + (r() - .5) * 2, 2 + r() * 4.2, v.v[2] * (.45 + r() * .3) + sz * r() * 3.2 + (r() - .5) * 2, .014 + r() ** 2 * .045, 0, .9, 1, 2); } }
  }
  exhaust(x, y, z, vx, vz, k) { this.emit(x, y, z, vx + (Math.random() - .5) * .3, .3, vz + (Math.random() - .5) * .3, .05, .55, .55, .10 * k, 1); }
  update(dt, cam) {
    const A = this.a.array, B = this.b.array; let c = 0; const live = []; for (const p of this.p) { if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; if (p.kd === 2) p.vy -= 9.8 * dt; else { const f = 1 - 1.6 * dt; p.vx *= f; p.vy *= f; p.vz *= f; p.vx += .5 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt * (.4 + p.l / p.L); p.r += p.w * dt; p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; live.push(p); }
    live.sort((a, b) => b.d - a.d); for (const p of live) { const t = 1 - p.l / p.L, o = c * 4; A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = p.s; B[o] = p.r; B[o + 1] = p.a * (p.kd === 2 ? 1 : Math.min(1, t * 9) * (1 - t) ** 1.3); B[o + 2] = p.kd; c++; } this.mesh.geometry.instanceCount = c; this.mesh.visible = c > 0; if (c) { this.a.clearUpdateRanges(); this.b.clearUpdateRanges(); this.a.addUpdateRange(0, c * 4); this.b.addUpdateRange(0, c * 4); this.a.needsUpdate = this.b.needsUpdate = true; }
  }
}

// Yomg'ir: tomchilar kamera atrofidagi qutida aylanadi, hammasi vertex shaderda hisoblanadi
export class Rain {
  constructor(scene, n, snow) {
    this.snow = snow; const g = new THREE.InstancedBufferGeometry(), sd = new Float32Array(n * 3); for (let i = 0; i < sd.length; i++) sd[i] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 3)); g.instanceCount = n;
    this.u = { off: { value: new THREE.Vector3() }, rel: { value: new THREE.Vector3(0, -10, 0) }, inv: { value: new THREE.Matrix4() } }; this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: this.u,
      ...(snow ? { vertexShader: `attribute vec3 sd; uniform vec3 off,rel; uniform mat4 inv; varying vec2 q; varying float a; void main(){ vec3 B=vec3(26.,13.,26.); vec3 o=off+vec3(sin(off.y*.6+sd.x*40.),0.,cos(off.y*.5+sd.z*40.))*.7; vec3 p=mod(sd*B+o-cameraPosition,B)-B*.5+cameraPosition; vec3 l=(inv*vec4(p,1.)).xyz; q=vec2(position.x,position.y*2.-1.); vec4 v=viewMatrix*vec4(p,1.), v2=viewMatrix*vec4(p+rel*.012,1.); float d=-v.z; a=smoothstep(13.,5.,d)*smoothstep(.4,1.2,d); if((abs(l.x)<1.1&&l.y>.1&&l.y<2.6&&abs(l.z)<3.)||a<.01){ gl_Position=vec4(2.,2.,2.,1.); return; } float r=.010+.016*sd.y; v.xy+=(position.y>.5?v2.xy-v.xy:vec2(0.))+q*r; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec2 q; varying float a; void main(){ gl_FragColor=vec4(vec3(.93,.95,.98),a*.85*smoothstep(1.,.35,length(q)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` } : {
      vertexShader: `attribute vec3 sd; uniform vec3 off,rel; uniform mat4 inv; varying vec2 q; varying float a; void main(){ vec3 B=vec3(20.,11.,20.); vec3 p=mod(sd*B+off-cameraPosition,B)-B*.5+cameraPosition; vec3 l=(inv*vec4(p,1.)).xyz; q=position.xy; vec4 va=viewMatrix*vec4(p,1.), vb=viewMatrix*vec4(p+rel*.026,1.); float d=-va.z; a=smoothstep(10.,3.,d)*smoothstep(.25,.9,d); if((abs(l.x)<.80&&l.y>.15&&l.y<1.50&&l.z>-1.05&&l.z<1.75)||a<.01){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 s=normalize(cross(vb.xyz-va.xyz,va.xyz))*(.0034+.0014*d); gl_Position=projectionMatrix*vec4(mix(va.xyz,vb.xyz,position.y)+s*position.x,1.); }`,
      fragmentShader: `varying vec2 q; varying float a; void main(){ gl_FragColor=vec4(vec3(.74,.79,.85),a*.80*(1.-abs(q.x))*(.35+.65*q.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }) }); this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 45; scene.add(this.mesh); this.d = snow ? new THREE.Vector3(1.1, -1.7, .5) : new THREE.Vector3(1.4, -10.5, .8);
  }
  update(dt, v, inv) { this.u.off.value.addScaledVector(this.d, dt); this.u.rel.value.set(this.d.x - v[0], this.d.y, this.d.z - v[2]); this.u.inv.value.copy(inv); }
}

// G'ildirak izlari: halqa bufer, bitta chizish. Qor va qumda chuqurroq (to'qroq), chetida yorug' qirra
export class Trails {
  constructor(scene, max, deep, tint) {
    this.max = max; this.P = new Float32Array(max * 12); this.U = new Float32Array(max * 12); const I = []; for (let i = 0; i < max; i++) { const b = i * 4; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); for (let j = 0; j < 4; j++) this.P[(b + j) * 3 + 1] = -999; }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', this.a = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('tu', this.b = new THREE.BufferAttribute(this.U, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); this.k = 0; this.last = new Map();
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { col: { value: new THREE.Color(tint) }, deep: { value: deep } },
      vertexShader: 'attribute vec3 tu; varying vec3 v; varying float d; void main(){ v=tu; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec3 v; varying float d; uniform vec3 col; uniform float deep; void main(){ float x=abs(v.x), tr=step(.42,fract(v.y*5.5+x*.8))*(1.-smoothstep(10.,26.,d)); float a=smoothstep(1.,.80,x)*v.z*deep*(.72+.28*tr); vec3 c=mix(col,col*2.4+.06,smoothstep(.70,.92,x)); gl_FragColor=vec4(c,a*(1.-smoothstep(70.,120.,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; scene.add(this.mesh);
  }
  add(id, v, w) { // orqa g'ildiraklar
    const lo = this.k; let n = 0; for (const i of [2, 3]) { const h = v.wheels[i], key = id * 4 + i; if (!h.contact || v.speed < 1) { this.last.delete(key); continue; } let L = this.last.get(key); if (!L) { this.last.set(key, { x: h.gx, y: h.gy, z: h.gz, s: 0, e: null }); continue; } const dx = h.gx - L.x, dz = h.gz - L.z, d = Math.hypot(dx, dz); if (d < .55) continue; if (d > 4) { this.last.delete(key); continue; }
      const nx = -dz / d * w, nz = dx / d * w, o = this.k * 12, P = this.P, U = this.U, st = Math.min(1, .62 + h.slip * .6), E = L.e || [L.x - nx, L.y, L.z - nz, L.x + nx, L.y, L.z + nz], N = [h.gx - nx, h.gy, h.gz - nz, h.gx + nx, h.gy, h.gz + nz];
      for (let j = 0; j < 3; j++) { P[o + j] = E[j]; P[o + 3 + j] = E[3 + j]; P[o + 6 + j] = N[j]; P[o + 9 + j] = N[3 + j]; } for (const y of [1, 4, 7, 10]) P[o + y] += .022; const s1 = L.s + d; U.set([-1, L.s, L.a ?? st, 1, L.s, L.a ?? st, -1, s1, st, 1, s1, st], o); this.a.addUpdateRange(o, 12); this.b.addUpdateRange(o, 12); this.last.set(key, { x: h.gx, y: h.gy, z: h.gz, s: s1 % 200, e: N, a: st }); this.k = (this.k + 1) % this.max; n++; } if (n) { this.a.needsUpdate = this.b.needsUpdate = true; } }
}
