import * as THREE from 'three';
export const U = { time: { value: 0 }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, .95, .85) }, bake: { value: null }, bakeR: { value: new THREE.Vector4() }, shadowFar: { value: 150 }, bakeOnly: { value: 0 }, wind: { value: 1 }, sss: { value: 1 }, pom: { value: 1 } };

// "Past" rejim: faqat diffuz yorug'lik (yaltirash hisobi yo'q) - kuchsiz telefonlarda 2 barobar tez
export const LITE = { on: false, wet: false };
const amb = k => LITE.wet ? [`vec3(${(.30 * k).toFixed(3)},${(.30 * k).toFixed(3)},${(.29 * k).toFixed(3)})`, `vec3(${(1.02 * k).toFixed(3)},${(1.10 * k).toFixed(3)},${(1.20 * k).toFixed(3)})`] : [`vec3(${(.42 * k).toFixed(3)},${(.38 * k).toFixed(3)},${(.27 * k).toFixed(3)})`, `vec3(${(1.5 * k).toFixed(3)},${(1.78 * k).toFixed(3)},${(2.2 * k).toFixed(3)})`];
// atrof xaritasi o'rniga oddiy osmon/yer yorug'ligi
const liteMaps = s => { if (LITE.on) { const [a, b] = amb(1); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `irradiance+=mix(${a},${b},dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.5+.5);`); } };
const liteLight = () => LITE.on ? `
  #undef RE_IndirectSpecular
  void RE_IDL(const in vec3 irr,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight rl){ rl.indirectDiffuse+=irr*BRDF_Lambert(mt.diffuseColor); }
  #undef RE_IndirectDiffuse
  #define RE_IndirectDiffuse RE_IDL
  void RE_DL(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight rl){ rl.directDiffuse+=saturate(dot(N,L.direction))*L.color*BRDF_Lambert(mt.diffuseColor); }
  #define RE_Direct_Physical RE_DL
` : '';
// ---------- Yer: shag'al yo'l + o't + o'rmon to'shamasi + qoya ----------
export function groundMaterial(tex, q, isRoad, flavor) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .85 });
  m.defines = { ...m.defines, STANDARD: '' }; if (isRoad && q.pom) m.defines.POM = q.pom; m.defines.GN = q.groundNormals || 0; if (flavor === 'mountain') m.defines.MOUNT = 1; const ds = flavor === 'desert' && tex.dune_ch, sn = flavor === 'snow' && tex.snow_ch; if (ds) m.defines.DESERT = 1; if (sn) m.defines.SNOW = 1; const pick = (a, b, c) => ({ value: sn ? tex[a] : ds ? tex[b] : tex[c] }); if (!q.post) m.defines.LITE = 1; if (LITE.wet) m.defines.WET = 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { gC: pick('ice_ch', 'sand_ch', 'gravel_ch'), gN: pick('ice_nra', 'sand_nra', 'gravel_nra'), rC: pick('snow_ch', 'dune_ch', 'grass_ch'), rN: pick('snow_nra', 'dune_nra', 'grass_nra'), fC: pick('snow_ch', 'dune_ch', 'forest_ch'), fN: pick('snow_nra', 'dune_nra', 'forest_nra'), kC: { value: tex.rock_ch }, kN: { value: tex.rock_nra }, tBake: U.bake, uBakeR: U.bakeR, uSFar: U.shadowFar, uBakeOnly: U.bakeOnly, uSunW: U.sun, uPom: U.pom, uTime: U.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aG; varying vec4 vG; varying vec3 vWp; varying vec3 vWn;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvG=aG; vWp=(modelMatrix*vec4(transformed,1.)).xyz; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vG; varying vec3 vWp; varying vec3 vWn; uniform sampler2D gC,gN,rC,rN,fC,fN,kC,kN,tBake; uniform vec4 uBakeR; uniform float uSFar,uBakeOnly,uPom,uTime; uniform vec3 uSunW; float gShade=1.; float gAO=1.; vec3 gNw; float gRough=.95; float gPud=0.;
      #if defined(POM) || defined(WET)
      const float isPud=1.;
      #else
      const float isPud=0.;
      #endif
      #ifdef POM
      vec2 pomUV(vec2 uv, vec3 V, float fade, out float hOut){ const float D=.09; float n=mix(float(POM),float(POM)*.45,clamp(V.y*1.4,0.,1.)); vec2 dx=dFdx(uv),dy=dFdy(uv); vec2 st=-V.xz/max(V.y,.12)*D/3.*fade*uPom/n; float l=1.,ds=1./n; vec2 p=uv; float h=textureGrad(gC,p,dx,dy).a, ph=h;
        for(int i=0;i<POM;i++){ if(h>=l||float(i)>=n) break; ph=h; p+=st; l-=ds; h=textureGrad(gC,p,dx,dy).a; } float a=h-l,b=ph-(l+ds); float t=a/max(a-b,1e-4); hOut=h; return p-st*clamp(t,0.,1.); }
      #endif`).replace('#include <map_fragment>', `
      vec3 Ng=normalize(vWn); vec2 w=vWp.xz; vec3 Vw=cameraPosition-vWp; float dist=length(Vw); Vw/=dist;
      float n1=texture2D(gC,w*.0131).a, n2=texture2D(rC,w*.037+.3).a;
      #ifdef LITE
      float lf=n1*.6+n2*.3;
      #else
      float lf=texture2D(fC,w*.0047+.6).a;
      #endif
      float edge=vG.x+(n1-.5)*1.5+(n2-.5)*.7; float road=1.-smoothstep(-.30,.42,edge); vec2 gu=w/3.; float gh=0.;
      #ifdef POM
        float pf=(1.-smoothstep(16.,34.,dist))*road; if(pf>.02) gu=pomUV(gu,Vw,pf,gh);
      #endif
      vec4 g=texture2D(gC,gu);
      #ifdef LITE
      vec4 g2=vec4(.25+n2*.5);
      #else
      vec4 g2=texture2D(gC,gu*.31+.17);
      #endif
      vec3 cG=g.rgb*(.62+.75*g2.a); cG=mix(vec3(dot(cG,vec3(.33))),cG,.72)*1.62; cG=mix(cG,cG*vec3(1.14,1.04,.90),lf);
      float rut=exp(-pow((abs(vG.y)-1.0)/.30,2.))*road; cG*=1.-.20*rut; float mid=exp(-pow(vG.y/.34,2.))*smoothstep(.42,.62,n1)*road; 
      vec4 r=texture2D(rC,w/2.3);
      #ifdef LITE
      vec4 r2=vec4(n1);
      #else
      vec4 r2=texture2D(rC,w*.093);
      #endif
      #ifdef SNOW
      vec3 cR=r.rgb*(.90+.14*r2.a); cG=g.rgb*(.86+.26*g2.a);
      #elif defined(DESERT)
      vec3 cR=r.rgb*(.84+.32*r2.a)*(1.06+.10*n1);
      #else
      vec3 cR=r.rgb*(.75+.55*r2.a)*mix(vec3(1.25,1.12,.80),vec3(.95,1.15,.95),lf)*1.30;
      #endif
      vec4 f=texture2D(fC,w/2.7); vec3 cF=f.rgb*(.8+.5*n2)*1.25;
      float slope=Ng.y+(n1-.5)*.22; float rk=1.-smoothstep(.70,.84,slope);
      #ifdef MOUNT
        rk=1.-smoothstep(.76,.90,slope);
      #endif
      #if defined(DESERT) || defined(SNOW)
        rk=1.-smoothstep(.42,.56,slope);
      #endif
      float fo=smoothstep(.35,.72,vG.z+(n2-.5)*.9);
      vec3 aw=pow(abs(Ng),vec3(4.)); aw/=aw.x+aw.y+aw.z; 
      #ifdef LITE
      vec4 k=texture2D(kC,(aw.y>.5?w:aw.x>aw.z?vWp.zy*vec2(1.,-1.):vWp.xy*vec2(1.,-1.))/4.6);
      #else
      vec4 k=texture2D(kC,vWp.zy*vec2(1.,-1.)/4.6)*aw.x+texture2D(kC,vWp.xy*vec2(1.,-1.)/4.6)*aw.z+texture2D(kC,w/4.6)*aw.y;
      #endif
      vec3 cK=k.rgb*(.8+.5*lf)*1.15;
      #ifdef DESERT
      cK*=vec3(1.25,.98,.76);
      #endif
      vec3 c=mix(cR,cF,fo); c=mix(c,cK,rk); float rg=road*(1.-mid*.75)*(1.-rk*step(.3,edge)); float hb=smoothstep(.0,1.,rg+(g.a-r.a)*.35*step(.02,rg)*step(rg,.98)); rg=rg<=.02?0.:(rg>=.98?1.:hb); c=mix(c,cG,rg);
      #ifdef WET
      float pud=smoothstep(.44,.52,texture2D(rC,w*.0173+.11).a*.5+n1*.42+rut*.13)*smoothstep(.80,.50,g.a)*rg*step(abs(vG.y),4.2);
      c*=mix(vec3(.80,.82,.80),vec3(.46,.385,.32),rg); c=mix(c,vec3(.060,.046,.034),pud*.85);
      vec2 rc=w*3.2, rid=floor(rc), rf=fract(rc)-.5; float rh=fract(sin(dot(rid,vec2(127.1,311.7)))*43758.5), rt=fract(uTime*1.35+rh), rd=length(rf-(rh-.5)*.4), rip=sin((rd-rt*.5)*58.)*exp(-abs(rd-rt*.5)*24.)*(1.-rt)*pud*(1.-smoothstep(8.,22.,dist));
      float fre=.07+.80*pow(1.-clamp(Vw.y,0.,1.),4.);
      #ifdef LITE
      totalEmissiveRadiance+=(pud*fre*.62+rg*.035*fre+rip*.16)*vec3(.50,.55,.60);
      #endif
      #elif defined(POM)
      float pud=isPud*smoothstep(.60,.70,texture2D(rC,w*.0173+.11).a*.55+texture2D(gC,w*.031+.4).a*.60)*smoothstep(.55,.35,g.a)*rg*(.45+.55*rut); c*=1.-.62*smoothstep(.0,.5,pud);
      #else
      const float pud=0.;
      #endif
      diffuseColor.rgb=c;
      vec4 nr=vec4(.5,.5,.93,1.);
      #if GN == 2
        nr=mix(nr,texture2D(gN,gu),rg);
      #elif GN == 1
        vec4 nG=texture2D(gN,gu), nR=texture2D(rN,w/2.3), nF=texture2D(fN,w/2.7), nK=texture2D(kN,w/4.6)*aw.y+texture2D(kN,vWp.zy*vec2(1.,-1.)/4.6)*aw.x+texture2D(kN,vWp.xy*vec2(1.,-1.)/4.6)*aw.z;
        nr=mix(mix(mix(nR,nF,fo),nK,rk),nG,rg);
      #endif
      vec2 nx=(nr.xy*2.-1.)*mix(1.,.35,smoothstep(20.,90.,dist)); if(rk>.5&&rg<.5) gNw=normalize(Ng+vec3(nx.x*(aw.y+aw.z),nx.y*(aw.x+aw.z),nx.x*aw.x-nx.y*aw.y)*.9); else gNw=normalize(vec3(Ng.x+nx.x,Ng.y,Ng.z-nx.y)); gRough=nr.z; gAO=nr.w;
      gRough=mix(gRough,.04,pud);
      #ifdef WET
      gRough=mix(mix(gRough,.55,.6*(1.-pud)),gRough,pud);
      #endif
      gNw=normalize(mix(gNw,vec3(Ng.x*.4,1.,Ng.z*.4),pud*.96)); gPud=pud;
      #ifdef WET
      gNw=normalize(gNw+vec3(rf.x,0.,rf.y)*rip*1.6);
      #endif
      vec4 bk=texture2D(tBake,(w-uBakeR.xy)/uBakeR.zw); gShade=mix(1.,bk.r,max(uBakeOnly,smoothstep(uSFar*.72,uSFar*.95,dist))); gAO*=mix(.55,1.,bk.g);
      #ifdef WET
      gShade=mix(1.,gShade,.4);
      #endif
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gNw,0.)).xyz);')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      ${liteLight()}
      void RE_Ground(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight rl){ IncidentLight l2=L; l2.color*=gShade*mix(.75,1.,gAO); RE_Direct_Physical(l2,P,N,V,cN,mt,rl); }
      #undef RE_Direct
      #define RE_Direct RE_Ground`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=mix(gAO*gAO*.6,1.15,gPud);');
  };
  { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); liteMaps(s); }; }
  m.customProgramCacheKey = () => 'ground' + (isRoad ? q.pom : 0) + '_' + q.groundNormals + flavor + !q.post + LITE.wet; return m;
}

