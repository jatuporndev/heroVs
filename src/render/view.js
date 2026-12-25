// The renderer's front door: takes an interpolated match view, draws one frame. Never writes to the simulation.
import * as THREE from 'three';
import {V,PI,R,clamp,lerp,inv,step,rnd,damp,REDUCED} from './math.js';
import {_a} from './rig.js';
import {owner,renderer,scene,camera,C,skyU,sky,hemi,sun,SUN,DAY,DUSK,kLight,aLight,hitLight,U} from './gfx.js';
import {kite,anvil,lavaM,eyeMat,geoReady} from './bodies.js';
import * as Sp from './spindle.js';
import * as Go from './gong.js';
import * as Tp from './top.js';
import * as Co from './coil.js';
import * as Ch from './chair.js';
import * as Gt from './guitar.js';
import * as Er from './tree.js';
import * as Bu from './bulb.js';
import {SEG} from '../sim/game.js';
import {CHARS} from '../sim/moves.js';
import {glowM} from './city.js';
import {comp,msrt,lit,fin,bloom} from './post.js';
import {Actor,formTimes,slot,cinePlay,SEAMS,SY,DROPS} from './anim.js';
import * as F from './fx.js';
import {Twin} from './twin.js';
import {updCam,cutCam,camYaw,thumb} from './camera.js';
export {camYaw,thumb};
const {fx}=F,_v=V(),_c0=C('#fff');
const cast=()=>({kite:new Actor('kite'),anvil:new Actor('anvil'),spindle:new Actor('spindle'),gong:new Actor('gong'),top:new Actor('top'),coil:new Actor('coil'),chair:new Actor('chair'),guitar:new Actor('guitar'),tree:new Actor('tree'),bulb:new Actor('bulb')});owner.id='fx';const arcGong=F.mkArc(2),arcTop=F.mkArc(3),arcCoil=F.mkArc(4),arcChair=F.mkArc(5),arcGtr=F.mkArc(6),arcTree=F.mkArc(7),arcBulb=F.mkArc(8);owner.id=null;
const TW={};/* second bodies, by hero */let A2={};const second=id=>A2[id]??=new Actor(id,TW[id]??=new Twin(id));
let A=cast(),dn=0,rage=0,cyA=0,last=null,by=[null,null];

/* ── quality: what each level costs ── */
const LV={low:{pr:.9,sh:1024,lit:false,bloom:true,msaa:0,ghost:true},med:{pr:1.25,sh:1536,lit:true,bloom:true,msaa:2,ghost:true},high:{pr:1.75,sh:3072,lit:true,bloom:true,msaa:4,ghost:true}};
let level='med',auto=true,scale=1,slow=0,cnt=0;
function apply(){const q=LV[level];lit.enabled=q.lit;lit.quality(level==='high');U.lq.value=level==='low'?1:0;bloom.enabled=q.bloom;if(msrt.samples!==q.msaa){msrt.samples=q.msaa;msrt.dispose()}if(sun.shadow.mapSize.x!==q.sh){sun.shadow.mapSize.set(q.sh,q.sh);sun.shadow.map?.dispose();sun.shadow.map=null}size()}
/* a phone packs its few points densely, so it can afford more pixels for each */
const COARSE=matchMedia('(pointer:coarse)').matches;
function size(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio,LV[level].pr*(Math.min(w,h)<560?1.6:COARSE?1.3:1))*scale;renderer.setPixelRatio(pr);renderer.setSize(w,h);comp.setPixelRatio(pr);comp.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
export function setQuality(q){auto=q==='auto';level=auto?COARSE?'low':'med':q;scale=1;slow=cnt=0;apply()}
addEventListener('resize',size);
/* automatic mode gives up resolution first, then whole effects */
function adapt(dt){if(!auto||dt<=0||dt>=.1)return;cnt++;if(dt>.0195)slow++;if(cnt>=80){if(slow>36){if(scale>.8)scale*=.88;else if(level==='med'){level='low';scale=1}else if(scale>.6)scale*=.88;else auto=false;apply()}slow=cnt=0}}
renderer.info.autoReset=false;
export const info=()=>({level,scale:renderer.getPixelRatio().toFixed(2),tris:stat.t,calls:stat.c});const stat={t:0,c:0};

