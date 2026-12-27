// GLB: materiallarni bitta "matte" chizishga birlashtirish + LOD + meshopt siqish
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, quantize, meshopt, joinPrimitives, transformPrimitive, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
const [,, RAW, OUT] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const KEEP = new Set(['paint','glass','glass_front','lamp_glass','lamp_front','lamp_rear','mirror','banner','gauge_face','screen']);
async function car(lod, name = 'car') { // 0 - to'liq, 2 - telefon uchun yengil, 1 - uzoqdagi raqib
  const d = await io.read(`${RAW}/${name}.glb`); const root = d.getRoot(); const buf = root.listBuffers()[0];
  const matte = d.createMaterial('matte').setRoughnessFactor(1).setMetallicFactor(1);
  if (lod === 1) for (const n of root.listNodes()) if (['gauge_speed','gauge_rpm','needle_speed','needle_rpm','tablet_screen','column','arm_upper','arm_fore','hand','mirror_in','lamp_glass','tablet'].includes(n.getName())) n.dispose();
  for (const mesh of root.listMeshes()) {
    const merge = [];
    for (const p of mesh.listPrimitives()) {
      const m = p.getMaterial(), pos = p.getAttribute('POSITION'), n = pos.getCount(); let c = p.getAttribute('COLOR_0');
      const keep = KEEP.has(m.getName()), bc = keep ? [1,1,1] : m.getBaseColorFactor();
      const col = new Uint16Array(n*4), e = [1,1,1,1];
      for (let i=0;i<n;i++){ if (c) c.getElement(i,e); const a = keep||!c ? (c?e[0]:1) : e[0]; for (let k=0;k<3;k++) col[i*4+k]=Math.round(Math.min(1,a*bc[k])*65535); col[i*4+3]=65535; }
      p.setAttribute('COLOR_0', d.createAccessor().setType('VEC4').setNormalized(true).setArray(col).setBuffer(buf));
      for (const s of p.listSemantics()) if (/^(COLOR_[1-9]|TANGENT|TEXCOORD_[1-9]|_)/.test(s)) p.setAttribute(s, null);
      if (!keep) { const uv = new Float32Array(n*2); for (let i=0;i<n;i++){uv[i*2]=m.getRoughnessFactor();uv[i*2+1]=m.getMetallicFactor();} p.setAttribute('TEXCOORD_0', d.createAccessor().setType('VEC2').setArray(uv).setBuffer(buf)); p.setMaterial(matte); merge.push(p); }
      else if (!p.getAttribute('TEXCOORD_0')) p.setAttribute('TEXCOORD_0', d.createAccessor().setType('VEC2').setArray(new Float32Array(n*2)).setBuffer(buf));
    }
    if (merge.length>1) { const j = joinPrimitives(merge); for (const p of merge){ mesh.removePrimitive(p); p.dispose(); } mesh.addPrimitive(j); }
  }
  await d.transform(weld());
  if (name === 'car') {
    if (lod === 1) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0.07, error: 0.03, lockBorder: false }));
    else if (lod === 2) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0.26, error: 0.006, lockBorder: false }));
    else await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0.6, error: 0.0006 }));
  } else { // kuzov va tashqi detallar aniq qoladi, salon va ekipaj ko'proq soddalashadi
    const Q = { ext: [[.85, .0003], [.15, .006], [.52, .001]], wheel: [[.8, .001], [.10, .05], [.36, .008]], inn: [[.55, .001], [.05, .05], [.16, .012]] };
    for (const n of root.listNodes()) { const m = n.getMesh(); if (!m) continue; const k = /^(body|exterior|lights|lamp|glass|banner)/.test(n.getName()) ? 'ext' : n.getName() === 'wheel' ? 'wheel' : 'inn', [ratio, error] = Q[k][lod]; for (const p of m.listPrimitives()) if (p.getIndices()?.getCount() > 90) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error, lockBorder: false }); }
  }
  await d.transform(dedup(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 12 }));
  let t=0,pr=0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { t+=p.getIndices().getCount()/3; pr++; }
  await io.write(`${OUT}/${name}${['','_lod','_m'][lod]}.glb`, d); console.log(name, lod?'LOD':'', 'tri', t, 'prims', pr);
}
async function veg() {
  const d = await io.read(`${RAW}/veg.glb`); await d.transform(dedup(), prune({keepAttributes:true}), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeTexcoord: 14, quantizeNormal: 8 })); await io.write(`${OUT}/veg.glb`, d);
}
const only = process.argv[4];
if (only) { for (const l of [0, 1, 2]) await car(l, only); }
else { await car(0); await car(1); await car(2); await veg(); }
