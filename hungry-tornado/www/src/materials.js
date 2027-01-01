import * as THREE from './three.js';
import { TRACE } from './gfx/trace.js';

/* one small noise picture gives every surface its grain (cheap on phones) */
export const noiseTex = (() => {
  const S = 256, d = new Uint8Array(S * S * 4); let a = 99; const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const layer = c => { const g = Float32Array.from({ length: c * c }, r); return (x, y) => { const u = x / S * c, v = y / S * c, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, s = f * f * (3 - 2 * f), t = h * h * (3 - 2 * h), G = (p, q) => g[(q % c) * c + p % c]; return (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t; }; };
  const L = [4, 8, 16, 32, 64, 128].map(layer), nrm = v => Math.max(0, Math.min(255, (v - 0.5) * 1.75 * 255 + 128));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = L.map(f => f(x, y)), o = (y * S + x) * 4; d[o] = nrm(v[0] * 0.5 + v[1] * 0.27 + v[2] * 0.14 + v[3] * 0.09); d[o + 1] = nrm(v[2] * 0.5 + v[3] * 0.3 + v[4] * 0.2); d[o + 2] = nrm(v[4] * 0.55 + v[5] * 0.45); d[o + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
// uniforms shared by every material
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4()), C3 = (n) => Array.from({ length: n }, () => new THREE.Color());
export const U = {
  uTime: { value: 0 }, uN: { value: noiseTex }, uCloud: { value: new THREE.Vector3() }, uR: { value: 1 }, uCut: { value: 1 }, uShore: { value: -999 }, uDeep: { value: new THREE.Color() }, uShal: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color('#fff') }, uStorm: { value: 0 }, uWet: { value: 0 },
  uMap: { value: null }, uSkyC: { value: new THREE.Color('#9fc4ee') }, uSkyT: { value: new THREE.Color('#2c62a8') }, uSkyH: { value: new THREE.Color('#d9e4ea') }, uWave: { value: null }, uPatch: { value: 60 }, uTall: { value: 1 }, // the map from above and the sea, see gfx/
  uTorP: { value: V4(4) }, uTorA: { value: C3(4) }, uTorB: { value: C3(4) }, uGusts: { value: V4(4) }, // the closest tornadoes: place and size, colours, and how they pull (x, z, size, strength)
};
/* Wind: plants lean with the breeze and are pulled round and in by a tornado close by. h = metres above the root. */
export const WIND = `uniform float uTime; uniform vec4 uGusts[4];
vec3 blow(vec3 root, float h){
  vec2 a = vec2(sin(uTime*1.3+root.x*.21+root.z*.17), cos(uTime*1.1+root.x*.13-root.z*.23))*.035*h;
  for(int i=0;i<4;i++){ vec4 g=uGusts[i]; if(g.w<=0.) continue; vec2 d=g.xy-root.xz; float l=max(length(d),.001), f=g.w*exp(-l*l/(g.z*g.z*7.)); d/=l; a+=(d*.75+vec2(-d.y,d.x)*.9)*f*h*(.62+.16*sin(uTime*13.+root.x*3.+h*2.)); }
  float m=length(a), k=h*.92; if(m>k) a*=k/m; return vec3(a.x, -(h-sqrt(max(h*h-dot(a,a),0.))), a.y); }`;
/* The sea: real wave spectrum (gfx/ocean.js), laid over itself at two sizes. Tornadoes press a spinning hollow into it. */
const WAVE = `uniform sampler2D uWave; uniform float uPatch,uTall;
float wave(vec2 p){ float h=(textureLod(uWave,p/uPatch,0.).b-.5)*2.*uTall+(textureLod(uWave,mat2(.8,-.6,.6,.8)*p/(uPatch*2.7)+.37,1.).b-.5)*1.5*uTall;
  for(int i=0;i<4;i++){ vec4 g=uGusts[i]; if(g.w<=0.) continue; float q=length(p-g.xy)/g.z; h+=g.w*min(g.z*.3,2.2)*(-1.1*exp(-q*q*2.6)+.55*exp(-(q-1.25)*(q-1.25)*7.)); } return h; }`;
const BUMP = `vec3 bmp(vec3 N, vec3 P, float h, float s){ vec3 dx=dFdx(P), dy=dFdy(P); vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*N-s*g); }`;
// Slow cloud shadows over the land
const SHADE = `float cloudShade(vec2 p){ float m=texture2D(uN,p*.0021+uTime*vec2(.0016,.0009)).r*.7+texture2D(uN,p*.0067+uTime*vec2(.0021,.0013)).g*.3; return mix(1.,.42,smoothstep(.56,.72,m)*(1.-uStorm*.6)); }`;
// surface kinds, painted on the models in models.js
export const K = { PLAIN: 0, GLASS: 1, GLOW: 2, BRICK: 3, WALL: 4, ROOF: 5, LEAF: 6, WOOD: 7, PAINT: 8, METAL: 9, ROCK: 10, GRASS: 11, SAND: 12, FACADE: 13, ASPHALT: 14, PAVE: 15, TAR: 16, POOL: 17, CLOTH: 18, LAVA: 19 };
// Rooms behind the glass: the ray goes on into a box behind the window, so walls, ceiling and a lamp shift as you move.
const ROOM = `vec3 room(vec2 q, vec3 rd, vec2 cell, float seed, float glowing){
  vec2 w=q/cell, id=floor(w); vec3 p=vec3(fract(w),0.), d=vec3(rd.xy/cell, rd.z/2.6); d=sign(d+1e-5)*max(abs(d),vec3(1e-3));
  vec3 t3=vec3((step(0.,d.xy)-p.xy)/d.xy, 1./d.z); float t=min(t3.x,min(t3.y,t3.z)); vec3 h=p+d*t; float r=fract(sin(dot(id+seed*17.,vec2(12.9898,78.233)))*43758.5453), r2=fract(r*91.7);
  vec3 wall=mix(vec3(.5,.42,.33),mix(vec3(.3,.42,.45),vec3(.55,.3,.24),step(.8,r2)),step(.5,r2)); vec3 c=wall*(t==t3.z?.85:t==t3.y?(d.y>0.?1.1:.35):.6)*(1.-.45*h.z);
  float lampOn=step(1.-glowing,r); float lit=.1+lampOn*1.55*(1.-.55*h.z); c*=mix(vec3(.62,.78,1.)*lit*1.5,vec3(1.25,.86,.5)*lit,lampOn);
  float blind=step(.62,r2)*step(1.-.55*fract(r*37.),p.y); return mix(c,vec3(.5,.47,.42)*(.25+lampOn*.55),blind); }`;
const SURFACE = (ground) => `#include <color_fragment>
  int id=int(vM.x+.5); vec3 c=diffuseColor.rgb; float gR=.82,gM=0.,gH=0.,gB=0.,gT=0.,gF=.04,gL=0.; vec3 gE=vec3(0.);
  vec3 an=abs(vLN); vec2 q=${ground ? 'an.y>.6?vWP.xz:vec2(vWP.x+vWP.z,vWP.y)' : 'an.y>.6?vLP.xz:(an.x>an.z?vLP.zy:vLP.xy)'}; float dist=length(vViewPosition), nearK=clamp(1.-dist/120.,0.,1.);
  vec4 n1=texture2D(uN,q*.037+vSeed), n2=texture2D(uN,q*.21+vSeed.yx);
  if(id==0){ c*=.88+.24*n2.r; gR=.62+.2*n2.g; gH=n2.g*.02; gB=1.; }
  else if(id==1){ // window glass
    float k=fract(sin(dot(floor(q*.4+vSeed*40.),vec2(12.9,78.2)))*43758.5); vec3 rd=normalize(vWP-cameraPosition);
    if(an.y<.6&&dist<170.){ vec3 rl=rd*vRot; vec3 rr=an.x>an.z?vec3(rl.z,rl.y,abs(rl.x)):vec3(rl.x,rl.y,abs(rl.z)); gE=room(q+vSeed*3.,rr,vec2(2.9,3.05),vSeed.x+vSeed.y,uLamp)*.62; c=vec3(.03,.045,.055); gM=0.; gF=.1; }
    else { c=mix(vec3(.14,.2,.26),vec3(.3,.4,.48),k); gM=.7; if(k>1.-uLamp*.8) gE=vec3(.95,.62,.28)*.45; }
    gR=.05+.05*n2.r; gT=1.; }
  else if(id==2){ gE=c*1.7; c*=.2; }
  else if(id==3){ vec2 b=q/vec2(.62,.24); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b), w=fwidth(b); float fade=clamp(1.6-max(w.x,w.y)*3.,0.,1.); float m=smoothstep(.0,.07+w.x,f.x)*smoothstep(1.,.93-w.x,f.x)*smoothstep(0.,.14+w.y,f.y)*smoothstep(1.,.86-w.y,f.y); float t=fract(sin(dot(floor(b),vec2(41.3,289.1)))*4375.5); vec3 bc=c*(.66+.62*t)*(.85+.3*n2.g); c=mix(c*.95,mix(vec3(.58,.53,.47),bc,m),fade); c*=.8+.36*n1.r; c*=mix(.66,1.,smoothstep(0.,2.2,vLP.y+n2.r)); gH=m*.035*fade; gB=1.; gR=.88; }
  else if(id==4){ float st=texture2D(uN,vec2(q.x*.23+vSeed.x,q.y*.018)).g; c*=.76+.28*st+.16*n2.g; c*=.88+.16*n1.r; c*=mix(.62,1.,smoothstep(0.,2.4,vLP.y+n2.r*1.4)); gH=n2.b*.015; gB=1.; gR=.84; }
  else if(id==5){ vec2 b=vec2(q.x/.55,q.y/.38); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b); float t=fract(sin(dot(floor(b),vec2(17.3,91.7)))*4375.5), fd=clamp(1.5-fwidth(b.y)*2.5,0.,1.); c*=mix(.95,(.66+.55*t)*(.58+.42*smoothstep(0.,.3,f.y)),fd); c*=.8+.35*n1.r; c=mix(c,vec3(.2,.26,.1),smoothstep(.62,.85,n1.g)*.4); gH=f.y*.06*fd; gB=1.; gR=.78; }
  else if(id==6){ vec4 l=texture2D(uN,q*.33+vSeed), l2=texture2D(uN,q*.95+vSeed.yx); float k=l.b*.55+l2.g*.45; c*=mix(.36,1.55,smoothstep(.2,.85,k)); c=mix(c,c*vec3(1.35,1.16,.55),smoothstep(.55,.95,n1.r)*.5); gH=k*.34; gB=1.; gR=.6; gL=1.; float fr=abs(dot(normalize(vNormal),normalize(vViewPosition))); if(k>fr*1.9+.32) discard; }
  else if(id==7){ float g=texture2D(uN,vec2(q.x*.9,q.y*.07)+vSeed).g*.5+texture2D(uN,vec2(q.x*.07,q.y*.9)+vSeed).g*.5; c*=.6+.76*g; gH=g*.03; gB=1.; gR=mix(.74,.34,uWet*.8); }
  else if(id==8){ c*=.95+.1*n2.b*nearK; float dirt=smoothstep(.7,.15,vLP.y+n2.r*.5); c=mix(c,vec3(.32,.28,.24)*.6,dirt*.3); gR=mix(.16,.7,dirt*.6); gM=.1; gF=.09; gT=.55; }
  else if(id==9){ c*=.75+.4*n2.g; gR=.3+.25*n2.r; gM=.62; }
  else if(id==10){ float k=n2.r*.5+texture2D(uN,q*.6).g*.5; c*=.48+.95*k; gH=k*.42; gB=1.; gR=.9; }
  else if(id==11){ vec4 g=texture2D(uN,q*.55), g2=texture2D(uN,q*1.7), g3=texture2D(uN,q*.012); c*=mix(.6,1.42,g.b*.5+g2.b*.5); c=mix(c,vec3(.46,.42,.13),smoothstep(.55,.9,g3.r)*.38+smoothstep(.72,.95,n2.r)*.2); c=mix(c,c*vec3(.7,.95,.75),smoothstep(.5,.3,n1.r)*.6); gH=(g.b+g2.b)*.06; gB=1.; gR=.9; gL=.5; }
  else if(id==12){ // sand: wind ripples on fractal dunes, darker and shiny where the sea has been
    vec4 g=texture2D(uN,q*.9); float wp=n1.r*5.+n2.r*2.2, rp=sin(q.y*3.1+q.x*.8+wp*2.6)*.5+.5, rf=clamp(1.3-fwidth(q.y)*3.,0.,1.); float dune=texture2D(uN,q*.0085+vec2(.3,.1)).r*3.2+texture2D(uN,q*.021).r*1.5+n1.r*.7;
    c*=.84+.16*g.b+.12*n1.r+.1*rp*rf; c=mix(c,c*vec3(.86,.8,.74),smoothstep(.6,.85,n2.g)*.35); gH=rp*.05*rf+g.b*.022+dune*.55; gB=1.; gR=.94;
    float wl=uShore>-900.?smoothstep(uShore-9.-2.5*sin(q.x*.13)-1.5*sin(q.x*.31+1.)+2.*n1.r,uShore-3.5,vWP.z):0.; c*=mix(vec3(1.),vec3(.56,.5,.46),wl); gR=mix(gR,.13,wl); gT=wl; gF=mix(.04,.3,wl); gB*=1.-.85*wl; }
  else if(id==13){ vec2 b=vLP.xz; if(an.y<.6){ vec2 w=q/vec2(2.7,3.3); vec2 f=fract(w), wd=fwidth(w); float m=smoothstep(.2,.2+wd.x,f.x)*smoothstep(.8,.8-wd.x,f.x)*smoothstep(.24,.24+wd.y,f.y)*smoothstep(.82,.82-wd.y,f.y)*step(1.,w.y); float k=fract(sin(dot(floor(w)+vSeed*9.,vec2(12.9,78.2)))*43758.5); c*=.75+.35*n2.g; c=mix(c,mix(vec3(.1,.14,.18),vec3(.3,.38,.44),k),m); gR=mix(.85,.12,m); gM=m*.6; if(k>1.-uLamp) gE=vec3(1.,.66,.3)*m*.7; } else { c=mix(c,vec3(.3,.29,.28),.72)*(.6+.6*n2.r); float bx=step(.62,fract(q.x*.16+vSeed.x*9.))*step(.66,fract(q.y*.19+vSeed.y*7.)); c=mix(c,vec3(.55,.57,.58),bx*.8); } }
  else if(id==14){ // road: patches, cracks, tyre shine and puddles left by the rain
    vec4 g=texture2D(uN,q*1.3); float cr=smoothstep(.03,.0,abs(n2.r-.5))*smoothstep(.58,.78,n1.r); c*=vec3(1.15,1.18,1.24); c*=.7+.46*g.b+.26*n1.r-.1; c*=1.-.55*cr; c=mix(c,c*.7,smoothstep(.6,.63,n1.g)*.45); gH=g.b*.02; gB=1.; gR=.86;
    float lo=n1.g*.5+texture2D(uN,q*.064+.37).r*.5, damp=uWet*smoothstep(.34,.66,texture2D(uN,q*.019+.21).r+.1), pd=smoothstep(.76-uWet*.15,.8-uWet*.15,lo+(n2.g-.5)*.05)*step(.02,uWet); c*=1.-.3*damp; gR=mix(mix(gR,.34,damp),.035,pd); c*=mix(1.,.42,pd); gB*=1.-pd; gT=max(pd,damp*.25); gF=mix(mix(.04,.08,damp),.15,pd); }
  else if(id==15){ vec4 g=texture2D(uN,q*.8); vec2 sl=fract(q/1.5), sw=fwidth(q/1.5); float jt=smoothstep(.0,.025+sw.x,sl.x)*smoothstep(.0,.025+sw.y,sl.y); float t=fract(sin(dot(floor(q/1.5),vec2(41.3,289.1)))*4375.5); c*=vec3(1.12,1.14,1.16); c*=.74+.22*g.b+.22*n1.r+.06*n2.g; c*=mix(1.,(.9+.2*t)*mix(.62,1.,jt),clamp(1.4-sw.x*5.,0.,1.)); c=mix(c,c*.7,smoothstep(.66,.9,n2.r)*.45); gH=g.b*.015+jt*.02; gB=1.;
    float pd=smoothstep(.78-uWet*.17,.81-uWet*.17,texture2D(uN,q*.027+.6).r*.66+n1.g*.34)*step(.02,uWet); gR=mix(mix(.84,.42,uWet),.05,pd); c*=mix(1.-.2*uWet,.5,pd); gB*=1.-pd; gT=pd; gF=mix(.04,.14,pd); }
  else if(id==16){ vec4 g=texture2D(uN,q*1.1); float sm=smoothstep(.02,.0,abs(fract(q.x/2.1)-.5)-.485); float rv=fract(vSeed.x*7.31+vSeed.y*3.7); c=mix(c,rv<.33?vec3(.62,.6,.56):rv<.66?vec3(.42,.47,.5):vec3(.5,.36,.28),.6); c*=1.15; c*=.72+.34*g.b+.26*n1.r; c=mix(c,c*.72,smoothstep(.6,.85,n2.r)*.45); c*=1.-.25*sm; gH=g.b*.03; gB=1.; gR=.92; float pd=smoothstep(.74-uWet*.14,.77-uWet*.14,n1.r*.6+n2.g*.4)*step(.02,uWet); gR=mix(gR,.06,pd); c*=mix(1.,.55,pd); gB*=1.-pd; gF=mix(.04,.13,pd); }
  else if(id==17){ vec2 w=q*.5; float ca=abs(texture2D(uN,w*.6+uTime*.02).r-texture2D(uN,w*.6-uTime*.017+.4).r); ca=smoothstep(.13,.0,ca); c=mix(vec3(.04,.42,.52),vec3(.16,.72,.76),.5+.5*n2.r)+ca*vec3(.3,.42,.38); gR=.05; gF=.06; gT=.5; gE=vec3(.0,.1,.12); }
  else if(id==18){ c*=.84+.26*n2.r; gR=.92; gL=.55; }
  else if(id==19){ float f=texture2D(uN,q*.16+vec2(0.,uTime*.02)).r*.6+texture2D(uN,q*.5-uTime*.01).g*.4; gE=mix(vec3(.25,.02,.0),vec3(4.,1.15,.2),smoothstep(.42,.62,f)); c=vec3(.06,.04,.04); gH=f*.3; gB=1.; gR=.9; }
  ${ground ? '' : `if(uCut>.5 && vWP.y>uR*.3+.3){ vec3 ab=uCloud-cameraPosition; float L=length(ab); vec3 d=ab/L, ap=vWP-cameraPosition; float t=dot(ap,d); if(t<L-uR*.3){ float k=smoothstep(uR*1.75+1.4,uR*2.1+2.4,length(ap-d*t)); if(k<.98 && k<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.96+.02) discard; } }`}
  vec3 wN=normalize(vWN); vec4 mA=mapAt(vWP.xz+wN.xz*2.6,3.), mB=mapAt(vWP.xz+wN.xz*1.1,1.5);
  float over=max(mA.a*1.5-max(vWP.y,0.),0.), gO=1./(1.+over*.085+max(mB.a*1.25-max(vWP.y,0.)-.6,0.)*.05); gO=mix(1.,gO,${ground ? '.85' : 'mix(.55,.8,step(an.y,.6))'}); // shade in streets and corners
  vec3 gI=mA.rgb*uSunC*(.34*smoothstep(0.,6.,mA.a)+.12)*(1.-.65*uStorm); // sunlight that bounced off the walls around
  float gS=cloudShade(vWP.xz);
  diffuseColor.rgb=c;`;
const cache = {};
let level = 2; // 2 = rays for roads, glass and paint; 1 = rays for puddles and wet sand; 0 = none
const defs = () => ({ STANDARD: '', LEVEL: level, STEPS: level > 1 ? 15 : 10 });
export function setMatQuality(l) { if (l === level) return; level = l; for (const k in cache) { cache[k].defines = defs(); cache[k].needsUpdate = true; } }
const LIGHT = (s) => s.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(gF),step(.0401,gF));`)
  .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    #if LEVEL > 0
      if(gT>(LEVEL>1?.02:.3) && dist<(LEVEL>1?210.:120.)){ vec3 rv=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); rv.y=max(rv.y,.02); vec4 h=trace(vWP+wN*.25,normalize(rv),uSun,uSunC*gS); radiance=mix(radiance,h.rgb*1.25,gT); }
    #endif`)
  .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*gO+gI*diffuseColor.rgb*(.4+.6*gO); reflectedLight.indirectSpecular*=mix(1.,gO,.6);
    reflectedLight.directDiffuse*=gS; reflectedLight.directSpecular*=gS;
    if(gL>0.){ float bk=pow(max(dot(-normalize(vViewPosition),normalize((viewMatrix*vec4(uSun,0.)).xyz)),0.),3.); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.,.45)*uSunC*gL*(.07+bk*.5)*gS; } // sun shining through leaves and cloth`);