/* footfalls of whoever is walking in, for the sound */
export const steps=[];export {slot};
export function resetMatch(){steps.length=0;A=cast();A2={};F.clearFx();F.resetPillars();cutCam();last=null;cyA=0;fx.poster=0;fx.flash=0}
const stand=(id,x,fxd,sn)=>({id,i:0,x,y:0,z:0,fx:fxd,fz:.35,vx:0,vy:0,vz:0,st:sn?'charge':'idle',sn:sn+1,F:0,f:0,mv:'',awake:0});
/* calm: drawn less often on purpose, so its timing says nothing about the machine */
export function render(v,dt,calm){if(!calm)adapt(dt);if(!v)v=last;if(!v)return;last=v;const rate=v.slow?.35:1,wd=dt*rate;fx.w+=wd;const w=fx.w;
 let fs=v.fs;if(v.title){const q=v.title.view,port=q.startsWith('port:')?q.slice(5):null,{a='kite',b='anvil',lit=0}=v.title,sel=!port&&q!=='home'&&q!=='splash';
  fs=port?[stand(port,0,.3,0)]:sel?[a&&stand(a,-1.75,.75,lit!==1?1:0),b&&stand(b,1.75,-.75,lit===1?1:0)].filter(Boolean):[stand('kite',q==='home'?-.75:-1.05,.8,0),stand('anvil',q==='home'?1.05:1.35,-.8,0)];if(sel){const no=fs.filter(f=>!done.has(f.id));if(no.length){if(!no.every(f=>line[0]===f.id||line[1]===f.id||!line.includes(f.id)))need(no.map(f=>f.id));fs=fs.filter(f=>done.has(f.id));if(!fs.length)return}}if(!port)fs.forEach((f,i)=>{f.i=i});if(sel)for(const f of fs)f.sn+=10*(1+f.id.length)+f.i*3}
 // two of the same hero: the one who is not the player gets the second body
 const me=v.me||0,ti=fs[1]&&fs[0].id===fs[1].id?1-me:-1,tw=ti<0?null:second(fs[ti].id),body=tw?.body,K=A.kite,N=A.anvil,Q=A.spindle,O=A.gong,J=A.top,Z=A.coil,W_=A.chair,Y_=A.guitar,X_=A.tree,V_=A.bulb,ids=fs.map(f=>f.id);by=fs.map((f,i)=>i===ti?tw:A[f.id]);for(const k in A)if(!by.includes(A[k]))A[k].vis=false;for(const k in TW)if(TW[k]!==body)TW[k].hide();
 // whoever is being held is posed first, so the holder's hands can find them
 const hold=fs.find(f=>f.st==='throwing')||v.cine&&fs[v.cine.i]||fs[0],one=(s,o)=>by[s.i].update(s,{intro:v.intro,cine:v.cine,foe:o?.id,other:o&&by[o.i].out.c.lengthSq()?by[o.i].info(o):null},w,wd);Sp.startFrame();
 for(const s of fs)if(s!==hold)one(s,hold);one(hold,fs.find(f=>f!==hold));
 const T={tA:99,tK:99,tS:99};if(v.intro!=null)ids.forEach((id,i)=>{const q=formTimes(v.intro,id,ids[1-i]),k={kite:'tK',anvil:'tA',spindle:'tS'}[id];if(k)T[k]=q[k]});
 if(tw){kite.show=tw.id==='kite';anvil.show=tw.id==='anvil';Sp.dress(tw.form,tw.id==='spindle',tw.line);Go.dress(tw.form,tw.id==='gong',fs[ti].ec,tw.line);Tp.dress(tw.form,tw.id==='top',tw.ang,tw.line);Co.dress(tw.form,tw.id==='coil',tw.line);Ch.dress(tw.form,tw.id==='chair',tw.line);Gt.dress(tw.form,tw.id==='guitar',tw.line,tw.broke);Er.dress(tw.form,tw.id==='tree',tw.line,tw.drop);Bu.dress(tw.form,tw.id==='bulb',tw.line);F.updForm(T.tA,T.tK,tw.out,tw.out,w);body.sync(tw.vis)}
 kite.show=K.vis;anvil.show=N.vis;Sp.dress(Q.form,Q.vis,Q.line);Go.dress(O.form,O.vis,fs[by.indexOf(O)]?.ec,O.line);Tp.dress(J.form,J.vis,J.ang,J.line);Co.dress(Z.form,Z.vis,Z.line);Ch.dress(W_.form,W_.vis,W_.line);Gt.dress(Y_.form,Y_.vis,Y_.line,Y_.broke);Er.dress(X_.form,X_.vis,X_.line,X_.drop);Bu.dress(V_.form,V_.vis,V_.line);Er.lights[0].on=X_.vis&&X_.form==='hero';Er.lights[1].on=tw?.id==='tree'&&tw.vis&&tw.form==='hero';F.updForm(T.tA,T.tK,N.out,K.out,w);
 fs.forEach((f,i)=>{const o=by[i];o.striking=f.st==='atk'||!!v.cine&&(v.cine.k!=='bulb'||v.cine.i===i&&[14,...Bu.BLOWS].some(t=>v.cine.F>=t-1&&v.cine.F<t+9));if(o.id==='kite'&&o.vis&&o.hist.length>2)F.smear(o.body,o.out.c,o.at(w-.012))});
 // events that belong to the drawn body rather than the simulation
 for(const o of by)if(o.id==='anvil'&&o.vis&&o.stepped&&wd){const p=o.out.p[o.steps%2?12:15];F.dust(V(p.x,.05,p.z),4,{s:2,size:.45,up:1});fx.shake=Math.max(fx.shake,v.intro!=null?.05:.018)}
 for(const s of fs){if(s.st==='charge'&&!v.title&&Math.random()<dt*46){const a=rnd(0,2*PI),r=rnd(.7,1.5);F.sparks(V(s.x+Math.cos(a)*r,rnd(.05,.4),s.z+Math.sin(a)*r),1,{s:.6,dir:V(-Math.cos(a)*2,5,-Math.sin(a)*2),g:-6,life:1.3,c:tint(s.id),size:.06})}
  if(s.awake&&Math.random()<dt*22)F.sparks(V(s.x+rnd(-.5,.5),s.y+rnd(.3,1.9),s.z+rnd(-.5,.5)),1,{s:1.5,g:-5,life:1.4,c:tint(s.id)});
  if(s.st==='dash'&&s.side===0&&s.y<.1&&Math.random()<dt*40)F.dust(V(s.x-s.fx*.4,.05,s.z-s.fz*.4),1,{s:1.2,size:.55,up:1})}
 if(Math.random()<dt*7)F.motes();
 if(v.cine&&v.cine.k==='kite'){const c=v.cine,f=c.F;cyA=step(6,58,f)*(1-step(168,186,f));F.cyclone(by[1-c.i].out.c,cyA)}else{cyA=damp(cyA,0,6,dt);F.cyclone(null,cyA)}
 if(v.cine&&v.cine.k==='top'){const c=v.cine,f=c.F;cyA=step(26,70,f)*(1-step(192,212,f));F.cyclone(by[c.i].out.c,cyA,true)}
 seams(v,fs,ti,T,w,wd);
 // the intro shows the heavy one first, then the quick one; in a mirror match the second body goes where the change is not on show
 const pair=tw?(tw.id==='kite'?[tw,K]:[A[tw.id],tw]):by[1]&&slot(ids[0],ids[1])?[by[1],by[0]]:[by[0],by[1]||by[0]];
 if(v.intro!=null&&wd){const o=pair[v.intro<SEG?0:1];if(o.stepped)steps.push(o.id)}
 updCam({a:fs[me],b:fs[1-me],first:pair[0],second:pair[1],cine:v.cine,intro:v.intro,ko:v.ko,win:v.win,title:v.title},w,dt);
 F.updTrails(K);F.updGhosts(K);F.updArcs({k:K,a:N});if(tw?.id==='kite'){F.updTrails(tw,body.trail);F.updGhosts(tw,body.ghosts)}F.updArcs({k:O},arcGong);F.updArcs({k:J},arcTop);F.updArcs({k:Z},arcCoil);F.updArcs({k:W_},arcChair);F.updArcs({k:Y_},arcGtr);F.updArcs({k:X_},arcTree);F.updArcs({k:V_},arcBulb);if(body?.arc)F.updArcs({[tw.id==='anvil'?'a':'k']:tw},body.arc);tolls(v,fs,w);whirls(v,fs,w,wd);volts(v,fs,w,wd);seats(v,fs);gig(v,fs,w,wd);parcels(v,fs,w,wd);lamps(v,fs,w,wd);F.updShots(v.pj||[],wd);
 light(v,fs,ti,T,w,dt);F.updFx(wd);Sp.endFrame();post(v,w,dt);
 renderer.info.reset();comp.render();stat.t=renderer.info.render.triangles;stat.c=renderer.info.render.calls}

