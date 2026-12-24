// The bot is just another input source: it looks at the match (a few frames late, like a person) and returns an input integer.
import {BTN,pack,vecToDir} from './input.js';
import {move,cfg,HP,onbeat,lit} from './game.js';
export const LEVELS={
 easy:{name:'ฝึกหัด',lag:22,block:.22,agg:.35,combo:.35,sub:.08,ult:.3,parry:0,beat:.1,think:26},
 normal:{name:'ฮีโร่',lag:15,block:.5,agg:.6,combo:.7,sub:.3,ult:.7,parry:.05,beat:.6,think:16},
 hard:{name:'ตำนาน',lag:9,block:.76,agg:.8,combo:.94,sub:.55,ult:1,parry:.16,beat:.7,think:9}};
export function makeBot(i,level='normal',seed=7){
 const L=LEVELS[level],past=[];let s=seed|0||1,plan='wait',pt=0,strafe=1,hold=0,held=0,guard=0,seen=-1,resp=0,subSn=-1,subGo=0,comboGo=1,last=0,comboSn=-1,beatGo=0,boxId=-1,boxGo=false;
 const rnd=()=>{s=(s*1664525+1013904223)|0;return(s>>>0)/4294967296};
 return g=>{
  const me=g.fs[i],op=g.fs[1-i];past.push({st:op.st,mv:op.mv,f:op.f,sn:op.sn,y:op.y,pj:g.pj.some(p=>p.i!==i)});if(past.length>L.lag)past.shift();
  if(g.ph!=='fight'||g.cine)return 0;
  const o=past[0],dx=op.x-me.x,dz=op.z-me.z,d=Math.sqrt(dx*dx+dz*dz)||1,gap=d-cfg(me).r-cfg(op).r,fw=vecToDir(dx,dz),bk=vecToDir(-dx,-dz),sd=vecToDir(-dz*strafe,dx*strafe);
  const tap=(b,dir=0)=>{const r=last&b?0:b;last=r;return pack(r,dir)};
  // being hit: maybe burn a substitution, decided once per hit
  if(me.st==='hit'||me.st==='launch'){if(me.sn!==subSn){subSn=me.sn;subGo=me.combo>=2&&rnd()<L.sub*(me.hp<350?1.4:.8)}return subGo&&me.f>4?tap(BTN.D):0}
  if(me.st==='down')return me.f>20?pack(BTN.G,0):0;
  // keep strings going while they connect
  const M=move(me);
  if(M){if(comboSn!==me.sn){comboSn=me.sn;comboGo=rnd()<L.combo;if(me.id==='guitar')beatGo=rnd()<L.beat}
   // on the beat: wait for the strings to flash
   if(beatGo&&me.id==='guitar'&&me.con===2&&M.n&&comboGo&&!onbeat(me)&&me.f<Math.max(M.s+M.a,M.late||0)+4){last=0;return 0}
   if(me.con&&comboGo){if(me.con===2&&me.en>=100&&rnd()<L.ult*.3)return tap(BTN.U);
    if(me.con===2&&!M.n&&!M.cost&&me.en>=45&&op.hp<500&&rnd()<.1)return tap(BTN.S,fw);
    if(M.n){const{L:l,H:h}=M.n;return tap(!l||h&&me.con===2&&!M.air&&!M.lift&&rnd()<(lit(me)>1?.65:.3)?BTN.H:BTN.L)}}last=0;return 0}
  if(me.st==='throwing')return cfg(me).moves[me.th].n&&comboGo&&me.f>20?tap(BTN.H):0;
  // reactions to what it saw a moment ago
  const om=o.st==='atk'?cfg(op).moves[o.mv]:null,threat=om&&(o.f<om.s+om.a)&&(gap<om.reach+1.6||om.ult&&gap<9||om.radial||om.blink)||o.pj&&gap>1||o.st==='dash'&&gap<4;
  if(threat&&o.sn!==seen){seen=o.sn;const r=rnd();resp=r<L.parry?3:r<L.block?1:r<L.block+.12?2:0;if(om&&om.grab)resp=rnd()<L.block*.7?4:0;
   // a guard raised in the last few frames is a parry. Those are rolled for above, not handed out because a move's startup happens to match the lag
   if(resp===1&&om&&!om.ult&&me.st!=='guard'){const left=om.s-o.f-past.length+1;if(left<=8)resp=left>3&&rnd()<.4?2:0}}
  // the gong is a better answer than a plain guard, when there is ring energy for it
  if(threat&&resp===1&&me.id==='gong'&&me.en>=12&&!(om&&(om.grab||om.ult))&&(gap<3.2||o.pj)&&rnd()<L.agg*.9){resp=0;return tap(BTN.S)}
  if(threat&&resp===1)guard=10+(rnd()*8|0);
  if(threat&&resp===2){resp=0;return tap(BTN.D,sd)}
  if(threat&&resp===4){resp=0;return tap(BTN.J,bk)}
  if(threat&&resp===3){last=0;return me.st==='guard'&&me.f>6?0:pack(BTN.G,0)}
  if(guard>0){guard--;last=0;return pack(BTN.G,0)}
  // punish openings
  const open=o.st==='stagger'||om&&o.f>om.s+om.a+2;
  if(open&&gap<4&&rnd()<L.agg*.35){if(me.en>=100&&rnd()<L.ult)return tap(BTN.U);return gap<(cfg(me).rng||1.1)?tap(BTN.L):tap(BTN.D,fw)}
  if(me.hp<=HP*.35&&!me.used&&gap>3.5||held&&!me.used&&me.hp<=HP*.35){held=1;last=0;return pack(BTN.C,0)}held=0;
  if(--pt<=0){const r=rnd();pt=L.think+(rnd()*L.think*1.5|0);if(rnd()<.35)strafe=-strafe;
   if(gap>4.5)plan=r<.25?'shot':r<.25+L.agg*.5?'rush':me.en<60&&r<.85?'charge':'walk';
   else if(gap>(cfg(me).rng||1.25))plan=r<L.agg*.55?'rush':r<.62?'step':r<.72?'shot':r<.8&&me.en>=30?'blink':r<.88?'jump':'strafe';
   else plan=(o.st==='guard'||o.st==='bstun')&&r<.45?'throw':r<L.agg?'jab':r<L.agg+.1?'heavy':r<L.agg+.16?'back':'strafe'}
  const J=cfg(me).rng||1.1;
  // needles standing behind the opponent are worth calling home
  if(me.nd.length&&me.st==='idle'){let q=0;for(const n of me.nd){const ax=me.x-n.x,az=me.z-n.z,L2=ax*ax+az*az||1,t=((op.x-n.x)*ax+(op.z-n.z)*az)/L2,ex=n.x+ax*t-op.x,ez=n.z+az*t-op.z;if(t>.05&&t<1&&ex*ex+ez*ez<.6)q++}if(q&&rnd()<L.agg*.05*q*(o.st==='idle'?1:1.6))return tap(BTN.H)}
  if(me.id==='spindle'){if(plan==='blink'&&gap>2.2)plan='shot';if(plan==='shot'&&me.nd.length>2)plan='strafe';if(gap<1&&me.en>=18&&rnd()<L.agg*.03)return tap(BTN.S,bk)}
  if(me.id==='gong'&&me.ec>1&&gap<1.6&&me.st==='idle'&&rnd()<L.agg*.05*me.ec)return tap(BTN.H);
  // three charges are worth a snap from anywhere, and so is a whiff or a landing
  if(me.id==='coil'&&me.ch&&me.st==='idle'&&gap<7.5&&rnd()<L.agg*(me.ch>2?.07:.012)*(o.st==='atk'||open?2.5:1))return tap(BTN.H);if(me.id==='coil'&&plan==='blink'&&gap>4)plan='shot';
  // CHAIR goes back for it when there is room, or kicks you at it when you stand in between
  if(me.id==='chair'&&me.kd===2&&me.st==='idle'){const ax=me.kx-me.x,az=me.kz-me.z,q=Math.sqrt(ax*ax+az*az)||1,on=(ax*dx+az*dz)/q/d;if(gap<1.5&&q>d&&on>.9&&rnd()<L.agg*.08)return tap(BTN.H);if((gap>3||me.kt>240)&&rnd()<L.agg*.05)return tap(BTN.S)}
  // presents: set them off when somebody stands near one, fetch one when hurt, and walk round the other side's
  if(me.id==='tree'){if(me.st==='idle'&&me.gf.length){let q=9,e=null,ed=6;for(const b of me.gf){const x=op.x-b.x,z=op.z-b.z,u=b.x-me.x,w=b.z-me.z,l=Math.sqrt(u*u+w*w);q=Math.min(q,Math.sqrt(x*x+z*z));if(l<ed&&g.wf-b.b>20){ed=l;e=b}}if(q<1.7&&me.en>=24&&rnd()<L.agg*.07)return tap(BTN.S,fw);if(e&&me.hp<HP*.75&&gap>2.6&&ed<gap){last=0;return pack(0,vecToDir(e.x-me.x,e.z-me.z))}}
   if(plan==='blink'&&(gap>2||me.gf.length))plan='shot';if(plan==='shot'&&me.gf.length>2)plan='strafe'}
  // a full lamp has to go somewhere before it snaps
  if(me.id==='bulb'){const n=lit(me);if(n&&me.st==='idle'&&gap<1.6+.3*n&&me.en>=22&&rnd()<L.agg*(n>2?.16:.03*n))return tap(BTN.S,fw);if(n>2&&gap>2.5&&plan!=='rush'&&rnd()<L.agg*.1)plan='rush';if(plan==='blink'&&(!n||gap>2.4))plan='shot'}
  if(op.gf.length&&me.st==='idle')for(const b of op.gf){const x=b.x-me.x,z=b.z-me.z,l=Math.sqrt(x*x+z*z);if(l<1.75&&x*dx+z*dz>0){if(boxId!==b.id){boxId=b.id;boxGo=rnd()<L.block+.15}if(boxGo){last=0;return pack(0,vecToDir(-z*strafe-x*.4,x*strafe-z*.4))}break}}
  // a wound-up top does not stop to think
  if(me.rg>0&&me.st==='idle'&&(plan==='strafe'||plan==='charge')&&rnd()<L.agg*.12)plan=gap<J?'jab':'rush';
  if(me.id==='top'&&plan==='shot'&&gap<2.4&&me.en>=24)plan='blink';
  const once=(b,dir)=>{plan='strafe';return tap(b,dir)};
  switch(plan){
   case'shot':return me.en>=22?once(BTN.S,0):once(BTN.D,fw);
   case'blink':return once(BTN.S,fw);
   case'rush':if(me.st==='dash')return gap<J+.5?once(rnd()<.6?BTN.L:rnd()<.5?BTN.T:BTN.H,fw):pack(0,fw);if(gap<J){plan='jab';return 0}return tap(BTN.D,fw);
   case'charge':last=0;return pack(BTN.C,0);
   case'throw':return once(BTN.T,0);
   case'jab':return once(BTN.L,0);
   case'heavy':return once(BTN.H,0);
   case'jump':if(me.st==='jump')return me.vy<2?once(rnd()<.5?BTN.L:BTN.H,fw):pack(0,fw);return tap(BTN.J,fw);
   case'step':return once(BTN.D,sd);
   case'back':return once(BTN.D,bk);
   case'walk':case'step2':last=0;return pack(0,fw);
   default:last=0;return pack(0,gap>(me.id==='spindle'?4.5:3)?fw:gap<(me.id==='spindle'?1.5:.7)?bk:sd)}}}
