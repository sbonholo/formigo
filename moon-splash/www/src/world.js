// The five places: sky, sea, sea bed, weather and the Moon that waits at the end.
import {T,U,F,P,merge,blob,glow,rng,lam} from './kit.js';
const WAVE='uniform float sA,sK,sW,rt;float wv(float x,float z,float t){return sin(x*.11+t*1.2)*.6+sin(x*.26-t*1.7+z*.12)*.35+sin(z*.17+t*.9+x*.05)*.4+sA*sin(sK*x-sW*rt+z*.006)*exp(-abs(z)*.004);}';
const L=560;
// bed: sand low/high, rock, rock top, coral colours, weed colours, density
export const THEMES={
 reef:{sky:['#ffcc80','#ff8f80','#db619e','#7345b3','#2b2b85','#0f1245'],w:['#1fbdcc','#0f5ca8'],sea:['#056b99','#ff9e8c','#ffa880'],fog:['#ffa184','#f07f92','#a861b0','#5b45ab','#28246f','#0d0c34'],hemi:['#ffe3ee','#6b78d8',2.1],sun:['#ffe0b0',2.5],sunP:[95,34,24],sunC:[1,.96,.8],sunG:[1,.75,.4],star:[150,420],aur:1,aurH:330,neb:1,haze:.0042,caus:.75,ray:1,
  bed:{s:['#d9b48a','#6d7fb0'],r:['#5d5a92','#9a94c9'],co:['#ff5f7e','#ff8a4c','#ffd05a','#c46bff','#ff77c8','#4fe0c0'],weed:['#0f8a6c','#a6e84f'],arch:['#48458a','#a08fd0'],wall:['#5b4a7a','#c79a7c'],ship:1},isl:'palms',cloud:['#e58fb5','#fff6ef','#6a3a6a'],wx:null},
 caves:{sky:['#123a63','#16305c','#1a2a58','#1a2250','#141a40','#0c1030'],w:['#1b6f96','#10204f'],sea:['#0b3a5c','#2b6f96','#1b4f80'],fog:['#1b3a66','#1b3a66','#1b3a66','#1b3a66','#1b3a66','#1b3a66'],hemi:['#9fd4ff','#5a3aa8',1.75],sun:['#bfe6ff',1.35],sunP:[0,-900,1],sunC:[0,0,0],sunG:[0,0,0],star:[9e3,9e4],aur:0,neb:0,haze:.0042,caus:.35,ray:.35,wx:'spore'},
 frost:{sky:['#fff3f6','#ffd9e8','#c9d4ff','#8fb2f2','#4a6fc4','#1c2c72'],w:['#4fc7dc','#1f5fa6'],sea:['#1f7fa8','#e9dcf2','#f3e4f0'],fog:['#f3dfee','#dccdf0','#b3bdf0','#86a0e2','#44609f','#141c50'],hemi:['#ffffff','#9fb4ee',2.3],sun:['#fff0dc',2.1],sunP:[-60,26,15],sunC:[1,1,.94],sunG:[1,.85,.7],star:[170,430],aur:.7,aurH:330,neb:.6,haze:.0052,caus:.55,ray:.8,
  bed:{s:['#9fb0d0','#5f79b4'],r:['#5b74b0','#b9cdf0'],co:['#8fd0ff','#b9a5ff','#ffffff','#7fe3e0','#ff9ec4'],weed:['#1c6f86','#7fe0c8'],arch:['#4f6cb0','#bfd6ff'],wall:['#4a5f98','#b4c4e6']},isl:'bergs',cloud:['#c3c9ee','#ffffff','#5a5a8a'],wx:'snow'},
 night:{sky:['#3a5aa8','#2b418f','#232f78','#1b2464','#121a50','#0a0f38'],w:['#2b8fb4','#123a7a'],sea:['#0c3a6c','#5a74c4','#3f5aa8'],fog:['#34509c','#2b3f88','#222f74','#1a2460','#12184a','#0a0e34'],hemi:['#c9dcff','#5a5ac0',1.9],sun:['#cfe0ff',1.5],sunP:[0,-900,1],sunC:[0,0,0],sunG:[0,0,0],star:[-60,60],aur:1.5,aurH:75,neb:.3,haze:.0045,caus:.4,ray:.5,
  bed:{s:['#6f84b8','#3f5796'],r:['#43599a','#8fa8dc'],co:['#8fd0ff','#b9a5ff','#ffffff','#7fe3e0'],weed:['#1c6f86','#7fe0c8'],arch:['#3c5596','#9fb8ea'],wall:['#3a4c86','#90a4d4']},isl:'bergs',cloud:['#5a68b4','#a9b8ec','#20285a'],wx:'snow'},
 storm:{sky:['#ffc36b','#8fa0a8','#5d6f92','#454f80','#323868','#20244c'],w:['#2f9a9c','#0f4668'],sea:['#0b4a63','#8fb0a8','#a8a890'],fog:['#8d9aa4','#66769a','#4d5a88','#3d4678','#2b3060','#1a1e44'],hemi:['#dfeaf6','#44568e',1.9],sun:['#ffdca0',1.7],sunP:[120,10,14],sunC:[1,.86,.55],sunG:[1,.7,.3],star:[300,900],aur:0,neb:.4,haze:.0062,caus:.5,ray:.55,
  bed:{s:['#a89a80','#4d6a88'],r:['#454f74','#8492b4'],co:['#ff7a5c','#ffc04a','#4fc9b0','#9a7cf0'],weed:['#17705e','#86c860'],arch:['#3c4a72','#8a9cc0'],wall:['#40486c','#9c9484'],ship:3},isl:'rocks',cloud:['#4a5076','#9aa6c8','#1c2038'],wx:'rain'},
 moon:{sky:['#5a3fb0','#4a2f9c','#3a2488','#2a1b70','#1b1356','#0e0a38'],w:['#4fd0e0','#3a5ad0'],sea:['#3a2a90','#8f6ae0','#5a3fb0'],fog:['#4a35a0','#40308f','#33277c','#281e68','#1a1450','#0e0a36'],hemi:['#f0e4ff','#6a50d8',2.1],sun:['#fff0d0',2.2],sunP:[0,-900,1],sunC:[0,0,0],sunG:[0,0,0],star:[-400,-100],aur:.35,aurH:60,neb:1.6,haze:.0036,caus:.5,ray:0,cloud:['#6a4fc8','#d0b0ff','#3a2080'],wx:'dust'}};