/* everything SPINDLE draws in the world besides herself */
const bloomed=[0,0];const at=(c,l,y,s)=>V(c.x+c.ax*l+c.az*s,y,c.z+c.az*l-c.ax*s);
function seams(v,fs,ti,T,w,wd){Sp.needles(v.title?[]:fs,v.pj||[],w,by.map(o=>o.out));let lead=false;fs.forEach((b,i)=>{if(b.id!=='spindle')return;const Q=by[i],o=Q.out,haL=o.p[6].clone(),haR=o.p[9].clone(),foe=fs[1-i],c=v.cine,cut=Q.vis&&b.st==='atk'&&b.F<30;if(i===ti)Q.body.sweep(cut,wd);else lead=cut;
  if(Q.wire&&foe)Sp.thread(haL,by[1-i].info(foe).chest,.013);
  if(T.tS>.45&&T.tS<1.95){const u=inv(.45,1.9,T.tS),p=o.c;for(let k=0;k<3;k++){const pts=[];for(let n=0;n<14;n++){const q=n/13,a=k*2.1+q*7+T.tS*9,R_=.62*(1-.35*u)*Math.min(1,q*4+.15);pts.push(haR.clone().lerp(V(p.x+Math.cos(a)*R_,Math.max(.05,p.y+.95-2*q*u),p.z+Math.sin(a)*R_),Math.min(1,q*5)))}Sp.coil(pts,.009)}}
  if(T.tS>=1.05&&T.tS<1.4&&!bloomed[i]){bloomed[i]=1;F.dome(o.c.clone(),2.4,.5,2);F.sparks(o.c.clone(),36,{s:9,c:2});F.star(haR,.8,2)}else if(T.tS<1)bloomed[i]=0;
  if(c&&c.k==='spindle'&&c.i===i){const f=c.F,vl=cinePlay(c).v,mid=at(c,vl.l,SY+.05,0);
   SEAMS.forEach(([a,y0,y1,t])=>{const u=inv(t-6,t+7,f),off=inv(190,202,f);if(u<=0||off>=1)return;const L=7.2,p0=at(c,vl.l-Math.cos(a)*L,y0,-Math.sin(a)*L),p1=at(c,vl.l+Math.cos(a)*L,y1,Math.sin(a)*L),r=.016+.02*step(172,186,f);
    Sp.thread(p0.clone().lerp(mid,off),u<.5?p0.clone().lerp(mid,u*2):mid,r);if(u>.5)Sp.thread(mid,mid.clone().lerp(p1,(u*2-1)*(1-off)),r)});
   if(f>50&&f<196)Sp.thread(haL,mid,.011,f<150?.35:0)}});
 Sp.sweep(lead,wd)}

/* GONG's rings of sound, her change of clothes and the great gong */
const rung=[0,0];
function tolls(v,fs,w){fs.forEach((f,i)=>{if(f.id!=='gong'||v.intro==null)return;const o=by[i],t=formTimes(v.intro,'gong',fs[1-i]?.id).tS,k=t<1.05?0:t<1.95?1:2,d=V(f.fx,0,f.fz);if(k>rung[i]&&t<2.6){if(k===1){F.dome(o.out.c.clone(),2.4,.5,3);F.sparks(o.out.c.clone(),36,{s:9,c:3});F.star(o.out.p[9],.8,3)}else for(let n=0;n<3;n++)Go.wave(o.out.p[6].clone(),d.clone().multiplyScalar(1.6),1.5+n*.5,w,.6,n*.09)}rung[i]=k});Go.great(v.cine);Go.sound(v.pj||[],w)}

/* TOP's whirl, the dust it lifts, the change of clothes and the toys on the floor */
const spun=[0,0];
function whirls(v,fs,w,wd){for(let i=0;i<2;i++){const f=fs[i],o=by[i],on=f&&f.id==='top'&&o.vis,k=on?o.wh:0,c=on&&v.cine?.k==='top'&&v.cine.i===i;Tp.whirl(i,o,k,w,c?1.25:1);if(!on||k<.3||!wd)continue;const g=o.root.y<.9;
  if(Math.random()<wd*34*k)F.sparks(V(o.root.x,g?.06:o.root.y+.1,o.root.z),1,{s:6,c:4,up:1,size:.04});if(g&&Math.random()<wd*(c?22:20)*k)F.dust(V(o.root.x,.05,o.root.z),1,{s:c?6:3.4,size:c?.8:.5,up:1.2,r:.5});
  if(c&&v.cine.F>190&&v.cine.F<207&&Math.random()<wd*60){F.chunks(V(o.root.x,.1,o.root.z),1,{s:5,up:7});fx.shake=Math.max(fx.shake,.12)}
  if(v.intro!=null){const t=formTimes(v.intro,'top',fs[1-i]?.id).tS,n=t<1.1?0:t<1.97?1:2;if(n>spun[i]&&t<2.6){F.dome(o.out.c.clone(),n===1?1.8:2.8,.5,4);F.sparks(o.out.c.clone(),n===1?16:40,{s:9,c:4});if(n===2)F.shock(V(o.root.x,.05,o.root.z),4,.5)}spun[i]=n}}
 if(v.intro==null)spun[0]=spun[1]=0;Tp.shots(v.pj||[],w)}

/* COIL's current: over his hair, from hand to victim, the charges he has left, and the bolt that changes his clothes */
const lit_=[0,0],marks=[null,null];
function volts(v,fs,w,wd){const who=fs.map((f,i)=>{if(f.id!=='coil')return null;const o=by[i],foe=by[1-i],t=v.intro!=null?formTimes(v.intro,'coil',fs[1-i]?.id).tS:99,M=f.st==='atk'?CHARS.coil.moves[f.mv]:null,c=v.cine?.k==='coil'&&v.cine.i===i?v.cine.F:-1,near_=M&&f.F>M.s-7&&f.F<M.s+M.a+4,q={o,foe,n:v.cine||v.intro!=null||v.title||!foe?0:f.ch||0,k:0,hand:0,to:null};
  if(v.intro!=null){const n=t<1.03?0:t<1.95?1:2;if(n>lit_[i]&&t<2.6){const p=o.out.c,h=o.out.p[3];if(n===1){Co.strike(h.x,h.y+.3,h.z,w,.13,4,.34);F.shock(V(p.x,.05,p.z),5,.6);F.groundHit(p.x,p.z,.55);fx.flash=Math.max(fx.flash,.35)}F.dome(p.clone(),n===1?2.6:2,.5,5);F.sparks(p.clone(),n===1?44:20,{s:9,c:5})}lit_[i]=n;if(t>.3&&t<1.03)q.hand=.5+.5*inv(.4,1,t);q.k=n===1?1:n?.35:0}
  else{lit_[i]=0;q.k=o.vis?f.st==='charge'||f.st==='awaken'?1:f.awake?.6:.16+.14*q.n:0;if(o.vis)q.hand=f.st==='charge'?1:near_?M.zap?1.3:.8:0;
   if(o.vis&&M&&M.zap&&!M.sky&&foe&&f.con>1&&f.F>=M.s-1&&f.F<M.s+M.a+6)q.to=foe.info(fs[1-i]).chest;
   if(M&&f.mv==='B'&&f.F>=6&&f.F<14){q.dash=1;if(wd)F.sparks(o.out.c.clone(),2,{s:5,c:5,g:1})}}
  if(c>=0){q.k=c>40?1:.4;q.hand=c>12&&c<28||c>44&&c<206?1:0;if(c>16&&c<28&&foe)q.to=foe.out.p[2]}
  return q});
 Co.currents(who,v.pj||[],w);fs.forEach((f,i)=>{const m=marks[i];if(!m)return;if(w-m.w>.5||f.mv!=='SK'){marks[i]=null;return}if(wd&&Math.random()<wd*70){const a=rnd(0,2*PI);F.sparks(V(m.x+Math.cos(a)*.8,.06,m.z+Math.sin(a)*.8),1,{s:1.4,c:5,up:3,size:.05})}})}

