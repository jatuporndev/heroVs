// Everything that moves and is not a fighter. Particles and debris follow closed-form paths, so spawning one is just writing a few floats.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {PI,R,V,Qt,clamp,lerp,inv,sm,step,E,rnd,hash} from './math.js';
import {BN,B,_a,_b,_c,_d,_q,_q2,_m} from './rig.js';
import {owner,scene,camera,C,NOISE,U,SUN,HZ,toon,inkMat,hitLight,part} from './gfx.js';
import {Bag} from './city.js';
import {office,kite,anvil,GEAR,kiteC,kHeadM,cHead,eyes,fists,ringK,ringA,towel,plates,PN,PTO,WN_,WS,wvP,wvG,weave,ringPos,mkGhosts,ghosts,SN,mkScarf,scarf0,scarf,collar,_one} from './bodies.js';
import {PILLARS} from '../sim/game.js';
owner.id='fx';
export const fx={w:0,shake:0,ab:0,blur:0,bp:V(),hit:0,lines:0,poster:0,pal:0,flash:0,gust:0,kick:0};
const now=()=>fx.w;

/* ── particles: two fixed pools, written round-robin ── */
const VS=`attribute vec3 aP,aV;attribute vec4 aA,aB;uniform float uW;varying vec2 vU;varying float vAge,vSeed,vC,vFog;varying vec3 vL;uniform vec3 uSun;
vec3 posAt(float x){float d=aB.x;vec3 p;if(aB.w>.5){float a=aV.z+uW*(9.-aV.x*.9);float y=aP.y+aV.y*x;float r=aV.x*(.55+.13*y);p=vec3(cos(a)*r,y,sin(a)*r);}else{float k=d>.01?(1.-exp(-d*x))/d:x;p=aP+aV*k;p.y-=.5*aB.y*x*x;p.y=max(p.y,.02);}return p;}
void main(){float x=uW-aA.x;vAge=x/aA.y;vU=uv*2.-1.;vSeed=fract(aA.x*7.31+aP.x*3.1+aV.x);vC=aB.z;if(aA.y<=0.||x<0.||vAge>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 p=posAt(x);vec4 mv=viewMatrix*vec4(p,1.);
#ifdef SPARK
vec4 m2=viewMatrix*vec4(posAt(max(0.,x-.035)),1.);vec2 dir=mv.xy-m2.xy;float L=length(dir);dir=L>1e-4?dir/L:vec2(1.,0.);vec2 nn=vec2(-dir.y,dir.x);float s=aA.z*(1.-vAge)*max(1.,-mv.z*.12);mv.xy+=dir*(uv.x-.5)*(L+s*2.)-dir*L*.5+nn*(uv.y-.5)*2.*s;
#else
float s=aA.z*(.35+.65*(1.-pow(1.-vAge,3.)))*1.15*smoothstep(1.6,5.,-mv.z);float an=vSeed*6.28+x*(vSeed-.5)*1.6;mat2 r=mat2(cos(an),-sin(an),sin(an),cos(an));mv.xy+=r*(uv-.5)*2.*s;vL=vec3(transpose(r)*normalize((viewMatrix*vec4(uSun,0.)).xy),0.);
#endif
vFog=smoothstep(45.,360.,-mv.z);gl_Position=projectionMatrix*mv;}`;

export const pU={uW:{value:0},uSun:{value:SUN},uTint:{value:C('#fff')},uFogC:{value:HZ.clone()}};
const FRAG_S=`varying vec2 vU;varying float vAge,vC,vSeed,vFog;varying vec3 vL;void main(){float d=length(vU*vec2(.9,1.));float a=smoothstep(1.,.1,d);vec3 c=vC>8.5?vec3(3.,2.3,.95):vC>7.5?(vSeed<.34?vec3(3.,.35,.2):vSeed<.67?vec3(3.,1.7,.25):vec3(.4,2.5,.5)):vC>6.5?vec3(.3,2.5,1.45):vC>5.5?vec3(3.,.42,.2):vC>4.5?vec3(1.7,.35,3.2):vC>3.5?vec3(3.,1.5,.14):vC>2.5?vec3(.3,1.7,2.8):vC>1.5?vec3(1.5,2.3,.25):vC>.5?vec3(2.6,.28,1.05):vec3(3.,1.25,.28);gl_FragColor=vec4(mix(c,vec3(3.),smoothstep(.6,1.,a)*.6)*a*(1.-vAge*vAge),1.);}`;
const FRAG_M=`varying vec2 vU;varying float vAge,vC,vSeed,vFog;varying vec3 vL;uniform vec3 uTint,uFogC;${NOISE}
  void main(){float l=-9.,best=9.;float sh=1.-smoothstep(.35,1.,vAge);for(int i=0;i<6;i++){float f=float(i),h=fract(sin(f*12.9+vSeed*78.2)*4375.5);float an=f*1.2566+vSeed*6.28;vec2 c=i==5?vec2(0.):vec2(cos(an),sin(an))*(.36+.16*h);float R=(i==5?.6:.3+.2*h)*(i==5?sh:clamp(sh*(1.25-.5*h),0.,1.));if(R<.02)continue;float e=length(vU-c)/R;if(e<best){best=e;l=dot((vU-c)/R,vL.xy)*.38+dot(vU,vL.xy)*.95;}}if(best>1.)discard;
  vec3 hi=pow(vec3(.95,.87,.68),vec3(2.2)),lo=pow(vec3(.70,.60,.43),vec3(2.2)),dk=pow(vec3(.50,.46,.38),vec3(2.2));vec3 c=l>-.05?hi:(l>-.62?lo:dk);if(vC>.5)c=hi*1.15;c=mix(c*uTint,uFogC,vFog);gl_FragColor=vec4(c,1.);}`;
