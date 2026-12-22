// The renderer's front door: takes an interpolated match view, draws one frame. Never writes to the simulation.
import * as THREE from 'three';
import {V,PI,R,clamp,lerp,inv,step,rnd,damp,REDUCED} from './math.js';
import {_a} from './rig.js';
import {renderer,scene,camera,C,skyU,sky,hemi,sun,SUN,DAY,DUSK,kLight,aLight,hitLight,U} from './gfx.js';
import {kite,anvil,lavaM,eyeMat} from './bodies.js';
import {glowM} from './city.js';
import {comp,msrt,lit,fin,bloom} from './post.js';
import {Actor,formTimes,H} from './anim.js';
import * as F from './fx.js';
import {updCam,cutCam,camYaw} from './camera.js';
export {camYaw};
const {fx}=F,_v=V(),_c0=C('#fff');
let A={kite:new Actor('kite'),anvil:new Actor('anvil')},dn=0,rage=0,cyA=0,last=null,by=[null,null];

/* ── quality: what each level costs ── */
const LV={low:{pr:.9,sh:1024,lit:false,bloom:true,msaa:0,ghost:true},med:{pr:1.25,sh:1536,lit:true,bloom:true,msaa:2,ghost:true},high:{pr:1.75,sh:3072,lit:true,bloom:true,msaa:4,ghost:true}};
let level='med',auto=true,scale=1,slow=0,cnt=0;
function apply(){const q=LV[level];lit.enabled=q.lit;lit.quality(level==='high');U.lq.value=level==='low'?1:0;bloom.enabled=q.bloom;if(msrt.samples!==q.msaa){msrt.samples=q.msaa;msrt.dispose()}if(sun.shadow.mapSize.x!==q.sh){sun.shadow.mapSize.set(q.sh,q.sh);sun.shadow.map?.dispose();sun.shadow.map=null}size()}
function size(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio,LV[level].pr)*scale;renderer.setPixelRatio(pr);renderer.setSize(w,h);comp.setPixelRatio(pr);comp.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
export function setQuality(q){auto=q==='auto';level=auto?'med':q;scale=1;slow=cnt=0;apply()}
addEventListener('resize',size);
/* automatic mode gives up resolution first, then whole effects */
function adapt(dt){if(!auto||dt<=0||dt>=.1)return;cnt++;if(dt>.0195)slow++;if(cnt>=80){if(slow>36){if(scale>.8)scale*=.88;else if(level==='med'){level='low';scale=1}else if(scale>.6)scale*=.88;else auto=false;apply()}slow=cnt=0}}
renderer.info.autoReset=false;
export const info=()=>({level,scale:renderer.getPixelRatio().toFixed(2),tris:stat.t,calls:stat.c});const stat={t:0,c:0};