// ---------- O'simlik ----------
const LEAF = `
  uniform float uSss; float gTr;
  void RE_Leaf(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight rl){
    float nl=dot(N,L.direction); vec3 irr=saturate((nl+.38)/1.38)*L.color; rl.directDiffuse+=irr*BRDF_Lambert(mt.diffuseColor);
    float back=pow(saturate(dot(V,-L.direction)),4.)*1.25+.42*saturate(.35-nl); rl.directDiffuse+=uSss*gTr*L.color*back*BRDF_Lambert(mt.diffuseColor*vec3(1.35,1.45,.42)+vec3(.012,.02,.0)); }
  #undef RE_Direct
  #define RE_Direct RE_Leaf`;
const WIND = `
  uniform float uTime,uWind; varying float vTint;
  vec3 windOff(vec3 b,float s){ float g=.6+.4*sin(uTime*.37+b.x*.021); return vec3(sin(uTime*1.35+b.x*.35+b.z*.21)+.45*sin(uTime*3.7+b.z*.9),.25*sin(uTime*2.9+b.x),cos(uTime*1.13+b.z*.33)+.4*sin(uTime*4.3+b.x*1.1))*s*g*uWind; }`;
export function vegMaterial(map, { grass = false, a2c = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .72, alphaTest: .42, envMapIntensity: grass ? .95 : .95 }); m.alphaToCoverage = a2c;
  const vtx = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aV; varying vec3 vV;' + WIND).replace('#include <begin_vertex>', `#include <begin_vertex>
      vV=aV; vec3 ip=instanceMatrix[3].xyz; vTint=fract(sin(dot(ip.xz,vec2(12.9898,78.233)))*43758.5453); transformed+=windOff(ip+position*.7,aV.y*${grass ? '.075' : '.060'});`); };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uWind: U.wind, uSss: U.sss }); vtx(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vV; varying float vTint;')
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv); float lod=max(0.,length(fwidth(vMapUv*vec2(2048.,1024.)))*.5-1.); tx.a*=1.+min(lod*.16,.9); diffuseColor=tx; bool bark=vMapUv.x>.75&&vMapUv.y>.5; gTr=bark?0.:1.;
        diffuseColor.rgb*=bark?vec3(1.9):mix(vec3(.82,.92,.78),vec3(1.22,1.10,.92),vTint)*mix(.88,1.14,vV.z)*${grass ? '1.42' : '1.35'}; if(vMapUv.x>.5&&vMapUv.x<.75&&vMapUv.y<.5) diffuseColor.rgb=diffuseColor.rgb*2.1+vec3(.006,.012,.002); diffuseColor.rgb*=mix(.35,1.,vV.x);${LITE.snow ? ' if(!bark) diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.80,.85,.92)*(.72+.34*vV.z),clamp(.10+smoothstep(.20,.85,vV.x)*(.62+.38*vTint)+smoothstep(.08,.26,tx.g)*.28,0.,.95));' : ''}`)
      .replace('#include <alphatest_fragment>', a2c ? 'diffuseColor.a=clamp((diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.); if(diffuseColor.a<.02) discard;' : '#include <alphatest_fragment>')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);').replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + liteLight() + LEAF)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.5,1.,vV.x); reflectedLight.indirectSpecular*=.2*vV.x;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=' + (a2c ? 'diffuseColor.a' : '1.') + ';');
    if (grass) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
    liteMaps(s); }; m.customProgramCacheKey = () => 'veg' + grass + a2c + LITE.on + LITE.wet + !!LITE.snow;
  const d = new THREE.MeshDepthMaterial({ map, alphaTest: .45, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.time, uWind: U.wind }); vtx(s); }; d.customProgramCacheKey = () => 'vegd' + grass; m.userData.depth = d; return m;
}
export function impostorMaterial(map, a2c) { // kameraga qaragan "daraxt surati"
  const m = new THREE.MeshStandardMaterial({ map, roughness: .85, alphaTest: .42, envMapIntensity: .9, side: THREE.DoubleSide }); m.alphaToCoverage = !!a2c;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSss: U.sss, uTime: U.time, uWind: U.wind });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec3 vR; varying vec3 vT; varying float vTint;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <project_vertex>', `
      vec3 ip=instanceMatrix[3].xyz; vec3 toC=cameraPosition-ip; toC.y=0.; toC=normalize(toC+vec3(1e-4,0.,0.)); vec3 rt=vec3(toC.z,0.,-toC.x); float sc=length(instanceMatrix[1].xyz); vTint=fract(sin(dot(ip.xz,vec2(12.9898,78.233)))*43758.5453); if(vTint>.5) rt=-rt;
      vec3 wpI=ip+rt*position.x*sc+vec3(0.,position.y*sc,0.); vQ=position.xy; vR=rt*(vTint>.5?-1.:1.); vT=toC; vec4 mvPosition=viewMatrix*vec4(wpI,1.); gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(wpI,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec3 vR; varying vec3 vT; varying float vTint;')
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv); float lod=max(0.,length(fwidth(vMapUv*vec2(2048.,512.)))*.5-1.); tx.a*=1.+min(lod*.22,1.2); diffuseColor=tx; gTr=.8; diffuseColor.rgb*=mix(vec3(.82,.92,.78),vec3(1.22,1.10,.92),vTint)*(vMapUv.x>.5625?2.5:1.45);${LITE.snow ? ' { float l=dot(tx.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.78,.83,.90),clamp(.30+smoothstep(.004,.06,l)*(.45+.35*vTint),0.,.92)); }' : ''}`)
      .replace('#include <alphatest_fragment>', a2c ? 'diffuseColor.a=clamp((diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.); if(diffuseColor.a<.02) discard;' : '#include <alphatest_fragment>')
      .replace('#include <normal_fragment_maps>', `float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 nw=normalize(vR*(vQ.x*.30)+vec3(0.,.30+lum*1.5,0.)+vT*.75); normal=normalize((viewMatrix*vec4(nw,0.)).xyz);`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + liteLight() + LEAF).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=' + (a2c ? 'diffuseColor.a' : '1.') + ';');
    liteMaps(s); }; m.customProgramCacheKey = () => 'imp' + !!a2c + LITE.on + LITE.wet + !!LITE.snow; return m;
}
export function rockMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: .6 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { kC: { value: tex.rock_ch }, kN: { value: tex.rock_nra } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aV; varying float vA; varying vec3 vWp; varying vec3 vWn;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvA=aV.x; vWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vWn=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA; varying vec3 vWp; varying vec3 vWn; uniform sampler2D kC,kN;').replace('#include <map_fragment>', `vec3 N0=normalize(vWn); vec3 aw=pow(abs(N0),vec3(4.)); aw/=aw.x+aw.y+aw.z; vec3 q=vWp/2.2; vec4 k=texture2D(kC,q.zy)*aw.x+texture2D(kC,q.xz)*aw.y+texture2D(kC,q.xy)*aw.z; vec4 kn=texture2D(kN,q.zy)*aw.x+texture2D(kN,q.xz)*aw.y+texture2D(kN,q.xy)*aw.z; diffuseColor.rgb=mix(k.rgb,vec3(.13,.17,.05)*(.6+k.a),smoothstep(.72,.95,N0.y+(k.a-.5)*.5)*.75)*vA*1.15;`)
      .replace('#include <normal_fragment_maps>', 'vec2 nx=(kn.xy*2.-1.)*.9; normal=normalize((viewMatrix*vec4(normalize(N0+vec3(nx.x*(1.-aw.x),nx.y*(1.-aw.y),nx.x*aw.x+nx.y*aw.y)),0.)).xyz);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vA*kn.a;'); };
  { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); if (LITE.on) { liteMaps(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + liteLight() + '\n#undef RE_Direct\n#define RE_Direct RE_DL'); } }; }
  m.customProgramCacheKey = () => 'rock' + LITE.on + LITE.wet; return m;
}
// ---------- Mashina ----------
export const noAlpha = m => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
const carCommon = (s, u) => { Object.assign(s.uniforms, { uInv: u.inv, uMask: u.mask, uDirt: u.dirt, uClip: u.clip, uCo: u.co || { value: new THREE.Vector3() }, uDs: u.ds || { value: 1 }, uSn: u.snow || { value: 0 } });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; varying vec3 vCar;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCar=(uInv*modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vCar; uniform float uMask,uDirt,uClip,uDs,uSn; uniform vec3 uCo; float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); } vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
    float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); } float gD=0., gS=0.;
    float snowOn(float lo){ vec3 cn=normalize(cross(dFdx(vCar),dFdy(vCar))); float up=abs(cn.y), a=vn(vCar*vec3(5.,9.,5.)), b=vn(vCar*23.), t=a*.62+b*.38; float s=smoothstep(.62,.93,up)*smoothstep(.98-.62*uSn,1.04-.62*uSn,t+up*.22); float l=smoothstep(.85,.12,vCar.y*uDs+(t-.5)*.8)*smoothstep(.80-.42*uSn,.90-.42*uSn,t)*lo; return clamp(max(s,l*.9),0.,1.)*step(.02,uSn); }`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=uMask;'); };