const lin=h=>{const c=new T.Color(h);c.convertLinearToSRGB();return new T.Vector3(c.r,c.g,c.b)};
function chunked(root,mesh,len=L){const m=[mesh,mesh.clone(),mesh.clone()];m.forEach(o=>root.add(o));return cx=>{const b=Math.round(cx/len);m.forEach((o,i)=>o.position.x=(b+i-1)*len)}}
const ground=(x,z)=>-80+Math.sin(x/L*Math.PI*4+z*.05)*3+Math.sin(x/L*Math.PI*10+z*.02)*1.6+Math.max(0,-z-30)*.10+Math.max(0,-z-90)*(.12+.12*Math.sin(x/L*Math.PI*6));

export function buildWorld(scene){
  scene.fog=new T.Fog('#ff9d86',0,1);
  const hemi=new T.HemisphereLight('#fff','#888',2),sun=new T.DirectionalLight('#fff',2);sun.position.set(.5,.9,.8);scene.add(hemi,sun);
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`varying vec2 n;uniform float t,cx,cy,cz,sea,dpk,star0,star1,aur,aurH,neb,ray,dark,flash;uniform vec3 right,up,fwd,w1,w2,sunP,sunC,sunG,pp;uniform vec3 sk[6];uniform vec2 tn;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
vec3 rp(float k){vec3 c=mix(sk[0],sk[1],smoothstep(-8.,38.,k));c=mix(c,sk[2],smoothstep(30.,95.,k));c=mix(c,sk[3],smoothstep(80.,190.,k));c=mix(c,sk[4],smoothstep(170.,330.,k));return mix(c,sk[5],smoothstep(320.,620.,k));}
void main(){vec3 d=normalize(fwd+right*n.x*tn.x+up*n.y*tn.y);float q=min((cz+256.)/max(.05,-d.z),900.);float wy=cy+d.y*q,wx=cx+d.x*q-cx;vec3 c;
 if(wy<sea){float dp=dpk<0.?clamp((sea-wy)/190.,0.,1.):clamp(.45+d.y*-.5,0.,1.);c=mix(w1*1.05,w2*.92,pow(dp,.8));
  float a=wx+wy*.45+cx*.25;float s=pow(ns(vec2(a*.045,t*.18)),2.)*.8+pow(ns(vec2(a*.13+9.,t*.3)),3.)*.5;c+=vec3(.55,.8,.65)*s*(dpk<0.?exp((wy-sea)*.012):.35)*.55*ray;}
 else{float k=cy*.92+d.y*130.;c=rp(k);
  float st=smoothstep(star0,star1,k);if(st>0.){vec2 g=vec2(wx+cx*.06,wy-cy*.94)*.10;vec2 id=floor(g);float r=h2(id);vec2 f=fract(g)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.6;float tw=.6+.4*sin(t*2.5+r*60.);c+=vec3(1.,.95,.9)*smoothstep(.13*r+.02,0.,length(f))*step(.62,r)*st*tw;
   vec2 gg=vec2(wx+cx*.03,wy-cy*.97)*.012;float nb=ns(gg*1.3+ns(gg*3.)*1.2);c+=mix(vec3(.75,.2,.6),vec3(.15,.5,.95),ns(gg*.9+4.))*pow(nb,2.6)*.62*neb*smoothstep(star0+100.,star1+400.,k+500.*step(star1,0.));}
  float au=aur*smoothstep(aurH-60.,aurH+40.,k)*smoothstep(aurH+290.,aurH+150.,k);if(au>0.){float x=(wx+cx*.12)*.012;float b=0.;for(int i=0;i<3;i++){float fi=float(i);float y=(k-aurH-fi*48.)/64.-sin(x*(1.3+fi*.5)+t*.25+fi)*.6;b+=exp(-abs(y)*(y>0.?1.8:9.))*(.5+.5*ns(vec2(x*9.+fi*7.,t*.5)));}c+=mix(vec3(.15,1.,.65),vec3(.75,.3,1.),clamp((k-aurH-10.)/170.,0.,1.))*b*au*.62;}
  vec2 sp=vec2(wx-sunP.x,wy-sunP.y+cy*.12);float r=length(sp);float vis=smoothstep(330.,60.,cy);c+=sunG*exp(-r*.012)*.42*vis;c=mix(c,sunC,smoothstep(sunP.z+1.,sunP.z-.5,r)*vis);c+=vec3(.75,.8,1.)*flash*.55*(.5+ns(vec2(wx,wy)*.02+t));}
 c*=mix(1.,.10,dark);gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const su={...U,s1:{value:new T.Vector3()},s2:{value:new T.Vector3()},s3:{value:new T.Vector3()}};
  const wm=new T.ShaderMaterial({uniforms:su,side:T.DoubleSide,transparent:true,vertexShader:WAVE+`uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y=wv(p.x,p.z,t);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 w;uniform float t,cx,cy,cz,flash,sA,sK,sW,rt;uniform vec3 s1,s2,s3,w1;void main(){vec3 v=normalize(vec3(cx,cy,cz)-w);
 float sl=sA*sK*cos(sK*w.x-sW*rt);
 vec3 N=normalize(vec3(-sl+cos(w.x*.35+t*1.4+sin(w.z*.3))*.16+cos(w.x*.9-t*2.+w.z*.5)*.10,1.,cos(w.z*.5+t*1.1+w.x*.2)*.16+sin(w.z*1.3-t*1.6+w.x*.6)*.10));vec3 c;float a;
 if(gl_FrontFacing){float f=pow(1.-max(0.,dot(N,v)),2.2);c=mix(s1,s2,clamp(f*1.05,0.,1.));
  vec3 r=reflect(-v,N);float s=pow(max(0.,dot(r,normalize(vec3(.34,.13,-1.)))),90.);c+=vec3(1.,.85,.55)*s*1.4;
  float fo=smoothstep(.72,.95,sin(w.x*.55+sin(w.z*.7+t*.6)*1.4+t*.5)*sin(w.z*.6-t*.4+sin(w.x*.3)));fo+=smoothstep(.55,1.,sin(sK*w.x-sW*rt))*step(1.,sA)*smoothstep(.1,.9,sin(w.x*.9+sin(w.z*.5)*2.)*.5+.5)*.9;c=mix(c,vec3(1.,.96,.95),min(1.,fo)*.45*smoothstep(-120.,0.,w.z));
  c=mix(c,s3,smoothstep(-110.,-256.,w.z)*.85);c+=flash*.25;a=.95;}
 else{float s=pow(clamp(1.-abs(sin(w.x*.2+t+sin(w.z*.25+t*.7)*1.5)+sin(w.z*.24-t*.8+w.x*.07)),0.,1.),2.);c=mix(w1*1.12,vec3(.92,1.,.93),s*.75);c=mix(c,w1*1.05,smoothstep(-30.,-240.,w.z));a=.9;}
 gl_FragColor=vec4(c,a);}`});
  const sg=new T.PlaneGeometry(1400,270,220,40);sg.rotateX(-Math.PI/2);sg.translate(0,0,-121);const sea=new T.Mesh(sg,wm);sea.frustumCulled=false;sea.renderOrder=2;scene.add(sea);
  const fg=new T.PlaneGeometry(1400,170,300,1);fg.translate(0,-85,14);
  const front=new T.Mesh(fg,new T.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,vertexShader:WAVE+`uniform float t;varying vec2 w;varying float top;void main(){vec4 p=modelMatrix*vec4(position,1.);top=wv(p.x,p.z,t);if(position.y>-1.)p.y=top;w=p.xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec2 w;varying float top;uniform vec3 w2;void main(){float d=top-w.y;float l=smoothstep(.75,.45,d);float a=mix(.10+.12*smoothstep(0.,80.,d),.95,l);gl_FragColor=vec4(mix(w2*1.05,vec3(1.,1.,.98),l),a);}`}));front.frustumCulled=false;front.renderOrder=6;scene.add(front);
  // weather: points that wrap around the camera
  const WN=420,wg=new T.BufferGeometry(),wp=new Float32Array(WN*3);for(let i=0;i<wp.length;i++)wp[i]=Math.random();wg.setAttribute('position',new T.BufferAttribute(wp,3));
  const wu={t:U.t,cam:{value:new T.Vector3()},vel:{value:new T.Vector3()},col:{value:new T.Vector3()},sz:{value:1},str:{value:0},px:{value:800},sea:U.sea,hi:{value:0},al:{value:1}};
  const wx=new T.Points(wg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:wu,vertexShader:`uniform float t,sz,px,sea,hi,str;uniform vec3 cam,vel;varying float al;void main(){vec3 b=vec3(190.,130.,90.);vec3 q=fract(position+(vel*t*(.7+position.x*.6)-cam*vec3(1.,1.,0.))/b);vec3 p=(q-.5)*b+vec3(cam.x,cam.y,-14.);p.x+=sin(t*1.3+position.y*40.)*2.*(1.-str);al=smoothstep(0.,.12,q.x)*smoothstep(1.,.88,q.x)*smoothstep(0.,.1,q.y)*smoothstep(1.,.9,q.y);if(hi>.5&&p.y<1.)al=0.;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=clamp(sz*(.5+position.z)*px/-m.z,1.,60.);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform vec3 col;uniform float str,al;varying float al2;`.replace('varying float al2;','')+`varying float vA;void main(){}`}));
  wx.material.vertexShader=wx.material.vertexShader.replace('varying float al;','varying float vA;').replace('al=smoothstep','vA=smoothstep').replace('al=0.;','vA=0.;');
  wx.material.fragmentShader=`uniform vec3 col;uniform float str,al;varying float vA;void main(){vec2 p=gl_PointCoord-.5;float d;if(str>.5){vec2 a=normalize(vec2(.42,-1.));vec2 u=vec2(p.x,-p.y);float l=dot(u,a),s=abs(dot(u,vec2(-a.y,a.x)));d=smoothstep(.03,.0,s)*smoothstep(.5,.2,abs(l));}else d=smoothstep(.5,.15,length(p));gl_FragColor=vec4(col,d*vA*al);}`;
  wx.frustumCulled=false;wx.renderOrder=7;scene.add(wx);
  // the Moon and its friends
  const bodies=moons(scene);
  let env=null,cur='',upd=[],TH=null,fc=[],flashT=3;const cache={};
  const H=[0,60,130,240,420,700];
  function setTheme(id){if(cur===id)return;cur=id;TH=THEMES[id];
    TH.sky.forEach((c,i)=>U.sk.value[i].copy(lin(c)));U.w1.value.copy(lin(TH.w[0]));U.w2.value.copy(lin(TH.w[1]));const a=['s1','s2','s3'];a.forEach((k,i)=>su[k].value.copy(lin(TH.sea[i])));
    hemi.color.set(TH.hemi[0]);hemi.groundColor.set(TH.hemi[1]);hemi.intensity=TH.hemi[2];sun.color.set(TH.sun[0]);sun.intensity=TH.sun[1];U.sunP.value.set(...TH.sunP);U.sunC.value.set(...TH.sunC);U.sunG.value.set(...TH.sunG);
    U.star0.value=TH.star[0];U.star1.value=TH.star[1];U.aur.value=TH.aur;U.aurH.value=TH.aurH||330;U.neb.value=TH.neb;U.hazeD.value=TH.haze;U.caus.value=TH.caus;U.ray.value=TH.ray;fc=TH.fog.map((c,i)=>[H[i],new T.Color(c)]);
    if(env)env.visible=false;let e=cache[id];if(!e){const g=new T.Group();scene.add(g);e=cache[id]={g,upd:buildEnv(g,id,TH)};const ks=Object.keys(cache);if(ks.length>2){const k=ks.find(k=>k!==id&&cache[k].g!==env);if(k){cache[k].g.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});scene.remove(cache[k].g);delete cache[k]}}}env=e.g;upd=e.upd;env.visible=true;
    const w=TH.wx;wx.visible=!!w;wu.str.value=w==='rain'?1:0;wu.hi.value=w==='rain'||w==='snow'?1:0;if(w==='snow'){wu.vel.value.set(-14,-13,0);wu.col.value.set(1,1,1);wu.sz.value=1.5;wu.al.value=.9}if(w==='rain'){wu.vel.value.set(-52,-118,0);wu.col.value.set(.82,.9,1);wu.sz.value=9;wu.al.value=.5}if(w==='spore'){wu.vel.value.set(-2,3,0);wu.col.value.set(.45,1,.9);wu.sz.value=.95;wu.al.value=.75}if(w==='dust'){wu.vel.value.set(-9,1,0);wu.col.value.set(1,.92,.8);wu.sz.value=.7;wu.al.value=.8}}
  return {bodies,U,setTheme,get theme(){return cur},strike(){U.flash.value=1},
   update(t,dt,cam,o){ // o: {S, r, moon:0..1 how near the Moon is, px}
    U.t.value=t;const c=cam.position;U.cx.value=c.x;U.cy.value=c.y;U.cz.value=c.z;scene.fog.near=t;cam.matrixWorld.extractBasis(U.right.value,U.up.value,U.fwd.value);U.fwd.value.negate();const k=Math.tan(cam.fov*Math.PI/360);U.tn.value.set(k*cam.aspect,k);
    wu.cam.value.copy(c).addScaledVector(U.fwd.value,70);wu.px.value=o.px;
    let i=0;while(i<fc.length-2&&fc[i+1][0]<c.y)i++;const q=Math.min(1,Math.max(0,(c.y-fc[i][0])/(fc[i+1][0]-fc[i][0])));scene.fog.color.copy(fc[i][1]).lerp(fc[i+1][1],q);
    const S=o.S,hasSea=S.sea;U.sea.value=S.cave?1e6:hasSea?0:-1e6;U.dpk.value=S.cave?.5:-1;sea.visible=front.visible=hasSea;if(S.swell){U.sA.value=S.swell.A(o.x);U.sK.value=S.swell.k;U.sW.value=S.swell.w;U.rt.value=o.rt}else U.sA.value=0;
    U.flash.value=Math.max(0,U.flash.value-dt*2.6);if(cur==='storm'){flashT-=dt;if(flashT<0){flashT=4+Math.random()*7;U.flash.value=.55}}
    sea.position.x=front.position.x=Math.round(c.x/14)*14;if(env)env.userData.sea&&(env.userData.sea.visible=hasSea);upd.forEach(f=>f(c.x,c.y));
    const m=bodies.moon,show=!S.cave&&o.moon>=0&&(!hasSea||c.y>-26);m.visible=show;if(show){const por=cam.aspect<1,f=o.moon,D=235-f*70,sc=.30+f*.62;m.position.copy(c).addScaledVector(U.fwd.value,D).addScaledVector(U.right.value,(por?.30:.42)*D*k*cam.aspect*(1-f*.45)).addScaledVector(U.up.value,(por?.50:.44)*D*k*(1-f*.2));m.position.y-=Math.max(-30,Math.min(40,c.y*.10));m.scale.setScalar(sc);m.rotation.set(0,cam.rotation.y+Math.sin(t*.2)*.1,Math.sin(t*.5)*.04)}}}
}
function moons(scene){const bodies={};
  {const R=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647})(4242),rr=(a,b)=>a+R()*(b-a),col=new T.Color();const g=new T.SphereGeometry(55,72,48),p=g.attributes.position,c=new Float32Array(p.count*3),v=new T.Vector3(),cr=[];for(let i=0;i<46;i++){const q=new T.Vector3(rr(-1,1),rr(-1,1),rr(-.2,1)).normalize();cr.push([q,rr(.05,.24)])}
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let h=0,k=0;for(const[q,s]of cr){const d=v.distanceTo(q)/s;if(d<1.25){if(d<1){h-=(1-d*d)*s*7;k=Math.max(k,.55*(1-d*d*.6))}else{h+=(1.25-d)*s*9}}}p.setXYZ(i,v.x*(55+h),v.y*(55+h),v.z*(55+h));col.set('#fff3cf').lerp(new T.Color('#b9a5c9'),k);c.set([col.r,col.g,col.b],i*3)}
   g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,emissive:'#c9a98a',emissiveIntensity:.62,fog:false}));
   const h=glow('#ffe9b8',230,.55);h.renderOrder=-5;m.add(h);bodies.moon=m;
   const face=new T.Group(),bk=new T.MeshBasicMaterial({color:'#4b3a66',fog:false});for(const s of[-1,1]){const e=new T.Mesh(new T.TorusGeometry(5,1.3,6,20,Math.PI),bk);e.position.set(s*17,-14,54);face.add(e)}const mo=new T.Mesh(new T.TorusGeometry(8,1.4,6,24,Math.PI),bk);mo.rotation.z=Math.PI;mo.position.set(0,-24,52);face.add(mo);m.add(face);m.renderOrder=-4;scene.add(m)}
  return bodies}
function buildEnv(root,id,TH){const rnd=rng(4242),R=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0],upd=[];
  if(TH.bed){const B=TH.bed,mat=lam();mat.onBeforeCompile=(o=>s=>{o(s);s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat sw=max(0.,transformed.y+76.);if(transformed.y<0.)transformed.x+=sin(uT*1.1+transformed.y*.12+transformed.z*.3)*min(sw*sw*.0022,1.6);')})(mat.onBeforeCompile);mat.customProgramCacheKey=()=>'bed';
    const f=new T.PlaneGeometry(L,190,80,30);f.rotateX(-Math.PI/2);f.translate(0,0,-81);{const p=f.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)));f.computeVertexNormals()}
    const parts=[P(f,B.s[0],[0,0,0],1,[0,0,0],B.s[1])];
    const wall=new T.PlaneGeometry(L,60,80,1);{const p=wall.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,ground(p.getX(i),14)+110);wall.computeVertexNormals()}parts.push(P(wall,B.wall[0],[0,-110,14],1,[0,0,0],B.wall[1]));
    for(let i=0;i<130;i++){const x=R(-L/2+8,L/2-8),z=i<56?R(-26,8):R(-95,-20),y=ground(x,z),k=rnd(),s=R(.8,1.8)*(z<-25?1.6:1),c=pick(B.co),c2=pick(B.co);
      if(k<.25)for(let j=0;j<6;j++){const a=R(-.6,.6),b=R(-.5,.5),h=R(3,7)*s;parts.push(P(new T.CapsuleGeometry(.42*s,h,2,6),c,[x-Math.sin(a)*h*.5,y+h*.42,z+Math.sin(b)*h*.5],1,[b,0,a],c2))}
      else if(k<.45)parts.push(P(blob(2.2*s,2,.16,i),c,[x,y+.8*s,z],[1.2,.9,1.2],[0,0,0],c2));
      else if(k<.62)for(let j=0;j<4;j++){const h=R(8,18)*s;parts.push(P(new T.ConeGeometry(.75*s,h,5,6),B.weed[0],[x+R(-2.5,2.5),y+h/2-.4,z+R(-2,2)],[1,1,.35],[0,R(0,3),R(-.08,.08)],B.weed[1]))}
      else if(k<.8)for(let j=0;j<3;j++)parts.push(P(new T.CylinderGeometry(2.6*s,.5*s,.7*s,10),c,[x+R(-1,1),y+(1.2+j*1.7)*s,z],1,[R(-.15,.15),0,R(-.2,.2)],c2));
      else parts.push(P(blob(R(2,5)*s,1,.2,i),B.r[0],[x,y,z],[1.3,R(.6,1.2),1],[0,R(0,3),0],B.r[1]))}
    for(let i=0;i<7;i++){const x=-L/2+40+i*80+R(-15,15),z=R(-75,-48),y=ground(x,z),r=R(12,22);parts.push(P(new T.TorusGeometry(r,r*.27,8,18,Math.PI),B.arch[0],[x,y-3,z],[1,1.25,1.3],[0,R(-.5,.5),0],B.arch[1]));parts.push(P(blob(4,2,.2,i),pick(B.co),[x,y+r*1.5,z+2],[1.5,.8,1]))}
    for(let i=0;i<(B.ship||0);i++){const x=120-i*190,z=-40;parts.push(P(new T.CylinderGeometry(7,3,34,10,1),'#5a3b46',[x,ground(x,z)+5,z],[1,1,.8],[0,.4+i,1.42],'#8a5a4e'),P(new T.CylinderGeometry(.7,.9,30,6),'#8a5a4e',[x-4,ground(x,z)+19,z],1,[0,0,-.35]))}
    upd.push(chunked(root,new T.Mesh(merge(parts),mat)))}
  const flat=lam({flatShading:true}),far=[];
  if(TH.isl==='palms'){for(let i=0;i<5;i++){const x=-L/2+50+i*112+R(-20,20),z=R(-215,-70),s=R(.8,1.5)*(z<-150?1.6:1);
    far.push(P(blob(16*s,2,.12,i),'#ffd79a',[x,-3*s,z],[1.7,.42,1.1]),P(blob(11*s,2,.2,i+5),'#2f8f6b',[x+3*s,2*s,z],[1.4,.8,1],[0,0,0],'#a5d957'));
    if(i%2)far.push(P(blob(9*s,1,.25,i+9),'#7a5b86',[x-5*s,6*s,z-2],[1,1.7,1],[0,0,0],'#d99a8f'));
    for(let j=0;j<4;j++){const px=x+R(-17,17)*s,l=R(-.25,.25),h=R(11,16)*s;far.push(P(new T.CylinderGeometry(.4*s,.75*s,h,6),'#8a5a44',[px-Math.sin(l)*h/2,h/2+1,z+8*s],1,[0,0,l],'#c98d5e'));
      for(let k=0;k<7;k++){const a=k/7*6.28;far.push(P(new T.ConeGeometry(1.1*s,7.5*s,4),'#1f9a63',[px-Math.sin(l)*h+Math.cos(a)*3*s,h+1-.6*s,z+8*s+Math.sin(a)*3*s],[1,1,.3],[Math.sin(a)*1.9,0,-Math.cos(a)*1.9],'#8fe05a'))}}}
    lighthouse(far,-205,-46,'#ff5f5a')}
  if(TH.isl==='bergs')for(let i=0;i<15;i++){const x=-L/2+20+i*37+R(-12,12),z=R(-225,-60),s=R(.7,1.4)*(z<-150?1.8:1),a='#6f9fe0',b='#ffffff';far.push(P(blob(13*s,1,.3,i),a,[x,-2,z],[1.6,.5,1],[0,R(0,3),0],'#cfe6ff'));for(let j=0;j<3;j++)far.push(P(new T.ConeGeometry(R(6,11)*s,R(14,34)*s,5),a,[x+R(-9,9)*s,5*s,z+R(-5,3)*s],1,[R(-.12,.12),R(0,3),R(-.15,.15)],b))}
  if(TH.isl==='rocks'){for(let i=0;i<9;i++){const x=-L/2+30+i*62+R(-18,18),z=R(-215,-70),s=R(.7,1.3)*(z<-150?1.8:1);for(let j=0;j<4;j++)far.push(P(blob(R(5,10)*s,1,.3,i*4+j),'#2b3456',[x+R(-10,10)*s,R(0,7)*s,z+R(-4,4)],[1,R(1.2,2.6),1],[0,R(0,3),R(-.2,.2)],'#7c8ab4'))}lighthouse(far,-120,-60,'#ffb02e');lighthouse(far,170,-95,'#ff5f5a')}
  if(far.length){const o=new T.Mesh(merge(far),flat);upd.push(chunked(root,o))}
  if(TH.cloud){const [a,b,e]=TH.cloud,cl=[],puff=(x,y,z,s)=>{const n=5+(rnd()*4|0);for(let j=0;j<n;j++){const u=j/(n-1)-.5;cl.push(P(blob(R(6,9)*s*(1.15-Math.abs(u)),2,.07,j+x),a,[x+u*34*s,y+R(-1,3)*s,z+R(-5,5)*s],[1.15,.8,1],[0,0,0],b))}};
    const sp=id==='moon',st=id==='storm';for(let i=0;i<(st?34:28);i++){const y=sp?R(-115,-62):i<(st?18:8)?R(st?48:34,85):R(80,300);puff(R(-L/2+25,L/2-25),y,sp?R(-150,-10):R(-190,-26),R(.8,1.9)*(sp?1.5:1+y/500)*(st?1.25:1))}
    upd.push(chunked(root,new T.Mesh(merge(cl),lam({emissive:e,emissiveIntensity:.35}))))}
  if(id==='moon'||id==='reef'||id==='night'){const sp=[],hi=id==='moon';const M=mat2();for(let i=0;i<(hi?34:26);i++)sp.push(P(blob(R(1.5,hi?5:7),1,.25,i),'#4a3f86',[R(-L/2,L/2),hi?R(-40,190):R(330,800),R(-170,-34)],[1.3,1,1],[R(0,3),R(0,3),0],'#c49be0'));
    const pc=[['#ff7a59','#ffd27a'],['#3ec6c0','#b8ff9a'],['#b45cff','#ff9ad5'],['#4a7dff','#9fe8ff'],['#ff9ec4','#fff0c0']];for(let i=0;i<(hi?6:4);i++){const y=hi?R(-10,150):420+i*100,x=-L/2+50+i*(L-60)/(hi?6:4),z=R(-215,-130),r=R(10,24),c=pc[i%5];sp.push(P(new T.SphereGeometry(r,22,16),c[0],[x,y,z],1,[0,0,.4],c[1]));for(let k=0;k<4;k++)sp.push(P(blob(r*.24,1,.1,k),c[1],[x+R(-.6,.6)*r,y+R(-.6,.6)*r,z+r*.78],[1.3,.8,.4]));if(i%2)sp.push(P(new T.TorusGeometry(r*1.7,r*.16,3,40),c[1],[x,y,z],[1,1,.3],[1.3,.3,0]))}
    upd.push(chunked(root,new T.Mesh(merge(sp),M)))}
  return upd}
const mat2=()=>lam();
const lighthouse=(a,x,z,c)=>{a.push(P(blob(9,2,.2,3),'#6d5a94',[x,-1,z],[1.4,.6,1],[0,0,0],'#b79ac8'));for(let j=0;j<5;j++)a.push(P(new T.CylinderGeometry(2.6-j*.28,2.9-j*.28,5,14),j%2?c:'#fff3e6',[x,6+j*5,z]));a.push(P(new T.CylinderGeometry(1.5,1.5,3,12),'#fff2a0',[x,30,z]),P(new T.ConeGeometry(2.4,3,14),c,[x,33,z]))};
