// The places the frog swings through: each has its own set pieces, a surprise that passes by, and its own flower colours.
// Everything is drawn by code: simple shapes with painted corners, one draw call for each kind of thing.
import * as THREE from '../vendor/three.module.min.js';
import {mergeGeometries} from './geo.js';
import {FU} from './gfx.js';
import {T} from './sim.js';
import {ZONES} from './data.js';
const V=THREE.Vector3,rnd=(a,b)=>a+Math.random()*(b-a),PI=Math.PI;
export const zoneAt=x=>Math.floor(Math.max(0,x)/T.zone)%ZONES.length;
// motion is written in the corner's spare numbers: 3 spins, 4 hangs and sways, 6 flaps
const SPIN=3,HANG=4,FLAP=6;
const col=new THREE.Color();
/* one painted part. c: colour, glow: how much it shines, mo/at: motion and the height it turns around */
function part(g,c,{glow=0,sh=.28,mo=0,at=0,p=[0,0,0],r=[0,0,0],s=1}={}){
 const sc=Array.isArray(s)?s:[s,s,s];g.scale(...sc);if(r[0])g.rotateX(r[0]);if(r[1])g.rotateY(r[1]);if(r[2])g.rotateZ(r[2]);g.translate(...p);
 const a=g.attributes.position,n=a.count,cc=new Float32Array(n*3),uv=new Float32Array(n*2);g.computeBoundingBox();const y0=g.boundingBox.min.y,h=Math.max(.001,g.boundingBox.max.y-y0);col.set(c);
 for(let i=0;i<n;i++){const k=glow?1+glow:1-sh+sh*1.3*(a.getY(i)-y0)/h;cc[i*3]=col.r*k;cc[i*3+1]=col.g*k;cc[i*3+2]=col.b*k;uv[i*2]=mo;uv[i*2+1]=at}
 g.setAttribute('color',new THREE.BufferAttribute(cc,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
const ball=(r,w=14,h=10)=>new THREE.SphereGeometry(r,w,h),cone=(r,h,n=12)=>new THREE.ConeGeometry(r,h,n).translate(0,h/2,0),rod=(a,b,h,n=8)=>new THREE.CylinderGeometry(a,b,h,n).translate(0,h/2,0),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),lathe=(a,n=20)=>new THREE.LatheGeometry(a.map(v=>new THREE.Vector2(...v)),n);
const tri=pts=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));g.computeVertexNormals();return g};
const between=(a,b,r1,r2,n=7)=>{const A=new V(...a),d=new V(...b).sub(A),L=d.length(),g=new THREE.CylinderGeometry(r2,r1,L,n).translate(0,L/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));return g.translate(...a)};
const petal=(l,w)=>{const g=new THREE.PlaneGeometry(w,l,2,5),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getY(i)/l+.5;p.setXYZ(i,p.getX(i)*Math.sin(PI*Math.pow(Math.min(1,u*.93+.05),.75)),u*l,Math.sin(u*2.4)*l*.14)}g.computeVertexNormals();return g};
function blob(r,seed){const g=new THREE.IcosahedronGeometry(r,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*Math.sin(x*1.9+seed)*Math.sin(y*2.3+seed*2)+.1*Math.sin(z*2.7-seed);p.setXYZ(i,x*k,y*k*.82,z*k)}g.computeVertexNormals();return g}
const M=mergeGeometries;
// ---------- set pieces (base at the water line, or hanging from y = 0 downwards)
const paperBoat=c=>{const A=[-2.3,1.35,0],B=[2.3,1.35,0],K=[-1,0,0],L=[1,0,0],F=[0,1,.85],D=[0,1,-.85];const side=m=>[[A,K,m],[K,L,m],[L,B,m]].flat();
 return M([part(tri(side(F)),c,{sh:.2}),part(tri(side(D)),c,{sh:.45}),part(tri([[-1.15,.95,.06],[1.15,.95,.06],[0,2.9,0]]),0xfffdf4,{sh:.15}),part(tri([[-1.15,.95,-.1],[1.15,.95,-.1],[0,2.9,0]]),c,{sh:.3})])};
