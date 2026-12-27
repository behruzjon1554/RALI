import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { VIEWS } from './car.js';
import { fitModel } from './cars.js';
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
  k2.dispose(); const car = G.car || G.car_m; return { tex, veg, car, lod: G.car_lod, models: { car, car_lod: G.car_lod }, extra: {} };
}
// kerak bo'lganda yuklanadi: yuk mashinasi va cho'l teksturalari (boshqalar ortiqcha yuklamasin)
export async function ensureAssets(a, renderer, q, need, onp = () => { }) {
  const base = new URL('../assets/', import.meta.url).href, jobs = [], an = Math.min(q.aniso, renderer.capabilities.getMaxAnisotropy()); let k2 = null;
  const kl = () => k2 = k2 || new KTX2Loader().setTranscoderPath(new URL('../vendor/three/jsm/libs/basis/', import.meta.url).href).detectSupport(renderer);
  const once = (key, f) => { if (!a.extra[key]) a.extra[key] = f().catch(e => { delete a.extra[key]; throw e; }); jobs.push(a.extra[key]); };
  const ktx = (n, srgb, wrap) => kl().loadAsync(base + 'textures/' + n + '.ktx2').then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; a.tex[n] = t; });
  const glb = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), own = k => once(k, async () => { const gl = glb(), [m, l] = await Promise.all([q.lite ? k + '_m' : k, k + '_lod'].map(n => gl.loadAsync(base + 'models/' + n + '.glb'))); await ktx(k + '_livery', true); a.models[k] = m.scene; a.models[k + '_lod'] = l.scene; });
  for (const k of new Set(need.models || [])) { const S = VIEWS[k]; if (!S) continue; const b = S.base || k; if (b !== 'car') own(b);
    if (S.file) once(k + '_file', async () => { const gl = glb(), { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js'), d = new DRACOLoader().setDecoderPath(new URL('../vendor/three/jsm/libs/draco/gltf/', import.meta.url).href); gl.setDRACOLoader(d); try { const g = await gl.loadAsync(new URL('../' + S.file, import.meta.url).href); a.models[k + '_file'] = fitModel(g.scene, S); } catch (e) { console.warn(S.file, e.message); } d.dispose(); if (k !== b) { await a.extra[b]; a.models[k] = a.models[b]; } }); }
  const pair = (key, names) => once(key, async () => { const L = []; for (const [k, n] of names.entries()) { L.push(ktx(n + '_ch', true, true)); if (q.groundNormals === 1 || (q.groundNormals && !k)) L.push(ktx(n + '_nra', false, true)); } await Promise.all(L); for (const n of names) a.tex[n + '_nra'] = a.tex[n + '_nra'] || a.tex.rock_nra; });
  if (need.desert) pair('desert', ['sand', 'dune']); if (need.snow) pair('snow', ['ice', 'snow']);
  if (!jobs.length) return; onp(.02); await Promise.all(jobs); k2?.dispose();
}
