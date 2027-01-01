/* Light and materials: one warm "window" light for everything, varnish, wood, plush, tin and glass, all made in code. */
(function () {
'use strict';
const { THREE } = window;
const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grain(vec3 p){vec3 q=vec3(p.x*9.,p.y*1.3,p.z*9.);float w=n3(q*.6)*2.2;float r=sin((length(q.xz)+w)*5.);return .5+.5*r*(.55+.45*n3(vec3(p.x*60.,p.y*5.,p.z*60.)));}`;

/* what shiny things mirror: a warm room with one tall paned window, a soft lamp and a wooden floor */
function studio(renderer, o) {
  const s = new THREE.Scene(), add = (g, c, k, p, r) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); if (r) m.rotation.set(...r); s.add(m); return m; };
  const room = new THREE.SphereGeometry(20, 32, 16), c = new Float32Array(room.attributes.position.count * 3), a = new THREE.Color(o.floor), b = new THREE.Color(o.wall), t = new THREE.Color(o.top), x = new THREE.Color();
  for (let i = 0; i < c.length / 3; i++) { const y = room.attributes.position.getY(i) / 20; x.copy(b).lerp(y > 0 ? t : a, Math.min(1, Math.abs(y) * 1.5)); c.set([x.r, x.g, x.b], i * 3); } room.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const i of [0, 1]) for (const j of [0, 1]) add(new THREE.PlaneGeometry(3.3, 4.4), o.sun, o.power, [-8.5 + i * 3.1, 4.4 + j * 4.9, 9 + i * 2.1], [0, 2.55, 0]);
  add(new THREE.PlaneGeometry(9, 3), o.fill, o.power * 0.22, [11, 5, 6], [0, -2.2, 0]); add(new THREE.PlaneGeometry(14, 1.2), o.fill, o.power * 0.16, [0, 11, -6], [1.2, 0, 0]);
  const g = new THREE.PMREMGenerator(renderer), e = g.fromScene(s, 0.02).texture; g.dispose(); s.traverse((m) => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } }); return e;
}

/* ---- toys: one material, the look of each part rides on its points ---- */
function unpack(b64, scale = 1.25) {
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i); const head = new Uint32Array(u.buffer, 0, 1), n = head[0], sizes = new Uint32Array(u.buffer, 4, n * 2), out = []; let o = 4 + n * 8;
  for (let k = 0; k < n; k++) { const v = sizes[k * 2], i = sizes[k * 2 + 1], g = new THREE.BufferGeometry(), at = (T, len, size, norm, name) => { const a = new T(u.buffer, o, len); o += Math.ceil(a.byteLength / 4) * 4; if (name) g.setAttribute(name, new THREE.BufferAttribute(a, size, norm)); return a; };
    const p = at(Int16Array, v * 4, 4, true), q = new Float32Array(v * 3); for (let j = 0; j < v; j++) for (let x = 0; x < 3; x++) q[j * 3 + x] = (p[j * 4 + x] / 32767) * scale; g.setAttribute('position', new THREE.BufferAttribute(q, 3)); at(Int8Array, v * 4, 4, true, 'normal'); at(Uint8Array, v * 4, 4, true, 'tone'); at(Uint8Array, v * 4, 4, true, 'kind'); g.setIndex(new THREE.BufferAttribute(at(Uint16Array, i), 1)); g.computeBoundingSphere(); out.push(g); }
  return out;
}
function toyMaterial(o = {}) {
  const fur = !!o.fur, m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1 });
  if (fur) { m.clearcoat = 0; m.metalness = 0; }
  m.onBeforeCompile = (s) => {
    s.uniforms.uWarm = Look.warm; s.uniforms.uNight = Look.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 tone;attribute vec4 kind;varying vec4 vTone;varying vec4 vKind;varying vec3 vObj;${fur ? 'attribute float layer;varying float vLayer;' : ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vTone=tone;vKind=vec4(kind.xyz,floor(kind.w*255.+.5));vObj=position;${fur ? 'vLayer=layer;transformed+=(normal*.062+vec3(.01,-.028,.0)*layer)*layer*kind.x;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vTone;varying vec4 vKind;varying vec3 vObj;uniform vec3 uWarm;uniform float uNight;${fur ? 'varying float vLayer;' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `vec3 base=vTone.rgb;base=mix(base/12.92,pow((base+.055)/1.055,vec3(2.4)),step(.04045,base));float pat=floor(vKind.w+.5),bump=0.;
        if(pat==1.){float g=grain(vObj);base*=.86+.2*g;bump=g;}
        else if(pat==3.){float g=n3(vObj*vec3(14.));base*=.94+.1*g;}
        else if(pat==4.){vec3 c=floor(vObj*46.);float r=h31(c+3.);float tw=step(.93,r)*smoothstep(.5,.1,length(fract(vObj*46.)-.5));base+=tw*.9;}
        else if(pat==7.){vec3 q=vObj;q=vec3(q.x,q.y*.9131+q.z*.4078,-q.y*.4078+q.z*.9131);q=vec3(q.x*.9428+q.z*.3335,q.y,-q.x*.3335+q.z*.9428);float a=atan(q.z,q.x)*1.27324+.5,e=abs(fract(a)-.5),w=length(q.xz);base=mod(floor(a),2.)<1.?base:vec3(1.,.88,.7);base*=mix(.55,1.,smoothstep(0.,.035,(.5-e)*w));}
        else if(pat==8.){vec3 q=vObj-vec3(0.,.02,0.);q=vec3(q.x,q.y*.9872+q.z*.1593,-q.y*.1593+q.z*.9872);q=vec3(q.x*.8139+q.z*.581,q.y,-q.x*.581+q.z*.8139);float a=abs(atan(q.z,q.x+.05)),pil=min(min(abs(a-.62),abs(a-1.62)),abs(a-2.5))*.22,d=min(min(q.y-.065,.19-q.y),pil-.018);float w=smoothstep(0.,.006,d);base=mix(base*mix(1.,.55,smoothstep(-.012,0.,d)),mix(vec3(.1,.3,.5),vec3(.62,.9,1.),smoothstep(.05,.2,q.y+q.x*.12)),w);}
        else if(pat==9.){float up=vObj.y*7.6,row=floor(up),w=(vObj.x+vObj.z)*5.2+mod(row,2.)*.5,e=abs(fract(w)-.5),f=fract(up);base*=.86+.22*h31(vec3(floor(w),row,1.));base*=mix(.66,1.06,smoothstep(0.,.3,f+e*e*.9-.05));base*=1.-.25*smoothstep(.43,.5,e);}
        else if(pat==10.){base=mix(mix(vec3(.16,.42,.62),vec3(.72,.92,1.),smoothstep(-.2,.35,fract(vObj.y*1.4)-.3+vObj.x*.3)),vec3(1.,.72,.3),uNight);}
        else if(pat==11.){float g=n3(vObj*9.)*.6+n3(vObj*23.)*.4;base*=.72+.5*g;}
        else if(pat==12.){float y=vObj.y*9.,row=floor(y),w=(vObj.x+vObj.z)*4.+mod(row,2.)*.5;vec2 e=vec2(min(fract(w),1.-fract(w))*2.2,min(fract(y),1.-fract(y)));float k=smoothstep(.04,.14,min(e.x,e.y));base*=mix(1.18,.9+.18*h31(vec3(floor(w),row,2.)),k);}
        else if(pat==6.){vec3 q=vObj*9.;float d=length(fract(q.xy+vec2(0.,step(1.,mod(floor(q.x),2.))*.5))-.5);base=mix(base,base*1.5+.06,smoothstep(.2,.15,d)*.75);}
        ${fur ? 'vec3 cell=vObj*44.;vec3 id=floor(cell);float r=h31(id);float hair=length(fract(cell)-.5);if(vLayer>.02&&(r<vLayer*.92||hair>.62-vLayer*.34))discard;base*=.74+.52*vLayer+.2*(r-.5);' : 'if(pat==2.)base*=.74;'}
        #ifdef USE_INSTANCING_COLOR
        if(min(vTone.r,min(vTone.g,vTone.b))>.985)base*=vColor;
#endif
        diffuseColor.rgb*=base;float ao=vTone.a;diffuseColor.rgb*=mix(vec3(.42,.3,.34),vec3(1.),ao);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vKind.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vKind.y;')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat=vKind.z;\n#endif')
      .replace('#include <emissivemap_fragment>', `if(pat==5.)totalEmissiveRadiance+=base*(.55+uNight*1.1);if(pat==10.)totalEmissiveRadiance+=vec3(1.,.6,.2)*uNight*1.9;`)
      .replace('#include <opaque_fragment>', `float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=uWarm*rim*(pat==2.?.5:.28)*vTone.a*(base*.7+.3);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toy' + fur; return m;
}
/* fur: the same skin again and again, a little further out, with more and more hairs missing */
function furGeometry(g, layers) {
  const keep = [], ix = g.index.array, kind = g.attributes.kind.array; for (let i = 0; i < ix.length; i += 3) if (kind[ix[i] * 4 + 3] === 2) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const map = new Map(), src = []; keep.forEach((v) => { if (!map.has(v)) { map.set(v, src.length); src.push(v); } }); const n = src.length, out = new THREE.BufferGeometry(), copy = (name, T, size, norm) => { const a = g.attributes[name], b = new T(n * layers * size); for (let l = 0; l < layers; l++) src.forEach((v, i) => { for (let k = 0; k < size; k++) b[(l * n + i) * size + k] = a.array[v * size + k]; }); out.setAttribute(name, new THREE.BufferAttribute(b, size, norm)); };
  copy('position', Float32Array, 3); copy('normal', Int8Array, 4, true); copy('tone', Uint8Array, 4, true); copy('kind', Uint8Array, 4, true);
  const lay = new Float32Array(n * layers), id = new Uint32Array(keep.length * layers); for (let l = 0; l < layers; l++) { lay.fill((l + 1) / layers, l * n, (l + 1) * n); keep.forEach((v, i) => { id[l * keep.length + i] = l * n + map.get(v); }); } out.setAttribute('layer', new THREE.BufferAttribute(lay, 1)); out.setIndex(new THREE.BufferAttribute(id, 1)); out.computeBoundingSphere(); return out;
}
/* ---- turned wood for shelves, lids and the town ---- */
function woodMaterial(o = {}) { // o: color, rough, board (length of one plank across x, 0 = one piece), scale
  const m = new THREE.MeshStandardMaterial({ color: o.color || 0xffffff, roughness: o.rough || 0.55, vertexColors: !!o.vertex, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 q=vObj*${(o.scale || 1).toFixed(2)};float g=grain(q.yxz*vec3(1.,.8,1.)+vec3(0.,3.1,.4));float knot=n3(vec3(q.x*.5,q.y*3.,q.z*2.));diffuseColor.rgb*=mix(vec3(.74,.62,.52),vec3(1.08),g*.75+.25*knot);}`); };
  m.customProgramCacheKey = () => 'wood' + (o.scale || 1); return m;
}
/* glass: clear in the middle, bright at the edges, with the workshop window mirrored on the left */
function glassMaterial(side) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { uTint: { value: new THREE.Color(0xeaf7ff) }, uLit: { value: new THREE.Color(0xffffff) }, uEdge: { value: 1 } },
    vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);vP=position;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 vN;varying vec3 vV;varying vec3 vP;uniform vec3 uTint,uLit;uniform float uEdge;
      float band(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
      void main(){vec3 n=normalize(vN);bool back=!gl_FrontFacing;if(back)n=-n;float f=pow(1.-abs(dot(n,normalize(vV))),2.4);float y=vP.y/3.7,a=.045+.62*f*uEdge;vec3 c=mix(uTint,uLit,f);
        if(!back){float s=band(n.x,-.84,-.5,.025)*(band(y,.47,.66,.006)+band(y,.685,.875,.006))*(1.-band(n.x,-.69,-.66,.008)),tail=band(n.x,-.84,-.66,.03)*band(y,.13,.42,.02),r=band(n.x,.74,.85,.03)*band(y,.1,.88,.03);a+=s*.5+tail*.28+r*.34;c=mix(c,uLit,clamp(s+tail+r,0.,1.));}
        float foot=1.-smoothstep(.0,.075,y);a+=foot*(.25+.35*f);c=mix(c,uTint*vec3(.82,.95,1.),foot*.6);gl_FragColor=vec4(c,min(a,.92));
        #include <colorspace_fragment>
      }` });
}
/* the workshop wall: painted boards with the window's light on them and leaves moving outside */
function wallMaterial(o) {
  return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(o.a) }, uB: { value: new THREE.Color(o.b) }, uL: { value: new THREE.Color(o.light) }, uK: { value: o.lit }, uC: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2(8, 16) } },
    vertexShader: 'varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xy;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vP;uniform float uT,uK;uniform vec3 uA,uB,uL;uniform vec2 uC,uS;${NOISE}
      float pane(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y));}
      void main(){vec2 q=(vP-uC)/uS;float board=vP.x/1.55,f=fract(board),id=floor(board);vec3 c=mix(uB,uA,smoothstep(-.6,.55,q.y));
        c*=.965+.05*h31(vec3(id,3.,7.));float gr=n3(vec3(vP.x*7.+id*9.,vP.y*.55,id));c*=.975+.04*gr;float e=min(f,1.-f)*1.55;c*=1.-.3*(1.-smoothstep(.0,.05,e));c+=.05*(1.-smoothstep(.03,.075,abs(e-.075)))*step(f,.5);
        vec2 w=vec2(q.x+q.y*.3,q.y-.03);float l=0.;for(int i=0;i<2;i++)for(int j=0;j<3;j++)l+=pane(w,vec2(-.19+float(i)*.36,-.29+float(j)*.27),vec2(.158,.112),.013);
        vec2 s=vP*.8+vec2(sin(uT*.35)*.3,cos(uT*.27)*.2);float leaf=smoothstep(.52,.6,n3(vec3(s,uT*.05))*.6+n3(vec3(s*2.3,4.))*.4);leaf*=smoothstep(-.1,.3,w.x+w.y*.9);l*=1.-.75*leaf;
        c=mix(c,c*uL*1.18+uL*uK*.1,l*min(uK,1.));c*=1.-.3*smoothstep(.45,1.05,length(q*vec2(.9,.8)));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
}
function softDot(power = 2) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createImageData(64, 64); for (let i = 0; i < 4096; i++) { const r = Math.hypot((i % 64) - 31.5, ((i / 64) | 0) - 31.5) / 32, a = Math.pow(Math.max(0, 1 - r), power); d.data.set([255, 255, 255, a * 255], i * 4); } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); }
const Look = { NOISE, woodMaterial, glassMaterial, wallMaterial, softDot, studio, unpack, toyMaterial, furGeometry, warm: { value: new THREE.Color(1, 0.72, 0.45) }, night: { value: 0 } };
window.Look = Look;
})();
