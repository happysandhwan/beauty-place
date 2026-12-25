import * as THREE from "three";
import { ART_DEFAULTS, type Accessory, type Finish, type NailDesign } from "@/data/nailOptions";
import { artOf } from "@/lib/nailArt/catalog";
import type { NailShape } from "@/lib/nailGeometry";
import { BLANK, BLANK_MAT, acquireArt, releaseArt, retainArt } from "./artTextures";

/** A nail always holds two coats. `reveal` is how far coat B has been brushed over coat A. */
export type Coat = Pick<NailDesign, "color" | "finish" | "art" | "artColor" | "artColor2" | "artColor3" | "artSize" | "artRotate" | "artPlace" | "artDensity" | "glitter" | "metal" | "artLine" | "artDepth" | "artFade"> & { foil: boolean };
export const coatOf = (d: NailDesign): Coat => ({ ...ART_DEFAULTS, color: d.color, finish: d.finish, art: d.art, artColor: d.artColor, artColor2: d.artColor2 ?? ART_DEFAULTS.artColor2, artColor3: d.artColor3 ?? ART_DEFAULTS.artColor3, artSize: d.artSize ?? 1, artRotate: d.artRotate ?? 0, artPlace: d.artPlace ?? "center", artDensity: d.artDensity ?? ART_DEFAULTS.artDensity, glitter: d.glitter ?? ART_DEFAULTS.glitter, metal: d.metal ?? ART_DEFAULTS.metal, artLine: d.artLine ?? 1, artDepth: d.artDepth ?? 1, artFade: d.artFade ?? ART_DEFAULTS.artFade, foil: d.accessory === "foil" });
export const coatKey = (c: Coat) => `${c.color}|${c.finish}|${c.art}|${c.artColor}|${c.foil}|${c.artColor2}|${c.artColor3}|${c.artSize}|${c.artRotate}|${c.artPlace}|${c.artDensity}|${c.glitter}|${c.metal}|${c.artLine}|${c.artDepth}|${c.artFade}`;

const FIN: Record<Finish, number> = { natural: 0, glossy: 1, matte: 2, chrome: 3, glitter: 4, pearl: 5, cateye: 6, jelly: 7 };