const potTulips=()=>{const a=[part(lathe([[0,0],[1.9,0],[2.5,3.7],[2.9,3.7],[2.95,4.7],[2.45,4.7],[2.3,4.1],[0,4.1]],22),0xd9693c,{sh:.35}),part(lathe([[0,4.15],[2.35,4.15]],18),0x5b3a2a)];
 [[-.95,3.6,.2,0xff4f6d],[.9,4.7,-.2,0xffc531],[.1,6,.3,0xff8ad0],[1.5,2.6,.5,0xfff2e0]].forEach(([x,h,z,c],i)=>{const top=[x*1.7,4.1+h,z];a.push(part(between([x*.6,4.1,z],top,.13,.1,6),0x4fa24a));for(let k=0;k<5;k++)a.push(part(petal(1.75,1.15),c,{r:[.16,k/5*6.283,0],p:[top[0]+Math.sin(k/5*6.283)*.3,top[1]-.15,top[2]+Math.cos(k/5*6.283)*.3]}));[-1,1].forEach(d=>a.push(part(petal(h*.72,.75),0x5cb653,{r:[.45,d*1.2+i,0],p:[x*.7,4.1,z]})))});return M(a)};
const fence=()=>{const a=[part(box(15.6,.55,.25),0xf3e4cb,{p:[0,3,-.2]}),part(box(15.6,.55,.25),0xf3e4cb,{p:[0,6.2,-.2]})];for(let i=0;i<8;i++){const x=-6.8+i*1.95,h=8+Math.sin(i*2.1)*.35;a.push(part(box(1.35,h,.3),i%3?0xfff4e0:0xffe6c9,{p:[x,h/2,0]}),part(new THREE.CylinderGeometry(0,.96,1.1,4,1).rotateY(PI/4).scale(1,1,.22).translate(0,.55,0),0xfff4e0,{p:[x,h,0]}))}return M(a)};
const lantern=c=>{const a=[part(rod(.04,.04,16,4),0x2a2440,{mo:HANG,at:16}),part(lathe([[.5,0],[1.15,-.35],[1.6,-1.15],[1.65,-1.7],[1.35,-2.5],[.55,-3]].reverse(),18),c,{glow:.75,mo:HANG,at:16})];
 for(const[y,r]of[[.05,.55],[-3.05,.55]])a.push(part(rod(r,r,.24,12),0x3a2a1a,{p:[0,y-.1,0],mo:HANG,at:16}));for(let i=0;i<5;i++)a.push(part(rod(.05,.03,1.1,4),0xffd06a,{glow:.2,p:[Math.cos(i*1.25)*.22,-4.1,Math.sin(i*1.25)*.22],mo:HANG,at:16}));return M(a)};
const birdhouse=()=>M([part(rod(.22,.3,10,8),0x6b4a3a),part(box(3.4,3.6,3),0x3e6fb8,{p:[0,11.6,0]}),part(new THREE.CylinderGeometry(0,3.1,2.1,4,1).rotateY(PI/4),0xc8503f,{p:[0,14.4,0]}),part(new THREE.CircleGeometry(.78,18),0xffb648,{glow:1,p:[0,12,1.53]}),part(rod(.1,.1,.9,6),0xd9b48a,{r:[PI/2,0,0],p:[0,10.8,1.5]}),part(ball(.55,12,9),0x8fd0ff,{p:[0,11.7,1.45]}),part(cone(.13,.35,6),0xffa52e,{r:[PI/2,0,0],p:[0,11.72,1.95]}),part(ball(.08,6,5),0x10131f,{p:[-.2,11.9,1.9]}),part(ball(.08,6,5),0x10131f,{p:[.2,11.9,1.9]})]);
const cherry=()=>{const a=[part(between([0,0,0],[.5,6,0],1,.7),0x6a4150),part(between([.5,5.8,0],[-3.4,10.5,.4],.6,.28),0x6a4150),part(between([.5,5.8,0],[3.8,11.5,-.4],.6,.28),0x6a4150),part(between([.5,5.8,0],[.3,13,.2],.55,.25),0x6a4150)];
 [[-4,11.5,.5,3.3,0xffa9cb],[4.2,12.6,-.4,3.5,0xffb9d6],[.2,14.6,.2,3.9,0xffc8df],[-1.6,11.4,2,2.5,0xffd6e6],[2,10.8,2,2.3,0xff9cc4]].forEach(([x,y,z,r,c],i)=>a.push(part(blob(r,i*1.7),c,{p:[x,y,z],sh:.34})));return M(a)};
