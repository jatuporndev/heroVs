// The whole match as plain data plus one pure-ish step function.
// Rules that keep it ready for rollback netcode: no three.js, no Date/Math.random, no trigonometry, state is JSON-safe,
// and the only outside input is one integer per player per tick. Same start + same inputs = same fight on every machine.
import {BTN,DIRS,btns,dirOf} from './input.js';
import {CHARS,PROJ,CINE} from './moves.js';
export const HP=1000,ARENA=12.2,GRAV=27,ROUND=80*60,WINS=2;
/* the opening gives each hero SEG frames alone on screen, then INTRO for both together; later rounds and rematches only get INTRO */
export const SEG=290,INTRO=110,INTRO1=2*SEG+INTRO,READY=70;
const dt=1/60,sqrt=Math.sqrt,min=Math.min,max=Math.max,cl=(x,a,b)=>x<a?a:x>b?b:x;
// pillar anchors, precomputed to 1e-4 so no trig runs inside a tick
export const PILLARS=Array.from({length:12},(_,i)=>{const a=(i*30-15)*Math.PI/180;return[Math.round(150000*Math.cos(a))/10000,Math.round(150000*Math.sin(a))/10000]});

const fighter=(id,i)=>({id,i,x:0,y:0,z:0,vx:0,vy:0,vz:0,fx:1,fz:0,hp:HP,en:i>=0?30:0,sub:4,gd:100,st:'idle',f:0,mv:'',sn:0,con:0,hc:0,ar:0,
 stun:0,combo:0,cd:0,jug:0,awake:0,used:0,inv:0,pb:0,bb:0,bt:0,dk:0,dx:0,dz:0,th:'',ad:0,bn:0,tot:0,hv:0,hm:0,side:0,wins:0,mx:0,mz:0,nd:[],gf:[],ec:0,pw:0,rv:0,rg:0,qk:0,ch:0,ct:0,sx:0,sz:0,kd:0,kx:0,kz:0,kt:0,kp:0,gv:0,gt:0,ob:0,eq:0,ed:0,lm:0,lt:0,lr:0,bo:0});
export function newGame(a='kite',b='anvil'){const g={t:0,wf:0,ph:'intro',f:0,round:1,time:ROUND,hs:0,slow:0,sp:0,pl:Array(12).fill(1),fs:[fighter(a,0),fighter(b,1)],pj:[],pid:0,cine:null,win:-1,ev:[]};place(g);return g}
function place(g){const[a,b]=g.fs;for(const f of g.fs){const s=f.i?1:-1;Object.assign(f,{x:s*3.4,y:0,z:0,vx:0,vy:0,vz:0,fx:-s,fz:0,mx:0,mz:0,nd:[],gf:[]});set(f,'idle')}}
function nextRound(g){g.round++;g.ph='intro';g.f=INTRO1-INTRO;g.time=ROUND;g.hs=g.slow=g.sp=0;g.pj=[];g.cine=null;g.win=-1;
 for(const f of g.fs)Object.assign(f,{hp:HP,sub:4,gd:100,awake:0,used:0,combo:0,cd:0,jug:0,inv:0,bb:0,bt:0,en:min(100,max(30,f.en)),con:0,ad:0,ec:0,pw:0,rv:0,rg:0,qk:0,ch:0,ct:0,kd:0,kt:0,gv:0,gt:0,ob:0,eq:0,ed:0,lm:0,lt:0,lr:0,bo:0});place(g)}

export const cfg=f=>CHARS[f.id];
export const move=f=>f.st==='atk'?CHARS[f.id].moves[f.mv]:null;
const set=(f,st,o)=>{f.st=st;f.f=0;f.sn++;f.con=0;f.hc=0;f.mv='';if(o)Object.assign(f,o)};
const emit=(g,k,o)=>g.ev.push({k,...o});
/* TOP's spin, 0-100. revs: the step it has reached, HASTE: extra frames of a move per tick at that step */
export const revs=f=>f.rv>=90?3:f.rv>=60?2:f.rv>=30?1:0;const HASTE=[0,.1,.18,.28];
function wind(g,f,n){if(!cfg(f).spin)return;const a=revs(f);f.rv=min(100,f.rv+n);f.rg=90;if(revs(f)>a)emit(g,'rev',{i:f.i,n:revs(f)})}
function unwind(g,f,n){if(!f.rv)return;const a=revs(f);f.rv=max(0,f.rv-n);f.rg=min(f.rg,30);if(revs(f)<a)emit(g,'stall',{i:f.i,n:revs(f)})}
/* COIL's charges sit on the opponent but are kept here, on him: ch how many, ct ticks before one leaks away */
function tag(g,f,at){if(f.id!=='coil')return;const up=f.ch<3;f.ct=420;if(up)f.ch++;emit(g,'tag',{i:f.i,v:1-f.i,n:f.ch,up,...at})}
function leak(g,f){if(!f.ch)return;f.ch--;f.ct=f.ch?150:0;emit(g,'leak',{i:f.i,n:f.ch})}
/* CHAIR's chair. kd: 0 in her hands, 1 in the air (projectile kp), 2 standing at kx,kz for kt ticks */
const stool=(g,f,x,z)=>{const r=sqrt(x*x+z*z),k=r>ARENA-.6?(ARENA-.6)/r:1;f.kd=2;f.kt=0;f.kx=x*k;f.kz=z*k;emit(g,'chair',{i:f.i,x:f.kx,y:.1,z:f.kz})};
function pick(g,f,far=0){f.kd=0;f.kt=0;emit(g,'pick',{i:f.i,far,x:f.x,y:1,z:f.z})}
function chairs(g,f){if(!f.kd)return;if(f.kd===1){const p=g.pj.find(p=>p.id===f.kp);if(p){f.kx=p.x;f.kz=p.z}else stool(g,f,f.kx,f.kz);return}
 f.kt++;const x=f.kx-f.x,z=f.kz-f.z;if(f.kt>12&&f.y<=0&&(f.st==='idle'||f.st==='dash'||f.st==='guard'||f.st==='charge')&&x*x+z*z<.64)pick(g,f);else if(f.kt>600)pick(g,f,1)}
