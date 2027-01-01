// Small tools every picture is built with: coloured shapes, soft blobs, and the shared air and water.
import * as T from '../vendor/three.module.min.js';
import {mergeGeometries,mergeVertices} from '../vendor/BufferGeometryUtils.js';
export {T};
const V3=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c);
// Shared light: one set of values drives the water, the haze, the dark and the big waves everywhere.
export const U={t:{value:0},rt:{value:0},cx:{value:0},cy:{value:0},cz:{value:60},right:{value:V3()},up:{value:V3()},fwd:{value:V3()},tn:{value:new T.Vector2()},
 w1:{value:V3()},w2:{value:V3()},sea:{value:0},dpk:{value:-1},hazeD:{value:.0042},dark:{value:0},pp:{value:V3()},flash:{value:0},caus:{value:.75},
 sA:{value:0},sK:{value:.04},sW:{value:.8},sX0:{value:0},sX1:{value:0},
 sk:{value:[0,1,2,3,4,5].map(()=>V3())},sunP:{value:V3(95,34,24)},sunC:{value:V3(1,.96,.8)},sunG:{value:V3(1,.75,.4)},star0:{value:150},star1:{value:420},aur:{value:0},aurH:{value:330},neb:{value:0},ray:{value:1}};
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vWP;\n#endif';
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvWP=(inverse(viewMatrix)*mvPosition).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vWP;uniform float fogNear,fogFar;uniform vec3 uW1,uW2,uPP;uniform float uSea,uT,uDpk,uHaze,uDark,uFlash,uCaus;\n#endif';
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
float zb=max(0.,-vWP.z);
if(vWP.y<uSea){float dp=uDpk<0.?clamp((uSea-vWP.y)/85.,0.,1.):uDpk;vec3 wc=mix(uW1,uW2,dp);float t=uT;
float ca=sin(vWP.x*.32+t*1.1+sin(vWP.z*.22+t))+sin(vWP.z*.37-t*1.3+sin(vWP.x*.19-t*.7));ca=pow(clamp(1.-abs(ca)*.75,0.,1.),3.);
gl_FragColor.rgb*=1.+ca*uCaus*(1.-dp*.7);gl_FragColor.rgb=mix(gl_FragColor.rgb,wc,1.-exp(-zb*.0085));gl_FragColor.rgb=mix(gl_FragColor.rgb,wc,dp*.08);}
else gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-zb*uHaze));
gl_FragColor.rgb+=uFlash*.35*gl_FragColor.rgb;
gl_FragColor.rgb*=mix(1.,smoothstep(60.,8.,distance(vWP.xy,uPP.xy))*.96+.04,uDark);
#endif`;
export function F(m,more){const old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{Object.assign(s.uniforms,{uW1:U.w1,uW2:U.w2,uPP:U.pp,uSea:U.sea,uT:U.t,uDpk:U.dpk,uHaze:U.hazeD,uDark:U.dark,uFlash:U.flash,uCaus:U.caus});old&&old.call(m,s,r);more&&more(s)};if(more)m.customProgramCacheKey=()=>more.toString();return m}
const col=new T.Color();
// one coloured shape: c at the bottom, c2 at the top
export function P(g,c,p=[0,0,0],s=1,r=[0,0,0],c2){g=g.index?g.toNonIndexed():g.clone();g.deleteAttribute('uv');
  const m=new T.Matrix4().compose(V3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),Array.isArray(s)?V3(...s):V3(s,s,s));
  g.computeBoundingBox();const b=g.boundingBox,n=g.attributes.position.count,a=new Float32Array(n*3),A=C(c),B=C(c2||c);
  for(let i=0;i<n;i++){const k=(g.attributes.position.getY(i)-b.min.y)/((b.max.y-b.min.y)||1);col.copy(A).lerp(B,k);a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}
  g.setAttribute('color',new T.BufferAttribute(a,3));g.applyMatrix4(m);return g}