export function resetMatch(){A={kite:new Actor('kite'),anvil:new Actor('anvil')};F.clearFx();F.resetPillars();cutCam();last=null;cyA=0;fx.poster=0;fx.flash=0}
const stand=(id,x,fxd,sn)=>({id,i:0,x,y:0,z:0,fx:fxd,fz:.35,vx:0,vy:0,vz:0,st:sn?'charge':'idle',sn:sn+1,F:0,f:0,mv:'',awake:0});
export function render(v,dt){adapt(dt);if(!v)v=last;if(!v)return;last=v;const rate=v.slow?.35:1,wd=dt*rate;fx.w+=wd;const w=fx.w;
 let fs=v.fs;if(v.title){const q=v.title.view;const port=q.startsWith('port:')?q.slice(5):null,sel=q==='kite'||q==='anvil';fs=port?[stand('kite',port==='kite'?0:60,.3,0),stand('anvil',port==='anvil'?0:60,.3,0)]:sel?[stand(q,-1.75,.75,1),stand(q==='kite'?'anvil':'kite',1.75,-.75,0)]:[stand('kite',q==='home'?-.75:-1.05,.8,0),stand('anvil',q==='home'?1.05:1.35,-.8,0)];if(sel)for(const f of fs)f.sn+=q==='kite'?10:20}
 const ks=fs.find(f=>f.id==='kite'),as=fs.find(f=>f.id==='anvil'),K=A.kite,N=A.anvil;by=[A[fs[0].id],A[fs[1].id]];
 const g={intro:v.intro,cine:v.cine};
 // whoever is being held is posed first, so the holder's hands can find them
 const first=as.st==='throwing'||v.cine&&v.cine.k==='anvil'?ks:as,second=first===ks?as:ks,one=(s,o)=>A[s.id].update(s,{...g,other:A[o.id].out.c.lengthSq()?A[o.id].info(o):null},w,wd);
 one(first,second);one(second,first);
 kite.show=K.vis;anvil.show=N.vis;K.striking=ks.st==='atk'||!!v.cine;N.striking=as.st==='atk'||!!v.cine;
 if(K.hist.length>2)F.smear(kite,K.out.c,K.at(w-.012));
 // events that belong to the drawn body rather than the simulation
 if(N.stepped&&wd){const p=N.out.p[N.steps%2?12:15];F.dust(V(p.x,.05,p.z),4,{s:2,size:.45,up:1});fx.shake=Math.max(fx.shake,.018)}
 for(const s of fs){if(s.st==='charge'&&!v.title&&Math.random()<dt*46){const a=rnd(0,2*PI),r=rnd(.7,1.5);F.sparks(V(s.x+Math.cos(a)*r,rnd(.05,.4),s.z+Math.sin(a)*r),1,{s:.6,dir:V(-Math.cos(a)*2,5,-Math.sin(a)*2),g:-6,life:1.3,c:s.id==='kite'?1:0,size:.06})}
  if(s.awake&&Math.random()<dt*22)F.sparks(V(s.x+rnd(-.5,.5),s.y+rnd(.3,1.9),s.z+rnd(-.5,.5)),1,{s:1.5,g:-5,life:1.4,c:s.id==='kite'?1:0});
  if(s.st==='dash'&&s.side===0&&s.y<.1&&Math.random()<dt*40)F.dust(V(s.x-s.fx*.4,.05,s.z-s.fz*.4),1,{s:1.2,size:.55,up:1})}
 if(Math.random()<dt*7)F.motes();
 if(v.cine&&v.cine.k==='kite'){const c=v.cine,f=c.F;cyA=step(6,58,f)*(1-step(168,186,f));F.cyclone(N.out.c,cyA)}else{cyA=damp(cyA,0,6,dt);F.cyclone(null,cyA)}
 const T=v.intro!=null?formTimes(v.intro):{tA:99,tK:99};
 updCam({a:fs[0],b:fs[1],A,cine:v.cine,intro:v.intro,ko:v.ko,win:v.win,title:v.title},w,dt);
 F.updForm(T.tA,T.tK,N.out,K.out,w);F.updTrails(K);F.updGhosts(K);F.updArcs({k:K,a:N});F.updShots(v.pj||[],wd);
 light(v,ks,as,T,w,dt);F.updFx(wd);post(v,w,dt);
 renderer.info.reset();comp.render();stat.t=renderer.info.render.triangles;stat.c=renderer.info.render.calls}