/* CHAIR: her change of clothes, and the chairs that rain in the finisher */
const sat=[0,0];function seats(v,fs){fs.forEach((f,i)=>{if(f.id!=='chair'||v.intro==null)return;const o=by[i],t=formTimes(v.intro,'chair',fs[1-i]?.id).tS,n=t<1?0:t<1.95?1:2,c=o.out.c;if(n>sat[i]&&t<2.6){F.dome(c.clone(),n===1?2.5:2,.5,6);F.sparks(c.clone(),n===1?40:22,{s:9,c:6});if(n===1)F.shock(V(c.x,.05,c.z),4.5,.55)}if(t>2.25&&t<2.4&&sat[i]===2){n===2&&F.groundHit(c.x+f.fx*.9,c.z+f.fz*.9,.9);sat[i]=3}else if(sat[i]!==3||t<1)sat[i]=n});Ch.pile(v.cine,v.cine?.vk==='anvil'?.5:.24)}

/* GUITAR: what is heard is seen. The change of clothes, the riff, the sparks of the knee slide, the five chords and the end of the guitar */
const sung=[0,0],hole=o=>V(0,0,.1).applyQuaternion(o.body.seat.quaternion).add(o.body.seat.position);let gigF=0;
function gig(v,fs,w,wd){fs.forEach((f,i)=>{if(f.id!=='guitar')return;const o=by[i];if(!o.vis)return;const c=o.out.c,d=V(f.fx,0,f.fz);
  if(v.intro!=null){const t=formTimes(v.intro,'guitar',fs[1-i]?.id).tS,n=t<.96?0:t<1.95?1:t<2.24?2:3;if(n>sung[i]&&t<2.6){const p=hole(o);if(n!==2){for(let k=0;k<3;k++)Gt.ring(p,d.clone().multiplyScalar(n===1?.5:1.6),1+k*.6,w,.6,k*.08);Gt.note(p,n===1?4:6,w);F.dome(c.clone(),n===1?1.8:2.8,.5,7);F.sparks(c.clone(),n===1?20:40,{s:8,c:7})}if(n===3)F.shock(V(c.x,.05,c.z),4.5,.55)}sung[i]=n;if(n===1&&wd&&Math.random()<wd*9)Gt.note(c,1,w,.8)}
  else{sung[i]=0;if(!wd||v.title)return;const M=f.st==='atk'?CHARS.guitar.moves[f.mv]:null,on=M&&f.F>=M.s&&f.F<M.s+M.a;
   if(on&&f.mv==='RF'){if(Math.random()<wd*16)Gt.ring(hole(o),d.clone().multiplyScalar(1.1),.75,w,.28);if(Math.random()<wd*12)Gt.note(hole(o),1,w,.8)}
   if(on&&f.mv==='B'){F.sparks(V(f.x-f.fx*.2,.05,f.z-f.fz*.2),2,{s:5,c:7,dir:V(-f.fx*4,2,-f.fz*4)});if(Math.random()<wd*40)F.dust(V(f.x,.05,f.z),1,{s:2,size:.5,up:1});if(Math.random()<wd*12)Gt.note(c,1,w)}
   if(f.st==='charge'&&Math.random()<wd*7)Gt.note(hole(o),1,w,.8)}});
 const c=v.cine;if(c&&c.k==='guitar'){for(const t of[70,88,106,124,142])if(gigF<t-6&&c.F>=t-6&&c.F<t){const o=by[c.i],p=hole(o),e=by[1-c.i].out.c.clone().sub(p);for(let k=0;k<2;k++)Gt.ring(p,e,1.1+k*.5,w,.16,k*.03);Gt.note(p,3,w)}gigF=c.F}else gigF=0;
 Gt.splinters(c);Gt.music(v.pj||[],w,camera)}

/* CHRISTMAS TREE: every present there is, held, thrown, waiting on the floor or falling out of the sky, and the star that arrives last */
const seen=new Map(),starry=[0,0],_q1=new THREE.Quaternion(),_e1=new THREE.Euler();
function parcels(v,fs,w,wd){Er.gifts.begin();const put=(k,x,y,z,s,rx=0,ry=0,rz=0)=>Er.gifts.add(k,_v.set(x,y,z),_q1.setFromEuler(_e1.set(rx,ry,rz)),s);
 fs.forEach((f,i)=>{if(f.id!=='tree')return;const o=by[i];
  if(o.vis&&o.box){const a=o.out.p[6],b=o.out.p[9],h=o.out;_a.copy(a).lerp(b,.5);const d=V(0,-1,0).applyQuaternion(h.q[6]).add(V(0,-1,0).applyQuaternion(h.q[9])).multiplyScalar(.09);_q1.setFromAxisAngle(d.clone().set(0,1,0),o.root.yaw);const civ=v.intro!=null;if(civ)_a.y-=.05;Er.gifts.add(civ?1:f.sn%3,_a.add(d),_q1,civ?.62:.72)}
  for(const b of f.gf||[]){let t=seen.get(b.id);if(t===undefined||t>w){if(seen.size>60)seen.clear();seen.set(b.id,t=w)}const u=Math.min(1,(w-t)/.2),k=.8*(u<1?u*(1+.9*(1-u)*Math.sin(u*3.1)*1.6):1+.035*Math.sin(w*8+b.id));put(b.id%3,b.x,.2*k,b.z,k,0,b.id*1.7,.03*Math.sin(w*8+b.id))}
  if(v.intro!=null){const t=formTimes(v.intro,'tree',fs[1-i]?.id).tS,n=t<.96?0:t<2.06?1:2;if(n>starry[i]&&t<2.5){const c=o.out.c;if(n===1){F.sparks(c.clone(),26,{s:7,c:8});F.dome(c.clone(),1.7,.4,8)}else{const h=o.out.p[3].clone();h.y+=.5;F.star(h,1.5,8);F.sparks(h,40,{s:8,c:8,g:5});F.shock(V(c.x,.05,c.z),4,.5);F.dome(c.clone(),2.8,.5,8)}}starry[i]=n;if(n===1&&t>1.6&&wd){const h=o.out.p[3];F.sparks(V(h.x,h.y+.5+o.drop,h.z),2,{s:2,c:8,g:2})}}else starry[i]=0});
 for(const p of v.pj||[])if(p.k==='gift'){const q=1-Math.max(0,p.l)/28;put(p.id%3,p.x,Math.max(.2,1.25-1.0*q*q+.35*Math.sin(q*3.1))+(p.y||0),p.z,.8,q*7,Math.atan2(p.fx,p.fz),0)}
 const c=v.cine;if(c&&c.k==='tree'&&c.F<190){const o=by[1-c.i].out.c,h=c.vk==='anvil'?2.1:1.65;DROPS.forEach((t,i)=>{if(c.F<t-15)return;const u=inv(t-15,t,c.F),q=inv(t,t+15,c.F),a=.5+i*1.31,r=(c.vk==='anvil'?1.15:.92)*q,s=1.05-.12*(i%2);put(i%3,o.x+Math.cos(a)*r,u<1?lerp(8,h,u*u):lerp(h,.2*s,q)+4*.45*q*(1-q),o.z+Math.sin(a)*r,s,(1-u)*2+q*(1-q)*3,a+i,(q<1?q*6.283:0)*(i%2?1:-1))})}
 Er.gifts.end()}