/* GUITAR's groove. BEAT: the frames after a clean hit in which the strings flash; onbeat: is f inside them. gv 0-3 notes in a row, gt ticks before they fade, ob this move was started on the beat, eq/ed (on the victim) when the echo lands and for how much */
export const BEAT=[4,10];export const onbeat=f=>{const M=move(f);if(!M||!M.n||f.con!==2||!cfg(f).groove)return false;const i=f.f-max(M.s+M.a,M.late||0);return i>=BEAT[0]&&i<=BEAT[1]};
function echo(g,f){if(!f.eq||--f.eq)return;if(f.hp<=0||g.cine)return;const n=min(f.ed,f.hp-1);f.hp-=n;f.tot+=n;if(f.st==='hit')f.stun+=5;else if(f.st==='launch')f.vy=max(f.vy,2.6);emit(g,'echo',{i:1-f.i,v:f.i,dmg:n,n:g.fs[1-f.i].gv,x:f.x,y:f.y+1.1,z:f.z})}
/* CHRISTMAS TREE's presents, three at most: {id,x,z,b: the tick it was put down}. Live after FUSE ticks. Lists are replaced, never edited, so snapshots can share them */
export const FUSE=22;const BOX={dmg:48,g:16,hs:26,bs:18,kb:2.5,ku:10.5,st:9,p:3},BOXR=.5;
const box=(g,f,x,z)=>{const r=sqrt(x*x+z*z),k=r>ARENA?ARENA/r:1,q={id:++g.pid,x:x*k,z:z*k,b:g.wf};f.gf=[...f.gf,q].slice(-3);emit(g,'gift',{i:f.i,x:q.x,y:.2,z:q.z})};
function boxes(g,f,o){if(!f.gf.length||g.cine)return;const M=move(f),all=M&&M.set&&f.f===M.s,keep=[];let hit=false;for(const q of f.gf){const age=g.wf-q.b,x=o.x-q.x,z=o.z-q.z,R=(all?1.5:BOXR)+cfg(o).r,near=g.ph==='fight'&&(all||age>=FUSE)&&vulnerable(o)&&o.y<(all?2:.9)&&x*x+z*z<R*R;
  if(all||near){emit(g,'burst',{i:f.i,x:q.x,y:.5,z:q.z});if(near&&!hit){hit=true;const u=o.x-f.x,w=o.z-f.z,d=sqrt(u*u+w*w)||1;land(g,f,o,BOX,{x:q.x,z:q.z,fx:u/d,fz:w/d})}continue}
  const a=f.x-q.x,c=f.z-q.z;if(age>30&&g.ph==='fight'&&f.y<=0&&FREE.has(f.st)&&a*a+c*c<.5){f.hp=min(HP,f.hp+24);f.en=min(100,f.en+8);emit(g,'treat',{i:f.i,x:q.x,y:.6,z:q.z});continue}
  if(age>900){emit(g,'poof',{i:f.i,x:q.x,y:.3,z:q.z});continue}keep.push(q)}if(keep.length<f.gf.length)f.gf=keep}
/* LIGHT BULB's light. LAMP: how many ticks a full lamp lasts, and how long the dark is after it snaps. lm 0-100, lt ticks left at full, lr ticks before it starts to fade, bo ticks of darkness left */
export const LAMP={full:270,dark:270};export const lit=f=>f.lm>=100?3:f.lm>=60?2:f.lm>=30?1:0;
function glow(g,f,n){if(f.id!=='bulb'||f.bo||f.lm>=100)return;const a=lit(f);f.lm=min(100,f.lm+n);f.lr=150;if(f.lm>=100)f.lt=LAMP.full;if(lit(f)>a)emit(g,'lit',{i:f.i,n:lit(f)})}
function lamp(g,f){if(f.id!=='bulb'||g.ph!=='fight'||g.cine)return;if(f.bo){if(--f.bo===0)emit(g,'relit',{i:f.i});return}
 if(f.lt){if(--f.lt===0){f.lm=f.lr=0;f.bo=LAMP.dark;emit(g,'blown',{i:f.i,x:f.x,y:f.y+1.8,z:f.z})}else if(f.lt===90)emit(g,'hum',{i:f.i})}else if(f.lr)f.lr--;else if(f.lm)f.lm=max(0,f.lm-.12)}
const FREE=new Set(['idle','guard','charge']);
export const vulnerable=f=>!f.inv&&!['down','getup','vanish','awaken','ko','win','thrown','throwing','cine'].includes(f.st);
const hurt=f=>f.st==='hit'||f.st==='launch';
const dist=(a,b)=>{const x=b.x-a.x,z=b.z-a.z;return sqrt(x*x+z*z)};
function face(f,o){const x=o.x-f.x,z=o.z-f.z,d=sqrt(x*x+z*z);if(d>.05){f.fx=x/d;f.fz=z/d}}
function start(g,f,o,mv){const alt=f.kd&&cfg(f).bare;if(alt&&alt[mv])mv=alt[mv];const M=cfg(f).moves[mv];if(f.en<M.cost){emit(g,'noen',{i:f.i});return false}f.en-=M.cost;face(f,o);set(f,'atk',{mv});f.vx*=.3;f.vz*=.3;f.ar=M.armor?2:0;f.pw=0;f.ob=0;if(M.spend){f.pw=f.ec;f.ec=0}
 if(M.lift)f.lifted=0;if(M.air&&f.y<=0){f.y=.01;f.vy=6}emit(g,'move',{i:f.i,mv,id:f.id});return true}