const HEAD = /* glsl */ `
varying vec4 vNail;
uniform vec3 uCol[2]; uniform vec3 uArtCol[2]; uniform int uFin[2]; uniform int uArt[2]; uniform float uFoil[2];
uniform float uReveal, uLen, uBed, uHw, uSeed; uniform vec3 uBedCol;
uniform sampler2D uMapA, uMapB, uMatA, uMatB; uniform float uArtOn[2], uGlit[2], uMetal[2], uGrain[2]; uniform int uFx[2];
float gR, gM, gCoat, gA; vec3 gN; float gWet; vec2 gH;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+7.1)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,r=0.; for(int i=0;i<4;i++){ r+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return r; }
float aa(float d){ float w=fwidth(d)*.75+1e-5; return smoothstep(-w,w,d); }
vec3 cell(vec2 p){ vec2 i=floor(p),f=fract(p); float m=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h2(i+g); float d=length(g+o-f); if(d<m){m=d;id=i+g;} } return vec3(m,id); }
float petals(vec2 p, vec2 c, float r, float rot, float n){ p-=c; float a=atan(p.y,p.x)+rot, l=length(p); return r*(.62+.38*abs(cos(a*n*.5)))-l; }
float leaf(vec2 p, vec2 c, float a, float s){ p-=c; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; return s*.32*(1.-pow(abs(p.x)/s,2.))-abs(p.y)-step(s,abs(p.x)); }

vec3 bare(vec2 p, float tip, out float alpha){
  float smile=uBed+.10-1.1*p.x*p.x;
  float free=smoothstep(smile-.025,smile+.03,p.y);
  float lun=1.-smoothstep(.02,.07,length(vec2(p.x*.95,p.y-.02))-uHw*.52);
  vec3 c=mix(uBedCol,mix(uBedCol,vec3(.96,.86,.82),.5),lun*.7);
  c*=.985+.03*vn(vec2(p.x*46.,p.y*1.4));
  c=mix(c,mix(uBedCol,vec3(.97,.93,.89),.80),free);
  alpha=mix(1.,.86,free); return c;
}
void art(int k, vec2 p, float tip, vec3 ac, inout vec3 c, inout float metal, inout float rough){
  vec3 gold=vec3(.86,.62,.32);
  if(k==1){ float w=clamp((uLen-uBed)*.62+.10,.2,.95); float s=p.y-(uLen-w-(.55/uHw)*p.x*p.x*1.1+uHw*.12); c=mix(c,ac,aa(s)); metal*=1.-aa(s); }
  else if(k==2){ float s=smoothstep(uBed*.35,uLen*.92,p.y+(vn(p*60.)-.5)*.06); c=mix(c,ac,s); metal*=1.-s; }
  else if(k==3){ vec2 q=p; float f=0.,g=0.,l=0.,m=uHw/.45;
    vec2 a=vec2(uHw*.30,uLen*.60),b=vec2(-uHw*.36,uLen*.36),d=vec2(-uHw*.12,uLen*.80); if(mod(uSeed,2.)>.5){a.x*=-1.;b.x*=-1.;d.x*=-1.;}
    float st=abs(q.x-mix(b.x,d.x,clamp((q.y-b.y)/(d.y-b.y),0.,1.))-.05*sin(q.y*9.)); l=max(l,aa(.0065-st)*step(b.y,q.y)*step(q.y,d.y));
    l=max(l,aa(leaf(q,mix(b,a,.45)+vec2(-.02,.04),.9,.10*m))); l=max(l,aa(leaf(q,a+vec2(-.13,.13)*m,2.1,.09*m))); l=max(l,aa(leaf(q,b+vec2(.12,-.10)*m,-.7,.09*m)));
    c=mix(c,vec3(.36,.42,.30),l*.9);
    float f1=petals(q,a,.165*m,.3,5.),f2=petals(q,b,.125*m,1.1,5.),f3=petals(q,d,.095*m,.7,5.); float F=max(f1,max(f2,f3)); f=aa(F);
    c=mix(c,ac*(.80+.2*smoothstep(0.,.07,F)),f); g=max(aa(.030*m-length(q-a)),max(aa(.024*m-length(q-b)),aa(.018*m-length(q-d))));
    c=mix(c,gold,g); metal=mix(metal*(1.-f),1.,g); rough=mix(rough,.25,g); }
  else if(k==4){ vec2 q=p*2.3+uSeed*3.7; vec2 w=vec2(fbm(q+1.7),fbm(q+9.2)); float v=fbm(q*1.1+w*2.6); float e=abs(v-.5);
    float soft=smoothstep(.13,.0,e), vein=smoothstep(.014,.002,e)*smoothstep(.25,.6,fbm(q*2.+4.)); c=mix(c,mix(c,ac,.45),soft); c=mix(c,ac*.8,vein);
    float e2=abs(fbm(q*.9+w.yx*2.2+20.)-.47); float gv=smoothstep(.009,.004,e2)*smoothstep(.35,.55,vn(q*2.+8.)); c=mix(c,gold,gv); metal=mix(metal,1.,gv); rough=mix(rough,.22,gv); }
  else if(k==5){ float s1=p.y-uLen*.46-.16*sin(p.x*7.+1.+uSeed)-.35*p.x, s2=p.y-uLen*.74+.13*sin(p.x*6.-.6+uSeed)+.5*p.x;
    vec3 c2=mix(ac,c,.45); c=mix(c,ac,aa(s1)*(1.-aa(s2))); c=mix(c,c2,aa(s2)); metal*=1.-aa(s1); float ln=max(aa(.0075-abs(s1+.03)*.93),aa(.0075-abs(s2-.03)*.9)); c=mix(c,gold,ln); metal=mix(metal,1.,ln); rough=mix(rough,.2,ln); }
  else if(k==6){ float w=clamp(uLen*.52,.35,1.25); float edge=uLen-w+.028*abs(sin(p.x*26.))-.5*p.x*p.x; float in_=aa(p.y-edge); vec2 q=p*7.2; vec2 id=floor(q); vec2 f=fract(q)-.5; if(mod(id.y,2.)>.5) f.x=fract(q.x+.5)-.5;
    float fl=petals(f,vec2(0.),.40,.0,6.); float lace=max(aa(fl)*(1.-aa(.085-length(f))),aa(.035-abs(length(f)-.47)*.8)); float net=aa(.0035-abs(fract((p.x+p.y)*16.)-.5)*.0312)+aa(.0035-abs(fract((p.x-p.y)*16.)-.5)*.0312);
    float bd=max(aa(.012-abs(p.y-edge)),aa(.011-length(vec2(fract(p.x*13.)-.5,(p.y-edge-.05)*13.)/13.))); float L=in_*max(lace,min(net,1.)*.45); L=max(L,bd); c=mix(c,ac,clamp(L,0.,1.)*.96); metal*=1.-L; rough=mix(rough,.4,L); }
  else if(k==7){ float ln=aa(.0085-abs(p.x+uHw*.30))*step(uBed*.42,p.y); float d=aa(.030-length(p-vec2(-uHw*.30,uBed*.30))); float d2=aa(.017-length(p-vec2(-uHw*.30,uBed*.17))); float g=max(ln,max(d,d2)); c=mix(c,ac,g); metal=mix(metal,1.,g); rough=mix(rough,.2,g); }
}
void coat(int i, vec2 p, float tip, vec3 V, vec3 N, out vec3 c, out float R, out float M, out float C, out float A, out vec3 dn, out vec2 dh){
  int f=uFin[i]; float al; vec3 b=bare(p,tip,al); vec3 k=uCol[i]; dn=vec3(0.); A=1.; float nv=clamp(dot(N,V),0.,1.);
  if(f==0){ c=b; R=.36; M=0.; C=.35; A=al; }
  else if(f==1){ c=k; R=.30; M=0.; C=1.; }
  else if(f==2){ c=k*1.04; R=.62; M=0.; C=0.; }
  else if(f==3){ c=mix(k,vec3(1.),.30)*1.85; R=.15; M=1.; C=.4; }
  else if(f==4){ c=k*.85; R=.3; M=.25; C=1.; }
  else if(f==5){ float s=pow(1.-nv,1.5); vec3 ir=.5+.5*cos(6.283*(s*1.1+vec3(.0,.33,.62))); c=mix(k,vec3(1.,.95,.94),.45); c=mix(c,c*(.72+.55*ir),.55); R=.24; M=.38; C=.9; }
  else if(f==6){ vec2 q=p; float sh=(N.x-V.x)*.9+V.y*.25; float band=exp(-pow((q.x*.82+q.y*.16-uLen*.085+sh*.28)/(.105),2.)); float sp=vn(q*150.)*.5+.5*vn(q*70.); c=k*.28+ (k*1.5+.16)*band*(.65+.6*sp); R=.34; M=.55; C=1.; }
  else { c=mix(b,k,.62)*1.03; R=.16; M=0.; C=1.; A=mix(1.,.74,smoothstep(uBed+.05,uBed+.25,p.y)); }
  art(uArt[i],p,tip,uArtCol[i],c,M,R); dh=vec2(0.);
  // painted art from the library: colour, then metal / glitter / relief / bare from the material map
  if(uArtOn[i]>.5){
    vec2 uv=vec2(p.x/uHw*.5+.5,clamp(p.y/uLen,0.,1.)); vec4 T=i==0?texture2D(uMapA,uv):texture2D(uMapB,uv); vec4 Q=i==0?texture2D(uMatA,uv):texture2D(uMatB,uv);
    float h0=Q.b, hx=(i==0?texture2D(uMatA,uv+dFdx(uv)).b:texture2D(uMatB,uv+dFdx(uv)).b)-h0, hy=(i==0?texture2D(uMatA,uv+dFdy(uv)).b:texture2D(uMatB,uv+dFdy(uv)).b)-h0; dh=vec2(hx,hy)*.016;
    int fx=uFx[i];
    if(fx==4){ c=mix(b,c,.58)*1.03; R=.14; M=0.; C=1.; A=mix(1.,.7,smoothstep(uBed+.05,uBed+.25,p.y)); }
    if(fx==3||fx==5){ float wide=fx==5?.30:.10; float sh=(N.x-V.x)*.9+V.y*.25; float band=exp(-pow((p.x*.82+p.y*.16-uLen*.085+sh*.28)/wide,2.)); float sp=vn(p*(fx==5?220.:150.))*.5+.5*vn(p*70.); c=k*.26+(uArtCol[i]*1.45+.12)*band*(.6+.65*sp); R=fx==5?.5:.34; M=.5; C=fx==5?.25:1.; }
    float keep=Q.a; c=mix(b,c,keep); R=mix(.36,R,keep); M*=keep; C=mix(.35,C,keep); A=mix(al,A,keep);
    // paint on a matte base stays matte (metal leaf and lines still shine)
    float m=Q.r*uMetal[i]; c=mix(c,mix(T.rgb,T.rgb*1.7+.03,m),T.a); M=mix(M,m,T.a); R=mix(R,mix(f==2?.6:.28,.11,m),T.a);
    float gg=Q.g*uGlit[i];
    // uGrain makes the sparkle finer (micro glitter) without changing how much of it there is
    if(gg>.004){ for(int o=0;o<2;o++){ float s=(o==0?21.:39.)*uGrain[i]; vec3 q=cell(p*s+float(o)*7.+3.); vec2 r=h2(q.yz+uSeed+5.); float mk=smoothstep(.46,.36,q.x)*step(1.-gg*(o==0?.6:.8),r.x);
      vec3 fc=mix(c,vec3(1.,.92,.8),.4+.3*r.y)*1.3; c=mix(c,fc,mk); M=mix(M,1.,mk); R=mix(R,.18,mk); dn=mix(dn,vec3(r-.5,0.)*1.1/(uGrain[i]*uGrain[i]),mk); } }
    if(fx==1){ float sh=max(m*T.a,gg); vec3 ir=.5+.5*cos(6.283*((1.-nv)*1.4+p.y*.9+p.x*.7+vec3(0.,.33,.67))); c=mix(c,c*(.45+1.1*ir),sh); }
    if(fx==2){ float s2=pow(1.-nv,1.2); vec3 ir=.5+.5*cos(6.283*(s2*1.1+p.y*.35+vec3(0.,.33,.62))); c=mix(c,c*(.74+.52*ir),.6*max(T.a,.5)); }
  }
  if(f==4){ for(int o=0;o<2;o++){ float s=o==0?17.:34.; vec3 q=cell(p*s+float(o)*11.); vec2 r=h2(q.yz+uSeed); float m=smoothstep(.46,.38,q.x)*step(o==0?.42:.3,r.x);
      vec3 fc=mix(k,mix(vec3(1.,.83,.62),vec3(1.),r.y),.62); c=mix(c,fc*1.1,m); M=mix(M,1.,m); R=mix(R,.2,m); dn=mix(dn,vec3(r-.5,0.)*1.15,m); } }
  if(uFoil[i]>.5){ vec2 q=p*vec2(5.2,4.4)+uSeed*2.3; float n=fbm(q+fbm(q*2.2)*1.3); vec3 ce=cell(p*9.+uSeed); float m=aa(n+.16*(h1(ce.yz)-.5)-.565)*smoothstep(.0,.05,tip); vec2 r=vec2(vn(p*38.),vn(p*38.+40.))-.5; c=mix(c,vec3(.95,.70,.36),m); M=mix(M,1.,m); R=mix(R,.26,m); dn=mix(dn,vec3(r,0.)*.8,m); }
}`;

