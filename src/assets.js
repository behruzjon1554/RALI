import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export async function loadAssets(renderer, q, onp) {
  const base = new URL('../assets/', import.meta.url).href, tex = {}; let done = 0; const list = [];
  const k2 = new KTX2Loader().setTranscoderPath(new URL('../vendor/three/jsm/libs/basis/', import.meta.url).href).detectSupport(renderer), gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tl = new THREE.TextureLoader(), an = Math.min(q.aniso, renderer.capabilities.getMaxAnisotropy());
  const add = p => { list.push(p.then(r => { done++; onp(done / list.length); return r; })); return list[list.length - 1]; };
  const ktx = (n, srgb, wrap) => add(k2.loadAsync(base + 'textures/' + n + '.ktx2').then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; tex[n] = t; }));
  const img = (n, srgb, wrap, f = n) => add(tl.loadAsync(base + 'textures/' + f + '.webp').then(t => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; tex[n] = t; }));
  for (const n of ['gravel', 'grass', 'forest', 'rock']) { ktx(n + '_ch', true, true); if (q.groundNormals === 1 || n === 'rock' || (q.groundNormals && n === 'gravel')) ktx(n + '_nra', false, true); }
  ktx('veg_atlas', true); ktx('imp_atlas', true); ktx('livery', true); img('mud', false, true); img('puff', true); img('banner', true); img('sky', true, false, q.skyLow ? 'sky_low' : 'sky');
  const G = {}; for (const n of [q.lite ? 'car_m' : 'car', 'car_lod', 'veg']) add(gl.loadAsync(base + 'models/' + n + '.glb').then(g => { G[n] = g.scene; }));
  await Promise.all(list); tex.sky.wrapS = THREE.RepeatWrapping; tex.sky.needsUpdate = true; for (const n of ['gravel', 'grass', 'forest']) tex[n + '_nra'] = tex[n + '_nra'] || tex.rock_nra;
  const veg = {}; G.veg.updateMatrixWorld(true); G.veg.traverse(o => { if (!o.isMesh) return; const s = o.geometry, g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(s.attributes)) { const n = k === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); g.setAttribute(k === 'color' ? 'aV' : k, new THREE.BufferAttribute(f, n)); } g.setIndex(s.index); g.applyMatrix4(o.matrixWorld); let nm = o.name; if (!nm || !/_\d$/.test(nm)) nm = o.parent.name; veg[nm] = g; });
  k2.dispose(); return { tex, veg, car: G.car || G.car_m, lod: G.car_lod };
}