export function paintMaterial(map, color, u, q, vin = [[1129, 174, 350, 65.4], [552, 634, 350, 65.4], [72, 1819, 336, 62]]) {
  const m = new THREE.MeshPhysicalMaterial({ map, vertexColors: true, color: 0xffffff, metalness: .28, roughness: .40, clearcoat: q.clearcoat ? 1 : 0, clearcoatRoughness: .045, envMapIntensity: 1.05 }); u.paint = { value: new THREE.Color(color) }; u.flake = u.flake || { value: 1 }; u.ttl = { value: null }; u.ttlOn = { value: 0 }; u.vin = { value: vin.map(r => new THREE.Vector4(...r)) };
  m.onBeforeCompile = s => { s.uniforms.uPaint = u.paint; s.uniforms.uFlake = u.flake; s.uniforms.tTtl = u.ttl; s.uniforms.uTtlOn = u.ttlOn; s.uniforms.uVin = u.vin; carCommon(s, u);
    s.fragmentShader = s.fragmentShader.replace('uniform float uMask', 'uniform vec3 uPaint; uniform float uFlake,uTtlOn; uniform sampler2D tTtl; uniform vec4 uVin[3]; uniform float uMask').replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv); diffuseColor.rgb=mix(tx.rgb,uPaint,tx.a);
      if(uTtlOn>.5){ // titul vinili: orqa eshik va ikki yon
        vec2 ap=vMapUv*2048.; for(int i=0;i<3;i++){ vec2 sz=uVin[i].zw, tq=(ap-uVin[i].xy)/sz; if(tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.){ vec4 sk=textureGrad(tTtl,tq,dFdx(ap)/sz,dFdy(ap)/sz); diffuseColor.rgb=mix(uPaint,sk.rgb,sk.a); } } }
      float dn=vn(vCar*7.)*.6+vn(vCar*31.)*.4; gD=smoothstep(.95,.10,vCar.y*uDs+(dn-.5)*.9)*uDirt; gD=max(gD,smoothstep(.62,.9,dn)*uDirt*.55);${LITE.wet ? ' float sp=vn(vCar*12.)*.62+vn(vCar*47.)*.38; gD=max(gD*.8,smoothstep(.76-.30*uDirt,.80-.30*uDirt,sp)*min(1.,uDirt*1.6)*smoothstep(1.75,.55,vCar.y*uDs));' : ''} diffuseColor.rgb=mix(diffuseColor.rgb,${LITE.wet ? 'vec3(.120,.080,.050)' : 'vec3(.235,.165,.105)'}*(.75+.5*dn),gD*${LITE.wet ? '.96' : LITE.snow ? '.35' : '.88'});${LITE.snow ? ' gS=snowOn(1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.87,.93)*(.86+.2*dn),gS); gD=max(gD*.4,gS);' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,'+(LITE.wet?'.50':'.95')+',gD);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-gD);')
      .replace('#include <normal_fragment_maps>', `float fd=length(vViewPosition); float pxs=length(fwidth(vCar))*230.; float ff=uFlake*(1.-smoothstep(2.5,11.,fd))*(1.-smoothstep(.35,1.1,pxs))*(1.-gD)*tx.a; vec3 fl=h33(floor(vCar*520.))*2.-1.; vec3 fl2=h33(floor(vCar*230.)+7.)*2.-1.; normal=normalize(normal+(fl*.09+fl2*.055)*ff);`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-gD*.95;\n#endif'); };
  m.customProgramCacheKey = () => 'paint' + !!q.clearcoat + LITE.wet + LITE.on + !!LITE.snow; return m;
}
export function matteMaterial(u, clip, lite) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.35 }); m.defines = { ...m.defines, STANDARD: '', USE_UV: '' };
  m.onBeforeCompile = s => { carCommon(s, u); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
${clip ? 'if(uClip>.5&&vCar.y-uCo.y>.545&&vCar.z-uCo.z>-.12) discard;' : ''}
      ${lite ? 'const float gr=.5;' : 'float gr=vn(vCar*260.); diffuseColor.rgb*=.90+.20*gr;'} ${lite ? 'const float dn=.5;' : 'float dn=vn(vCar*7.);'} float ex=step(.80,abs(vCar.x))+step(1.0,abs(vCar.z)); gD=smoothstep(.75,.1,vCar.y+(dn-.5)*.6)*uDirt*min(ex,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.165,.105)*(.7+.5*dn),gD*${LITE.snow ? '.3' : '.75'});${LITE.snow ? ' vec3 qi=vCar-uCo; gS=ex>.5&&!(abs(qi.x)<1.06&&abs(qi.z)<1.12&&qi.y>.05&&qi.y<1.42)?snowOn(1.):0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.87,.93),gS*.95); gD=max(gD*.4,gS);' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(vUv.x+(gr-.5)*.12,.05,1.),.95,gD);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vUv.y*(1.-gD);').replace('#include <aomap_fragment>', 'float ca=dot(vColor.rgb,vec3(.4))+.35; '); };
  if (lite) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `irradiance+=mix(${amb(.54).join()},dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.5+.5);`).replace('float metalnessFactor=vUv.y*(1.-gD);', 'float metalnessFactor=0.;').replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + liteLight() + '\n#undef RE_Direct\n#define RE_Direct RE_DL'); }; }
  m.customProgramCacheKey = () => 'matte' + !!clip + !!lite + LITE.wet + !!LITE.snow; return m;
}
export function simpleCarMat(u, p) { const m = new THREE.MeshStandardMaterial(p); m.onBeforeCompile = s => { s.uniforms.uMask = u.mask; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMask;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (p.transparent ? '' : 'gl_FragColor.a=uMask;')); }; m.customProgramCacheKey = () => 'cs' + !!p.transparent; if (p.transparent) { noAlpha(m); m.depthWrite = false; } return m; }
export function windshieldMaterial(mud, u) { // old oyna: aks + loy tomchilari
  u.mud = { value: 0 }; u.dust = { value: 0 }; const m = noAlpha(new THREE.MeshStandardMaterial({ color: 0x0a1010, roughness: .05, metalness: 0, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: .55 })); m.defines = { ...m.defines, STANDARD: '', USE_UV: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tMud: { value: mud }, uMud: u.mud, uDust: u.dust, uTime: U.time }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMud; uniform float uMud,uDust,uTime; float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }').replace('#include <map_fragment>', `vec3 md=texture2D(tMud,vUv*vec2(1.6,.8)).rgb; float mk=smoothstep(uMud,uMud-.03,md.r)*smoothstep(.15,.6,md.g); float dst=uDust*(.35+.5*md.b)*(.6+.6*pow(abs(vUv.x-.5)*2.,2.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.105,.062)*(.6+.8*md.b),mk); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.23),dst*(1.-mk)); diffuseColor.a=max(diffuseColor.a,max(mk*.97,dst*.42));${LITE.wet ? `
      float clr=1., bl=0.; for(int i=0;i<2;i++){ vec2 q=(vec2(vUv.x,1.-vUv.y)-vec2(i==0?.27:.62,-.06))*vec2(1.4,.46); float a=atan(q.y,q.x), L=length(q), th=.12+(.5+.5*sin(uTime*3.4))*2.35; if(L<.60&&L>.05){ clr=min(clr,smoothstep(.02,.95,abs(a-th))); bl=max(bl,smoothstep(.0075,.004,abs(a-th)*L)); } }
      float wd=0., wl=0.; for(int k=0;k<2;k++){ vec2 g=vUv*(k==0?vec2(34.,15.):vec2(71.,31.)), id=floor(g), f=fract(g); float a=hh(id+float(k)*17.), b=hh(id.yx+3.7), t=fract(uTime*.42+a*7.); vec2 c=vec2(.3+.4*a,.3+.4*b); float r=.10+.24*b, d=length(f-c); float m=smoothstep(r,r*.72,d)*step(.30,b)*smoothstep(0.,.04,t)*(1.-smoothstep(.7,1.,t)); wd=max(wd,m); wl+=m*((c.y-f.y)/r*.5+.5); }
      wd*=.15+.85*clr; diffuseColor.a=mix(diffuseColor.a,max(diffuseColor.a*(.3+.7*clr),.07),step(.001,mk)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.12,.13),vec3(.95,1.,1.05),clamp(wl,0.,1.)),wd*.9); diffuseColor.a=max(diffuseColor.a,wd*.62); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),bl); diffuseColor.a=max(diffuseColor.a,bl*.95);` : ''}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.95,max(mk,dst));').replace('#include <opaque_fragment>', `float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.); diffuseColor.a=max(diffuseColor.a,fr*.35);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'ws' + LITE.wet; return m;
}

