// Small geometry helpers. Shapes stay indexed, so corners are shared and the phone draws about a quarter of the points.
import * as THREE from '../vendor/three.module.min.js';
export function mergeGeometries(list){
 const names=['position','normal','uv','color'].filter(n=>list.every(g=>g.attributes[n]));let nv=0,ni=0;
 for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const o=new THREE.BufferGeometry(),ix=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
 for(const n of names){const sz=list[0].attributes[n].itemSize,a=new Float32Array(nv*sz);let k=0;for(const g of list){a.set(g.attributes[n].array,k);k+=g.attributes[n].count*sz}o.setAttribute(n,new THREE.BufferAttribute(a,sz))}
 let v=0,k=0;for(const g of list){const c=g.attributes.position.count;if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)ix[k++]=a[i]+v}else for(let i=0;i<c;i++)ix[k++]=i+v;v+=c}
 o.setIndex(new THREE.BufferAttribute(ix,1));return o}