const bridge=()=>{const a=[],N=14,at=i=>{const u=i/N*2-1;return[u*9.5,4.3*(1-u*u)+.3]};for(let i=0;i<N;i++){const[x,y]=at(i),[X,Y]=at(i+1),L=Math.hypot(X-x,Y-y),r=Math.atan2(Y-y,X-x),q=[(x+X)/2,(y+Y)/2];a.push(part(box(L*1.04,.35,3),0xc23a36,{r:[0,0,r],p:[q[0],q[1],0]}));for(const z of[-1.4,1.4])a.push(part(box(L*1.06,.28,.28),0xe2564c,{r:[0,0,r],p:[q[0],q[1]+2,z]}));if(i%2===0)for(const z of[-1.4,1.4])a.push(part(rod(.16,.16,2.3,6),0xa52c2c,{p:[x,y,z]}),part(ball(.28,8,6),0xffcf5c,{p:[x,y+2.45,z]}))}return M(a)};
const crystals=()=>{const a=[];[[0,0,8.5,1.25,0,0x6fe9ff],[1.9,.4,5.6,.95,-.32,0xb07bff],[-1.9,.3,6.2,1,.34,0x5dffc9],[.9,1.3,3.7,.7,-.2,0xff8cf0],[-1,1.4,3,.65,.3,0x8fb4ff],[3.1,.2,2.9,.6,-.6,0x6fe9ff],[-3.1,-.2,3,.6,.62,0xb07bff]].forEach(([x,z,h,r,t,c])=>{const b=h*.72;a.push(part(new THREE.CylinderGeometry(r,r*.8,b,6,1).translate(0,b/2,0),c,{glow:.28,r:[0,0,t],p:[x,0,z]}),part(cone(r,h-b,6),c,{glow:.7,p:[x-Math.sin(t)*b,Math.cos(t)*b,z],r:[0,0,t]}))});return M(a)};
const stalactites=()=>{const a=[];for(let i=0;i<7;i++){const x=(i-3)*1.9+Math.sin(i*3)*.5,l=5+4.5*Math.abs(Math.sin(i*1.7+.6)),z=Math.cos(i*2.1)*1.2;a.push(part(new THREE.ConeGeometry(1.15,l,7).rotateX(PI).translate(0,-l/2,0),0x4b2f86,{p:[x,0,z],sh:.5}),part(ball(.2,8,6),0x7dffe0,{glow:1.2,p:[x,-l,z]}))}return M(a)};
const snowman=()=>{const w=0xf6fbff,k=0x1c2230,a=[part(ball(2.6,20,14),w,{p:[0,2.1,0]}),part(ball(1.95,18,13),w,{p:[0,5.5,0]}),part(ball(1.4,18,12),w,{p:[0,8.2,0]}),part(cone(.26,1.3,8),0xff8a2b,{r:[PI/2,0,0],p:[0,8.2,1.3]}),part(new THREE.TorusGeometry(1.3,.36,8,20).rotateX(PI/2),0xe23b55,{p:[0,7,0]}),part(box(.62,1.9,.26),0xe23b55,{r:[.16,0,-.12],p:[.85,6,1.5]}),part(rod(1.05,1.05,1.5,16),k,{p:[0,9.3,0]}),part(rod(1.65,1.65,.2,18),k,{p:[0,9.2,0]}),part(rod(1.08,1.08,.34,16),0xe23b55,{p:[0,9.45,0]})];
 for(const d of[-1,1])a.push(part(ball(.19,8,6),k,{p:[d*.48,8.62,1.22]}),part(between([d*1.7,5.8,0],[d*4,7.4,.5],.13,.08,5),0x6b4a3a),part(between([d*3.4,7,.4],[d*3.5,7.9,.5],.07,.04,4),0x6b4a3a));for(let i=0;i<3;i++)a.push(part(ball(.17,7,5),k,{p:[0,6.4-i*.75,1.72+(i===1?.16:0)]}));for(let i=-2;i<3;i++)a.push(part(ball(.1,6,4),k,{p:[i*.24,7.66+i*i*.05,1.27]}));return M(a)};