export const merge=a=>{const g=mergeGeometries(a);a.forEach(x=>x.dispose());return g};
export function blob(r,d,amp,seed=0){const g=mergeVertices((()=>{const q=new T.IcosahedronGeometry(r,d);q.deleteAttribute('normal');q.deleteAttribute('uv');return q})()),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,k=1+amp*(Math.sin(x*3.1+seed)*Math.cos(y*2.7+seed*2)+Math.sin(z*4.3+seed*3)*.5);p.setXYZ(i,x*r*k,y*r*k,z*r*k)}g.computeVertexNormals();return g}
export const G={sph:(r,a=18,b=14)=>new T.SphereGeometry(r,a,b),cyl:(a,b,h,n=12,o)=>new T.CylinderGeometry(a,b,h,n,1,o),cone:(r,h,n=12)=>new T.ConeGeometry(r,h,n),tor:(r,t,a=8,b=24,c)=>new T.TorusGeometry(r,t,a,b,c),cap:(r,h,a=4,b=10)=>new T.CapsuleGeometry(r,h,a,b),box:(x,y,z)=>new T.BoxGeometry(x,y,z)};
export const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
let gt;export function glowTex(){if(gt)return gt;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return gt=new T.CanvasTexture(c)}
export const glow=(c,s,o=.5,add=true)=>{const h=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:c,opacity:o,transparent:true,depthWrite:false,fog:false,blending:add?T.AdditiveBlending:T.NormalBlending}));h.scale.setScalar(s);return h};
export function label(txt,bg,fg='#fff',w=256){const c=document.createElement('canvas');c.width=w;c.height=80;const x=c.getContext('2d');x.font='44px "Titan One",sans-serif';const tw=Math.min(w-8,x.measureText(txt).width+44);x.fillStyle=bg;x.beginPath();x.roundRect((w-tw)/2,6,tw,64,32);x.fill();x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,42);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}));s.scale.set(w/80*3.4,3.4,1);s.renderOrder=8;return s}
export const phong=o=>F(new T.MeshPhongMaterial({vertexColors:true,shininess:60,specular:'#9aa4c8',...o}));
export const lam=o=>F(new T.MeshLambertMaterial({vertexColors:true,...o}));
export const disposeGroup=g=>{g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.userData.ownMat)o.material.dispose()});g.removeFromParent()};
// eyes and a smile (or a frown) that fit on any round friend: returns shapes to merge
export const face=(z,k,c='#2a1535',mood=1)=>[P(G.sph(.42*k,10,8),c,[-.9*k,.2*k,z],[1,1.25,.5]),P(G.sph(.42*k,10,8),c,[.9*k,.2*k,z],[1,1.25,.5]),P(G.sph(.14*k,6,5),'#ffffff',[-.78*k,.4*k,z+.2*k],[1,1,.5]),P(G.sph(.14*k,6,5),'#ffffff',[1.02*k,.4*k,z+.2*k],[1,1,.5]),P(G.tor(.5*k,.13*k,6,14,Math.PI),c,[0,(mood>0?-.3:-.85)*k,z],1,[0,0,mood>0?Math.PI:0])];
// big cartoon eyes looking sideways (+x), for things seen from the side
export const eyes=(x,y,z,r,angry=0,iris='#220a30',white='#ffffff')=>[-1,1].flatMap(s=>[P(G.sph(r,18,14),white,[x,y,z*s]),P(G.sph(r*.52,12,10),iris,[x+r*.72,y+.05*r,(z+r*.12)*s],[.7,1.35,1]),P(G.sph(r*.16,6,5),'#ffffff',[x+r*1.02,y+r*.42,(z+r*.3)*s]),...(angry?[P(G.box(r*.5,r*.42,r*2.3),angry===1?'#2a1535':angry,[x+r*.45,y+r*.95,z*s],1,[s*.42,0,-.15])]:[])]);