function make(key, { float = false, ground = false } = {}) {
  if (cache[key]) return cache[key];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 1 }); m.defines = defs();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uLamp: LAMP });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aM; varying vec2 vM; varying vec3 vWP,vLP,vLN,vWN; varying vec2 vSeed; flat varying mat3 vRot;\n${WIND}\n${float ? WAVE : ''}`)
      .replace('#include <color_vertex>', `vColor = color;\nfloat paint=mod(aM.y,2.);\n#ifdef USE_INSTANCING_COLOR\nif(paint>.5) vColor *= instanceColor;\n#endif\nvM = aM;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLN=normal; vSeed=vec2(0.); vLP=position; vRot=mat3(1.);\n#ifdef USE_INSTANCING\n vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vSeed=fract(vec2(instanceMatrix[3].x*.137,instanceMatrix[3].z*.171)); vLP=position*sc; vRot=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);\n${float ? 'transformed.y += wave(instanceMatrix[3].xz)/max(sc.y,.05);' : ''}\nif(aM.y>1.5) transformed += (blow(instanceMatrix[3].xyz, max(position.y*sc.y,0.))*vRot)/max(sc,vec3(.02));\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vWN=vRot*normal;\n#else\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=mat3(modelMatrix)*normal;\n#endif`);
    s.fragmentShader = LIGHT(s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vM; varying vec3 vWP,vLP,vLN,vWN; varying vec2 vSeed; flat varying mat3 vRot; uniform vec3 uCloud,uSun,uSunC; uniform float uR,uCut,uWet,uShore,uLamp;\n${TRACE}\n${BUMP}\n${SHADE}\n${ROOM}`)
      .replace('#include <color_fragment>', SURFACE(ground))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=gR;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor=gM;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(gB>.0&&nearK>.0) normal=bmp(normal,-vViewPosition,gH,gB*nearK);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += gE;`));
  };
  m.customProgramCacheKey = () => key + level;
  return cache[key] = m;
}
export const LAMP = { value: 0.2 }; // how many windows are lit; rises as the storm darkens the day
export const stdMat = ground => ground ? make('ground', { ground: true }) : make('std');
export const floatMat = () => make('float', { float: true });

