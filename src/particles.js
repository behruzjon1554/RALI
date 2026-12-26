// Chang, tutun, shag'al parchalari: bitta instanced billboard tizimi
import * as THREE from 'three';
import { U } from './materials.js';
export class Particles {
  constructor(scene, tex, n) {
    this.n = n; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pA', this.a); g.setAttribute('pB', this.b); g.instanceCount = 0;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: tex }, sun: U.sun }, vertexShader: `attribute vec4 pA,pB; varying vec2 u; varying vec4 vC; varying float vK; uniform vec3 sun; void main(){ u=position.xy*.5+.5; float r=pB.x,c=cos(r),s=sin(r); vec4 mv=viewMatrix*vec4(pA.xyz,1.); mv.xy+=mat2(c,-s,s,c)*position.xy*pA.w; vK=pB.z; vec3 V=normalize(cameraPosition-pA.xyz); float bk=pow(max(dot(-V,sun),0.),3.); vec3 dust=vec3(.60,.475,.335)*(1.05+bk*1.4), sm=vec3(.72,.73,.76)*(1.+bk); vC=vec4(pB.z<.5?dust:pB.z<1.5?sm:vec3(.10,.075,.05),pB.y*smoothstep(.4,2.2,-mv.z)); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 u; varying vec4 vC; varying float vK; uniform sampler2D t; void main(){ float a; vec3 c=vC.rgb; if(vK>1.5){ a=step(length(u-.5),.42); } else { vec4 x=texture2D(t,u); a=x.a; c*=.72+.45*x.r*u.y; } a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const mesh = this.mesh = new THREE.Mesh(g, this.m); mesh.frustumCulled = false; mesh.renderOrder = 40; scene.add(mesh); this.p = []; for (let i = 0; i < n; i++) this.p.push({ l: 0 }); this.k = 0; this.cam = new THREE.Vector3();
  }
  emit(x, y, z, vx, vy, vz, size, grow, life, alpha, kind) { const p = this.p[this.k]; this.k = (this.k + 1) % this.n; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.g = grow; p.l = p.L = life; p.a = alpha; p.kd = kind; p.r = Math.random() * 6.28; p.w = (Math.random() - .5) * 1.2; }
  // g'ildirakdan chang
  wheels(v, dt, scale = 1) {
    if (v.speed < 2) return; for (let i = 0; i < 4; i++) { const w = v.wheels[i]; if (!w.contact) continue; const rear = i > 1; const rate = (rear ? 1 : .45) * (Math.min(1, v.speed / 26) * 15 + w.slip * 40) * scale; w.pe = (w.pe || 0) + rate * dt; while (w.pe > 1) { w.pe--; const r = Math.random; this.emit(w.gx + (r() - .5) * .3, w.gy + .08, w.gz + (r() - .5) * .3, v.v[0] * .22 + (r() - .5) * 1.6, .5 + r() * 1.3, v.v[2] * .22 + (r() - .5) * 1.6, .16 + r() * .2, 1.0 + w.slip * 1.5 + r() * .8, .8 + r() * 1.3, (.10 + .20 * w.slip) * (.6 + r() * .5), 0); if (r() < .30 + w.slip * .4) this.emit(w.gx, w.gy + .08, w.gz, v.v[0] * .35 + (r() - .5) * 4, 1.5 + r() * 3.4, v.v[2] * .35 + (r() - .5) * 4, .012 + r() * .022, 0, .7, 1, 2); } }
  }
  exhaust(x, y, z, vx, vz, k) { this.emit(x, y, z, vx + (Math.random() - .5) * .3, .3, vz + (Math.random() - .5) * .3, .05, .55, .55, .10 * k, 1); }
  update(dt, cam) {
    const A = this.a.array, B = this.b.array; let c = 0; const live = []; for (const p of this.p) { if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; if (p.kd === 2) p.vy -= 9.8 * dt; else { const f = 1 - 1.6 * dt; p.vx *= f; p.vy *= f; p.vz *= f; p.vx += .5 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt * (.4 + p.l / p.L); p.r += p.w * dt; p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; live.push(p); }
    live.sort((a, b) => b.d - a.d); for (const p of live) { const t = 1 - p.l / p.L, o = c * 4; A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = p.s; B[o] = p.r; B[o + 1] = p.a * (p.kd === 2 ? 1 : Math.min(1, t * 9) * (1 - t) ** 1.3); B[o + 2] = p.kd; c++; } this.mesh.geometry.instanceCount = c; this.mesh.visible = c > 0; if (c) { this.a.clearUpdateRanges(); this.b.clearUpdateRanges(); this.a.addUpdateRange(0, c * 4); this.b.addUpdateRange(0, c * 4); this.a.needsUpdate = this.b.needsUpdate = true; }
  }
}