function light(v,ks,as,T,w,dt){const K=A.kite,N=A.anvil,awake=ks.awake||as.awake;dn=damp(dn,v.cine?.85:awake?1:0,2.2,dt);rage=damp(rage,as.awake?1:v.cine?.k==='anvil'?.6:as.st==='charge'?.35:0,5,dt);
 U.rage.value=rage;U.time.value=w;U.kglow.value=damp(U.kglow.value,ks.awake||v.cine?.k==='kite'?1.7:ks.st==='charge'?1.5:.9,6,dt);lavaM.color.set('#ff7a1e').multiplyScalar(1.1+rage*1.6);eyeMat.color.set('#c9a878').lerp(_c0.set('#ff9a3c').multiplyScalar(1.3+rage*1.8),step(-.7,-.1,T.tA));
 const nr=Math.min(camera.position.distanceTo(N.out.c),camera.position.distanceTo(K.out.c));U.ow.value=clamp(nr*Math.tan(camera.fov*PI/360)*.0052,.003,.02);
 sky.position.copy(camera.position);skyU.uT.value=w;skyU.uStorm.value=.8*dn;skyU.uN.value=dn;
 const mid=_v.copy(N.out.c).lerp(K.out.c,.5);mid.y=0;const sz=13;sun.target.position.copy(mid);sun.position.copy(mid).addScaledVector(SUN,70);const sc=sun.shadow.camera;if(sc.right!==sz){sc.left=sc.bottom=-sz;sc.right=sc.top=sz;sc.near=1;sc.far=140;sc.updateProjectionMatrix()}
 scene.fog.color.copy(DAY.hz).lerp(DUSK.hz,dn);F.pU.uFogC.value.copy(scene.fog.color);F.pU.uTint.value.copy(DAY.tint).lerp(DUSK.tint,dn);sun.color.copy(DAY.sun).lerp(DUSK.sun,dn);sun.intensity=lerp(3.1,2,dn);hemi.color.copy(DAY.sky).lerp(DUSK.sky,dn);hemi.groundColor.copy(DAY.gr).lerp(DUSK.gr,dn);hemi.intensity=lerp(1.36,1.2,dn);U.nt.value=dn;glowM.color.setScalar(lerp(.92,2.1,dn));U.gust.value=.12+.6*cyA+fx.gust;
 lit.c.uSh.value.setRGB(lerp(.36,.26,dn),lerp(.38,.26,dn),lerp(.48,.4,dn));lit.c.uK.value.setRGB(lerp(.4,.6,dn),lerp(.3,.24,dn),lerp(.14,.09,dn));
 kLight.position.copy(K.out.c).add(_a.set(0,.1,.5));kLight.intensity=dn*.9+(ks.st==='charge'?.9:0)+1.8*step(4.6,4.9,T.tK)*(1-step(6,6.4,T.tK));aLight.position.copy(N.out.c).add(_a.set(0,.2,.9));aLight.intensity=dn*(.5+.8*rage)+(as.st==='charge'?2.5:0)+6*step(-.5,-.2,T.tA)*(1-step(1.1,1.5,T.tA));hitLight.intensity=fx.hit*(4+4*dn)*(REDUCED?.3:1)}
function post(v,w){const u=fin.uniforms;_v.copy(fx.bp).project(camera);u.uC.value.set(clamp(_v.x*.5+.5,.1,.9),clamp(_v.y*.5+.5,.1,.9));u.uAb.value=(level==='high'?.1:0)+(fx.ab>.01?fx.ab:0);u.uB.value=REDUCED||fx.blur<.01?0:Math.min(fx.blur,1.1);u.uT.value=w;u.uAs.value=camera.aspect;
 u.uL.value=Math.min(1,fx.lines)*(REDUCED?.3:1);u.uI.value=!REDUCED&&fx.poster>0?1:0;u.uV.value=fx.pal;u.uF.value=fx.flash*(REDUCED?.4:1)}

