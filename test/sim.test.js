import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,step,INTRO1,HP,BEAT,onbeat,FUSE} from '../src/sim/game.js';
import {makeBot} from '../src/sim/bot.js';
import {COMBOS} from '../src/sim/moves.js';
import {BTN,pack,vecToDir} from '../src/sim/input.js';
const ready=(a,b)=>{const g=newGame(a,b);while(g.ph==='intro')step(g,0,0);return g};
const run=(g,n,a=()=>0,b=()=>0)=>{const ev=[];for(let i=0;i<n;i++){step(g,a(i,g),b(i,g));ev.push(...g.ev)}return ev};
const near=(g,d=1.5)=>{g.fs[0].x=-d/2;g.fs[1].x=d/2;return g};
const mash=(...ks)=>i=>i%6===0?ks[Math.min(ks.length-1,i/6|0)]:0;

test('bots finish whole matches, with finite state and varied moves',()=>{
 const seen={},wins=[0,0],lens=[];
 for(let k=0;k<12;k++){const g=newGame(),A=makeBot(0,['easy','normal','hard'][k%3],k+1),B=makeBot(1,['easy','normal','hard'][k%3],k+99);let n=0;
  while(g.ph!=='over'&&n<60*60*8){step(g,A(g),B(g));n++;for(const e of g.ev)seen[e.k+(e.mv?':'+e.id+e.mv:'')]=(seen[e.k+(e.mv?':'+e.id+e.mv:'')]||0)+1;for(const f of g.fs)for(const q of['x','y','z','vx','vy','vz','hp','en'])assert.ok(Number.isFinite(f[q]),q)}
  assert.equal(g.ph,'over');wins[g.fs[0].wins>=2?0:1]++;lens.push(Math.round(n/60))}
 console.log('wins kite/anvil',wins,'seconds',lens.join(' '));console.log(JSON.stringify(seen));
 for(const k of['hit','block','clash','sub','ult','awaken','grab','parry','pillar'])assert.ok(Object.keys(seen).some(q=>q.startsWith(k)),'never saw '+k)});
for(const[a,b]of[['spindle','kite'],['anvil','spindle'],['gong','kite'],['anvil','gong'],['gong','spindle'],['top','kite'],['anvil','top'],['top','gong'],['spindle','top'],['top','top'],['coil','kite'],['anvil','coil'],['coil','gong'],['spindle','coil'],['coil','top'],['coil','coil'],['chair','kite'],['anvil','chair'],['chair','gong'],['spindle','chair'],['chair','top'],['coil','chair'],['chair','chair'],['guitar','kite'],['anvil','guitar'],['guitar','gong'],['spindle','guitar'],['guitar','top'],['coil','guitar'],['guitar','chair'],['guitar','guitar'],['tree','kite'],['anvil','tree'],['tree','gong'],['spindle','tree'],['tree','top'],['coil','tree'],['tree','chair'],['guitar','tree'],['tree','tree']])test(`${a} v ${b}: bots finish`,()=>{const w=[0,0],seen=new Set();for(let k=0;k<6;k++){const l=['easy','normal','hard'][k%3],g=newGame(a,b),A=makeBot(0,l,k+5),B=makeBot(1,l,k+55);let n=0;while(g.ph!=='over'&&n++<30000){step(g,A(g),B(g));for(const e of g.ev)seen.add(e.k+(e.mv||''));for(const f of g.fs)assert.ok(Number.isFinite(f.x+f.y+f.z+f.hp))}assert.equal(g.ph,'over');w[g.fs[0].wins>=2?0:1]++}for(const k of[...(a==='spindle'||b==='spindle'?['plant','recall']:[]),...(a==='gong'||b==='gong'?['counter','beat','toll']:[]),...(a==='top'||b==='top'?['rev','stall']:[]),...(a==='coil'||b==='coil'?['tag','zap','leak','bolt']:[]),...(a==='chair'||b==='chair'?['chair','pick','crash']:[]),...(a==='tree'||b==='tree'?['gift','burst','treat']:[])])assert.ok(seen.has(k),k);console.log('wins',a,b,w)});
test('same inputs give the same match; state survives JSON (rollback ready)',()=>{
 let a=newGame(),b=newGame();const A=makeBot(0,'hard',5),B=makeBot(1,'hard',6);
 for(let i=0;i<5000;i++){const x=A(a),y=B(a);step(a,x,y);step(b,x,y);if(i%50===0)b=JSON.parse(JSON.stringify(b))}assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))});