class Pool{constructor(n,isS){this.n=n;this.i=0;this.lo=1e9;this.hi=-1;const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
  this.a={};for(const[k,s]of[['aP',3],['aV',3],['aA',4],['aB',4]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);this.a[k]=a}g.instanceCount=n;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({defines:isS?{SPARK:1}:{},uniforms:pU,vertexShader:VS,fragmentShader:isS?FRAG_S:FRAG_M,transparent:isS,depthWrite:!isS,blending:isS?THREE.AdditiveBlending:THREE.NormalBlending,side:THREE.DoubleSide}));m.frustumCulled=false;if(isS)m.renderOrder=6;scene.add(m)}
 add(o){const i=this.i;this.i=(i+1)%this.n;const a=this.a;a.aP.setXYZ(i,o.p.x,o.p.y,o.p.z);a.aV.setXYZ(i,o.v.x,o.v.y,o.v.z);a.aA.setXYZW(i,now()+(o.dt||0),o.life,o.s,0);a.aB.setXYZW(i,o.d,o.g,o.c||0,o.vx||0);this.lo=Math.min(this.lo,i);this.hi=Math.max(this.hi,i)}
 flush(){if(this.hi<0)return;for(const k in this.a){const a=this.a[k];a.clearUpdateRanges();a.addUpdateRange(this.lo*a.itemSize,(this.hi-this.lo+1)*a.itemSize);a.needsUpdate=true}this.lo=1e9;this.hi=-1}}
const SMK=new Pool(1100,false),SPK=new Pool(900,true),puff=o=>SMK.add(o),spark=o=>SPK.add(o);
export function dust(p,n,o={}){for(let i=0;i<n;i++){const a=rnd(0,2*PI),sp=rnd(.3,1)*(o.s??5),v=V(Math.cos(a)*sp,rnd(.1,1)*(o.up??2.5),Math.sin(a)*sp);if(o.dir)v.addScaledVector(o.dir,rnd(.4,1));puff({dt:rnd(0,o.dt||0),p:V(p.x+rnd(-1,1)*(o.r??.3),p.y+rnd(0,.25),p.z+rnd(-1,1)*(o.r??.3)),v,life:rnd(.6,1.2)*(o.life??1.2),s:rnd(.5,1.2)*(o.size??.8),d:o.drag??3,g:o.g??-.3,c:o.c??0})}}
export function sparks(p,n,o={}){for(let i=0;i<n;i++){const v=V(rnd(-1,1),rnd(-.6,1),rnd(-1,1)).normalize().multiplyScalar(rnd(.3,1)*(o.s??14));if(o.dir)v.addScaledVector(o.dir,rnd(.3,1));spark({p,v,life:rnd(.2,.6)*(o.life??1),s:rnd(.5,1)*(o.size??.045),d:o.drag??2.5,g:o.g??9,c:o.c??0})}}
export function motes(){puff({p:V(rnd(-14,14),rnd(.2,4),rnd(-12,12)),v:V(rnd(.6,1.8),rnd(-.1,.2),rnd(-.3,.3)),life:rnd(3,5),s:rnd(.012,.03),d:0,g:0,c:1})}

/* ── rigid debris: one ballistic arc, one bounce, rest ── */
class Debris{constructor(geo,mat,n,ink=true){this.n=n;this.i=0;this.items=Array(n).fill(null);this.mesh=new THREE.InstancedMesh(geo,mat,n);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;scene.add(this.mesh);if(ink){this.ink=new THREE.InstancedMesh(geo,inkMat,n);this.ink.instanceMatrix=this.mesh.instanceMatrix;this.ink.frustumCulled=false;scene.add(this.ink)}this.clear()}
 clear(){this.items.fill(null);_m.makeScale(0,0,0);for(let i=0;i<this.n;i++)this.mesh.setMatrixAt(i,_m);this.dirty=1}
 solve(o){o.w=now();o.g=o.g||14;const h=o.p.y-o.fl,disc=o.v.y*o.v.y+2*o.g*Math.max(0,h);o.t1=(o.v.y+Math.sqrt(disc))/o.g;o.v1=o.v.clone().multiply(V(.45,0,.45));o.v1.y=Math.sqrt(disc)*.32;o.t2=2*o.v1.y/o.g;o.p1=o.p.clone().addScaledVector(o.v,o.t1);o.p1.y=o.fl;o.p2=o.p1.clone().addScaledVector(o.v1,o.t2);o.p2.y=o.fl;o.ax=o.ax||V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();o.fly=1;return o}
 add(o){this.items[this.i]=this.solve(o);this.i=(this.i+1)%this.n}
 rest(i,p,q,s){this.items[i]={p,q,s,fly:0,set:0}}
 upd(){const w=now();let ch=this.dirty;this.dirty=0;for(let i=0;i<this.n;i++){const o=this.items[i];if(!o||o.set)continue;ch=1;if(!o.fly){_m.compose(o.p,o.q,o.s);o.set=1;this.mesh.setMatrixAt(i,_m);continue}
   const x=w-o.w;let sp=o.sp*x;const p=_a;if(x<o.t1){p.copy(o.p).addScaledVector(o.v,x);p.y-=.5*o.g*x*x}else if(x<o.t1+o.t2){const y=x-o.t1;p.copy(o.p1).addScaledVector(o.v1,y);p.y-=.5*o.g*y*y;sp=o.sp*(o.t1+y*.5)}else{p.copy(o.p2);sp=o.sp*(o.t1+o.t2*.5);if(!o.die)o.set=1}
   _q.setFromAxisAngle(o.ax,sp);if(o.q)_q.multiply(o.q);let k=1;if(o.die){k=1-inv(o.die,o.die+.6,x);if(k<=0)o.set=1}_m.compose(p,_q,_b.copy(o.s).multiplyScalar(k));this.mesh.setMatrixAt(i,_m)}
  if(ch)this.mesh.instanceMatrix.needsUpdate=true}}
