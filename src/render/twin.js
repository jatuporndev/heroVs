// A second body for mirror matches. It shares every mesh, texture and shader with the original and only owns bones, its own glow and loose cloth. Both look the same on purpose.
// Built the first time two of the same hero meet, so ordinary matches pay nothing.
import * as THREE from 'three';
import {BN,newOut} from './rig.js';
import {scene} from './gfx.js';
import {kite,anvil,_one,scarf} from './bodies.js';
import * as Sp from './spindle.js';
import * as Go from './gong.js';
import {top} from './top.js';
import {coil} from './coil.js';
import * as Ch from './chair.js';
import * as Gt from './guitar.js';
import * as Er from './tree.js';
import * as Bu from './bulb.js';
import {mkTrail,mkArc,mkGhosts} from './fx.js';
export class Twin{
 constructor(id){const src=this.src={kite,anvil,spindle:Sp.spindle,gong:Go.gong,top,coil,chair:Ch.chair,guitar:Gt.guitar,tree:Er.tree,bulb:Bu.bulb}[id];this.id=id;this.out=newOut();this.rage={value:0};this.kglow={value:1};this.lamp={value:1};this.mats=new Map();this.map=new Map();this.pairs=[];this.loose=[];this.on=true;
  this.bones=BN.map(n=>{const b=new THREE.Bone();b.name=n;b.matrixAutoUpdate=false;scene.add(b);return b});this.skel=new THREE.Skeleton(this.bones,src.skel.boneInverses.map(m=>m.clone()));
  src.bones.forEach((b,i)=>{for(const c of b.children)this.bones[i].add(this.tree(c))});
  this.skins=src.skins.map(s=>{const m=new THREE.SkinnedMesh(s.geometry,this.mat(s.material));m.frustumCulled=false;m.castShadow=s.castShadow;m.receiveShadow=s.receiveShadow;m.bind(this.skel,new THREE.Matrix4());scene.add(m);return[s,m]});
  if(id==='kite'){this.trail=mkTrail(this.mat(scarf.material));this.ghosts=mkGhosts();this.loose.push([scarf,this.trail.scarf])}
  if(id!=='spindle')this.arc=mkArc({gong:2,top:3,coil:4,chair:5,guitar:6,tree:7,bulb:8}[id]);
  if(id==='tree')this.pose=Er.mkPose({apply:o=>this.apply(o),whip:this.whip=Er.lights[1]});
  if(id==='guitar'){const s=this.seat=this.tree(Gt.axe,true);scene.add(s);this.loose.push([Gt.axe,s]);const fl=this.map.get(Gt.flash);this.pairs=this.pairs.filter(([a])=>a!==Gt.flash);this.pose=Gt.mkPose({apply:o=>this.apply(o),axe:s,flash:fl})}
  if(id==='chair'){const s=this.seat=this.tree(Ch.seat,true);scene.add(s);this.loose.push([Ch.seat,s]);const tl=this.map.get(Ch.tail);this.pairs=this.pairs.filter(([a])=>a!==Ch.tail);this.pose=Ch.mkPose({apply:o=>this.apply(o),seat:s,tail:tl})}
  if(id==='gong'){const s=this.tree(Go.shield,true);scene.add(s);this.loose.push([Go.shield,s]);this.pose=Go.mkPose({apply:o=>this.apply(o),shield:s})}
  if(id==='spindle'){const n=this.tree(Sp.needle,true);scene.add(n);this.loose.push([Sp.needle,n]);const th=Sp.threads.map(t=>{const m=Sp.mkThread();this.loose.push([t,m]);return m}),s=this.tree(Sp.small);scene.add(s);this.loose.push([Sp.small,s]);
   this.pose=Sp.mkPose({apply:o=>this.apply(o),needle:n,eye:this.map.get(Sp.eyeP),threads:th});this.sweep=Sp.mkSweep(this.map.get(Sp.tip),n)}}
 /* copies a branch, node for node, with this body's glow. root: something else places the top node */
 tree(s,root=false){const t=s.isMesh?new THREE.Mesh(s.geometry,this.mat(s.material)):s.isGroup?new THREE.Group():new THREE.Object3D();t.renderOrder=s.renderOrder;t.frustumCulled=s.frustumCulled;t.castShadow=s.castShadow;t.receiveShadow=s.receiveShadow;t.position.copy(s.position);t.quaternion.copy(s.quaternion);t.scale.copy(s.scale);t.visible=s.visible;this.map.set(s,t);if(!root)this.pairs.push([s,t]);for(const c of s.children)t.add(this.tree(c));return t}
 mat(m){if(!m.isMeshToonMaterial&&!m.userData.lamp)return m;let t=this.mats.get(m);if(t)return t;t=m.clone();this.mats.set(m,t);if(m.userData.lamp){t.uniforms.uL=this.lamp;if(m.uniforms.uT)t.uniforms.uT=m.uniforms.uT;return t}
  t.onBeforeCompile=(s,r)=>{m.onBeforeCompile(s,r);s.uniforms.uRage=this.rage;s.uniforms.uKg=this.kglow;s.uniforms.uLm=this.lamp};t.customProgramCacheKey=m.customProgramCacheKey;return t}
 apply(o){this.bones.forEach((b,i)=>{b.matrix.compose(o.p[i],o.q[i],_one);b.matrixWorldNeedsUpdate=true})}
 /* the original has just been dressed for this moment: wear the same */
 sync(vis){this.on=vis;for(const b of this.bones)b.visible=vis;for(const[s,t]of this.pairs){t.visible=s.visible;t.position.copy(s.position);t.quaternion.copy(s.quaternion);t.scale.copy(s.scale)}for(const[s,t]of this.skins)t.visible=vis&&s.visible;for(const[s,t]of this.loose)t.visible=vis&&s.visible;}
 hide(){if(!this.on)return;this.on=false;for(const b of this.bones)b.visible=false;for(const[,t]of this.skins)t.visible=false;for(const[,t]of this.loose)t.visible=false;if(this.trail){this.trail.mesh.visible=false;for(const g of this.ghosts)g.m.visible=false}if(this.arc)this.arc.mesh.visible=false;this.sweep?.(false,9)}}