/* LIGHT BULB: the cord, the moment it comes on, the smoke when it is gone, and what is in the air */
const lamped=[0,0];
function lamps(v,fs,w,wd){for(let i=0;i<2;i++){const f=fs[i],o=by[i],on=f&&f.id==='bulb'&&o.vis;let c=null;if(on&&v.intro!=null){const t=formTimes(v.intro,'bulb',fs[1-i]?.id).tS,n=t<1?0:t<2.04?1:2,p=o.out.c;if(o.cord){c=o.cordAt??=V();if(t<1.1){const d=V(0,-1,0).applyQuaternion(o.out.q[9]);c.copy(o.out.p[9]).addScaledVector(d,.09)}c=V(c.x,c.y+(o.cord-1)**2*6,c.z)}
   if(n>lamped[i]&&t<2.6){if(n===1)F.sparks(c||p,10,{s:3,c:9});else{const h=o.out.p[3];F.dome(V(h.x,h.y+.2,h.z),3.4,.6,9);F.star(V(h.x,h.y+.3,h.z),1.5,9);F.sparks(V(h.x,h.y+.2,h.z),44,{s:8,c:9,g:2});F.shock(V(p.x,.05,p.z),5,.6);fx.flash=Math.max(fx.flash,.3)}}lamped[i]=n}else lamped[i]=0;
  if(on&&v.cine?.k==='bulb'&&v.cine.i===i&&v.cine.F>=36&&v.cine.F<62){const F_=v.cine.F;c=o.cordAt??=V();if(F_<50)c.copy(o.out.p[9]).addScaledVector(V(0,-1,0).applyQuaternion(o.out.q[9]),.09);c=V(c.x,c.y+(F_<43?((43-F_)/7)**2*2.5:F_>50?((F_-50)/12)**2*6:0),c.z)}
  if(on&&wd&&v.cine?.k==='bulb'&&v.cine.i===i&&v.cine.F>148&&v.cine.F<184&&Math.random()<wd*60){const a=rnd(0,2*PI),q=o.out.p[2];F.sparks(V(q.x+Math.cos(a)*1.5,q.y+rnd(-.6,.9),q.z+Math.sin(a)*1.5),1,{s:.4,dir:V(-Math.cos(a)*4,0,-Math.sin(a)*4),g:0,life:.35,c:9,size:.05})}
  if(on&&f.bo&&wd&&Math.random()<wd*4){const h=o.out.p[3];F.dust(V(h.x,h.y+.42,h.z),1,{s:.25,size:.1,up:1.5,r:.08,life:.7})}
  Bu.cord(i,c)}
 Bu.shots(v.pj||[],w)}

const GLOW={bulb:'#ffe0a0',tree:'#ffd24a',guitar:'#ffd9a0',chair:'#ff4a2e',coil:'#b44dff',top:'#ffb52e',gong:'#38d0ff',kite:'#ff3d92',anvil:'#ff7a22',spindle:'#b9e23a'},GONE={st:'gone',awake:0};
function light(v,fs,ti,T,w,dt){const ai=Math.max(0,fs.findIndex(f=>f.id==='anvil'))||(fs[0].id==='anvil'?0:fs.length-1),ki=1-ai,as=fs[ai],ks=fs[ki]||GONE,N=by[ai],K=by[ki]||N,awake=fs.some(f=>f.awake),tw=ti<0?null:by[ti].body;
 kLight.color.set(GLOW[K.id]);aLight.color.set(GLOW[N.id]);
 dn=damp(dn,v.cine?.85:awake?1:0,2.2,dt);const heat=(f,i)=>f.awake?1:v.cine?.k==='anvil'&&v.cine.i===i?.6:f.st==='charge'?.35:0,glow=f=>f.awake||v.cine?.k==='kite'?1.7:f.st==='charge'?1.5:.9;let hot=0,kg=.9;
 fs.forEach((f,i)=>{if(i===ti){tw.rage.value=damp(tw.rage.value,f.id==='anvil'?heat(f,i):0,5,dt);tw.kglow.value=damp(tw.kglow.value,glow(f),6,dt)}else if(f.id==='anvil')hot=heat(f,i);else if(f.id==='kite')kg=glow(f)});rage=damp(rage,hot,5,dt);
 U.rage.value=rage;U.time.value=w;U.kglow.value=damp(U.kglow.value,kg,6,dt);lavaM.color.set('#ff7a1e').multiplyScalar(1.1+rage*1.6);eyeMat.color.set('#c9a878').lerp(_c0.set('#ff9a3c').multiplyScalar(1.3+rage*1.8),step(-.7,-.1,T.tA));
 const nr=Math.min(...by.map(o=>camera.position.distanceTo(o.out.c)));U.ow.value=clamp(nr*Math.tan(camera.fov*PI/360)*.0052,.003,.02);
 sky.position.copy(camera.position);skyU.uT.value=w;skyU.uStorm.value=.8*dn;skyU.uN.value=dn;
 const mid=_v.copy(by[0].out.c).lerp((by[1]||by[0]).out.c,.5);mid.y=0;const sz=13;sun.target.position.copy(mid);sun.position.copy(mid).addScaledVector(SUN,70);const sc=sun.shadow.camera;if(sc.right!==sz){sc.left=sc.bottom=-sz;sc.right=sc.top=sz;sc.near=1;sc.far=140;sc.updateProjectionMatrix()}
 scene.fog.color.copy(DAY.hz).lerp(DUSK.hz,dn);const bk=Math.max(Co.dark(v.cine),Bu.dark(v.cine)),day=1-.93*bk;skyU.uB.value=bk*.96;scene.fog.color.multiplyScalar(day);F.pU.uFogC.value.copy(scene.fog.color);F.pU.uTint.value.copy(DAY.tint).lerp(DUSK.tint,dn).multiplyScalar(1-.7*bk);sun.color.copy(DAY.sun).lerp(DUSK.sun,dn);sun.intensity=lerp(3.1,2,dn)*day;hemi.color.copy(DAY.sky).lerp(DUSK.sky,dn);hemi.groundColor.copy(DAY.gr).lerp(DUSK.gr,dn);hemi.intensity=lerp(1.36,1.2,dn)*(1-.88*bk);U.nt.value=dn*(1-bk);glowM.color.setScalar(lerp(.92,2.1,dn)*(1-.95*bk));U.gust.value=.12+.6*cyA+fx.gust;
 lit.c.uSh.value.setRGB(lerp(.36,.26,dn),lerp(.38,.26,dn),lerp(.48,.4,dn));lit.c.uK.value.setRGB(lerp(.4,.6,dn),lerp(.3,.24,dn),lerp(.14,.09,dn)).multiplyScalar(day);
 kLight.position.copy(K.out.c).add(_a.set(0,.1,.5));kLight.intensity=dn*.9+(ks.st==='charge'?.9:0)+1.8*step(4.6,4.9,T.tK)*(1-step(6,6.4,T.tK));aLight.position.copy(N.out.c).add(_a.set(0,.2,.9));aLight.intensity=dn*(.5+.8*rage)+(as.st==='charge'?2.5:0)+6*step(-.5,-.2,T.tA)*(1-step(1.1,1.5,T.tA));hitLight.intensity=fx.hit*(4+4*dn)*(REDUCED?.3:1);
 if(K.id==='bulb'){kLight.position.copy(K.out.c).add(_a.set(0,-.45,1.1));kLight.intensity=K.vis&&K.form==='hero'?(.35+1.2*dn+2.2*bk)*Math.min(2.4,K.lamp||0):0}if(N.id==='bulb'&&N!==K){aLight.position.copy(N.out.c).add(_a.set(0,-.45,1.1));aLight.intensity=N.vis&&N.form==='hero'?(.35+1.2*dn+2.2*bk)*Math.min(2.4,N.lamp||0):0}}