const fir=()=>{const a=[part(rod(.55,.75,2.4,8),0x6b4a3a)];for(let i=0;i<4;i++){const r=5-i*1.08,y=1.9+i*3.2;a.push(part(cone(r,4.9-i*.3,13),0x2f8f7c,{p:[0,y,0],sh:.5}),part(cone(r*.72,3.5-i*.2,13),0xf2fbff,{p:[0,y+1.5,0],sh:.12}))}a.push(part(ball(.55,10,8),0xffe27a,{glow:.9,p:[0,16.2,0]}));return M(a)};
const floe=()=>{const g=new THREE.CylinderGeometry(3.2,2.9,.5,11,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.17*Math.sin(a*3+1)+.1*Math.sin(a*5);p.setX(i,p.getX(i)*k*1.25);p.setZ(i,p.getZ(i)*k*.8)}g.computeVertexNormals();return part(g,0xe9f8ff,{sh:.25,p:[0,.14,0]})};
const icicles=()=>{const a=[];for(let i=0;i<9;i++){const l=2.2+3.6*Math.abs(Math.sin(i*2.3+.4));a.push(part(new THREE.ConeGeometry(.42,l,7).rotateX(PI).translate(0,-l/2,0),0xd8f4ff,{glow:.12,p:[(i-4)*1.05,0,Math.sin(i*1.9)*.6]}))}a.push(part(ball(1,14,8),0xffffff,{s:[5.6,.7,1.3],sh:.1}));return M(a)};
const sunflower=()=>{const H=13.5,a=[part(between([0,0,0],[.7,H,0],.36,.24,8),0x4f9c3c),part(petal(4.6,2.8),0x62b548,{r:[1.1,1.3,0],p:[.25,5,0]}),part(petal(4.2,2.6),0x57a840,{r:[1.15,-1.5,0],p:[.35,7.4,0]})],c=[.7,H,.25];
 for(let k=0;k<2;k++)for(let i=0;i<14;i++)a.push(part(petal(2.6-k*.25,.95),k?0xffb81c:0xffd93b,{r:[.14,0,(i+k*.5)/14*6.283],p:[c[0]-Math.sin((i+k*.5)/14*6.283)*1.35,c[1]+Math.cos((i+k*.5)/14*6.283)*1.35,c[2]-k*.12],sh:.1}));
 a.push(part(ball(1.7,18,10),0x6b3d1c,{s:[1,1,.36],p:c}),part(ball(1.05,14,8),0x8f5a26,{s:[1,1,.36],p:[c[0],c[1],c[2]+.38]}));return M(a)};