for(const[c,o]of[['kite','anvil'],['anvil','kite'],['spindle','kite'],['spindle','anvil'],['gong','kite'],['gong','anvil'],['kite','gong'],['top','kite'],['top','anvil'],['kite','top'],['coil','kite'],['coil','anvil'],['kite','coil'],['chair','kite'],['chair','anvil'],['kite','chair'],['guitar','kite'],['guitar','anvil'],['kite','guitar'],['tree','kite'],['tree','anvil'],['kite','tree']])test(c+' v '+o+': throw, guard, finisher',()=>{
 let g=near(ready(c,o)),ev=run(g,60,i=>i===0?BTN.T:0,()=>BTN.G);assert.ok(ev.some(e=>e.k==='grab'));assert.ok(g.fs[1].hp<HP);
 g=near(ready(c,o));ev=run(g,40,i=>i===12?BTN.L:0,()=>BTN.G);assert.ok(ev.some(e=>e.k==='block'));assert.equal(g.fs[1].hp,HP);
 g=near(ready(c,o),4);g.fs[0].en=100;ev=run(g,360,i=>i===0?BTN.U:0);assert.ok(ev.some(e=>e.k==='ultend'));assert.ok(g.fs[1].hp<HP-250&&g.fs[1].hp>500)});
// press the listed buttons one per move; every press must come out, connect, and stay one unbroken combo
const play=(c,o,keys,guard,rv=0)=>{const g=near(ready(c,o),1.8);g.fs[0].rv=rv;let k=0,sn=-1,was=0;const moves=[];const ev=run(g,240,(i,g)=>{const f=g.fs[0];if(was||k>=keys.length)return was=0;const go=k===0||f.sn!==sn&&(f.con||f.st==='throwing'&&f.f>20);if(!go)return 0;sn=f.sn;was=1;return keys[k++]==='J'?BTN.L:BTN.H},()=>guard?BTN.G:0);for(const e of ev)if(e.k==='move'&&e.i===0)moves.push(e.mv);return{g,ev,moves}};
for(const[c,o]of[['kite','anvil'],['anvil','kite'],['spindle','kite'],['spindle','anvil'],['kite','spindle'],['anvil','spindle'],['gong','kite'],['gong','anvil'],['gong','spindle'],['kite','gong'],['anvil','gong'],['spindle','gong'],['top','kite'],['top','anvil'],['top','spindle'],['top','gong'],['top','top'],['kite','top'],['anvil','top'],['spindle','top'],['gong','top'],['coil','kite'],['coil','anvil'],['coil','spindle'],['coil','gong'],['coil','top'],['coil','coil'],['kite','coil'],['anvil','coil'],['spindle','coil'],['gong','coil'],['top','coil'],...['kite','anvil','spindle','gong','top','coil'].flatMap(o=>[['chair',o],[o,'chair']]),['chair','chair'],...['kite','anvil','spindle','gong','top','coil','chair'].flatMap(o=>[['guitar',o],[o,'guitar']]),['guitar','guitar'],...['kite','anvil','spindle','gong','top','coil','chair','guitar'].flatMap(o=>[['tree',o],[o,'tree']]),['tree','tree']])for(const[keys]of COMBOS[c].list)if(keys.length>1)test(`${c} v ${o}: listed combo ${keys} works`,()=>{const{ev,moves}=play(c,o,keys);assert.equal(moves.length,keys.length,moves.join());const h=ev.filter(e=>e.k==='hit'&&e.i===0);for(const m of moves)assert.ok(h.some(e=>e.mv===(m==='RC'?'P':m)),m+' missed');assert.equal(Math.max(...h.map(e=>e.n)),h.length,'combo dropped')});
test('the two heroes share no combo route past the first jabs, and only Kite launches',()=>{const r=c=>new Set(COMBOS[c].list.map(([k])=>play(c,c==='kite'?'anvil':'kite',k).moves.slice(2).join()));const a=r('kite');for(const x of r('anvil'))assert.ok(!a.has(x)||x==='L3',x);assert.ok(!play('anvil','kite','JKKK').moves.includes('LH'))});
test('spindle: needles stick, cap at three, and come home through the back of a guard',()=>{
 const g=near(ready('spindle','kite'),5);for(let k=0;k<4;k++){g.fs[0].en=100;run(g,70,i=>i===0?BTN.S:0,()=>0)}assert.equal(g.fs[0].nd.length,3);
 g.fs[1].x=g.fs[0].x+3;g.fs[1].z=g.fs[0].z;g.fs[0].nd=[{id:900,x:g.fs[0].x+6,z:g.fs[0].z}];g.fs[1].hp=HP;run(g,20,()=>0,()=>BTN.G);const ev=run(g,50,i=>i===0?BTN.H:0,()=>BTN.G);
 assert.ok(ev.some(e=>e.k==='recall'));assert.ok(ev.some(e=>e.k==='hit'&&e.mv==='P'));assert.equal(g.fs[0].nd.length,0);assert.equal(g.pj.length,0)});