export function waterMat(map, key) {
  U.uShore.value = map.shoreZ ?? -999;
  U.uDeep.value.set(key === 'ocean' ? '#06304a' : '#07404f'); U.uShal.value.set(key === 'ocean' ? '#12879a' : '#27b3ad');
  if (cache['water' + key]) return cache['water' + key];
  const m = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, envMapIntensity: 1.25, transparent: key === 'beach' }); m.defines = defs();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vTop;\n${WIND}\n${WAVE}\n#ifdef USE_INSTANCING\n#define IM instanceMatrix\n#else\n#define IM mat4(1.)\n#endif`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=vec3(normal); vTop=step(-1.,position.y); if(vTop>.5) objectNormal=vec3(0.,1.,0.);`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; if(vTop>.5) transformed.y+=wave((modelMatrix*IM*vec4(position,1.)).xz); vWP=(modelMatrix*IM*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = LIGHT(s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vTop; uniform float uShore,uPatch; uniform vec3 uDeep,uShal,uSun,uSunC; uniform sampler2D uWave; uniform vec4 uGusts[4];\n${TRACE}\n${BUMP}\n${SHADE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=vWP.xz; float dist=length(vViewPosition), nk=1.-smoothstep(70.,420.,dist), nk2=1.-smoothstep(20.,110.,dist); mat2 r8=mat2(.8,-.6,.6,.8);
        vec4 a=texture2D(uWave,p/uPatch), b=texture2D(uWave,r8*p/(uPatch*2.7)+.37), cc=texture2D(uWave,(r8*p).yx/(uPatch*.27));
        vec2 sl=(a.xy-.5)*2.*mix(.35,1.,nk)+(b.xy-.5)*1.2+(cc.xy-.5)*1.1*nk2; float crest=(a.b-.5)*2.+(b.b-.5), foam=a.a*.9+b.a*.35;
        vec4 a1=texture2D(uN,p*.031+uTime*vec2(.006,.004)), a2=texture2D(uN,p*.11-uTime*vec2(.011,.007)), a3=texture2D(uN,p*.36+uTime*vec2(.02,-.015)); float lace=smoothstep(.16,.02,abs(a2.g-.5))*.6+smoothstep(.13,.0,abs(a3.r-.5))*.6;
        vec4 mN=mapAt(p,2.5); float hull=uShore>-900.&&p.y<uShore+6.?0.:smoothstep(.15,1.6,mN.a), shoal=hull*.75, sf=.3*(1.-nk); // foam and pale water round ships, rocks and ice
        float dep=uShore>-900.?smoothstep(uShore+1.,uShore+52.,p.y+a1.r*16.):.55+.45*a1.r;
        vec3 col=mix(uShal,uDeep,clamp(dep-shoal*.55,0.,1.)); col+=uShal*max(crest,0.)*.55*(.4+nk); foam=max(foam*smoothstep(.25-sf,.7+sf,lace+.15),hull*smoothstep(.35-sf,.9+sf,lace+hull*.3)*.85); foam*=mix(.7,1.25,uStorm);
        for(int i=0;i<4;i++){ vec4 g=uGusts[i]; if(g.w<=0.) continue; vec2 d=p-g.xy; float l=length(d)/g.z; if(l>2.4) continue; float an=atan(d.y,d.x), sw=.5+.5*sin(an*3.+log(l+.08)*6.5+uTime*5.); float ring=exp(-(l-1.12)*(l-1.12)*9.); foam=max(foam,g.w*(ring*smoothstep(.25-sf,.8+sf,lace+.35*sw)+smoothstep(1.35,.5,l)*smoothstep(.72,.95,sw+lace*.25)*.55)); col=mix(col,uShal*.9,smoothstep(1.5,.2,l)*.45*g.w); vec2 t=vec2(-d.y,d.x)/max(length(d),.01); sl+=t*(sw-.5)*1.1*smoothstep(1.6,.6,l)*g.w; }
        float gF=.022,gT=1.,gL=0.,gO=1.,gE=0.; vec3 gI=vec3(0.), wN=vec3(0.,1.,0.);
        if(uShore>-900.){ float e=p.y-uShore+1.2+1.7*sin(p.x*.13)+.9*sin(p.x*.31+1.)+1.5*sin(uTime*.8); float tx=lace; float f=smoothstep(3.2,0.,abs(e))*smoothstep(.1,.5,tx+.25); f=max(f,smoothstep(2.1,0.,abs(e-7.-1.8*sin(uTime*.55+p.x*.05)))*smoothstep(.3,.65,tx+.1)); f=max(f,smoothstep(2.4,0.,abs(e-16.-2.*sin(uTime*.42+p.x*.03)))*smoothstep(.35,.75,tx)*.85); foam=max(foam,f); diffuseColor.a=clamp(max(smoothstep(-1.5,12.,e)*.86+.1,f*.95),0.,1.)*step(-6.,e); diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(8.,22.,e)); }
        foam=clamp(foam,0.,1.); foam=mix(foam*.75,foam,nk); if(vTop<.5) col=uDeep*.8; col*=1.-.35*uStorm; col=mix(col,vec3(.86,.93,.95),foam*.88); diffuseColor.rgb=col; float gS=cloudShade(p);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.2,.07,nk),.75,foam); gT*=1.-foam;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(vTop>.5) normal=normalize((viewMatrix*vec4(normalize(vec3(-sl.x,1.,-sl.y)),0.)).xyz);`));
  };
  m.customProgramCacheKey = () => 'water' + level;
  return cache['water' + key] = m;
}