const pinwheel=()=>{const H=9.5,a=[part(rod(.16,.2,H,7),0xfff1dc)];[0xff4f86,0xffc928,0x3fa7ff,0x4fd07a].forEach((c,i)=>{const r=i*PI/2;a.push(part(tri([[0,0,.25],[3.1,.15,.25],[2.1,2.1,.75],[0,0,.25],[2.1,2.1,.75],[.1,1.5,.35]]).rotateZ(r),c,{sh:.16,p:[0,H,0],mo:SPIN,at:H}))});a.push(part(ball(.36,10,8),0xfff6d8,{p:[0,H,.5]}));return M(a)};
const parasol=()=>{const H=10.5,a=[part(rod(.17,.19,H+1.2,8),0xfff1dc),part(ball(.34,10,8),0xffd23f,{p:[0,H+2.5,0]})],c=[0xff5f8f,0xfff6e6,0x35b8e8,0xfff6e6];for(let i=0;i<8;i++)a.push(part(new THREE.SphereGeometry(5.2,4,6,i/8*6.283,6.283/8,0,1.08).scale(1,.74,1).translate(0,-1.55,0),c[i%4],{sh:.2,p:[0,H,0]}));return M(a)};
export const TURTLE=()=>{const a=[part(new THREE.SphereGeometry(1,20,8,0,6.283,0,PI/2).scale(1,.17,.72),0x3f9a63,{p:[0,.1,0]}),part(new THREE.CylinderGeometry(1.06,1.02,.08,22).scale(1,1,.74),0xd9c47a,{p:[0,.1,0]}),part(ball(.2,14,10),0x86cf7a,{s:[1.25,.8,1],p:[1.24,.17,0]}),part(between([.9,.08,0],[1.25,.14,0],.13,.1,7),0x86cf7a)];
 for(let i=0;i<7;i++){const t=i?i/6*6.283:0,r=i?.55:0;a.push(part(new THREE.SphereGeometry(.24,7,4,0,6.283,0,PI/2).scale(1,.1,.78),0x7cc46a,{p:[Math.cos(t)*r,.105+.168*Math.sqrt(1-r*r),Math.sin(t)*r*.72],sh:.1}))}
 for(const[x,z,r]of[[.72,.72,.5],[.72,-.72,-.5],[-.72,.66,-.4],[-.72,-.66,.4]])a.push(part(ball(.3,10,6),0x86cf7a,{s:[.8,.16,1.25],r:[0,r,0],p:[x,.05,z]}));for(const d of[-1,1])a.push(part(ball(.045,7,5),0x10131f,{p:[1.36,.24,d*.12]}));return M(a)};