export function step(g,in0,in1){
 g.ev=[];g.t++;const inp=[in0|0,in1|0];
 // input edges are read on every tick, frozen or not, so hitstop never eats a press
 for(const f of g.fs){const b=btns(inp[f.i]),e=b&~f.pb;f.pb=b;f.e=e;if(e){for(const k of[BTN.U,BTN.T,BTN.S,BTN.H,BTN.L,BTN.J,BTN.D])if(e&k){f.bb=k;f.bt=10;break}if((e&BTN.L&&b&BTN.H)||(e&BTN.H&&b&BTN.L)){f.bb=BTN.T;f.bt=10}}}
 if(g.hs>0){g.hs--;return g}
 if(g.slow>0){g.slow--;g.sp=(g.sp+1)%3;if(g.sp)return g}else g.sp=0;
 g.wf++;g.f++;for(const f of g.fs)if(f.bt>0&&--f.bt===0)f.bb=0;
 const[a,b]=g.fs;
 if(g.ph==='intro'){if(g.f<INTRO1-READY-10&&(a.e|b.e)&&g.f>20){g.f=INTRO1-READY-10;emit(g,'skip',{})}
  if(g.f===INTRO1-READY)emit(g,'round',{n:g.round});for(const f of g.fs){f.f++;f.bb=0}
  if(g.f>=INTRO1){g.ph='fight';g.f=0;emit(g,'fight',{})}return g}
 if(g.ph==='over')return g;
 if(g.cine){cine(g);return g}
 if(g.ph==='fight'){if(--g.time<=0){const d=a.hp-b.hp;finish(g,d===0?-1:d>0?0:1,'time')}}
 else if(g.ph==='ko'){if(g.f===100&&g.win>=0){const w=g.fs[g.win];if(w.y<=0){set(w,'win');w.vx=w.vz=0}emit(g,'winpose',{i:g.win})}
  if(g.f>=290){if(g.fs.some(f=>f.wins>=WINS)){g.ph='over';g.f=0;emit(g,'match',{i:g.fs[0].wins>=WINS?0:1})}else{nextRound(g);emit(g,'reset',{})}return g}}
 for(const f of g.fs)act(g,f,g.fs[1-f.i],g.ph==='fight'?inp[f.i]:0);
 for(const f of g.fs)phys(g,f,g.fs[1-f.i]);
 push(a,b);
 // both sides are tested before either result is applied, so nobody wins ties by being player one
 const h0=test(a,b),h1=test(b,a);
 if(h0&&h1&&!move(a).grab&&!move(b).grab&&!move(a).ult&&!move(b).ult){a.hc=b.hc=1;const x=(a.x+b.x)/2,z=(a.z+b.z)/2;for(const[f,o]of[[a,b],[b,a]]){f.vx=-f.fx*9;f.vz=-f.fz*9;set(f,'bstun',{stun:16})}g.hs=9;emit(g,'clash',{x,y:1.4,z})}
 else{if(h0)land(g,a,b,move(a));if(h1&&b.st==='atk')land(g,b,a,move(b))}
 shots(g);
 for(const f of g.fs){chairs(g,f);echo(g,f);boxes(g,f,g.fs[1-f.i]);lamp(g,f)}
 for(const f of g.fs){regen(f);if(f.ct>0&&--f.ct===0)leak(g,f);if(f.gt>0&&--f.gt===0)f.gv=0}
 if(g.ph==='fight'&&(a.hp<=0||b.hp<=0)&&!g.cine)finish(g,a.hp<=0&&b.hp<=0?-1:a.hp<=0?1:0,'ko');
 return g}

function finish(g,w,why){g.ph='ko';g.f=0;g.win=w;g.pj=[];if(w>=0)g.fs[w].wins++;else for(const f of g.fs)f.wins=min(WINS-1,f.wins+1);
 if(why==='ko'){g.slow=90;for(const f of g.fs)if(f.hp<=0&&f.st!=='launch'&&f.st!=='down')set(f,'launch',{vx:-f.fx*4,vz:-f.fz*4,vy:5,stun:60})}
 emit(g,'ko',{i:w,why})}

// planted needles are replaced, never edited, so snapshots can share them
const plant=(g,f,x,z)=>{const r=sqrt(x*x+z*z),k=r>ARENA?ARENA/r:1;f.nd=[...f.nd,{id:++g.pid,x:x*k,z:z*k}].slice(-3);emit(g,'plant',{i:f.i,x:x*k,y:.1,z:z*k})};
function regen(f){if(f.rg>0)f.rg--;else if(f.rv>0)f.rv=max(0,f.rv-.3);if(f.inv>0)f.inv--;if(f.dk>0)f.dk--;f.sub=min(4,f.sub+1/420);if(f.st!=='guard'&&f.st!=='bstun')f.gd=min(100,f.gd+.28);
 if(f.awake)f.en=min(100,f.en+.1);else f.en=min(100,f.en+.018);
 if(!hurt(f)&&f.st!=='down'&&f.st!=='thrown'){if(f.cd>0&&--f.cd===0)f.combo=0}else f.cd=6}

