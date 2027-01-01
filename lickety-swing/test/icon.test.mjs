// Draws the icon's hero (the game's own frog catching a flower) on a clear background. tools/icon-art.py adds the background.
import {serve,open,launch,www,ok,done} from './lib.mjs';
const b=await launch(),url=await serve(www),p=await open(b,url,{tier:3,vp:[400,400]});
const pics=await p.evaluate(async()=>{
 const THREE=await import('/vendor/three.module.min.js'),{Frog}=await import('/js/frog.js'),{FU}=await import('/js/gfx.js'),{FROGS}=await import('/js/data.js');
 const V=THREE.Vector3,N=1024,R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.setSize(N,N,false);R.setClearColor(0,0);R.toneMapping=THREE.NeutralToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
 // soft studio light for the reflections
 const es=new THREE.Scene();es.fog=new THREE.FogExp2(0,1e-5);const bx=(c,i,x,y,z,s)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...s),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);es.add(m)};es.background=new THREE.Color(0x6f8f9a);bx(0xfff4dd,7,-6,7,5,[5,5,1]);bx(0xffc2dc,4,7,2,-4,[2,8,4]);bx(0xffffff,2,0,-7,3,[9,1,6]);
 const env=new THREE.PMREMGenerator(R).fromScene(es,.04).texture,out={};
 const shots={a:{yaw:.2,roll:-.14,x:-.24,y:-.3,to:[1.02,1.2,1.35],lift:.4,tongue:0xe0184a,m:[1.5,.95,.6],my:.05},b:{yaw:.28,roll:-.2,x:-.26,y:-.24,to:[1.04,1.16,1.35],lift:.3,tongue:0xe0184a,m:[1.3,1.1,.6],my:.03},c:{yaw:-.2,roll:.1,x:-.1,y:-.36,to:[.95,1.2,1.5],lift:.05,tongue:0xe8235a,m:[1.5,.95,.6],my:.05}};
 for(const k in shots){const o=shots[k],sc=new THREE.Scene();sc.fog=new THREE.FogExp2(0,1e-5);FU.uMist.value=0;sc.environment=env;sc.environmentIntensity=.75;
  const f=new Frog({...FROGS[0],tongue:o.tongue});for(let i=0;i<120;i++){f.yawT=o.yaw;f.blink=2;f.update(1/60,{mode:'sit',vx:0,vy:0,ax:0,ay:1,open:true})}
  f.root.position.set(o.x,o.y,0);f.root.rotation.z=o.roll;f.mouth.scale.set(...o.m);f.mouth.position.y=o.my;f.smile.visible=false;f.eyes.forEach(e=>{e.scale.setScalar(1.14);e.userData.lid.visible=false});sc.add(f.root);f.root.updateMatrixWorld(true);
  const a=f.mouthPos(new V()).add(new V(0,-.04,.12)),t=new V(...o.to),m=a.clone().lerp(t,.45).add(new V(.28,-o.lift,.35)),T=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a.clone().add(new V(0,.02,-.3)),a,m,t]),80,.115,20),f.m.tongue);T.castShadow=true;sc.add(T);const tip=new THREE.Mesh(new THREE.SphereGeometry(.2,28,20),f.m.tongue);tip.position.copy(t);sc.add(tip);
  // the golden flower of the game
  const g=new THREE.Group(),P=new THREE.MeshPhysicalMaterial({color:0xffc531,roughness:.4,clearcoat:.5,side:2}),P2=new THREE.MeshPhysicalMaterial({color:0xff8a1f,roughness:.4,side:2});
  for(let r=0;r<2;r++)for(let i=0;i<8;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.3,20,12),r?P2:P),q=(i+r*.5)/8*6.283;l.scale.set(.55,1,.18);l.position.set(Math.cos(q)*.4,Math.sin(q)*.4,r*-.07);l.rotation.z=q-1.571;l.castShadow=true;g.add(l)}
  const c=new THREE.Mesh(new THREE.SphereGeometry(.26,24,16),new THREE.MeshPhysicalMaterial({color:0xfff3b0,roughness:.5}));c.scale.z=.5;g.add(c);g.position.copy(t).add(new V(.1,.1,-.18));g.rotation.set(-.1,-.35,.2);sc.add(g);
  const key=new THREE.DirectionalLight(0xfff0d8,2.6);key.position.set(-4,6,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=6;const s=key.shadow.camera;s.left=s.bottom=-3;s.right=s.top=3;key.shadow.bias=-.0006;key.shadow.normalBias=.03;
  const rim=new THREE.DirectionalLight(0xffe0ee,4);rim.position.set(5,3,-5);const rim2=new THREE.DirectionalLight(0xfffbe0,2.4);rim2.position.set(-5,4,-4);sc.add(key,rim,rim2,new THREE.HemisphereLight(0xffffff,0xff9fc4,.9));
  const cam=new THREE.PerspectiveCamera(22,1,.1,50);cam.position.set(0,.35,7.4);cam.lookAt(0,.25,0);R.render(sc,cam);R.render(sc,cam);out[k]=R.domElement.toDataURL('image/webp',.94)}
 return out});
for(const k in pics){console.log(`IMG icon-${k}.webp ${pics[k].split(',')[1]}`);ok(pics[k].length>20000,'icon '+k+' drawn')}
await b.close();done();