const MAP = /* glsl */ `
{ vec2 p=vNail.xy; float tip=vNail.z; vec3 V=normalize(vViewPosition), N0=normalize(vNormal);
  vec3 cA,cB,nA,nB; vec2 hA,hB; float rA,mA,kA,aA,rB,mB,kB,aB; coat(0,p,tip,V,N0,cA,rA,mA,kA,aA,nA,hA); gWet=0.;
  if(uReveal>.001){ coat(1,p,tip,V,N0,cB,rB,mB,kB,aB,nB,hB);
    float front=mix(-.12,uLen+.16,uReveal); float d=front-p.y+.10*(1.-pow(p.x/uHw,2.))+.05*(vn(vec2(p.x*14.,uSeed))-.5); float t=uReveal>.999?1.:aa(d);
    gWet=uReveal>.999?0.:exp(-pow(max(d,0.)/.05,2.))*t; float thin=mix(.86,1.,uReveal>.999?1.:smoothstep(0.,.22,d)); t*=thin;
    cA=mix(cA,cB,t); rA=mix(rA,rB,t); mA=mix(mA,mB,t); kA=mix(kA,kB,t); aA=mix(aA,aB,t); nA=mix(nA,nB,t); hA=mix(hA,hB,t); }
  float cut=smoothstep(-.02,.13,p.y)*smoothstep(1.02,.82,abs(p.x)/uHw*step(p.y,uBed)); cA*=mix(vec3(.90,.83,.80),vec3(1.),cut);
  if(vNail.w>.5){ cA=mix(cA,vec3(.93,.84,.80),.35)*.8; mA*=.3; rA=max(rA,.4); kA=0.; nA*=0.; hA*=0.; }
  diffuseColor=vec4(cA,aA); gR=rA; gM=mA; gCoat=kA; gN=nA; gH=hA; }`;