const take=(f,...ks)=>{for(const k of ks)if(f.bb===k){f.bb=0;f.bt=0;return k}return 0};
function act(g,f,o,inp){const b=btns(inp),[dx,dz]=DIRS[dirOf(inp)],has=dx||dz,c=cfg(f),sp=f.awake?1.12:1,M=move(f);f.f++;f.mx=f.mz=0;
 const slide=k=>{f.vx*=k;f.vz*=k};
 switch(f.st){
 case'idle':case'guard':case'charge':{
  face(f,o);if(g.ph!=='fight'){slide(.8);if(f.st!=='idle')set(f,'idle');return}
  if(f.bb&&command(g,f,o,dx,dz))return;
  if(b&BTN.G){if(f.st!=='guard'){set(f,'guard')}slide(.7);return}
  if(b&BTN.C&&!has){if(f.st!=='charge')set(f,'charge');slide(.6);if(f.f>8&&f.en<100){f.en=min(100,f.en+(f.id==='chair'&&!f.kd?.86:.68))}
   if(f.f>=34&&f.hp<=HP*.35&&!f.used){f.used=f.awake=1;set(f,'awaken');f.inv=50;emit(g,'awaken',{i:f.i,x:f.x,y:1,z:f.z});if(dist(f,o)<4.5&&vulnerable(o))knock(o,f.fx*13,6,f.fz*13)}return}
  if(f.st!=='idle')set(f,'idle');
  if(has){const d=dist(f,o),fw=dx*f.fx+dz*f.fz,run=d>4.6&&(fw>-.4||d>7),v=(run?c.run:c.walk*(fw<-.4?.85:1))*sp;f.vx+=(dx*v-f.vx)*.28;f.vz+=(dz*v-f.vz)*.28;f.mx=dx;f.mz=dz}else slide(.68);return}
 case'jump':{face(f,o);if(has){f.vx+=dx*.35;f.vz+=dz*.35;const v=sqrt(f.vx*f.vx+f.vz*f.vz),m=c.walk*1.7;if(v>m){f.vx*=m/v;f.vz*=m/v}}
  const k=take(f,BTN.L,BTN.H,BTN.D);if(k===BTN.L)start(g,f,o,'A1');else if(k===BTN.H)start(g,f,o,'A3');else if(k===BTN.D&&!f.ad){f.ad=1;dash(g,f,o,1,0,0)}return}
 case'dash':{const d=dist(f,o);
  if(f.side===0){face(f,o);const v=c.dash*sp*(f.f<4?.6:1);f.vx=f.fx*v;f.vz=f.fz*v;if(f.y>0||o.y>.8)f.vy=cl((o.y-f.y)*9,-14,14);else f.vy=0;
   const k=take(f,BTN.L,BTN.H,BTN.T,BTN.S,BTN.U,BTN.J);
   if(k){if(f.y>.4)start(g,f,o,k===BTN.L?'A1':'A3');else if(k===BTN.J)jump(g,f,f.fx,f.fz);else{const mv=k===BTN.L?'DA':k===BTN.H?'H1':k===BTN.T?'T':k===BTN.S?'B':'U';if(!start(g,f,o,mv))return}return}
   if(d<cfg(o).r+c.r+.55||f.f>26){slide(.3);set(f,f.y>0?'jump':'idle')}}
  else{face(f,o);const v=c.back*sp*(1-f.f/22);f.vx=f.dx*v;f.vz=f.dz*v;if(f.f>=15){set(f,'idle');f.dk=6}else if(f.f>6){const k=take(f,BTN.L,BTN.H,BTN.S);if(k)start(g,f,o,k===BTN.L?'L1':k===BTN.H?'H1':'S')}}return}
 case'atk':{const sn=f.sn;attack(g,f,o,M,dx,dz);if(f.rv&&!M.ult&&f.sn===sn&&(f.qk+=HASTE[revs(f)])>=1){f.qk-=1;f.f++;attack(g,f,o,M,dx,dz)}return}
 case'bstun':slide(.86);if(f.f>=f.stun)set(f,b&BTN.G?'guard':'idle',b&BTN.G?{f:20}:null);return;
 case'hit':slide(.88);if(escape(g,f,o))return;if(f.f>=f.stun)set(f,'idle');return;
 case'stagger':slide(.85);if(f.f>=f.stun)set(f,'idle');return;
 case'launch':escape(g,f,o);return;
 case'down':slide(.86);f.inv=2;if(f.hp>0&&(f.f>=44||f.f>=14&&(btns(inp)||has))){if(has){f.vx=dx*7;f.vz=dz*7}set(f,'getup')}return;
 case'getup':slide(.93);f.inv=8;if(f.f>=22)set(f,'idle');return;
 case'vanish':slide(.5);f.inv=10;face(f,o);if(f.f>=9)set(f,'idle');return;
 case'awaken':slide(.8);if(f.f>=46)set(f,'idle');return;
 case'throwing':f.vx=f.vz=0;if(c.moves[f.th].spike){const T=c.moves[f.th];
   if(f.f===20){damage(g,f,o,T.dmg*(f.awake?1.15:1));o.x=f.x+f.fx*1.5;o.z=f.z+f.fz*1.5;bound(g,o);o.y=1.2;knock(o,f.fx*2.2,-17,f.fz*2.2);emit(g,'hit',{i:f.i,v:o.i,p:3,dmg:T.dmg,mv:f.th,n:o.combo,x:o.x,y:.9,z:o.z});g.hs=6}
   if(f.f>=23&&f.bb===BTN.H&&T.n){f.bb=0;start(g,f,o,T.n.H);return}if(f.f>=44)set(f,'idle');return}
  if(f.f===20){const T=c.moves.T;damage(g,f,o,T.dmg*(f.awake?1.15:1));const s=f.id==='anvil'?-1:1;knock(o,f.fx*T.kb*s,T.ku,f.fz*T.kb*s);if(s<0){o.x=f.x-f.fx*1.3;o.z=f.z-f.fz*1.3}else{o.x=f.x+f.fx*1.3;o.z=f.z+f.fz*1.3}emit(g,'hit',{i:f.i,v:o.i,p:3,dmg:T.dmg,mv:'T',x:o.x,y:1.2,z:o.z});g.hs=10}if(f.f>=42)set(f,'idle');return;
 case'thrown':f.vx=f.vz=0;if(f.f>30)set(f,'idle');return;
 default:slide(.8)}}
function escape(g,f,o){if(f.f<3||f.sub<1||f.hp<=0||g.ph!=='fight'||f.bb!==BTN.D)return false;f.bb=0;f.sub-=1;emit(g,'sub',{i:f.i,x:f.x,y:f.y+.9,z:f.z});
 const d=1.7+cfg(o).r;f.x=o.x-o.fx*d;f.z=o.z-o.fz*d;f.y=0;f.vx=f.vy=f.vz=0;bound(g,f);set(f,'vanish');f.inv=16;f.combo=f.cd=f.jug=0;face(f,o);emit(g,'appear',{i:f.i,x:f.x,y:.9,z:f.z});return true}