function post(v,w){const u=fin.uniforms;_v.copy(fx.bp).project(camera);u.uC.value.set(clamp(_v.x*.5+.5,.1,.9),clamp(_v.y*.5+.5,.1,.9));u.uAb.value=(level==='high'?.1:0)+(fx.ab>.01?fx.ab:0);u.uB.value=REDUCED||fx.blur<.01?0:Math.min(fx.blur,1.1);u.uT.value=w;u.uAs.value=camera.aspect;
 u.uL.value=Math.min(1,fx.lines)*(REDUCED?.3:1);u.uI.value=!REDUCED&&fx.poster>0?1:0;u.uV.value=fx.pal;u.uF.value=fx.flash*(REDUCED?.4:1)}

/* ── simulation events → effects ── */
const tint=id=>id==='kite'?1:id==='spindle'?2:id==='gong'?3:id==='top'?4:id==='coil'?5:id==='chair'?6:id==='guitar'?7:id==='tree'?8:id==='bulb'?9:0,alt=id=>id==='kite'?0:1,smoke=(p,n=14)=>{F.dust(p,n,{s:3.4,size:.6,up:2,r:.4,life:.8});F.sparks(p,10,{s:7,c:1})};
export function event(e,g){const id=e.i!=null?g.fs[e.i].id:null,p=e.x!=null?V(e.x,e.y??.1,e.z):null,f=e.i!=null?g.fs[e.i]:null,dir=f?V(f.fx,.25,f.fz).multiplyScalar(7):null;
 switch(e.k){
 case'hit':F.impact(p,[0,.62,1.0,1.7][e.p],{c:tint(id),dir});if(e.p>2){F.dome(p,2.2,.4,tint(id));fx.kick=1;fx.lines=.8}if(e.dmg>=90){fx.poster=.05;fx.pal=alt(id)}break;
 case'block':F.star(p,.45,alt(id));F.sparks(p,8+4*e.p,{s:8,c:alt(id)});fx.shake=Math.max(fx.shake,.025*e.p);F.dust(V(p.x,.05,p.z),3*e.p,{s:3,size:.5});break;
 case'armor':F.impact(p,.8,{c:0});F.dome(p,1.5,.3);break;
 case'parry':F.impact(p,1.1,{c:tint(id)});F.dome(p,2.6,.45,tint(id));F.shock(V(p.x,.05,p.z),4,.5);fx.lines=.7;break;
 case'counter':{const d=V(f.fx,0,f.fz),c=V(f.x+f.fx*.6,1.25,f.z+f.fz*.6);F.star(c,1.3,3);F.sparks(c,26,{s:12,c:3});F.dome(c,2.2,.4,3);for(let n=0;n<3;n++)Go.wave(c,d.clone().multiplyScalar(1.1+n*.5),1.1+n*.7,fx.w,.5,n*.06);fx.lines=.9;fx.kick=.8;fx.shake=Math.max(fx.shake,.09);break}
 case'beat':F.sparks(V(f.x,1.3,f.z),8+4*e.n,{s:4,c:3,g:1});break;
 case'toll':{const d=V(f.fx,0,f.fz);for(let n=0;n<=e.n;n++)Go.wave(p,d.clone().multiplyScalar(.8+n*.6),1.2+n*.8,fx.w,.55,n*.07);F.dome(p,1.6+e.n*.9,.5,3);if(e.n>2){F.groundHit(p.x,p.z,1.6);fx.poster=.05;fx.pal=1}break}
 case'rev':if(e.n>2)F.dome(V(f.x,1.05,f.z),1.5,.35,4);F.sparks(V(f.x,1.0,f.z),8+8*e.n,{s:5+2*e.n,c:4,g:2});if(e.n>2)F.shock(V(f.x,.05,f.z),4,.5);break;
 case'tag':F.sparks(p,6+5*e.n,{s:5,c:5,g:2});break;
 case'chair':F.dust(p,7,{s:2.6,size:.5});F.sparks(p,6,{s:4,c:6});fx.shake=Math.max(fx.shake,.03);break;
 case'pick':if(e.far)smoke(p,8);else F.star(V(e.x+f.fx*.3,1.2,e.z+f.fz*.3),.5,6);break;
 case'crash':F.impact(p,1.5,{c:6});F.dome(p,2.6,.45,6);F.dust(V(p.x,.05,p.z),12,{s:4,size:.6});F.shock(V(p.x,.05,p.z),4,.45);fx.lines=.9;fx.kick=1;fx.poster=.05;fx.pal=1;break;
 case'gift':F.dust(V(p.x,.05,p.z),5,{s:2,size:.4});F.sparks(p,6,{s:3,c:8});break;
 case'burst':F.impact(p,1.35,{c:8});F.dome(p,2.3,.4,8);F.star(p,1.2,8);F.sparks(p,46,{s:11,c:8,g:7,life:1.5,size:.06});F.dust(V(p.x,.05,p.z),7,{s:3.4,size:.5});F.shock(V(p.x,.05,p.z),3,.4);break;
 case'lit':{const h=by[e.i].out.p[3];F.sparks(V(h.x,h.y+.2,h.z),8+8*e.n,{s:4+e.n,c:9,g:2});if(e.n>2){F.dome(V(h.x,h.y+.2,h.z),1.5,.4,9);F.shock(V(f.x,.05,f.z),3,.45)}break}
 case'flash':{by[e.i].flare=.8+.9*e.n;const R_=e.big?2.2+.8*e.n:1.2+.5*e.n;F.dome(p,R_,.4,9);F.star(p,.8+.45*e.n,9);F.sparks(p,14+16*e.n,{s:8+3*e.n,c:9,g:2,dir:e.big?undefined:dir});if(e.big)F.shock(V(p.x,.05,p.z),R_*1.6,.5);fx.flash=Math.max(fx.flash,.08+.13*e.n);if(e.n>1)fx.lines=.8;break}
 case'daze':{const h=by[e.v].out.p[3];for(let n=0;n<=e.n;n++)F.star(V(h.x+rnd(-.3,.3),h.y+rnd(.1,.4),h.z+rnd(-.3,.3)),.35,9);break}
 case'blown':F.star(p,.9,9);F.sparks(p,30,{s:6,c:0,g:9});F.dust(V(p.x,p.y+.25,p.z),6,{s:.9,size:.2,up:1.5,r:.12,life:.7});break;
 case'relit':{const h=by[e.i].out.p[3];F.star(V(h.x,h.y+.3,h.z),.7,9);break}
 case'treat':F.star(p,.7,8);F.sparks(p,24,{s:3.5,c:8,g:-4,life:1.6});break;
 case'poof':smoke(p,6);break;
 case'onbeat':{const o=by[e.i],q=hole(o);Gt.ring(q,V(f.fx*.6,0,f.fz*.6),.8+.3*e.n,fx.w,.35);Gt.note(q,1+e.n,fx.w,.8+.12*e.n);break}
 case'echo':F.star(p,.45+.2*e.n,7);F.sparks(p,8+5*e.n,{s:6,c:7});for(let n=0;n<e.n;n++)Gt.ring(p,V(f.fx*.5,0,f.fz*.5),.8+.35*n,fx.w,.32,n*.05);Gt.note(p,e.n,fx.w);fx.shake=Math.max(fx.shake,.03*e.n);break;
 case'turn':Gt.ring(p,V(-.01,0,-.01),1.1,fx.w,.3);F.star(p,.7,7);break;
 case'leak':F.sparks(by[1-e.i].out.c.clone(),5,{s:2,c:5,g:3});break;
 case'mark':marks[e.i]={x:e.x,z:e.z,w:fx.w};F.shock(V(e.x,.05,e.z),1.6,.4);break;
 case'bolt':Co.strike(e.x,.05,e.z,fx.w,.1+.03*e.n,3,.26);F.groundHit(e.x,e.z,1+.25*e.n);F.sparks(V(e.x,.3,e.z),24,{s:9,c:5});fx.flash=Math.max(fx.flash,.12);fx.shake=Math.max(fx.shake,.1);break;
 case'zap':{const o=by[e.v].out.c;if(!f.mv||f.mv!=='SK')Co.strike(o.x,Math.max(.3,o.y),o.z,fx.w,.05+.035*e.n,1+e.n,.24);F.sparks(p,12*e.n,{s:9,c:5});if(e.n>2){F.shock(V(p.x,.05,p.z),5,.5);fx.flash=Math.max(fx.flash,.16);fx.lines=.9}break}
 case'stall':F.dust(V(f.x,.05,f.z),5,{s:2.4,size:.5});break;
 case'clash':F.impact(p,1.9);F.dome(p,4,.5);F.shock(V(p.x,.05,p.z),7,.6);fx.poster=.05;fx.pal=1;fx.lines=1;fx.gust=.6;break;
 case'break':F.impact(p,1.5,{c:1});F.chunks(p,10,{s:5,size:.6});break;
 case'slam':F.groundHit(e.x,e.z,e.r);break;
 case'fall':F.dust(V(e.x,.05,e.z),14,{s:4,size:.75});F.chunks(V(e.x,.05,e.z),4,{s:3,up:3,size:.7});fx.shake=Math.max(fx.shake,e.id==='anvil'?.12:.05);break;
 case'landed':F.dust(V(e.x,.05,e.z),e.id==='anvil'?12:5,{s:3,size:.6,up:1});if(e.id==='anvil')fx.shake=Math.max(fx.shake,.05);break;
 case'jump':case'dash':F.dust(V(e.x,.05,e.z),e.y>.2?0:7,{s:3,size:.55,up:1.2});break;
 case'pillar':F.breakPillar(e.n);F.impact(p,2,{c:0});fx.poster=.05;fx.pal=1;fx.kick=1;break;
 case'edge':F.dust(p,10,{s:3});break;
 case'plant':F.dust(p,5,{s:2,size:.4});F.chunks(p,3,{s:2,up:3,size:.5});F.star(V(p.x,.3,p.z),.35,2);break;
 case'recall':F.star(p,.7,2);F.sparks(p,10,{s:6,c:2});break;
 case'shot':if(e.kind==='wave')F.groundHit(e.x+f.fx,e.z+f.fz,1.2);else{F.star(p,.6,tint(id));if(e.kind==='chord'){const q=V(e.x+f.fx*.5,1.15,e.z+f.fz*.5);for(let n=0;n<2;n++)Gt.ring(q,V(f.fx,0,f.fz),1+n*.5,fx.w,.35,n*.06);Gt.note(q,2,fx.w)}if(e.kind==='tone')Go.wave(V(e.x+f.fx*.7,e.y,e.z+f.fz*.7),V(f.fx,0,f.fz),1.3,fx.w,.4)}break;
 case'sub':case'vanish':smoke(p,18);break;case'appear':smoke(p,10);break;
 case'awaken':F.dome(p,7,.8,tint(id));F.shock(V(e.x,.05,e.z),11,.8);F.groundHit(e.x,e.z,2.2);fx.flash=.35;fx.lines=1.2;fx.gust=1.3;fx.kick=1;break;
 case'ult':fx.flash=.45;fx.lines=1.4;fx.kick=1;break;
 case'chit':{const o=by[e.v],q=o.out.c.clone();if(e.kind==='coil'&&e.n){Co.strike(q.x,e.last?.05:q.y,q.z,fx.w,e.last?.3:.12,e.last?7:3,e.last?.5:.24)}const ground=q.y<1.3&&e.kind!=='bulb'&&(e.last||e.kind==='anvil'&&e.n>0);F.impact(q,e.last?2.4:e.p*.65,{c:tint(id)});F.dome(q,e.last?6:2.2,.5,tint(id));if(ground)F.groundHit(q.x,q.z,e.last?4:1.8);if(e.kind==='guitar'&&e.last){F.chunks(q,8,{s:5,up:6});F.dust(V(q.x,.05,q.z),14,{s:5,size:.7})}if(e.kind==='tree'){F.sparks(q,e.last?120:26,{s:e.last?15:8,c:8,g:7,life:1.7,size:.065});if(e.last)F.star(V(q.x,1.2,q.z),2.6,8)}if(e.kind==='bulb'){F.star(q,e.last?2.8:1.3,9);F.sparks(q,e.last?110:24,{s:e.last?16:9,c:9,g:3});if(e.last)F.dome(V(by[e.i].out.c.x,1.4,by[e.i].out.c.z),9,.7,9)}if(e.last||e.p>2){fx.poster=.066;fx.pal=alt(id)}if(e.last){fx.flash=e.kind==='bulb'?.95:.5;fx.gust=1.3}fx.lines=.8;break}
 case'ko':fx.lines=1.4;fx.kick=1.5;if(e.why==='ko'){fx.flash=.4;fx.poster=.08;fx.pal=1}break;
 case'reset':cutCam();F.clearFx();break}}