const stoneM=toon({color:'#d6c9a6',rim:.35}),rockM=toon({color:'#b5a884',rim:.3});rockM.flatShading=true;
const drums=new Debris(new THREE.CylinderGeometry(.56,.58,1.18,16),stoneM,60),caps=new Debris(new RoundedBoxGeometry(1.5,.42,1.5,2,.06),stoneM,12),rocks=new Debris(new THREE.IcosahedronGeometry(1,0),rockM,280);
export function chunks(p,n,o={}){for(let i=0;i<n;i++){const s=rnd(.05,.22)*(o.size??1),a=rnd(0,2*PI),k=rnd(.3,1)*(o.s??6),v=V(Math.cos(a)*k,rnd(.3,1)*(o.up??7),Math.sin(a)*k);if(o.dir)v.addScaledVector(o.dir,rnd(.3,1));rocks.add({p:V(p.x+rnd(-1,1)*(o.r??.4),Math.max(p.y+rnd(-1,1)*(o.ry??.1),s*.5),p.z+rnd(-1,1)*(o.r??.4)),v,s:V(s*rnd(.7,1.3),s*rnd(.5,1),s*rnd(.7,1.3)),fl:s*.35,sp:rnd(4,14),die:rnd(3,6)})}}
const TALL=[5,5,3,5,4,5,5,2,5,5,4,5];
for(let i=0;i<12;i++){const[x,z]=PILLARS[i],a=(i*30-15)*PI/180;part(new RoundedBoxGeometry(1.7,.3,1.7,2,.05),stoneM,scene,[x,.15,z],[0,-a,0])}
export function resetPillars(){rocks.clear();drums.clear();caps.clear();for(let i=0;i<12;i++){const[x,z]=PILLARS[i],a=(i*30-15)*PI/180;for(let k=0;k<TALL[i];k++){const s=1-k*.018;drums.rest(i*5+k,V(x+(k?hash(i*7+k)*.06-.03:0),.9+k*1.2,z+(k?hash(i*9+k)*.06-.03:0)),Qt().setFromAxisAngle(V(0,1,0),hash(i+k)*6),V(s,1,s))}
  if(TALL[i]===5)caps.rest(i,V(x,6.51,z),Qt().setFromAxisAngle(V(0,1,0),-a),V(1,1,1))}}
resetPillars();
export function breakPillar(i){const[x,z]=PILLARS[i],out=V(x,0,z).normalize();for(let k=0;k<TALL[i];k++){const o=drums.items[i*5+k];if(!o||o.fly)continue;drums.items[i*5+k]=drums.solve({p:o.p,q:o.q,s:o.s,v:out.clone().multiplyScalar(k<2?rnd(6,11):rnd(1,4)).add(V(rnd(-2,2),rnd(1,4),rnd(-2,2))),fl:.56,sp:rnd(1.5,4),ax:V(z,0,-x).normalize()})}
 const c=caps.items[i];if(c&&!c.fly)caps.items[i]=caps.solve({p:c.p,q:c.q,s:c.s,v:out.multiplyScalar(3).add(V(0,2,0)),fl:.3,sp:1.2});dust(V(x,2,z),30,{s:5,r:.8,size:1.5,up:4,life:1.6});chunks(V(x,2.2,z),30,{r:.6,ry:1.8,dir:V(x,0,z).multiplyScalar(.5)})}
/* café umbrellas at the edge of the plaza */
{const b=new Bag();for(let i=0;i<8;i++){const a=i/8*2*PI;b.add(new THREE.CylinderGeometry(0,1.7,.62,2,1,true,a,PI/4),i%2?'#fff3dc':'#ff2e84',[0,2.55,0])}b.cyl('#2d3b42',0,0,0,.04,2.7).cyl('#c49a5a',0,.78,0,.55,.06).cyl('#2d3b42',0,0,0,.3,.06);for(const a of[.4,2.4,4.5])b.at(Math.cos(a)*.95,0,Math.sin(a)*.95).cyl('#c9483a',0,.42,0,.2,.05).cyl('#2d3b42',0,0,0,.035,.42);
 const um=new THREE.InstancedMesh(b.geo(),toon({vc:true,side:THREE.DoubleSide,rim:.2,env:true}),4);[[19.6,-11.6],[20.8,-15.6],[19.4,12.4],[-19.5,-12.6]].forEach(([x,z],i)=>um.setMatrixAt(i,_m.compose(V(x,0,z),Qt().setFromAxisAngle(V(0,1,0),i),V(1,1,1))));um.castShadow=um.receiveShadow=true;um.frustumCulled=false;scene.add(um)}

