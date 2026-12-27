// cars.json: mashinalar ro'yxati (nomi, modeli, tezligi, rangi). models/ papkasidagi GLB shu yerdan ulanadi
import * as THREE from 'three';
import { FLEET_DATA } from './fleet.js';
import { SPECS, KINDS } from './physics.js';
import { VIEWS, COLORS } from './car.js';
export const CARS = {};
export const carColor = (kind, i) => i ? COLORS[i] : CARS[kind]?.color ?? COLORS[0];
export async function loadCars() {
  let L; try { const r = await fetch(new URL('../cars.json', import.meta.url), { cache: 'no-cache' }); L = (await r.json()).cars; } catch (e) { console.warn('cars.json', e.message); return; }
  for (const c of Array.isArray(L) ? L : []) { const id = String(c.id || '').replace(/[^a-z0-9_]/gi, '').slice(0, 12); if (!id) continue; const file = typeof c.file === 'string' && /^models\/[\w .()-]+\.(glb|gltf)$/i.test(c.file) ? c.file : null;
    if (!SPECS[id]) { if (!file) continue; const b = SPECS[c.base] ? c.base : 'wrc'; SPECS[id] = { ...SPECS[b], id }; VIEWS[id] = { ...VIEWS[b], base: b }; FLEET_DATA[id] = { ...(FLEET_DATA[b] || FLEET_DATA.wrc), price: 0 }; KINDS.push(id); }
    if (file) VIEWS[id] = { ...VIEWS[id], base: VIEWS[id].base || id, file, turn: +c.turn || 0, len: +c.length || 0 };
    if (c.speed > 60) SPECS[id].vmax = Math.min(300, +c.speed); CARS[id] = { name: String(c.name || id).slice(0, 24), price: Number.isFinite(c.price) ? c.price : null, author: String(c.author || '').slice(0, 80), color: /^#[0-9a-f]{6}$/i.test(c.color) ? parseInt(c.color.slice(1), 16) : undefined }; }
}
// begona GLB ni o'yinga moslash: uzunligi va g'ildiraklari bo'yicha joylaydi, g'ildiraklarni ajratadi (nomida wheel/tire/rim bo'lsa)
export function fitModel(scene, S) {
  const root = new THREE.Group(); scene.updateMatrixWorld(true); const g = new THREE.Group(); g.add(scene); root.add(g); if (S.turn) g.rotation.y = S.turn * Math.PI / 180; root.updateMatrixWorld(true);
  const W = []; scene.traverse(o => { if (/wheel|tyre|tire|\brim\b|whl/i.test(o.name) && !/steer|arch|well|spare/i.test(o.name) && !W.some(w => { let p = o.parent; while (p) { if (p === w) return true; p = p.parent; } return false; })) W.push(o); });
  const box = new THREE.Box3(), v = new THREE.Vector3(), C = W.map(o => { box.setFromObject(o); return { o, c: box.getCenter(new THREE.Vector3()), s: box.getSize(new THREE.Vector3()) }; }).filter(w => isFinite(w.c.x) && w.s.length() > 0); const zs = C.map(w => w.c.z), hzM = C.length >= 4 ? (Math.max(...zs) - Math.min(...zs)) / 2 : 0;
  box.setFromObject(scene); const size = box.getSize(v.clone()), k = hzM > .1 ? S.hz / hzM : (S.len || S.hz * 3.1) / size.z; const cz = hzM > .1 ? (Math.max(...zs) + Math.min(...zs)) / 2 : (box.min.z + box.max.z) / 2, cx = (box.min.x + box.max.x) / 2; root.scale.setScalar(k); root.position.set(-cx * k, -box.min.y * k, -cz * k); root.updateMatrixWorld(true);
  const out = new THREE.Group(); let wheel = null; if (hzM > .1) { const fr = C.filter(w => w.c.x > cx && w.c.z < cz); if (fr.length) { wheel = new THREE.Group(); const ct = new THREE.Vector3(); for (const w of fr) { box.setFromObject(w.o); ct.add(box.getCenter(v)); } ct.divideScalar(fr.length); const R = box.getSize(new THREE.Vector3()).y / 2; for (const w of fr) wheel.attach(w.o); wheel.updateMatrixWorld(true); const h = new THREE.Group(); h.add(wheel); wheel.position.sub(ct); h.scale.setScalar(S.R / R); wheel = h; } for (const w of C) if (!wheel || !fr.includes(w)) w.o.removeFromParent(); }
  out.add(root); return { body: out, wheel };
}