test('a guard stops the combo grab',()=>{const{ev}=play('anvil','kite','JKK',1);assert.ok(!ev.some(e=>e.k==='grab'))});
test('substitution escapes a combo and awakening needs low health',()=>{
 let g=near(ready());let ev=run(g,60,mash(BTN.L),(i,g)=>g.fs[1].combo>=2&&i%2?BTN.D:0);assert.ok(ev.some(e=>e.k==='sub'));
 g=ready();run(g,60,()=>BTN.C);assert.equal(g.fs[0].awake,0);g.fs[0].hp=300;run(g,60,()=>BTN.C);assert.equal(g.fs[0].awake,1)});
test('gong: a strike into the raised gong is swallowed, banked and answered',()=>{const g=near(ready('gong','kite'));g.fs[0].en=60;const ev=run(g,60,i=>i===2?BTN.S:0,i=>i===0?BTN.H:0);
 assert.ok(ev.some(e=>e.k==='counter'));assert.equal(g.fs[0].hp,HP);assert.ok(g.fs[1].hp<HP);assert.equal(g.fs[0].ec,1)});
test('gong: a shot comes back to its owner, a throw still beats the stance',()=>{let g=near(ready('gong','kite'),5);g.fs[0].en=60;let ev=run(g,90,i=>i===12?BTN.S:0,i=>i===0?BTN.S:0);assert.ok(ev.some(e=>e.k==='counter'),'no counter');assert.equal(g.fs[0].hp,HP);assert.ok(g.fs[1].hp<HP);
 g=near(ready('gong','kite'));g.fs[0].en=60;ev=run(g,40,i=>i===0?BTN.S:0,i=>i===0?BTN.T:0);assert.ok(ev.some(e=>e.k==='grab'&&e.i===1))});
test('gong: banked beats make the heavy hit harder, and are spent',()=>{const hit=n=>{const g=near(ready('gong','kite'));g.fs[0].ec=n;run(g,60,i=>i===0?BTN.H:0);assert.equal(g.fs[0].ec,0);return HP-g.fs[1].hp};assert.ok(hit(1)>hit(0));assert.ok(hit(3)>hit(0)*1.9)});
const whole=(o,k,rv)=>{const{ev,moves}=play('top',o,k,0,rv),h=ev.filter(e=>e.k==='hit'&&e.i===0);assert.equal(moves.length,k.length,moves.join());for(const m of moves)assert.ok(h.some(e=>e.mv===m),`${m} missed at ${rv}`);assert.equal(Math.max(...h.map(e=>e.n)),h.length,`${k} dropped at ${rv}`)};
test('top: every string still connects at every speed',()=>{for(const o of['kite','anvil','spindle','gong'])for(const[k]of COMBOS.top.list)if(k.length>1)for(const rv of[0,30,60,95])whole(o,k,rv)});
test('top: hits wind the spin up, which makes moves quicker and harder',()=>{const jab=rv=>{const g=near(ready('top','kite'));g.fs[0].rv=rv;const n=run(g,60,i=>i===0?BTN.H:0).findIndex(e=>e.k==='hit');let t=0;const q=near(ready('top','kite'));q.fs[0].rv=rv;step(q,BTN.H,0);while(q.fs[1].hp===HP&&t++<60)step(q,0,0);assert.ok(n>=0);return[t,HP-q.fs[1].hp]};
 const a=jab(0),b=jab(95);assert.ok(b[0]<a[0]-2,a+' '+b);assert.ok(b[1]>a[1]*1.15);const{g,ev}=play('top','kite','JJKK');assert.ok(ev.some(e=>e.k==='rev'));assert.ok(g.fs[0].rv>=0)});