/** relief from the painted height map, the same construction three.js uses for bump maps */
const BUMP = /* glsl */ `
{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1)*faceDirection; vec3 g=sign(det)*(gH.x*R1+gH.y*R2); normal=normalize(abs(det)*normal-g); }`;

export function createNailMaterial(seed: number, finger = 0) {
  const two = <T,>(f: () => T) => [f(), f()];
  const U = {
    uCol: { value: two(() => new THREE.Color("#EBC3C1")) }, uArtCol: { value: two(() => new THREE.Color("#fff")) }, uFin: { value: [0, 0] }, uArt: { value: [0, 0] }, uFoil: { value: [0, 0] },
    uReveal: { value: 0 }, uLen: { value: 1 }, uBed: { value: 1 }, uHw: { value: 0.4 }, uSeed: { value: seed }, uBedCol: { value: new THREE.Color("#DDA092") },
    uMapA: { value: BLANK as THREE.Texture }, uMapB: { value: BLANK as THREE.Texture }, uMatA: { value: BLANK_MAT as THREE.Texture }, uMatB: { value: BLANK_MAT as THREE.Texture },
    uArtOn: { value: [0, 0] }, uGlit: { value: [0.7, 0.7] }, uMetal: { value: [0.85, 0.85] }, uGrain: { value: [1, 1] }, uFx: { value: [0, 0] },
  };
  const m = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.035, roughness: 0.3, transparent: true, ior: 1.5, envMapIntensity: 1.35 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec4 aNail; varying vec4 vNail;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvNail=aNail;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\n" + HEAD)
      .replace("#include <map_fragment>", MAP)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nroughnessFactor=gR; metalnessFactor=gM;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + BUMP + "\nnormal=normalize(normal+gN);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat=gCoat; material.clearcoatRoughness=mix(.05,.02,gWet);")
      .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\nradiance*=1.+gM*.95;");
  };
  m.customProgramCacheKey = () => "bp-nail-3";
  // what each coat holds: the coat itself and the painted texture it is using
  const slot: { coat: Coat | null; key: string | null }[] = [{ coat: null, key: null }, { coat: null, key: null }];
  const maps = [U.uMapA, U.uMapB], mats = [U.uMatA, U.uMatB];
  /** `shape` is the nail the coat is painted for; painted designs need it to follow the outline */
  const setCoat = (i: 0 | 1, c: Coat, shape?: NailShape) => {
    const d = artOf(c.art);
    U.uCol.value[i].set(c.color); U.uArtCol.value[i].set(c.artColor); U.uFin.value[i] = FIN[c.finish]; U.uArt.value[i] = d?.shader ?? 0; U.uFoil.value[i] = c.foil ? 1 : 0;
    U.uFx.value[i] = d?.fx ?? 0; U.uGlit.value[i] = c.glitter; U.uMetal.value[i] = c.metal; U.uGrain.value[i] = d?.grain ?? 1;
    const t = shape ? acquireArt(c, shape, finger) : null; releaseArt(slot[i].key); slot[i] = { coat: c, key: t?.key ?? null };
    maps[i].value = t?.map ?? BLANK; mats[i].value = t?.mat ?? BLANK_MAT; U.uArtOn.value[i] = t ? 1 : 0;
  };
  /** coat B becomes coat A (the next coat is about to be brushed over it) */
  const copyCoat = () => {
    for (const v of [U.uFin, U.uArt, U.uFoil, U.uFx, U.uGlit, U.uMetal, U.uGrain, U.uArtOn]) v.value[0] = v.value[1]; U.uCol.value[0].copy(U.uCol.value[1]); U.uArtCol.value[0].copy(U.uArtCol.value[1]);
    releaseArt(slot[0].key); slot[0] = { ...slot[1] }; retainArt(slot[0].key);
    maps[0].value = maps[1].value; mats[0].value = mats[1].value;
  };
  /** repaint for a nail whose shape or length has settled */
  const refit = (shape: NailShape) => { for (const i of [0, 1] as const) { const c = slot[i].coat; if (c && artOf(c.art)?.draw) setCoat(i, c, shape); } };
  const dispose = () => { releaseArt(slot[0].key); releaseArt(slot[1].key); slot[0].key = slot[1].key = null; m.dispose(); };
  return { material: m, U, setCoat, copyCoat, refit, dispose };
}
export type NailMaterial = ReturnType<typeof createNailMaterial>;