function dash(g,f,o,fwd,dx,dz){face(f,o);const s=dx*f.fx+dz*f.fz;set(f,'dash');if(fwd||(!dx&&!dz)||s>.5)f.side=0;else{f.side=s<-.6?2:(dx*f.fz-dz*f.fx)>0?1:-1;f.dx=dx;f.dz=dz;f.inv=9}emit(g,'dash',{i:f.i,id:f.id,side:f.side,x:f.x,y:f.y,z:f.z})}
function jump(g,f,dx,dz){const c=cfg(f);set(f,'jump');f.vy=c.jump;f.y=.01;f.ad=0;f.vx=dx*c.walk*1.35;f.vz=dz*c.walk*1.35;emit(g,'jump',{i:f.i,id:f.id,x:f.x,y:0,z:f.z})}
function command(g,f,o,dx,dz){const k=take(f,BTN.U,BTN.T,BTN.S,BTN.H,BTN.L,BTN.J,BTN.D);
 if(k===BTN.L)return start(g,f,o,'L1');if(k===BTN.H)return start(g,f,o,f.nd.length?'RC':f.ch&&dist(f,o)>3?'SK':'H1');if(k===BTN.T)return start(g,f,o,'T');if(k===BTN.U)return start(g,f,o,'U');
 if(k===BTN.S)return start(g,f,o,dx||dz?'B':'S');if(k===BTN.J){jump(g,f,dx,dz);return true}
 if(k===BTN.D){if(f.dk>0)return false;dash(g,f,o,0,dx,dz);return true}return false}
function attack(g,f,o,M,dx,dz){const i=f.f,c=cfg(f),hot=i>=M.s&&i<M.s+M.a;
 if(i<=M.track)face(f,o);
 if(M.fetch){const x=f.kx-f.x,z=f.kz-f.z,q=sqrt(x*x+z*z);if(!f.kd||f.kd===2&&q<.75){if(f.kd)pick(g,f);set(f,'idle');f.dk=4;return}if(f.kd===2){f.fx=x/q;f.fz=z/q;f.vx=f.fx*15;f.vz=f.fz*15}if(i>=M.inv[0]&&i<M.inv[1])f.inv=2;if(i>=M.s+M.a+M.r)set(f,'idle');return}
 let v=null;for(const[a,b,s]of M.adv||[])if(i>=a&&i<b)v=s;const d=dist(f,o),gap=c.r+cfg(o).r+.12;
 if(M.inv&&i>=M.inv[0]&&i<M.inv[1])f.inv=2;
 if(v!==null&&(v<0||!(d<gap+.1))){const q=v*(f.awake?1.1:1)*(1+HASTE[revs(f)]);f.vx=f.fx*q;f.vz=f.fz*q}else if(!M.leap||f.y<=0){const k=M.air?.95:.72;f.vx*=k;f.vz*=k}
 if(M.leap){const[a,b]=M.leap,n=(b-a)*dt;if(i===a){const q=min(max(0,d-.9),8.5);f.vy=GRAV*n/2;f.y=.01;f.vx=f.fx*q/n;f.vz=f.fz*q/n;emit(g,'jump',{i:f.i,id:f.id,x:f.x,y:0,z:f.z})}if(i>=b){f.y=0;f.vy=0;f.vx*=.5;f.vz*=.5}}
 if(M.blink){if(i===5){f.inv=M.blink+2;emit(g,'vanish',{i:f.i,x:f.x,y:.9,z:f.z})}if(i===M.blink&&vulnerable(o)){const q=c.r+cfg(o).r+.55;f.x=o.x-o.fx*q;f.z=o.z-o.fz*q;f.y=o.y>.8?o.y:0;f.vy=o.y>.8?4:0;bound(g,f);face(f,o);emit(g,'appear',{i:f.i,x:f.x,y:.9+f.y,z:f.z})}}
 if(M.air&&hurt(o)&&i<M.s){f.vx+=(o.x-f.fx*gap*1.1-f.x)*2.2;f.vz+=(o.z-f.fz*gap*1.1-f.z)*2.2;f.vx*=.8;f.vz*=.8;f.vy=max(f.vy,cl((o.y-f.y)*12,-3,15))}
 if(M.multi&&hot&&(i-M.s)%M.multi===0)f.hc=0;
 if(M.sky){if(i===M.track){f.sx=o.x;f.sz=o.z;emit(g,'mark',{i:f.i,x:o.x,y:0,z:o.z})}if(i===M.s)emit(g,'bolt',{i:f.i,x:f.sx,y:0,z:f.sz,n:f.ch})}
 if(i===M.s){emit(g,'swing',{i:f.i,mv:f.mv,p:M.p,id:f.id});if(M.slam&&f.y<=0)emit(g,'slam',{i:f.i,r:M.slam,x:f.x+f.fx*(M.radial?0:1.5),z:f.z+f.fz*(M.radial?0:1.5)});
  if(M.plant){const q=min(M.reach||.2,d+.95);plant(g,f,f.x+f.fx*q,f.z+f.fz*q)}
  if(M.flash){f.pw=lit(f);f.lm=f.lt=f.lr=0;emit(g,'flash',{i:f.i,n:f.pw,big:M.daze||0,x:f.x+(M.daze?0:f.fx*.9),y:f.y+1.3,z:f.z+(M.daze?0:f.fz*.9)})}
  if(M.gift){const q=min(M.reach+.2,d);box(g,f,f.x+f.fx*q,f.z+f.fz*q)}
  if(M.drop){const q=d+2.1;stool(g,f,f.x+f.fx*q,f.z+f.fz*q)}
  if(M.recall){for(const n of f.nd)g.pj.push({id:n.id,i:f.i,k:'home',x:n.x,y:0,z:n.z,fx:0,fz:1,l:PROJ.home.life});emit(g,'recall',{i:f.i,x:f.x,y:1.2,z:f.z,n:f.nd.length});f.nd=[]}
  if(M.proj){const P=PROJ[M.proj];g.pj.push({id:++g.pid,i:f.i,k:M.proj,x:f.x+f.fx*.9,y:f.y,z:f.z+f.fz*.9,fx:f.fx,fz:f.fz,l:P.life});if(M.proj==='seat'){f.kd=1;f.kp=g.pid;f.kx=f.x;f.kz=f.z}emit(g,'shot',{i:f.i,kind:M.proj,x:f.x,y:f.y+1.1,z:f.z})}}
 // strings, launcher follow-up and cancels open once the move has touched something
 if(M.late&&i<M.late&&(f.bb===BTN.L||f.bb===BTN.H))f.bt=10; // remember the press until the follow-up may start
 const open=M.n&&i>M.s&&i>=(M.late||0)&&(f.con||i>=M.s+M.a+3);
 if(open&&f.bb){const k=f.bb===BTN.L?'L':f.bb===BTN.H?'H':0;if(k&&M.n[k]&&(!(M.lift||M.hit)||f.con===2)){const on=onbeat(f)&&(f.e&(BTN.L|BTN.H));f.bb=0;start(g,f,o,M.n[k]);if(on){f.ob=1;f.gv=min(3,f.gv+1);f.gt=300;emit(g,'onbeat',{i:f.i,n:f.gv,x:f.x,y:1.1,z:f.z})}if(M.lift||cfg(f).moves[f.mv].air){f.y=max(f.y,.01);f.vy=M.lift?12:max(f.vy,4)}return}
  if(M.lift&&f.con===2&&f.bb===BTN.J){f.bb=0;jump(g,f,f.fx*.4,f.fz*.4);f.vy=12.5;return}}
 if(f.con&&i>M.s+1&&!M.cost&&!M.air){const k=f.bb;if(k===BTN.S&&f.en>=cfg(f).moves.S.cost){f.bb=0;start(g,f,o,dx||dz?'B':'S');return}if(k===BTN.U&&f.en>=100){f.bb=0;start(g,f,o,'U');return}if(k===BTN.D&&f.con===2&&f.dk<=0){f.bb=0;f.dk=30;dash(g,f,o,1,0,0);return}}
 if(M.air){if(f.y<=0&&i>2){set(f,'idle');f.dk=4}else if(i>=M.s+M.a+M.r)set(f,'jump');return}
 if(i>=M.s+M.a+M.r)set(f,'idle')}

