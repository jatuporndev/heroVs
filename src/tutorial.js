// First-run lesson. It is a real match against a scripted partner: each step names the keys, watches the
// simulation for proof that the player did it, and tells the partner how to behave.
import {BTN,pack,vecToDir} from './sim/input.js';
import {newGame,cfg,INTRO1,ROUND,HP} from './sim/game.js';
const hit=(e,...m)=>e.k==='hit'&&e.i===0&&m.includes(e.mv);
// keys: caps to show · n: how many times · ev/run: progress · foe: partner behaviour · set: state to prepare
export const STEPS=[
 {keys:['W','A','S','D'],t:'เดินรอบสนาม',s:'ตัวละครหันหาคู่ต่อสู้ให้เอง',n:60,quiet:1,run:g=>Math.hypot(g.fs[0].vx,g.fs[0].vz)>1.5&&g.fs[0].st==='idle'},
 {keys:['Shift'],t:'พุ่งเข้าหาคู่ต่อสู้',s:'ใช้ปิดระยะ',ev:e=>e.k==='dash'&&e.i===0&&e.side===0},
 {keys:['A','Shift'],or:['D','Shift'],t:'หลบข้าง',s:'กดทิศค้างไว้แล้วกด Shift',ev:e=>e.k==='dash'&&e.i===0&&Math.abs(e.side)===1},
 {keys:['Space'],touch:1,t:'กระโดด',s:'แตะ K แล้วปัดนิ้วขึ้น',ev:e=>e.k==='jump'&&e.i===0},
 {keys:['J','J','J'],t:'ต่อคอมโบเบา',s:'กด Shift พุ่งเข้าประชิด แล้วกด J ต่อเนื่อง 3 ครั้ง',ev:e=>hit(e,'L3')},
 {keys:['J','K'],t:'เสยให้ลอย',s:'กด K ต่อจากหมัดแรกที่โดน',ev:e=>hit(e,'LH')},
 {keys:['J','K','J','J','K'],t:'คอมโบกลางอากาศ',s:'เสยลอยแล้วต่อด้วย J J ปิดด้วย K',ev:e=>hit(e,'A3')},
 {keys:['U'],hold:1,t:'กันการโจมตี',s:'กด U ค้างไว้ตอนคู่ต่อสู้ต่อยมา',foe:'jab',ev:e=>(e.k==='block'&&e.v===0)||(e.k==='parry'&&e.i===0)},
 {keys:['O'],t:'ทุ่มคนที่กันอยู่',s:'การทุ่มชนะการกัน ต้องอยู่ประชิด',st:'กด U แล้วลากนิ้วไป J ต้องอยู่ประชิด',foe:'guard',ev:e=>e.k==='grab'&&e.i===0},
 {keys:['Shift'],t:'สลับร่างหนีคอมโบ',s:'ปล่อยให้โดนต่อย แล้วกด Shift ระหว่างโดน',foe:'string',ev:e=>e.k==='sub'&&e.i===0},
 {keys:['L'],t:'ใช้สกิล',s:'ยืนนิ่งคือท่าไกล กดพร้อมทิศคือท่าบุก',set:g=>{g.fs[0].en=Math.max(60,g.fs[0].en)},n:2,ev:e=>e.k==='swing'&&e.i===0&&(e.mv==='S'||e.mv==='B'),keep:60},
 {keys:['Q'],hold:1,t:'ชาร์จแหวน',s:'กดค้างจนวงแหวนมุมจอเต็ม',set:g=>{g.fs[0].en=40},done:g=>g.fs[0].en>=100},
 {keys:['I'],t:'ปล่อยไม้ตาย',s:'แหวนเต็มแล้ว เข้าใกล้และกดเลย',set:g=>{g.fs[0].en=100},keep:100,ev:e=>e.k==='ultend'&&e.i===0},
 {keys:['Q'],hold:1,t:'ปลดพลัง',s:'เลือดเหลือน้อย กด Q ค้างเพื่อพลิกเกม ได้ยกละครั้ง',set:g=>{const f=g.fs[0];f.hp=300;f.used=f.awake=0},low:1,ev:e=>e.k==='awaken'&&e.i===0}];
/* touch: lessons for moves that are a gesture there and a plain key elsewhere */
export function makeTutorial(ui,done,touch=false){const L=STEPS.filter(s=>touch||!s.touch);const g=newGame('kite','anvil');g.ph='fight';g.f=0;g.best=0;g.tut=1;let i=-1,c=0,wait=50,t=0,last=0;
 const next=()=>{i++;c=0;if(i>=L.length){ui.lesson(null);done();return}L[i].set?.(g);ui.lesson(L[i],i,L.length)};
 return{g,
  /* partner input */
  foe(){const s=L[i],me=g.fs[1],p=g.fs[0];t++;if(!s||wait>0||!s.foe||g.cine)return 0;if(s.foe==='guard')return pack(BTN.G,0);
   const dx=p.x-me.x,dz=p.z-me.z,gap=Math.sqrt(dx*dx+dz*dz)-cfg(me).r-cfg(p).r,d=vecToDir(dx,dz);
   if(me.st==='atk'&&s.foe==='string'&&me.con){last=last?0:BTN.L;return pack(last,0)}last=0;
   if(me.st!=='idle')return 0;if(gap>1)return pack(0,d);return t%80===0?pack(BTN.L,0):0},
  /* after each simulation tick */
  after(){g.time=ROUND;const s=L[i];for(const f of g.fs){f.sub=4;if(f.hp<450&&!(f.i===0&&s?.low&&!f.awake)&&f.combo===0&&!g.cine)f.hp=HP}
   if(s?.low&&!g.fs[0].used)g.fs[0].hp=300;if(s?.keep)g.fs[0].en=Math.max(s.keep,g.fs[0].en);
   if(wait>0){if(!g.cine&&--wait===0)next();return}if(!s)return;
   let hitn=0;if(s.ev)for(const e of g.ev)if(s.ev(e))hitn++;if(s.run?.(g))hitn++;if(hitn){c+=hitn;if(!s.quiet)ui.lessonCount(c,s.n||1)}
   if(s.done?s.done(g):c>=(s.n||1)){ui.lessonOk();wait=75;}},
  get index(){return i}}}