test('top: a guard, a hit taken or a rest runs the spin down',()=>{let g=near(ready('top','kite'));g.fs[0].rv=95;run(g,40,i=>i===12?BTN.L:0,()=>BTN.G);assert.ok(g.fs[0].rv<80);
 g=near(ready('top','kite'));g.fs[0].rv=g.fs[0].rg=95;run(g,20,()=>0,i=>i===0?BTN.L:0);assert.ok(g.fs[0].rv<=65);g=near(ready('top','kite'),6);g.fs[0].rv=95;run(g,360);assert.equal(g.fs[0].rv,0)});

test('coil: touches leave up to three charges, a heavy sets them all off for more',()=>{const{g}=play('coil','kite','JJJ');assert.equal(g.fs[0].ch,3);const hit=n=>{const g=near(ready('coil','kite'));Object.assign(g.fs[0],{ch:n,ct:n?400:0});const ev=run(g,60,i=>i===0?BTN.H:0);assert.equal(g.fs[0].ch,0);assert.equal(ev.some(e=>e.k==='zap'),n>0);return HP-g.fs[1].hp};assert.ok(hit(1)>hit(0));assert.ok(hit(3)>hit(0)*2);
 const{ev}=play('coil','kite','JJK');assert.equal(ev.find(e=>e.k==='zap').n,2)});
test('coil: with a charge out the heavy falls from the sky at range; standing still is hit, walking off, guarding or an empty hand is not',()=>{const far=(ch,b)=>{const g=near(ready('coil','kite'),7);Object.assign(g.fs[0],{ch,ct:ch?400:0});const ev=run(g,60,i=>i===0?BTN.H:0,b);return[HP-g.fs[1].hp,ev,g]};assert.ok(far(2)[0]>60);assert.equal(far(0)[0],0);assert.ok(!far(0)[1].some(e=>e.k==='bolt'));
 assert.equal(far(2,()=>pack(0,vecToDir(0,1)))[0],0);const[d,ev,g]=far(2,()=>BTN.G);assert.equal(d,0);assert.ok(ev.some(e=>e.k==='block'));assert.equal(g.fs[0].ch,2)});
test('coil: charges leak with time and are knocked loose by a hit',()=>{let g=near(ready('coil','kite'),6);Object.assign(g.fs[0],{ch:3,ct:420});run(g,400);assert.equal(g.fs[0].ch,3);run(g,400);assert.equal(g.fs[0].ch,0);
 g=near(ready('coil','kite'));Object.assign(g.fs[0],{ch:3,ct:420});run(g,20,()=>0,i=>i===0?BTN.L:0);assert.equal(g.fs[0].ch,2)});
test('coil: the orb leaves a charge, and one thrown back by the gong does not charge the gong',()=>{let g=near(ready('coil','kite'),4);g.fs[0].en=60;run(g,60,i=>i===0?BTN.S:0);assert.equal(g.fs[0].ch,1);g=near(ready('coil','gong'),4);for(const f of g.fs)f.en=60;const ev=run(g,140,i=>i===0?BTN.S:0,(i,g)=>g.pj.some(p=>p.i===0&&Math.abs(p.x-g.fs[1].x)<1.7)&&g.fs[1].st==='idle'?BTN.S:0);assert.ok(ev.some(e=>e.k==='counter'));assert.equal(g.fs[1].ch,0)});

test('the bot does not parry a slow jab just because its lag lines up with it',()=>{
 let jabs=0,parried=0;
 for(let k=0;k<24;k++){const g=newGame('anvil','kite'),A=makeBot(0,'hard',k*7+1),B=makeBot(1,'hard',k*13+99);let i=0;
  while(g.ph!=='over'&&i++<30000){const f=g.fs[0],mv=f.mv,sn=f.sn;step(g,A(g),B(g));if(f.sn!==sn&&f.mv==='L1')jabs++;if(mv==='L1'&&g.ev.some(e=>e.k==='parry'&&e.v===0))parried++}}
 assert.ok(jabs>100,`${jabs} jabs`);assert.ok(parried/jabs<.1,`${parried} of ${jabs} parried`)});