function phys(g,f,o){f.x+=f.vx*dt;f.z+=f.vz*dt;const M=move(f);
 if(f.y>0||f.vy>0){const fl=f.st==='dash'||M&&M.leap&&f.f>=M.leap[1];if(!fl)f.vy-=GRAV*(f.st==='launch'?.92:M&&M.air?.72:1)*dt;f.y+=f.vy*dt;
  if(f.y<=0){const v=f.vy;f.y=0;f.vy=0;if(f.st==='launch'){if(v<-14&&!f.bn){f.bn=1;f.vy=6.5;f.y=.01;f.f=0;emit(g,'slam',{i:f.i,r:1.7,x:f.x,z:f.z,body:1})}else{set(f,'down');f.jug=0;f.inv=3;emit(g,'fall',{i:f.i,id:f.id,x:f.x,z:f.z,v:-v})}}
   else if(f.st==='jump'||f.st==='dash'){set(f,'idle');f.dk=3;emit(g,'landed',{i:f.i,id:f.id,x:f.x,z:f.z})}else if(f.st==='vanish'||f.st==='idle'){}}}
 else if(f.st==='launch'&&f.f>1){set(f,'down')}
 if(f.st==='idle'&&f.y>0)set(f,'jump');
 // knocked into the standing chair: it stops the flight, hurts, and bounces back to her hands
 if(f.st==='launch'&&o.kd===2&&f.y<1.4&&f.vx*f.vx+f.vz*f.vz>30){const x=o.kx-f.x,z=o.kz-f.z,c=cfg(f).r+.35;if(x*x+z*z<c*c){f.hp=max(f.hp>0?1:0,f.hp-42);emit(g,'crash',{i:o.i,v:f.i,x:o.kx,y:.8,z:o.kz});f.vx*=-.18;f.vz*=-.18;f.vy=6;o.kd=0;o.kt=0;g.hs=max(g.hs,11)}}
 bound(g,f)}
function bound(g,f){const r=sqrt(f.x*f.x+f.z*f.z);if(r<=ARENA)return;const nx=f.x/r,nz=f.z/r,out=f.vx*nx+f.vz*nz;f.x=nx*ARENA;f.z=nz*ARENA;
 if(f.st==='launch'&&out>6){let bi=-1,bd=5.2;for(let i=0;i<12;i++){const x=PILLARS[i][0]-f.x,z=PILLARS[i][1]-f.z,d=sqrt(x*x+z*z);if(d<bd){bd=d;bi=i}}
  f.vx=-nx*2.5;f.vz=-nz*2.5;f.vy=max(f.vy,5);if(bi>=0&&g.pl[bi]){g.pl[bi]=0;f.hp=max(f.hp>0?1:0,f.hp-45);emit(g,'pillar',{n:bi,i:f.i,x:f.x,y:f.y+1,z:f.z,nx,nz});g.hs=max(g.hs,10)}else emit(g,'edge',{i:f.i,x:f.x,y:f.y+1,z:f.z});return}
 if(out>0){f.vx-=nx*out;f.vz-=nz*out}}
function push(a,b){if(a.st==='thrown'||b.st==='thrown'||a.st==='down'||b.st==='down'||a.inv&&move(a)?.blink||b.inv&&move(b)?.blink)return;const h=a.y>b.y?b:a,t=a.y>b.y?a:b;if(t.y>h.y+cfg(h).h*.8)return;
 let x=b.x-a.x,z=b.z-a.z,d=sqrt(x*x+z*z),m=cfg(a).r+cfg(b).r;if(d>=m)return;if(d<.001){x=a.fx;z=a.fz;d=1}const k=(m-d)/2/d;a.x-=x*k;a.z-=z*k;b.x+=x*k;b.z+=z*k;
 for(const f of[a,b]){const r=sqrt(f.x*f.x+f.z*f.z);if(r>ARENA){f.x*=ARENA/r;f.z*=ARENA/r}}}