/* roster portraits are photographed from the real models at start-up */
const shot=document.createElement('canvas');shot.width=shot.height=640;
function photo(id){const x=shot.getContext('2d'),e=renderer.domElement;for(let i=0;i<14;i++)render({title:{view:'port:'+id}},.03,true);const h=by[0].out.p[3],k={kite:1,anvil:1.75,spindle:1.3,gong:1.05,top:1.02,coil:1.22,chair:1.04,guitar:1.2,tree:1.5,bulb:1.42}[id];camera.position.set(h.x+.75*k,h.y+.06*k,h.z+1.55*k);camera.lookAt(h.x+.02,h.y-.03*k,h.z);camera.fov=30;camera.updateProjectionMatrix();camera.updateMatrixWorld();U.ow.value=.006*k;if(id==='gong')Go.shield.position.y-=.24;comp.render();const s=Math.min(e.width,e.height);x.drawImage(e,(e.width-s)/2,(e.height-s)/2,s,s,0,0,640,640);return shot.toDataURL('image/png')}
export function faces(){const o={};for(const id of['kite','anvil','spindle','gong','top','coil','chair','guitar','tree','bulb'])o[id]=photo(id);A=cast();cutCam();return o}
/* ── getting ready ──
   The game opens as soon as the city, KITE and ANVIL can be drawn. Effects and the other heroes follow behind the menu, one at a time and a little per frame;
   need() moves somebody to the front of the line. For each: the model from the workers, every shader compiled off to the side, then one small hidden draw,
   because the graphics driver only finishes the job at the first draw. */