// ---------- surprises: one group of visitors for each place
const duck=()=>M([part(ball(1,16,11),0xffe25a,{s:[1.3,.8,.95],p:[0,.62,0]}),part(ball(.62,14,10),0xffe86f,{p:[.95,1.65,0]}),part(ball(.3,10,7),0xff9a2e,{s:[1.35,.45,1],p:[1.6,1.55,0]}),part(cone(.45,.9,8),0xffd23f,{r:[0,0,.9],p:[-1,.8,0]}),...[-1,1].map(d=>part(ball(.1,7,5),0x10131f,{p:[1.28,1.82,d*.42]})),...[-1,1].map(d=>part(ball(.6,10,7),0xffd23f,{s:[1.2,.65,.3],p:[-.1,.85,d*.86]}))]);
const balloon=()=>{const a=[];const c=[0xff5f6d,0xffc531,0xfff4e0];for(let i=0;i<12;i++)a.push(part(new THREE.SphereGeometry(4.3,3,14,i/12*6.283,6.283/12).scale(1,1.14,1),c[i%3],{p:[0,11,0],sh:.3}));a.push(part(box(2,1.7,2),0xa8693a),part(box(2.3,.35,2.3),0xc98a4a,{p:[0,.95,0]}));for(const x of[-1,1])for(const z of[-1,1])a.push(part(between([x,1,z],[x*1.7,7.2,z*1.7],.05,.05,4),0x5b3a2a));a.push(part(ball(.75,12,9),0x5fd23c,{p:[0,1.7,0]}),...[-1,1].map(d=>part(ball(.27,9,7),0xffffff,{p:[d*.36,2.35,.3]})),...[-1,1].map(d=>part(ball(.13,7,5),0x10131f,{p:[d*.38,2.38,.53]})));return M(a)};
const wishLantern=()=>M([part(lathe([[.75,0],[1.1,1.2],[1,2.2],[.55,2.7],[0,2.8]],14),0xffb04a,{glow:.95}),part(rod(.5,.5,.12,10),0xfff2b0,{glow:1.4})]);
const butterfly=()=>M([part(new THREE.CapsuleGeometry(.12,.8,3,7).rotateZ(PI/2),0x40305a),...[-1,1].flatMap(d=>[part(petal(1.5,1.3),0xff7ab8,{r:[d*PI/2,0,.35],mo:FLAP,sh:0}),part(petal(1.1,1),0xffc3e0,{r:[d*PI/2,0,-.5],mo:FLAP,sh:0,p:[-.25,0,0]})])]);
const jelly=()=>{const a=[part(new THREE.SphereGeometry(1.5,18,9,0,6.283,0,PI/2).scale(1,.9,1),0xff8cf0,{glow:.35,p:[0,3.4,0]}),part(ball(.55,10,8),0xfff0ff,{glow:1,p:[0,3.8,0]})];for(let i=0;i<7;i++){const t=i/7*6.283;a.push(part(between([Math.cos(t)*1,3.4,Math.sin(t)*1],[Math.cos(t)*.75,.2+.6*(i%3),Math.sin(t)*.75],.1,.03,4),0x8cf5ff,{glow:.5,mo:HANG,at:3.4}))}return M(a)};
const penguin=()=>{const g=floe();return M([g,part(ball(1,16,12),0x25304d,{s:[.95,1.3,.9],p:[0,1.6,0]}),part(ball(.8,14,10),0xffffff,{s:[.9,1.2,.8],p:[0,1.45,.3]}),part(ball(.66,14,10),0x25304d,{p:[0,3.05,0]}),part(cone(.16,.5,7),0xffa52e,{r:[PI/2,0,0],p:[0,3,.55]}),part(new THREE.TorusGeometry(.58,.17,7,16).rotateX(PI/2),0xe23b55,{p:[0,2.55,0]}),...[-1,1].flatMap(d=>[part(ball(.2,9,7),0xffffff,{p:[d*.26,3.25,.48]}),part(ball(.1,7,5),0x10131f,{p:[d*.26,3.25,.63]}),part(ball(.5,9,7),0x25304d,{s:[.3,1.2,.55],r:[0,0,d*.55],p:[d*1.05,1.8,0]}),part(ball(.34,8,5),0xffa52e,{s:[1,.3,1.3],p:[d*.42,.45,.5]})])])};
const ladybird=()=>M([part(ball(1,18,12),0x23202c,{s:[1.1,.6,.85]}),part(ball(.5,12,9),0x23202c,{p:[1.15,.05,0]}),...[-1,1].flatMap(d=>[part(new THREE.SphereGeometry(1.06,14,9,d>0?0:PI,PI,0,PI/2).scale(1.1,.85,.95),0xe8303f,{r:[d*.5,0,0],p:[-.05,.15,d*.14]}),part(ball(.2,8,6),0x23202c,{p:[.3,.86,d*.68]}),part(ball(.2,8,6),0x23202c,{p:[-.5,.8,d*.66]}),part(ball(.14,8,6),0xffffff,{p:[1.5,.25,d*.24]}),part(petal(1.9,1),0xdff3ff,{r:[d*PI/2,0,.5],mo:FLAP,sh:0,p:[-.2,.5,0]})])]);
const goldfish=()=>M([part(ball(.9,16,11),0xff8a2b,{s:[1.5,.85,.6]}),part(ball(.7,12,9),0xffe0b0,{s:[1.4,.5,.55],p:[.1,-.25,0]}),part(tri([[-1.1,0,0],[-2.5,1,.05],[-2.1,0,0],[-1.1,0,0],[-2.1,0,0],[-2.5,-1,.05]]),0xffb347,{sh:.1}),part(tri([[-.5,.6,0],[.5,.65,0],[-.5,1.4,0]]),0xffb347),...[-1,1].flatMap(d=>[part(ball(.2,9,7),0xffffff,{p:[.85,.18,d*.4]}),part(ball(.1,7,5),0x10131f,{p:[.95,.2,d*.55]})])]);
// where each visitor is. i: which one, t: seconds since it came, x0: where it came in. Returns [x,y,z,turn about y,turn about z,size]
const VIS=[
 {geo:duck,n:5,go:(i,t,x)=>[x+t*6-i*3.4-(i?1.4:0),Math.sin(t*3+i)*.12,-7.5-Math.sin(i*2)*.6,Math.sin(t*1.2+i)*.12,Math.sin(t*3+i)*.05,i?.72:1.5]},
 {geo:balloon,n:2,go:(i,t,x)=>[x+t*7+i*17,5+i*3.5+Math.sin(t*.8+i*2)*1.1,-25-i*13,t*.25+i,Math.sin(t*.9)*.04,1]},
 {geo:wishLantern,n:12,go:(i,t,x)=>[x+t*5.5+(i*7.3)%38-6,-3.5-(i%4)*2.5+t*(1.9+(i%3)*.5),-10-(i*5.1)%19,i,Math.sin(t*1.5+i)*.1,.85+(i%3)*.25]},
 {geo:butterfly,n:13,go:(i,t,x)=>[x+t*8.5+Math.sin(t*.9+i*2)*4+(i%5)*2.4,9+Math.sin(t*1.3+i*1.7)*4.2+(i%3)*1.5,-5.5-(i%6)*1.4,Math.sin(t*.7+i)*.5,Math.sin(t*2+i)*.25,1+(i%3)*.22]},
 {geo:jelly,n:6,go:(i,t,x)=>{const u=Math.sin(t*2.2+i*1.3);return[x+t*5.5+i*5.6-8,2.5+(i%3)*3.4+t*.35+u*.8,-9-(i%4)*3.6,i,u*.08,(1+(i%3)*.28)*(1+u*.06)]}},
 {geo:penguin,n:3,go:(i,t,x)=>[x+t*6.5+i*6.5,Math.sin(t*1.7+i*2)*.1,-7-i*2.2,Math.sin(t*1.1+i*2)*.5,Math.sin(t*1.7+i)*.06,1.15+i*.12]},
 {geo:ladybird,n:4,go:(i,t,x)=>[x+t*9+i*5+Math.sin(t+i*2)*2,6.5+i*2.1+Math.sin(t*1.8+i*1.4)*2,-6-i*1.8,-.25+Math.sin(t+i)*.3,Math.sin(t*1.8+i)*.2,1.25]},
 {geo:goldfish,n:6,go:(i,t,x)=>{const c=(t*.62+i*.37)%1,k=Math.floor(t*.62+i*.37);return[x+t*6+(i*6.1+k*3.7)%34-6+c*5,-1.6+Math.sin(c*PI)*6.5*(c<1?1:0),-6.5-(i%3)*2.6,0,Math.cos(c*PI)*1.05,1.15]}},
];
// ---------- material: painted corners, a little shine, and the motions above
export function pieceMat(lite){const o={vertexColors:true,side:2},m=lite?new THREE.MeshLambertMaterial(o):new THREE.MeshStandardMaterial({...o,roughness:.62});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU);s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 {float q=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;
 if(uv.x>5.5){transformed.y+=abs(position.z)*sin(uT*13.+q*9.)*.85;}
 else if(uv.x>3.5){float l=max(0.,uv.y-position.y);transformed.x+=sin(uT*1.15+q)*.045*l+sin(uT*2.9+q*3.+l)*.02*l;transformed.z+=cos(uT*.9+q)*.03*l;}
 else if(uv.x>2.5){float a=uT*2.1+q;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));transformed.xy=r*(position.xy-vec2(0.,uv.y))+vec2(0.,uv.y);}}
 #endif`);
  /* painted brighter than white = it shines by itself */
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','{float g=max(vColor.r,max(vColor.g,vColor.b));totalEmissiveRadiance+=vColor.rgb*(.1+.9*smoothstep(1.02,1.5,g));}')};
 m.customProgramCacheKey=()=>'piece';return m}