/* ── simulation events → effects ── */
const tint=id=>id==='kite'?1:0,smoke=(p,n=14)=>{F.dust(p,n,{s:3.4,size:.6,up:2,r:.4,life:.8});F.sparks(p,10,{s:7,c:1})};
export function event(e,g){const id=e.i!=null?g.fs[e.i].id:null,p=e.x!=null?V(e.x,e.y??.1,e.z):null,f=e.i!=null?g.fs[e.i]:null,dir=f?V(f.fx,.25,f.fz).multiplyScalar(7):null;
 switch(e.k){
 case'hit':F.impact(p,[0,.62,1.0,1.7][e.p],{c:tint(id),dir});if(e.p>2){F.dome(p,2.2,.4,tint(id));fx.kick=1;fx.lines=.8}if(e.dmg>=90){fx.poster=.05;fx.pal=1-tint(id)}break;
 case'block':F.star(p,.45,1-tint(id));F.sparks(p,8+4*e.p,{s:8,c:1-tint(id)});fx.shake=Math.max(fx.shake,.025*e.p);F.dust(V(p.x,.05,p.z),3*e.p,{s:3,size:.5});break;
 case'armor':F.impact(p,.8,{c:0});F.dome(p,1.5,.3);break;
 case'parry':F.impact(p,1.1,{c:tint(id)});F.dome(p,2.6,.45,tint(id));F.shock(V(p.x,.05,p.z),4,.5);fx.lines=.7;break;
 case'clash':F.impact(p,1.9);F.dome(p,4,.5);F.shock(V(p.x,.05,p.z),7,.6);fx.poster=.05;fx.pal=1;fx.lines=1;fx.gust=.6;break;
 case'break':F.impact(p,1.5,{c:1});F.chunks(p,10,{s:5,size:.6});break;
 case'slam':F.groundHit(e.x,e.z,e.r);break;
 case'fall':F.dust(V(e.x,.05,e.z),14,{s:4,size:.75});F.chunks(V(e.x,.05,e.z),4,{s:3,up:3,size:.7});fx.shake=Math.max(fx.shake,e.id==='anvil'?.12:.05);break;
 case'landed':F.dust(V(e.x,.05,e.z),e.id==='anvil'?12:5,{s:3,size:.6,up:1});if(e.id==='anvil')fx.shake=Math.max(fx.shake,.05);break;
 case'jump':case'dash':F.dust(V(e.x,.05,e.z),e.y>.2?0:7,{s:3,size:.55,up:1.2});break;
 case'pillar':F.breakPillar(e.n);F.impact(p,2,{c:0});fx.poster=.05;fx.pal=1;fx.kick=1;break;
 case'edge':F.dust(p,10,{s:3});break;
 case'shot':if(e.kind==='wave')F.groundHit(e.x+f.fx,e.z+f.fz,1.2);else F.star(p,.6,1);break;
 case'sub':case'vanish':smoke(p,18);break;case'appear':smoke(p,10);break;
 case'awaken':F.dome(p,7,.8,tint(id));F.shock(V(e.x,.05,e.z),11,.8);F.groundHit(e.x,e.z,2.2);fx.flash=.35;fx.lines=1.2;fx.gust=1.3;fx.kick=1;break;
 case'ult':fx.flash=.45;fx.lines=1.4;fx.kick=1;break;
 case'chit':{const o=by[e.v],q=o.out.c.clone(),ground=q.y<1.3&&(e.last||e.kind==='anvil'&&e.n>0);F.impact(q,e.last?2.4:e.p*.65,{c:tint(id)});F.dome(q,e.last?6:2.2,.5,tint(id));if(ground)F.groundHit(q.x,q.z,e.last?4:1.8);if(e.last||e.p>2){fx.poster=.066;fx.pal=1-tint(id)}if(e.last){fx.flash=.5;fx.gust=1.3}fx.lines=.8;break}
 case'ko':fx.lines=1.4;fx.kick=1.5;if(e.why==='ko'){fx.flash=.4;fx.poster=.08;fx.pal=1}break;
 case'reset':cutCam();F.clearFx();break}}
/* roster portraits are photographed from the real models at start-up */
export function faces(){const o={},c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d'),e=renderer.domElement;for(const id of['kite','anvil']){for(let i=0;i<14;i++)render({title:{view:'port:'+id}},.03);const h=A[id].out.p[3],k=id==='kite'?1:1.75;camera.position.set(h.x+.75*k,h.y+.06*k,h.z+1.55*k);camera.lookAt(h.x+.02,h.y-.03*k,h.z);camera.fov=30;camera.updateProjectionMatrix();camera.updateMatrixWorld();U.ow.value=.006*k;comp.render();const s=Math.min(e.width,e.height);x.drawImage(e,(e.width-s)/2,(e.height-s)/2,s,s,0,0,640,640);o[id]=c.toDataURL('image/jpeg',.86)}A={kite:new Actor('kite'),anvil:new Actor('anvil')};cutCam();return o}
/* compile every shader behind the loading screen, so the first hit does not stutter */
export async function warm(){const v={title:{view:'home'}};fx.w=1;const hid=[];scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});try{await renderer.compileAsync(scene,camera)}catch{}for(const o of hid)o.visible=false;const a=auto;auto=false;for(let i=0;i<3;i++){render(v,.016);await new Promise(r=>setTimeout(r))}auto=a}
export const debug={F,camera,scene,renderer,comp,THREE,get A(){return A}};