test('chair: thrown it stays on the floor, her hands are bare until she fetches it',()=>{const g=near(ready('chair','kite'),9);g.fs[0].en=60;const ev=run(g,75,i=>i===0?BTN.S:0),f=g.fs[0];assert.equal(f.kd,2);assert.ok(ev.some(e=>e.k==='chair'));assert.ok(f.kx>1);
 run(g,3,i=>i===0?BTN.L:0);assert.equal(f.mv,'F1');run(g,40);run(g,60,i=>i===0?BTN.S:0);assert.equal(f.kd,0);assert.ok(f.x>0);run(g,3,i=>i===0?BTN.L:0);assert.equal(f.mv,'L1')});
test('chair: it comes back by itself in the end, and by the next round',()=>{const g=near(ready('chair','kite'),9);Object.assign(g.fs[0],{kd:2,kx:0,kz:5});run(g,590);assert.equal(g.fs[0].kd,2);run(g,20);assert.equal(g.fs[0].kd,0)});
test('chair: knocking somebody into the standing chair hurts more, once, and returns it',()=>{const hit=kd=>{const g=near(ready('chair','kite'));Object.assign(g.fs[0],{kd:2,kx:kd?2.6:0,kz:kd?0:7});const ev=run(g,70,i=>i===0?BTN.H:0);return[HP-g.fs[1].hp,ev.filter(e=>e.k==='crash').length,g.fs[0].kd]};const a=hit(1),b=hit(0);assert.deepEqual(a.slice(1),[1,0]);assert.deepEqual(b.slice(1),[0,2]);assert.equal(a[0]-b[0],42);
 const{ev}=play('chair','kite','JJKJJ');assert.ok(ev.some(e=>e.k==='crash'),'the listed combo ends on the chair')});
test('chair: one turned back by the gong still lands and can be fetched; a finisher in mid-throw does not lose it',()=>{let g=near(ready('chair','gong'),4);for(const f of g.fs)f.en=60;const ev=run(g,160,i=>i===0?BTN.S:0,(i,g)=>g.pj.some(p=>p.i===0&&Math.abs(p.x-g.fs[1].x)<2.4)&&g.fs[1].st==='idle'?BTN.S:0);assert.ok(ev.some(e=>e.k==='counter'));assert.notEqual(g.fs[0].kd,1);
 g=near(ready('chair','kite'),9);g.fs[0].en=60;run(g,22,i=>i===0?BTN.S:0);assert.equal(g.fs[0].kd,1);g.pj=[];run(g,2);assert.equal(g.fs[0].kd,2)});

// the listed strings again, every follow-up pressed `late` frames into the flash
const inTime=(o,keys,late)=>{const g=near(ready('guitar',o),1.8);let k=0,n=0,sn=-1;const ev=run(g,320,(i,g)=>{const f=g.fs[0];if(k===0){k=1;return keys[0]==='J'?BTN.L:BTN.H}if(f.sn!==sn){sn=f.sn;n=0}if(k<keys.length&&onbeat(f)&&n++===late){k++;return keys[k-1]==='J'?BTN.L:BTN.H}return 0});return{g,ev}};
test('guitar: every listed string holds together on the beat, first frame to last, and rings',()=>{for(const o of['kite','anvil','spindle','gong'])for(const[keys]of COMBOS.guitar.list)if(keys.length>1)for(const late of[0,BEAT[1]-BEAT[0]-1]){const{g,ev}=inTime(o,keys,late),h=ev.filter(e=>e.k==='hit'&&e.i===0),at=`${keys} v ${o} at ${late}`;
 assert.equal(ev.filter(e=>e.k==='move'&&e.i===0).length,keys.length,at);assert.equal(ev.filter(e=>e.k==='onbeat').length,keys.length-1,at);assert.equal(Math.max(...h.map(e=>e.n)),h.length,at+' dropped');assert.ok(ev.some(e=>e.k==='echo'),at);assert.ok(g.fs[1].hp<HP-ev.filter(e=>e.k==='hit').reduce((a,e)=>a+e.dmg,0),at)}});