// [zones, shape, how many, spread, placing]
export const PIECES=()=>{const L=(z0,z1,o={})=>(i,x)=>({x,y:0,z:rnd(z0,z1),s:rnd(.85,1.2),ry:rnd(-.4,.4),...(typeof o==='function'?o(i):o)});return[
 [[0],paperBoat(0xff6f91),3,95,L(-19,-9,{float:1})],[[0],paperBoat(0x54b8ff),3,120,L(-27,-12,{float:1})],
 [[1],potTulips(),5,80,L(-22,-13,()=>({y:-.5,s:rnd(.8,1.25)}))],[[1],fence(),8,128,(i,x)=>({x,y:-.6,z:-37-(i%2)*1.5,s:1.12,ry:rnd(-.05,.05)})],
 [[2],lantern(0xff8a3c),8,90,L(-17,-7,()=>({y:rnd(15.5,21),s:rnd(.75,1.25)}))],[[2],lantern(0xff5f86),6,84,L(-24,-9,()=>({y:rnd(16,22),s:rnd(.8,1.3)}))],[[2],birdhouse(),4,88,L(-22,-14,{y:-.6})],
 [[3],cherry(),7,110,L(-30,-15,()=>({y:-.6,ry:rnd(0,6),s:rnd(.85,1.3)}))],[[3],bridge(),2,92,L(-21,-16,{s:1.05,ry:.12})],
 [[4],crystals(),12,104,L(-28,-10,()=>({y:-.6,ry:rnd(0,6),s:rnd(.7,1.6)}))],[[4],stalactites(),9,104,L(-26,-9,()=>({y:rnd(21.5,25),s:rnd(.9,1.35)}))],
 [[5],snowman(),3,92,L(-19,-13,()=>({y:-.5,s:rnd(.9,1.15),ry:rnd(-.5,.3)}))],[[5],fir(),13,120,L(-38,-17,()=>({y:-.6,ry:rnd(0,6),s:rnd(.8,1.5)}))],[[5],floe(),10,90,L(-21,-5,()=>({ry:rnd(0,6),s:rnd(.6,1.3),float:.5}))],[[5],icicles(),7,90,L(-20,-7,()=>({y:rnd(21,23.5),s:rnd(.9,1.3)}))],
 [[6],sunflower(),14,110,L(-32,-12,()=>({y:-.7,ry:rnd(-.55,.35),s:rnd(.75,1.3)}))],[[6],pinwheel(),5,84,L(-17,-10,()=>({y:-.5,ry:rnd(-.35,.35),s:rnd(.75,1.15)}))],
 [[7],parasol(),6,92,L(-24,-12,()=>({y:-.5,rz:rnd(-.13,.13),ry:rnd(0,6),s:rnd(.8,1.2)}))],
]};
// ---------- the visitors
export class Visitors{
 constructor(sc,mat){this.sc=sc;this.mat=mat;this.m=[];this.i=-1;this.t=0;this.o=new THREE.Object3D()}
 mesh(i){return this.m[i]??=(()=>{const v=VIS[i],m=new THREE.InstancedMesh(v.geo(),this.mat,v.n);m.frustumCulled=false;m.visible=false;m.setColorAt(0,col.set(0xffffff));for(let k=1;k<v.n;k++)m.setColorAt(k,col);this.sc.add(m);return m})()}
 come(i,x){this.stop();this.i=i%VIS.length;this.t=0;this.x=x+34;this.mesh(this.i).visible=true}
 stop(){if(this.i>=0)this.mesh(this.i).visible=false;this.i=-1}
 update(dt,cx){if(this.i<0)return;const v=VIS[this.i],m=this.mesh(this.i),o=this.o;this.t+=dt;let far=-1e9;for(let k=0;k<v.n;k++){const[x,y,z,ry,rz,s]=v.go(k,this.t,this.x);far=Math.max(far,x);o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(k,o.matrix)}m.instanceMatrix.needsUpdate=true;if(far<cx-48)this.stop()}
}