export function mirrorMaterial(u) { // jonli tasvir bo'lsa RT, bo'lmasa atrof xaritasining ufq qismi
  u.mir = { value: null }; u.mirOn = { value: 0 }; const m = new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: .06, metalness: 1, envMapIntensity: 1 }); m.defines = { ...m.defines, STANDARD: '', USE_UV: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uMask: u.mask, uInv: u.inv, tMir: u.mir, uMirOn: u.mirOn, uCo: u.co || { value: new THREE.Vector3() } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; uniform vec3 uCo; varying vec3 vCar;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCar=(uInv*modelMatrix*vec4(transformed,1.)).xyz-uCo;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMask,uMirOn; uniform mat4 uInv; uniform sampler2D tMir; varying vec3 vCar;').replace('#include <normal_fragment_maps>', '{ vec3 bk=normalize((transpose(mat3(uInv))*vec3(vCar.x*.35,0.,1.))); bk.y=.04+clamp((abs(vCar.x)<.3?(vCar.y-1.2825)/.03:(vCar.y-1.02)/.05),-1.,1.)*.20; normal=normalize((viewMatrix*vec4(normalize(bk),0.)).xyz+normalize(vViewPosition)); }').replace('#include <opaque_fragment>', `#include <opaque_fragment>
    if(uMirOn>.5){ vec2 q=abs(vCar.x)<.3?vec2(vCar.x/.232+.5,(vCar.y-1.2525)/.060):vec2(vCar.x<0.?(vCar.x+.968)/.14*.42+.0:(vCar.x-.828)/.14*.42+.58,(vCar.y-.9725)/.095); q=clamp(q,0.,1.); gl_FragColor.rgb=texture2D(tMir,vec2(1.-q.x,q.y)).rgb*.82; } gl_FragColor.a=uMask;`); }; m.customProgramCacheKey = () => 'mirror'; return m;
}

export function lensMesh(mud) {
  const m = noAlpha(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: mud }, k: { value: 0 }, asp: { value: 2 }, uTime: U.time, wet: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float k,asp,uTime,wet; float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } void main(){ float r=length((u-.5)*vec2(1.,.8)); vec4 o=vec4(0.); if(k>.03){ vec3 md=texture2D(t,(u-.5)*vec2(asp,1.)*.55+.5).rgb; float th=k*smoothstep(.12,.62,r), a=smoothstep(th,th-.04,md.r)*smoothstep(.12,.7,md.g); o=vec4(vec3(.16,.105,.06)*(.5+md.b),a*.93); }
      if(wet>.5&&o.a<.5){ vec2 g=u*vec2(asp*7.,7.), id=floor(g), f=fract(g); float a=hh(id), b=hh(id.yx+5.1), tt=fract(uTime*.5+a*5.), rr=.05+.09*b, d=length(f-vec2(.3+.4*a,.3+.4*b)); float q=smoothstep(rr,rr*.6,d)*step(.72,b)*(1.-smoothstep(.55,1.,tt)); o=mix(o,vec4(.78,.83,.88,.34),q*(1.-o.a)); } if(o.a<.01) discard; gl_FragColor=o; }` }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 200; return o;
}