test('guitar: mashing never lands on the beat; the groove fades and a hit taken ends it; an echo cannot finish anybody',()=>{const{ev}=play('guitar','kite','JJJ');assert.ok(!ev.some(e=>e.k==='onbeat'||e.k==='echo'));
 let g=inTime('kite','JJJ',0).g;assert.equal(g.fs[0].gv,2);run(g,300);assert.equal(g.fs[0].gv,0);
 g=near(ready('guitar','kite'));Object.assign(g.fs[0],{gv:3,gt:300});run(g,20,()=>0,i=>i===0?BTN.L:0);assert.equal(g.fs[0].gv,0);
 g=near(ready('guitar','kite'),6);Object.assign(g.fs[1],{hp:4,eq:3,ed:50});run(g,6);assert.equal(g.fs[1].hp,1)});
test('guitar: the chord comes back and catches the same victim twice; one sent back by the gong does not hit its new owner',()=>{let g=near(ready('guitar','kite'),4);g.fs[0].en=60;let ev=run(g,110,i=>i===0?BTN.S:0);assert.equal(ev.filter(e=>e.k==='hit'&&e.mv==='P').length,2);assert.equal(g.pj.length,0);
 g=near(ready('guitar','gong'),5);for(const f of g.fs)f.en=60;ev=run(g,160,i=>i===0?BTN.S:0,(i,g)=>g.pj.some(p=>p.i===0&&Math.abs(p.x-g.fs[1].x)<2.4)&&g.fs[1].st==='idle'?BTN.S:0);assert.ok(ev.some(e=>e.k==='counter'));assert.ok(!ev.some(e=>e.k==='hit'&&e.i===1&&e.v===1))});
test('tree: a thrown present waits on the floor, bursts under the other side and heals its owner',()=>{let g=near(ready('tree','kite'),9);g.fs[0].en=60;let ev=run(g,70,i=>i===0?BTN.S:0);assert.equal(g.fs[0].gf.length,1);assert.ok(!ev.some(e=>e.k==='burst'));
 const q=g.fs[0].gf[0];Object.assign(g.fs[1],{x:q.x,z:q.z});ev=run(g,3);assert.ok(ev.some(e=>e.k==='burst'));assert.ok(ev.some(e=>e.k==='hit'&&e.v===1));assert.equal(g.fs[0].gf.length,0);
 g=near(ready('tree','kite'),9);g.fs[0].en=60;run(g,70,i=>i===0?BTN.S:0);const p=g.fs[0].gf[0];Object.assign(g.fs[0],{x:p.x,z:p.z,hp:500});Object.assign(g.fs[1],{x:p.x+5,z:p.z});ev=run(g,3);assert.ok(ev.some(e=>e.k==='treat'));assert.equal(g.fs[0].hp,524);
 g=near(ready('tree','kite'),9);g.fs[0].gf=[{id:9e6,x:0,z:5,b:g.wf-899}];ev=run(g,4);assert.ok(ev.some(e=>e.k==='poof'));assert.equal(g.fs[0].gf.length,0)});
test('tree: never more than three presents, a new one is not live yet, and the spin sets off all of them for one hit',()=>{let g=near(ready('tree','kite'),6);g.fs[0].gf=[{id:9e6,x:g.fs[1].x,z:g.fs[1].z,b:g.wf}];let ev=run(g,FUSE-3);assert.ok(!ev.some(e=>e.k==='burst'));ev=run(g,6);assert.equal(ev.filter(e=>e.k==='burst').length,1);
 g=near(ready('tree','kite'),6);const o=g.fs[1];g.fs[0].en=100;g.fs[0].gf=[-1,0,1].map((k,n)=>({id:9e6+n,x:o.x+k*1.1,z:o.z+1.15,b:g.wf}));ev=run(g,40,i=>i===0?BTN.S|(1<<9):0);assert.equal(ev.filter(e=>e.k==='burst').length,3);assert.equal(ev.filter(e=>e.k==='hit'&&e.mv==='P').length,1);
 g=near(ready('tree','kite'),9);for(let n=0;n<5;n++){g.fs[0].en=60;Object.assign(g.fs[0],{x:-6+n*.3,z:-6});Object.assign(g.fs[1],{x:6,z:-6});run(g,60,i=>i===0?BTN.S:0)}assert.ok(g.fs[0].gf.length<=3)});