/* ── flash shapes ── */
const addMat=(fs,u={})=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uC:{value:0},...u},vertexShader:`varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec2 vU;varying vec3 vN,vP;uniform float uA,uC;${NOISE}void main(){${fs}}`});
const ringG=new THREE.CylinderGeometry(1,.9,.1,72,1,true),dG=new THREE.SphereGeometry(1,48,24),starG=new THREE.PlaneGeometry(2,2);
const pool=(n,mk)=>({i:0,l:Array.from({length:n},()=>{const m=mk();m.visible=false;m.frustumCulled=false;scene.add(m);return{m,w:-99,d:1}}),next(){this.i=(this.i+1)%this.l.length;const o=this.l[this.i];o.w=now();return o}});
const RING=pool(8,()=>{const m=new THREE.Mesh(ringG,addMat(`float n=n3(vec3(vU.x*60.,vU.y*2.,1.));gl_FragColor=vec4(vec3(1.2,1.02,.74)*pow(clamp(1.-vU.y,0.,1.),1.6)*(.5+n)*uA*.34,1.);`));m.renderOrder=5;return m});
const DOME=pool(4,()=>{const m=new THREE.Mesh(dG,addMat(`float f=1.-abs(dot(normalize(vN),normalize(vP)));vec3 c=uC>8.5?vec3(1.7,1.35,.6):uC>7.5?vec3(1.5,.95,.2):uC>6.5?vec3(.14,1.2,.7):uC>5.5?vec3(1.7,.2,.12):uC>4.5?vec3(.75,.16,1.5):uC>3.5?vec3(1.7,.55,.1):uC>2.5?vec3(.12,.62,1.05):uC>1.5?vec3(.42,.66,.14):uC>.5?vec3(1.6,.3,.9):vec3(1.5,.8,.35);gl_FragColor=vec4(c*pow(clamp(f,0.,1.),3.)*uA*1.4,1.);`));m.renderOrder=5;return m});
const STAR=pool(10,()=>{const m=new THREE.Mesh(starG,addMat(`vec2 p=vU*2.-1.;float r=length(p),a=atan(p.y,p.x);float k=n3(vec3(cos(a)*3.2,sin(a)*3.2,uC*9.));float sp=pow(abs(sin(a*4.+k*5.)),5.);float e=.2+.75*sp*k*1.4;float v=smoothstep(e,e*.45,r);if(v<.01)discard;vec3 c=uC>8.5?vec3(2.9,2.3,1.):uC>7.5?vec3(2.9,1.8,.3):uC>6.5?vec3(.3,2.4,1.4):uC>5.5?vec3(2.9,.36,.18):uC>4.5?vec3(1.5,.3,2.9):uC>3.5?vec3(2.9,.5,.12):uC>2.5?vec3(.35,1.6,2.7):uC>1.5?vec3(1.5,2.3,.3):mod(uC,2.)>.99?vec3(2.4,.35,1.):vec3(2.5,1.25,.35);gl_FragColor=vec4(mix(c,vec3(2.6),smoothstep(.55,1.,v))*uA*v,1.);`));m.material.depthTest=false;m.renderOrder=7;return m});
export const shock=(p,r,d=.7)=>{const o=RING.next();o.r=r;o.d=d;o.m.position.copy(p);o.y=p.y},dome=(p,r,d=.6,c=0)=>{const o=DOME.next();o.r=r;o.d=d;o.m.position.copy(p);o.m.material.uniforms.uC.value=c};
export const star=(p,s,c=0)=>{const o=STAR.next();o.r=s;o.d=.13+s*.03;o.m.position.copy(p);o.m.material.uniforms.uC.value=c;o.rot=rnd(0,6)};
/* cracks painted into the paving, plus slabs that tilt up around them */
const CR=[],SL=110,slab=[],slabs=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),stoneM,SL),slabsI=new THREE.InstancedMesh(slabs.geometry,inkMat,SL);slabs.castShadow=slabs.receiveShadow=true;slabsI.instanceMatrix=slabs.instanceMatrix;slabs.frustumCulled=slabsI.frustumCulled=false;scene.add(slabs,slabsI);let sli=0;for(let i=0;i<SL;i++)slabs.setMatrixAt(i,_m.makeScale(0,0,0));
export function raiseSlab(x,z,a,s,life=5,dl=0,tl=rnd(.35,.95)){slab[sli]={w:now()+dl,x,z,a,tl,life,s:V(s*rnd(.8,1.4),s*rnd(.25,.4),s*rnd(.8,1.3))};sli=(sli+1)%SL}
export function crater(x,z,r){CR.push({w:now(),x,z,r});if(CR.length>8)CR.shift();for(let i=0;i<Math.round(8+r*3);i++){const a=rnd(0,2*PI),d=r*rnd(.75,1.15);raiseSlab(x+Math.cos(a)*d,z+Math.sin(a)*d,a,rnd(.18,.42)*Math.pow(r,.3)*.85,6,d*.012)}}
/* one heavy contact, all layers at once */
export function impact(p,k,o={}){fx.shake=Math.max(fx.shake,.085*k);fx.ab=Math.max(fx.ab,.5*k);fx.blur=Math.max(fx.blur,.35*k);fx.bp.copy(p);fx.hit=Math.max(fx.hit,.5*k);hitLight.position.copy(p).add(_a.set(0,.3,.7));star(p,.32+.5*k,o.c||0);sparks(p,Math.round(8+13*k),{s:9+5*k,c:o.c||0,dir:o.dir})}
export function groundHit(x,z,r){const p=V(x,.05,z);crater(x,z,r);shock(p,r*2.6+2,.65);dust(p,Math.round(6+r*3.5),{s:5+r*2.4,size:.5+r*.12,up:1.2+r*.4,r:r*.5,life:.85});chunks(p,Math.round(5+r*6),{s:2+r*1.6,up:4+r*1.5,r:r*.5});fx.shake=Math.max(fx.shake,.07+.05*r)}

/* cyclone ribbons for KITE's finisher */
let cyMesh;const cyU={uA:{value:0},uT:{value:0},uR:{value:0}};
{const n=14,s=70,pos=[],uv=[],id=[],ix=[];for(let r=0;r<n;r++)for(let i=0;i<=s;i++){for(let k=0;k<2;k++){pos.push(i/s,k,r);uv.push(i/s,k);id.push(r)}if(i<s){const b=(r*(s+1)+i)*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:cyU,vertexShader:`uniform float uT,uA;varying vec2 vU;varying float vI;float h(float n){return fract(sin(n*91.7)*4375.5);}
  void main(){float i=position.z,s=position.x;vI=i;vU=uv;float h0=h(i)*8.5*uA+.15;float r=1.7+h0*.36+h(i+3.)*.9;float a=uT*(8.-h0*.35)+h(i+7.)*6.28-s*(2.2+h(i+5.)*2.);float w=(.1+.24*h(i+9.))*sin(s*3.1416);vec3 p=vec3(cos(a)*r,h0-s*.7+(position.y-.5)*w*2.+.15*sin(uT*3.+i),sin(a)*r);p.y=max(p.y,.03);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 vU;varying float vI;uniform float uA,uR;void main(){float e=sin(vU.x*3.1416);bool pk=mod(vI,4.)<.5;vec3 c=pk?vec3(1.7,.14,.6):vec3(.86,.76,.52);if(uR>.5){pk=mod(vI,2.)<.5;c=pk?vec3(1.5,.16,.1):mod(vI,4.)<1.5?vec3(1.7,.95,.18):vec3(.92,.8,.56);}gl_FragColor=vec4(c,(pk?.85:.6)*e*uA*smoothstep(0.,.25,1.-abs(vU.y*2.-1.)));}`}));m.frustumCulled=false;m.renderOrder=4;cyMesh=m;m.visible=false;scene.add(m)}

/* red: TOP's colours instead of KITE's */
export const cyclone=(p,a,red)=>{if(p)cyU.uR.value=red?1:0;cyMesh.visible=a>.01;cyU.uA.value=a;if(p)cyMesh.position.set(p.x,0,p.z)};