function test(f,o){const M=move(f);if(!M||f.hc||f.f<M.s||f.f>=M.s+M.a||M.proj||M.fetch||!vulnerable(o))return false;
 const x=o.x-f.x,z=o.z-f.z,R=cfg(o).r;if(o.y+cfg(o).h<f.y+M.y0||o.y>f.y+M.y1)return false;
 if(M.grab&&(o.st!=='idle'&&o.st!=='guard'&&o.st!=='charge'&&o.st!=='bstun'&&o.st!=='stagger'&&o.st!=='atk'&&o.st!=='dash'&&!(M.chain&&o.st==='hit')||o.y>.3))return false;
 if(M.sky){const a=o.x-f.sx,b=o.z-f.sz;return x*x+z*z<M.sky*M.sky&&a*a+b*b<(R+.75)*(R+.75)}
 const L=lit(f);if(M.radial){const q=M.radial+R+(M.flash?.3*f.pw:0);return x*x+z*z<q*q}
 const u=x*f.fx+z*f.fz,w=x*f.fz-z*f.fx;return u>-.35&&u<M.reach+R+L*(M.ray||.1)&&(w<0?-w:w)<M.w+R*.8}
const facing=(o,f)=>o.fx*(f.x-o.x)+o.fz*(f.z-o.z)>-.2;
function damage(g,f,o,d){const s=o.combo<3?1:max(.35,1-.09*(o.combo-2));const n=Math.round(d*s*(cfg(o).frail||1));o.hp=max(0,o.hp-n);o.combo++;o.cd=6;o.tot=(o.combo===1?0:o.tot||0)+n;unwind(g,o,30);leak(g,o);o.gv=o.gt=0;if(o.lm<100)o.lm=max(0,o.lm-5);f.en=min(100,f.en+d*.07);o.en=min(100,o.en+d*.05);return n}
function knock(o,vx,vy,vz){set(o,'launch',{vx,vy,vz,stun:60,bn:0});if(o.y<=0)o.y=.01}
/* one contact: f's move (or projectile) M against o */
function land(g,f,o,M,pj){const hx=pj?pj.x:o.x-f.fx*cfg(o).r,hz=pj?pj.z:o.z-f.fz*cfg(o).r,hy=pj?1.1+o.y*.6:o.y+(M.p>1?1.25:1.35)*(cfg(o).h/1.9),at={x:hx,y:hy,z:hz};if(!pj)f.hc=1;
 const dx=pj?pj.fx:f.fx,dz=pj?pj.fz:f.fz;
 const blocking=(o.st==='guard'||o.st==='bstun'&&(o.pb&BTN.G))&&o.y<=0&&facing(o,pj?{x:pj.x-dx*2,z:pj.z-dz*2}:f);
 if(M.grab){const th=f.mv;set(f,'throwing',{th});set(o,'thrown',{th});face(f,o);face(o,f);const q=cfg(f).r+cfg(o).r+.1;o.x=f.x+f.fx*q;o.z=f.z+f.fz*q;bound(g,o);emit(g,'grab',{i:f.i,v:o.i,...at});return}
 const CM=move(o);
 if(CM&&CM.counter&&!M.ult&&o.f>=CM.counter[0]&&o.f<=CM.counter[1]&&facing(o,pj?{x:pj.x-dx*2,z:pj.z-dz*2}:f)){o.ec=min(3,o.ec+1);g.hs=pj?7:12;emit(g,'counter',{i:o.i,v:f.i,...at});
  unwind(g,f,100);if(!pj){set(f,'stagger',{stun:30,vx:-dx*2,vz:-dz*2});start(g,o,f,'CR');return}
  if(M.home)return;const x=f.x-pj.x,z=f.z-pj.z,q=sqrt(x*x+z*z)||1;pj.i=o.i;pj.fx=x/q;pj.fz=z/q;pj.l=M.life;pj.x=o.x+pj.fx*.9;pj.z=o.z+pj.fz*.9;return true}
 if(blocking){if(o.st==='guard'&&o.f<=8&&!M.ult){o.en=min(100,o.en+14);g.hs=12;emit(g,'parry',{i:o.i,v:f.i,...at});if(!pj){unwind(g,f,100);f.vx=-dx*5;f.vz=-dz*5;set(f,'stagger',{stun:40})}o.f=0;return}
  o.gd-=M.g*(f.awake?1.15:1)*(o.id==='chair'&&!o.kd?.75:1);o.en=min(100,o.en+2);if(!pj){f.con=1;unwind(g,f,M.multi?8:22)}
  if(o.gd<=0){o.gd=60;set(o,'stagger',{stun:72,vx:dx*5,vz:dz*5});g.hs=14;emit(g,'break',{i:f.i,v:o.i,...at});return}
  set(o,'bstun',{stun:M.bs,vx:dx*(3+M.p),vz:dz*(3+M.p)});if(!pj&&!M.radial&&!M.sky){f.vx=-dx*2.5;f.vz=-dz*2.5}g.hs=M.p+2;emit(g,'block',{i:f.i,v:o.i,p:M.p,...at});return}
 const OM=move(o);
 if(OM&&OM.armor&&o.ar>0&&o.f>=OM.armor[0]&&o.f<OM.armor[1]&&!M.ult){o.ar--;const n=damage(g,f,o,M.dmg*.6);o.combo=0;if(!pj)f.con=1;g.hs=M.st;emit(g,'armor',{i:f.i,v:o.i,p:M.p,dmg:n,...at});return}
 if(M.ult){beginCine(g,f,o);return}
 const fl=!pj&&M.flash?f.pw:0,zp=M.zap&&f.ch?f.ch:0,pw=!pj&&M.spend?f.pw:0,n=damage(g,f,o,M.dmg*(f.awake?1.18:1)*(1+.34*pw)*(1+.42*zp)*(1+.06*revs(f))*(1+.08*lit(f)+.32*fl)*(f.bo?.9:1));if(!M.flash)glow(g,f,pj?10:M.multi?3:7+4*M.p);wind(g,f,pj?8:M.multi?6:8+4*M.p);if(!pj){f.con=2;if(M.store&&f.ec<3){f.ec++;emit(g,'beat',{i:f.i,n:f.ec})}}
 if(!pj&&f.ob&&!o.eq){o.eq=15;o.ed=Math.round((M.multi?M.dmg*3:M.dmg)*(.16+.1*f.gv))}if(M.tag)tag(g,f,at);if(zp){f.ch=f.ct=0;emit(g,'zap',{i:f.i,v:o.i,n:zp,...at})}
 if(pw)emit(g,'toll',{i:f.i,v:o.i,n:pw,...at});const airborne=o.y>.05||o.st==='launch',dead=o.hp<=0;
 g.hs=M.st+(pw+zp+fl)*2+(dead?10:0);const c=o.combo;
 if(dead)knock(o,dx*max(9,M.kb),max(7,M.ku),dz*max(9,M.kb));
 else if(M.daze&&fl&&!airborne){const n=16+13*fl;set(o,'stagger',{stun:n,vx:dx*2,vz:dz*2});o.cd=n+6;emit(g,'daze',{i:f.i,v:o.i,n:fl})}
 else if(M.ku<0){const bn=o.bn;knock(o,dx*M.kb,airborne?M.ku:9,dz*M.kb);if(airborne)o.bn=bn}
 else if(M.ku>0||airborne){o.jug=airborne?o.jug+1:0;const up=max(M.ku,4.4)*max(.25,1-.11*o.jug),bn=o.bn;knock(o,dx*(M.kb+pw*2),up,dz*(M.kb+pw*2));if(airborne)o.bn=bn;
  if(!pj&&M.air)f.vy=max(f.vy,up*.9)}
 else set(o,'hit',{stun:Math.round(M.hs*max(.6,1-.03*c)),vx:dx*M.kb,vz:dz*M.kb,hv:M.p,hm:M.crumple?2:c&1});
 emit(g,'hit',{i:f.i,v:o.i,p:M.p,dmg:n,mv:pj?'P':f.mv,n:c,...at})}