/** Skin: baked relief + tiling pores, tone-driven colour, and a wrapped red-first falloff that reads as subsurface scatter. */
export function createSkinMaterial(tex: { normal: THREE.Texture; mask: THREE.Texture; pores: THREE.Texture }) {
  const U = { uMask: { value: tex.mask }, uPores: { value: tex.pores }, uBase: { value: new THREE.Color() }, uFlush: { value: new THREE.Color() } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.47, normalMap: tex.normal, normalScale: new THREE.Vector2(0.9, 0.9), specularIntensity: 0.8, sheen: 0.18, sheenRoughness: 0.5, envMapIntensity: 0.85, sheenColor: new THREE.Color("#ffd9c9") });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uMask,uPores; uniform vec3 uBase,uFlush; vec3 gMask;")
      .replace("#include <map_fragment>", `gMask=texture2D(uMask,vNormalMapUv).rgb; { vec3 c=mix(uBase,uFlush,clamp(gMask.r*.62,0.,.75)); c*=.93+.15*gMask.g; c*=mix(vec3(1.),vec3(.80,.66,.62),gMask.b*.55); diffuseColor.rgb=c; }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=roughness*(.94+.2*(gMask.g-.5))-gMask.r*.06;")
      .replace("#include <normal_fragment_maps>", `{ vec3 a=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; vec3 b=texture2D(uPores,vNormalMapUv*30.).xyz*2.-1.; a.xy=a.xy*normalScale+b.xy*.22; normal=normalize(tbn*a); }`)
      .replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        /vec3 irradiance = dotNL \* directLight\.color;/, "vec3 irradiance = dotNL * directLight.color; { vec3 w=vec3(.28,.13,.09); float r=dot(geometryNormal,directLight.direction); irradiance=mix(irradiance,clamp((r+w)/(1.+w),0.,1.)*directLight.color,.85); }"));
  };
  m.customProgramCacheKey = () => "bp-skin-1";
  return { material: m, U };
}
export type { Accessory };