/* ── speed ribbons and scarf ── */
const TN=44,TR=[[0,.62,0,.05],[.17,.45,0,.035],[-.17,.45,0,.035],[.05,.0,0,.075],[.12,-.55,0,.03],[-.12,-.7,0,.03]];
const mkRibbon=()=>{const trG=new THREE.BufferGeometry(),trP=new Float32Array(TR.length*TN*6),trA=new Float32Array(TR.length*TN*2),ix=[];TR.forEach((_,r)=>{for(let i=0;i<TN-1;i++){const b=(r*TN+i)*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}});trG.setAttribute('position',new THREE.BufferAttribute(trP,3));trG.setAttribute('a',new THREE.BufferAttribute(trA,1));trG.setIndex(ix);
 const trM=new THREE.Mesh(trG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying float v;void main(){gl_FragColor=vec4(mix(vec3(1.5,.1,.5),vec3(2.6,1.5,2.),smoothstep(.7,1.,v)),smoothstep(0.,.5,v)*.92);}`}));trM.frustumCulled=false;trM.renderOrder=5;scene.add(trM);return{trG,trP,trA,mesh:trM}};
const trail0={...mkRibbon(),...scarf0};export const mkTrail=mat=>({...mkRibbon(),...mkScarf(mat)});export{mkGhosts};
const TC=Array.from({length:TN},()=>({p:V(),y:0}));
export function updTrails(k,o_=trail0){const{trG,trP,trA,scG,scP}=o_;if(!(o_.mesh.visible=k.vis&&k.hist.length>1))return;const w=now();for(let i=0;i<TN;i++){const ti=w-i*.0085,h=k.hist[k.find(ti)];TC[i].p.copy(k.at(ti));TC[i].y=h?h.yaw:0}const cs=TC,ko=k.out;
 let j=0,kk=0;TR.forEach((o,ri)=>{let alive=k.vis?1:0;for(let i=0;i<TN;i++){const c=cs[i],n=cs[Math.min(i+1,TN-1)],pr=cs[Math.max(i-1,0)];if(c.p.distanceTo(n.p)>1)alive=0;const sp=pr.p.distanceTo(n.p)/(i===0||i===TN-1?.0085:.017);
  const cy=Math.cos(c.y),sy=Math.sin(c.y),wob=Math.sin((w-i*.0085)*37+ri*2)*.05*Math.min(1,i/8);_a.set(c.p.x+o[0]*cy,c.p.y+o[1]+wob,c.p.z-o[0]*sy);_b.copy(pr.p).sub(n.p).normalize();_c.copy(camera.position).sub(_a);_d.crossVectors(_b,_c).normalize().multiplyScalar(o[3]*(1-i/TN)*(sp>1?1:0));
  const a=alive*inv(10,24,sp)*(1-i/(TN-1))*Math.min(1,i/2.5+.1);trP[j++]=_a.x+_d.x;trP[j++]=_a.y+_d.y;trP[j++]=_a.z+_d.z;trP[j++]=_a.x-_d.x;trP[j++]=_a.y-_d.y;trP[j++]=_a.z-_d.z;trA[kk++]=a;trA[kk++]=a}});trG.attributes.position.needsUpdate=trG.attributes.a.needsUpdate=true;
 const cq=ko.q[2],an=V(0,.235,-.075).applyQuaternion(cq).add(ko.p[2]),side=V(1,0,0).applyQuaternion(cq),bk=V(0,0,-1).applyQuaternion(cq),seg=.075*Math.max(.12,U.scl??1);j=0;
 for(let r=0;r<2;r++){const p=an.clone().addScaledVector(side,r?.035:-.035);for(let i=0;i<SN;i++){if(i){const vel=_a.copy(cs[Math.min(TN-1,i*2)].p).sub(cs[Math.min(TN-1,i*2-2)].p);if(vel.length()>1.5)vel.set(0,0,0);const d=_b.copy(vel).multiplyScalar(1.4/.017*.05).add(_c.set(-.55,-.4,-.12)).addScaledVector(bk,i<3?.8:.3),f=w*7-i*.55+r*1.7;d.y+=Math.sin(f)*.42*Math.min(1,i/5);d.z+=Math.cos(f*.8)*.45*Math.min(1,i/5);d.normalize().multiplyScalar(seg);p.add(d);p.y=Math.max(p.y,.04)}
   const wd=.05*(1-.35*i/SN),sd=_c.copy(side).multiplyScalar(.6).add(_d.set(0,.55*Math.sin(w*5-i*.4+r),.4)).normalize().multiplyScalar(wd);for(const s of[1,-1]){scP[j++]=p.x+sd.x*s;scP[j++]=p.y+sd.y*s;scP[j++]=p.z+sd.z*s}}}
 scG.attributes.position.needsUpdate=true;scG.computeVertexNormals()}
/* after-images */
export function updGhosts(k,gs=ghosts){for(const g of gs){const h=k.hist[k.find(now()-g.k*.03)],d=h?h.o.c.distanceTo(k.out.c):0,on=k.vis&&k.speed>10&&d<4&&d>.1;g.m.visible=on;if(on){g.bones.forEach((b,i)=>{b.matrix.compose(h.o.p[i],h.o.q[i],_one);b.matrixWorldNeedsUpdate=true});g.m.material.uniforms.uA.value=.55*(1-g.k/4.2)*inv(10,20,k.speed)}}}
const _sm=new THREE.Matrix4(),_t1=new THREE.Matrix4();
export function smear(f,c,prev){const d=V().copy(c).sub(prev),sp=d.length()/.012;if(sp<10||sp>200)return;d.normalize();const k=1+.5*inv(10,42,sp),q=1/Math.sqrt(k),e=k-q;
 _sm.set(q+e*d.x*d.x,e*d.x*d.y,e*d.x*d.z,0,e*d.y*d.x,q+e*d.y*d.y,e*d.y*d.z,0,e*d.z*d.x,e*d.z*d.y,q+e*d.z*d.z,0,0,0,0,1);_sm.multiply(_t1.makeTranslation(-c.x,-c.y,-c.z)).premultiply(_t1.makeTranslation(c.x,c.y,c.z));for(const b of f.bones)b.matrix.premultiply(_sm)}

/* sheets swept by the real path of each fist and foot */
const AN=15,ARCS=[['a','haL',.24,.21,0],['a','haR',.24,.21,0],['k','haL',.08,.11,1],['k','haR',.08,.11,1],['k','ftL',.06,.15,1],['k','ftR',.06,.15,1]];/* kd: paints every sheet in one style instead of each limb's own */
export const mkArc=kd=>{const arcP=new Float32Array(ARCS.length*AN*6),arcA=new Float32Array(ARCS.length*AN*2),arcG=new THREE.BufferGeometry();
const uv=[],k=[],ix=[];ARCS.forEach((a,r)=>{for(let i=0;i<AN;i++){uv.push(i/(AN-1),0,i/(AN-1),1);k.push(kd??a[4],kd??a[4]);if(i<AN-1){const b=(r*AN+i)*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}});arcG.setAttribute('position',new THREE.BufferAttribute(arcP,3));arcG.setAttribute('al',new THREE.BufferAttribute(arcA,1));arcG.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));arcG.setAttribute('kd',new THREE.Float32BufferAttribute(k,1));arcG.setIndex(ix);
const arcM=new THREE.Mesh(arcG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:0}},vertexShader:`attribute float al,kd;varying float vA,vK;varying vec2 vU;void main(){vU=uv;vA=al;vK=kd;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float vA,vK;varying vec2 vU;uniform float uT;${NOISE}void main(){float e=abs(vU.y*2.-1.);vec3 c;float a;if(vK>7.5){float n=n3(vec3(vU.x*3.-uT*5.,vU.y*4.,9.));a=step(vU.x*.95+e*.25,n*.4+.6);c=e<.3?vec3(1.9,1.7,1.15):e<.62?vec3(1.5,1.,.2):vec3(1.1,.5,.05);}
 else if(vK>6.5){float n=n3(vec3(vU.x*4.-uT*6.,vU.y*6.,8.));a=step(vU.x*.95+e*.2,n*.45+.58);c=e<.16?vec3(1.3,1.15,.7):step(.5,fract(vU.x*4.+vU.y*1.4))>.5?vec3(.95,.07,.07):vec3(.1,.6,.2);}
 else if(vK>5.5){float n=n3(vec3(vU.x*3.-uT*6.,vU.y*5.,7.)),l=abs(fract(vU.y*6.)-.5);a=step(vU.x*.95+e*.15,n*.45+.6)*step(l,.33);c=l<.12?vec3(1.):mix(vec3(.98,.68,.3),vec3(.2,.95,.65),smoothstep(.15,.7,vU.x));}
 else if(vK>4.5){float n=n3(vec3(vU.x*4.-uT*8.,vU.y*7.,3.));a=step(vU.x*.95+e*.2,n*.45+.6);c=e<.22?vec3(1.,.86,.74):vec3(.95,.05,.035);}
 else if(vK>3.5){float t=floor(uT*22.),n=n3(vec3(vU.x*9.,vU.y*2.,t*3.7)),l=abs(vU.y-.5-.42*(n-.5)*2.);a=step(vU.x*.9+l*.9,.62)*step(l,.2+.2*(1.-vU.x));c=l<.05?vec3(1.5,1.3,1.6):l<.12?vec3(1.,.3,1.7):vec3(.42,.04,.85);}
 else if(vK>2.5){float st=fract(vU.y*1.7+.25);float n=n3(vec3(vU.x*4.-uT*10.,vU.y*9.,6.));a=step(vU.x*.95+e*.15,n*.5+.58);c=st<.45?vec3(.95,.045,.04):st<.78?vec3(1.15,.58,.08):vec3(.95,.84,.62);}
 else if(vK>1.5){float n=n3(vec3(vU.x*6.-uT*7.,vU.y*5.,4.));a=step(vU.x*1.02+e*.3,n*.45+.6);float r=abs(fract(vU.x*5.-uT*3.)-.5);c=mix(vec3(.95,.62,.14),vec3(.2,1.15,1.6),step(.24,r));if(e<.2)c=vec3(1.3,1.5,1.5);}
 else if(vK>.5){float st=fract(vU.y*3.+vU.x*.6);float n=n3(vec3(vU.x*5.-uT*9.,vU.y*12.,2.));a=step(vU.x*.95+e*.18,n*.55+.55);c=st<.36?vec3(1.25,.09,.42):st<.68?vec3(.88,.82,.68):vec3(.28,.78,.56);}
 else{float ro=vU.y*2.5,cx=vU.x*4.5+vU.y*1.6+h3(vec3(floor(ro),3.,1.))*.7,h=h3(vec3(floor(cx),floor(ro),4.)),ed=min(min(fract(cx),1.-fract(cx))*.6,min(fract(ro),1.-fract(ro)));a=step(vU.x*1.1+e*.2,h*.75+.35)*step(.05+.2*vU.x,ed+.04);float heat=1.-vU.x;c=heat+h*.5>1.05?vec3(1.5,.72,.2):heat+h*.5>.72?vec3(.95,.30,.06):vec3(.15,.17,.22);}
 a*=smoothstep(.0,.35,vA);if(a<.02)discard;gl_FragColor=vec4(c,a*.94);}`}));arcM.frustumCulled=false;arcM.renderOrder=4;scene.add(arcM);return{arcG,arcP,arcA,mesh:arcM}};const arc0=mkArc();
const AP=Array.from({length:AN},()=>V()),AC=Array.from({length:AN},()=>V());
/* A: {k,a} the fighters that swing; a side left out draws nothing */
export function updArcs(A,o_=arc0){const{arcG,arcP,arcA}=o_,w=now(),busy=x=>x&&x.vis&&x.striking;if(!(o_.mesh.visible=!!(busy(A.k)||busy(A.a))))return;let j=0,q=0;for(const[who,bn,off,wd]of ARCS){const act=A[who],b=B[bn];if(!busy(act)){j+=AN*6;for(let i=0;i<AN*2;i++)arcA[q++]=0;continue}for(let i=0;i<AN;i++){const ti=w-i*.0095;AP[i].copy(act.sample(ti,h=>act.swing&&bn==='haR'&&h.tip?h.tip.clone():h.o.p[b].clone().addScaledVector(_d.set(0,-1,0).applyQuaternion(h.o.q[b]),off)));AC[i].copy(act.at(ti))}let alive=act.vis&&act.striking?1:0;
  for(let i=0;i<AN;i++){const c=AP[i],n=AP[Math.min(i+1,AN-1)],pv=AP[Math.max(i-1,0)],st=c.distanceTo(n);if(st>1.3)alive=0;const sp=pv.distanceTo(n)/(i===0||i===AN-1?.0095:.019),own=sp-AC[i].distanceTo(AC[Math.min(i+1,AN-1)])/.0095*.75;
   _a.copy(pv).sub(n).normalize();_b.copy(camera.position).sub(c);_c.crossVectors(_a,_b).normalize().multiplyScalar(wd*(1-.55*i/AN)*(sp>.5?1:0));arcP[j++]=c.x+_c.x;arcP[j++]=c.y+_c.y;arcP[j++]=c.z+_c.z;arcP[j++]=c.x-_c.x;arcP[j++]=c.y-_c.y;arcP[j++]=c.z-_c.z;const al=alive*inv(who==='a'?6:8,who==='a'?14:18,own);arcA[q++]=al;arcA[q++]=al}}
 arcG.attributes.position.needsUpdate=arcG.attributes.al.needsUpdate=true;o_.mesh.material.uniforms.uT.value=w}

/* ── projectiles ── */
const crG=new THREE.TorusGeometry(.85,.085,8,40,PI*.95).rotateZ(PI*.025).scale(1,.62,1).rotateX(R).translate(0,0,-.35);
const cres=[0,1,2].map(()=>{const g=new THREE.Group();for(const[s,c]of[[1,'#ff2e84'],[.86,'#fff3dc'],[.74,'#8fe6c4']]){const m=new THREE.Mesh(crG,new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(s===1?2.4:1.3)}));m.scale.set(s,s,s);g.add(m)}g.visible=false;scene.add(g);return g});
const lastSlab=new Map();
export function updShots(list,dt){let n=0;for(const p of list){if(p.k==='crescent'){const g=cres[n++];if(!g)continue;g.visible=true;g.position.set(p.x,1.12+p.y,p.z);g.rotation.set(0,Math.atan2(p.fx,p.fz),.35);if(Math.random()<dt*70)sparks(g.position,1,{s:3,c:1,g:1})}
  else if(p.k==='pin'||p.k==='home'){if(Math.random()<dt*50)sparks(V(p.x,1.15,p.z),1,{s:2,c:2,g:1,size:.03})}
  else if(p.k==='tone'){if(Math.random()<dt*45)sparks(V(p.x,1.15,p.z),1,{s:3,c:3,g:1,size:.035})}
  else if(p.k==='orb'){if(Math.random()<dt*40)sparks(V(p.x,1.1,p.z),1,{s:3,c:5,g:1,size:.035})}
  else if(p.k==='seat'){if(Math.random()<dt*36)sparks(V(p.x,1,p.z),1,{s:3,c:6,g:1,size:.035})}
  else if(p.k==='gift'){if(Math.random()<dt*45)sparks(V(p.x,1,p.z),1,{s:3,c:8,g:2,size:.035})}
  else if(p.k==='glim'){if(Math.random()<dt*50)sparks(V(p.x,1.25+(p.y||0),p.z),1,{s:1.6,c:9,g:2,size:.04})}
  else if(p.k==='chord'){if(Math.random()<dt*45)sparks(V(p.x,1.15,p.z),1,{s:3,c:7,g:1,size:.035})}
  else if(p.k==='toy'){if(Math.random()<dt*50)sparks(V(p.x,.08,p.z),1,{s:3,c:4,up:2,size:.035});if(Math.random()<dt*24)dust(V(p.x,.05,p.z),1,{s:1.4,size:.35,up:1})}
  else{const q=lastSlab.get(p.id);if(!q||Math.hypot(p.x-q.x,p.z-q.z)>.55){lastSlab.set(p.id,{x:p.x,z:p.z});const a=Math.atan2(p.fz,p.fx);for(const s of[-1,0,1])raiseSlab(p.x-p.fz*s*.45,p.z+p.fx*s*.45,a+PI,rnd(.4,.62)*(s?.75:1.15),1.1,0,rnd(.8,1.15));dust(V(p.x,.1,p.z),4,{s:2.2,size:.6,up:3});sparks(V(p.x,.3,p.z),4,{s:6,dir:V(0,5,0)});chunks(V(p.x,.1,p.z),2,{s:2,up:6})}}}
 for(;n<3;n++)cres[n].visible=false}

/* ── the rings: everyday clothes, and what comes out. tA / tK run in the film's seconds; 99 = fully suited ── */
export function updForm(tA,tK,ao,ko,t){const fk=2.5*sm(inv(4.72,6.45,tK))-.1,fa=3.5*inv(-.2,1.15,tA)-.1,qk=inv(4.55,6.75,tK);U.fk.value=fk;U.fa.value=fa;const kv=kite.show,kc=fk<2.35&&kv,kh=fk>-.05&&kv;
 kiteC.mesh.visible=kiteC.inkM.visible=kc;kite.mesh.visible=kite.ink.visible=kh;const hd=inv(.72,1.3,fk);kHeadM.visible=hd>0&&kv;kHeadM.scale.setScalar(.8+.2*E.b(hd));cHead.visible=hd<1&&kv;for(const o of office)o.visible=cHead.visible;collar.visible=fk>.75&&kv;scarf.visible=fk>.95&&kv;U.scl=inv(.95,1.9,fk);fists.kR.visible=fk<.06&&kv;fists.kL.visible=fk<1&&kv;fists.gR.visible=fk>=.06&&kv;fists.gL.visible=fk>=1&&kv;
 const bl=Math.pow(Math.max(0,Math.sin(t*1.9+.6)),60);for(const{e}of eyes)e.scale.y=1-.9*bl;
 ringK.userData.gem.color.set('#ff2e84').multiplyScalar(.8+4*step(3.9,4.6,tK));ringA.userData.gem.color.set('#ff7a1e').multiplyScalar(.55+4*step(-1.2,-.3,tA));
 const av=anvil.show;fists.aL.visible=fa<.35&&av;fists.aR.visible=fa<2.3&&av;towel.visible=fa<1.5&&av;anvil.mesh.visible=anvil.ink.visible=av;anvil.at('head').children.forEach(m=>m.visible=av);
 for(const g of GEAR){const k=inv(g.t,g.t+.2,tA);g.m.visible=k>0&&av;if(k>0&&k<1){const e=E.o(k);g.m.position.copy(g.p0).addScaledVector(g.dir,(1-e)*.9);g.m.scale.copy(g.s0).multiplyScalar(lerp(.35,1,e));g.moved=1}else if(g.moved){g.m.position.copy(g.p0);g.m.scale.copy(g.s0);g.moved=0}}
 U.hot.value=step(-.6,-.3,tA)*(1-step(1.5,3,tA));
 const pOn=tA>-.6&&tA<1.3;plates.visible=pOn;if(pOn){const o=ringPos('A');for(let i=0;i<PN;i++){const t0=-.42+i*.021,u=inv(t0,t0+.55,tA);if(u<=0||u>=1){plates.setMatrixAt(i,_m.makeScale(0,0,0));continue}const b=B[PTO[i%PTO.length]],T_=ao.p[b].clone().addScaledVector(V(0,-1,0).applyQuaternion(ao.q[b]),.3),a=i*2.4+u*5,k=Math.sin(PI*u),p=o.clone().lerp(T_,sm(u)).add(V(Math.cos(a)*k*1.25,k*(.5+.7*hash(i)),Math.sin(a)*k*1.25));_q.setFromEuler(new THREE.Euler(u*9+i,u*7,i));const s=(.35+.65*k)*(.6+.8*hash(i+5));plates.setMatrixAt(i,_m.compose(p,_q,V(s,s,s)))}plates.instanceMatrix.needsUpdate=true}
 const wOn=qk>0&&qk<1;weave.visible=wOn;if(wOn){const o=fk<.06?ringPos('K'):ko.p[B.haR].clone(),c=ko.c;let j=0;for(let r=0;r<WN_;r++){const pt=u=>{const y=c.y-.92+(.5+.5*Math.sin(r*2.1+u*5.2))*1.85,a=r*2.4+(r%2?-1:1)*u*11+t*1.2,R_=(.6-.24*qk)*Math.pow(Math.max(0,Math.sin(PI*u)),.6)+.12;return o.clone().lerp(V(c.x+Math.cos(a)*R_,y,c.z+Math.sin(a)*R_),sm(inv(0,.22,u)))};
   for(let i=0;i<WS;i++){const s=i/(WS-1),u=clamp(qk*1.55-r*.03-s*.42),p=pt(u),n=pt(clamp(u+.01));_a.copy(n).sub(p).normalize();_b.copy(camera.position).sub(p).normalize();_c.crossVectors(_a,_b).normalize().multiplyScalar((.026+.016*(r%3))*Math.min(1,Math.sin(PI*s)*4)*(u>0&&u<1?1:0));wvP[j++]=p.x+_c.x;wvP[j++]=p.y+_c.y;wvP[j++]=p.z+_c.z;wvP[j++]=p.x-_c.x;wvP[j++]=p.y-_c.y;wvP[j++]=p.z-_c.z}}wvG.attributes.position.needsUpdate=true}}

export function updFx(dt){const w=now(),k=Math.exp(-dt*9);fx.ab*=k;fx.blur*=k;fx.hit*=Math.exp(-dt*13);fx.shake*=Math.exp(-dt*7);fx.lines*=Math.exp(-dt*6);fx.flash*=Math.exp(-dt*5);fx.gust*=Math.exp(-dt*1.4);fx.poster=Math.max(0,fx.poster-dt);
 pU.uW.value=w;cyU.uT.value=w;SMK.flush();SPK.flush();drums.upd();caps.upd();rocks.upd();
 for(const o of RING.l){const x=(w-o.w)/o.d;o.m.visible=x>=0&&x<1;if(o.m.visible){const r=o.r*E.o(x)+.05;o.m.scale.set(r,8+r*.8,r);o.m.position.y=o.y+(8+r*.8)*.05;o.m.material.uniforms.uA.value=(1-x)**1.5}}
 for(const o of DOME.l){const x=(w-o.w)/o.d;o.m.visible=x>=0&&x<1;if(o.m.visible){o.m.scale.setScalar(o.r*E.o(x)+.05);o.m.material.uniforms.uA.value=(1-x)**1.5}}
 for(const o of STAR.l){const x=(w-o.w)/o.d;o.m.visible=x>=0&&x<1;if(o.m.visible){o.m.quaternion.copy(camera.quaternion);o.m.rotateZ(o.rot);o.m.scale.setScalar(o.r*(.42+.42*E.o(x)));o.m.material.uniforms.uA.value=1-x*x}}
 for(let i=0;i<slab.length;i++){const s=slab[i];if(!s)continue;const x=w-s.w,u=x<0?0:E.b(inv(0,.16,x))*(1-sm(inv(s.life,s.life+.7,x)));_q.setFromAxisAngle(V(0,1,0),-s.a).multiply(_q2.setFromAxisAngle(V(0,0,1),s.tl*u));_m.compose(_a.set(s.x,s.s.y*.5*u-(1-u)*.8,s.z),_q,_b.copy(s.s).multiplyScalar(u?1:0));slabs.setMatrixAt(i,_m)}slabs.instanceMatrix.needsUpdate=true;
 U.ec.value.forEach((v,i)=>{const c=CR[i];c?v.set(c.x,c.z,c.r,E.o(inv(0,.12,w-c.w))*.999*(1-inv(14,20,w-c.w))+.001):v.set(0,0,0,0)})}
export function clearFx(){CR.length=0;slab.length=0;sli=0;for(let i=0;i<SL;i++)slabs.setMatrixAt(i,_m.makeScale(0,0,0));lastSlab.clear()}
owner.id=null;