function shots(g){const keep=[];for(const p of g.pj){const P=PROJ[p.k],o=g.fs[1-p.i],f=g.fs[p.i];let got=0;if(P.home){const hx=f.x-p.x,hz=f.z-p.z,hd=sqrt(hx*hx+hz*hz);if(hd<.75)got=1;else{p.fx=hx/hd;p.fz=hz/hd}}p.x+=p.fx*P.spd*dt;p.z+=p.fz*P.spd*dt;p.l--;if(P.turn&&p.l===P.turn){p.fx=-p.fx;p.fz=-p.fz;p.h=0;emit(g,'turn',{i:p.i,x:p.x,y:1.1,z:p.z})}const x=o.x-p.x,z=o.z-p.z,R=P.r+cfg(o).r;
  let dead=got||p.l<=0||p.x*p.x+p.z*p.z>(ARENA+3)*(ARENA+3);
  if(!dead&&!p.h&&vulnerable(o)&&x*x+z*z<R*R&&o.y<p.y+P.y1&&o.y+cfg(o).h>p.y+P.y0){const back=land(g,f,o,P,p);if(P.lay&&!back){p.got=1;emit(g,'burst',{i:p.i,x:p.x,y:.8,z:p.z})}if(P.home||P.turn&&!back&&p.l>P.turn)p.h=1;else if(!back)dead=true}
  if(!dead)for(const q of g.pj)if(q!==p&&q.i!==p.i&&!q.x0&&(q.x-p.x)*(q.x-p.x)+(q.z-p.z)*(q.z-p.z)<1.4){q.x0=p.x0=1;emit(g,'clash',{x:p.x,y:1,z:p.z})}
  if(!dead&&!p.x0)keep.push(p);else if(P.stick&&!p.x0&&f.id==='spindle')plant(g,f,p.x+p.fx*.6,p.z+p.fz*.6),emit(g,'shotend',{id:p.id});else{if(P.lay&&!p.x0&&!p.got&&f.id==='tree')box(g,f,p.x,p.z);emit(g,'shotend',{id:p.id})}}g.pj=keep.filter(p=>!p.x0)}

/* finishers: the sim owns timing and damage, the renderer owns the choreography */
function beginCine(g,f,o){let x=(f.x+o.x)/2,z=(f.z+o.z)/2;const r=sqrt(x*x+z*z);if(r>6){x*=6/r;z*=6/r}g.cine={i:f.i,k:f.id,vk:o.id,f:0,x,z,ax:f.fx,az:f.fz};g.pj=[];set(f,'cine');set(o,'cine');f.lm=f.lt=f.lr=0;for(const q of[f,o]){if(q.kd)q.kd=q.kt=0;q.eq=0;q.gf=[]}for(const q of[f,o])q.vx=q.vy=q.vz=q.y=0;emit(g,'ult',{i:f.i,id:f.id,name:CINE[f.id].name})}
function cine(g){const c=g.cine,D=CINE[c.k],f=g.fs[c.i],o=g.fs[1-c.i];c.f++;f.f++;o.f++;
 D.hits.forEach(([t,d,p],n)=>{if(t===c.f){const q=Math.round(d*(f.awake?1.15:1));o.hp=max(0,o.hp-q);o.combo=n+1;o.cd=6;o.tot=(n?o.tot:0)+q;emit(g,'chit',{i:f.i,v:o.i,n,p,dmg:q,kind:c.k,last:n===D.hits.length-1})}});
 if(c.f<D.len)return;
 g.cine=null;f.x=c.x+c.ax*D.end;f.z=c.z+c.az*D.end;o.x=c.x+c.ax*2.2;o.z=c.z+c.az*2.2;f.y=o.y=0;for(const q of[f,o])bound(g,q);face(f,o);face(o,f);set(f,'idle');set(o,'down');emit(g,'ultend',{i:f.i});
 if(o.hp<=0&&g.ph==='fight'){finish(g,f.i,'ult');g.slow=0}}