const done=new Set(),line=['fx',...Object.keys(CHARS).filter(k=>k!=='kite'&&k!=='anvil')],calls=[];let busy=false;
export const ready=id=>done.has(id);
export const need=ids=>{for(const id of ids)if(line.includes(id)){line.splice(line.indexOf(id),1);line.unshift(id)}return new Promise(f=>{calls.push({ids,f});settle()})};
const settle=()=>{for(let i=calls.length;i--;)if(calls[i].ids.every(ready))calls.splice(i,1)[0].f()};
const roots=id=>scene.children.filter(o=>(o.userData.own??null)===id),meshes=id=>{const l=[];for(const r of roots(id))r.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)l.push(o)});return l};
/* for the target the game draws into: aimed at the canvas they come out in another colour space, and are all made again mid-match */
const async_=(l,on,target)=>{renderer.setRenderTarget(target);try{return renderer.compileAsync({traverse:f=>l.forEach(f),traverseVisible(){}},camera,on)}finally{renderer.setRenderTarget(null)}};
const compile=id=>async_(meshes(id),scene,comp.renderTarget1);
/* the passes over the whole picture, which would otherwise be compiled one after the other at the first draw */
const passes=()=>{const g=new THREE.PlaneGeometry(2,2),s=new THREE.Scene(),m=l=>l.filter(Boolean).map(x=>new THREE.Mesh(g,x));return Promise.all([async_(m([lit.a.material,lit.b.material,bloom.materialHighPassFilter,...bloom.separableBlurMaterials,bloom.compositeMaterial,bloom.blendMaterial]),s,comp.renderTarget1),async_(m([fin.material]),s,null)])};
const tiny=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType}),LAY=5,pause=()=>new Promise(r=>setTimeout(r,12));
function sketch(l){const keep=[],vis=[],m0=camera.layers.mask;for(const o of l){keep.push([o,o.layers.mask,o.frustumCulled]);o.layers.set(LAY);o.frustumCulled=false;for(let q=o;q;q=q.parent)if(!q.visible){vis.push(q);q.visible=true}}
 scene.traverse(o=>{if(o.isLight){keep.push([o,o.layers.mask,o.frustumCulled]);o.layers.enable(LAY)}});camera.layers.set(LAY);renderer.setRenderTarget(tiny);try{renderer.render(scene,camera)}catch(e){console.warn(e)}renderer.setRenderTarget(null);camera.layers.mask=m0;for(const[o,m,c]of keep){o.layers.mask=m;o.frustumCulled=c}for(const q of vis)q.visible=false}
/* nothing is prepared while a match is on the screen, unless the match is waiting for it */
const quiet=async()=>{while(last&&!last.title&&!calls.length)await new Promise(r=>setTimeout(r,250))};
async function prep(id){await geoReady(id==='fx'?null:id);const mats=new Set(),l=meshes(id).filter(o=>{const k=[].concat(o.material).map(m=>m.uuid).join();return!mats.has(k)&&mats.add(k)}),wait=[];for(let i=0;i<l.length;i+=2){await quiet();wait.push(async_(l.slice(i,i+2),scene,comp.renderTarget1));await pause()}await Promise.all(wait);const seen=new Set();for(const o of meshes(id)){const k=[].concat(o.material).map(m=>renderer.properties.get(m).currentProgram?.id).join()+o.castShadow;if(seen.has(k))continue;seen.add(k);await quiet();sketch([o]);await pause()}done.add(id);settle()}
async function work(){if(busy)return;busy=true;while(line.length){const id=line.shift();try{await prep(id)}catch(e){console.warn('Not ready:',id,e);done.add(id);settle()}await pause()}busy=false}
export async function warm(){const v={title:{view:'home'}};fx.w=1;await Promise.all([geoReady(null),compile(null),passes()]);
 // drawn once, all of it that is wanted now
 const hid=[],cul=[],later=scene.children.filter(o=>(o.userData.own??null)!==null).map(o=>[o,o.visible]);for(const[o]of later)o.visible=false;for(const r of roots(null))r.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}if(o.frustumCulled){cul.push(o);o.frustumCulled=false}});
 try{comp.render()}catch{}for(const o of cul)o.frustumCulled=true;for(const o of hid)o.visible=false;for(const[o,q]of later)o.visible=q;const a=auto;auto=false;for(let i=0;i<3;i++){render(v,.016);await new Promise(r=>setTimeout(r))}auto=a;done.add('kite');done.add('anvil')}
/* call once the menu is up */
export const rest=()=>{work()};
export const debug={F,camera,scene,renderer,comp,THREE,get A(){return A}};
