import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,step,INTRO1,HP} from '../src/sim/game.js';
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
for(const[a,b]of[['spindle','kite'],['anvil','spindle'],['gong','kite'],['anvil','gong'],['gong','spindle'],['top','kite'],['anvil','top'],['top','gong'],['spindle','top'],['top','top'],['coil','kite'],['anvil','coil'],['coil','gong'],['spindle','coil'],['coil','top'],['coil','coil']])test(`${a} v ${b}: bots finish`,()=>{const w=[0,0],seen=new Set();for(let k=0;k<6;k++){const l=['easy','normal','hard'][k%3],g=newGame(a,b),A=makeBot(0,l,k+5),B=makeBot(1,l,k+55);let n=0;while(g.ph!=='over'&&n++<30000){step(g,A(g),B(g));for(const e of g.ev)seen.add(e.k+(e.mv||''));for(const f of g.fs)assert.ok(Number.isFinite(f.x+f.y+f.z+f.hp))}assert.equal(g.ph,'over');w[g.fs[0].wins>=2?0:1]++}for(const k of[...(a==='spindle'||b==='spindle'?['plant','recall']:[]),...(a==='gong'||b==='gong'?['counter','beat','toll']:[]),...(a==='top'||b==='top'?['rev','stall']:[]),...(a==='coil'||b==='coil'?['tag','zap','leak','bolt']:[])])assert.ok(seen.has(k),k);console.log('wins',a,b,w)});
test('same inputs give the same match; state survives JSON (rollback ready)',()=>{
 let a=newGame(),b=newGame();const A=makeBot(0,'hard',5),B=makeBot(1,'hard',6);
 for(let i=0;i<5000;i++){const x=A(a),y=B(a);step(a,x,y);step(b,x,y);if(i%50===0)b=JSON.parse(JSON.stringify(b))}assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))});
for(const[c,o]of[['kite','anvil'],['anvil','kite'],['spindle','kite'],['spindle','anvil'],['gong','kite'],['gong','anvil'],['kite','gong'],['top','kite'],['top','anvil'],['kite','top'],['coil','kite'],['coil','anvil'],['kite','coil']])test(c+' v '+o+': throw, guard, finisher',()=>{
 let g=near(ready(c,o)),ev=run(g,60,i=>i===0?BTN.T:0,()=>BTN.G);assert.ok(ev.some(e=>e.k==='grab'));assert.ok(g.fs[1].hp<HP);
 g=near(ready(c,o));ev=run(g,40,i=>i===12?BTN.L:0,()=>BTN.G);assert.ok(ev.some(e=>e.k==='block'));assert.equal(g.fs[1].hp,HP);
 g=near(ready(c,o),4);g.fs[0].en=100;ev=run(g,360,i=>i===0?BTN.U:0);assert.ok(ev.some(e=>e.k==='ultend'));assert.ok(g.fs[1].hp<HP-250&&g.fs[1].hp>500)});
// press the listed buttons one per move; every press must come out, connect, and stay one unbroken combo
const play=(c,o,keys,guard,rv=0)=>{const g=near(ready(c,o),1.8);g.fs[0].rv=rv;let k=0,sn=-1,was=0;const moves=[];const ev=run(g,240,(i,g)=>{const f=g.fs[0];if(was||k>=keys.length)return was=0;const go=k===0||f.sn!==sn&&(f.con||f.st==='throwing'&&f.f>20);if(!go)return 0;sn=f.sn;was=1;return keys[k++]==='J'?BTN.L:BTN.H},()=>guard?BTN.G:0);for(const e of ev)if(e.k==='move'&&e.i===0)moves.push(e.mv);return{g,ev,moves}};
for(const[c,o]of[['kite','anvil'],['anvil','kite'],['spindle','kite'],['spindle','anvil'],['kite','spindle'],['anvil','spindle'],['gong','kite'],['gong','anvil'],['gong','spindle'],['kite','gong'],['anvil','gong'],['spindle','gong'],['top','kite'],['top','anvil'],['top','spindle'],['top','gong'],['top','top'],['kite','top'],['anvil','top'],['spindle','top'],['gong','top'],['coil','kite'],['coil','anvil'],['coil','spindle'],['coil','gong'],['coil','top'],['coil','coil'],['kite','coil'],['anvil','coil'],['spindle','coil'],['gong','coil'],['top','coil']])for(const[keys]of COMBOS[c].list)if(keys.length>1)test(`${c} v ${o}: listed combo ${keys} works`,()=>{const{ev,moves}=play(c,o,keys);assert.equal(moves.length,keys.length,moves.join());const h=ev.filter(e=>e.k==='hit'&&e.i===0);for(const m of moves)assert.ok(h.some(e=>e.mv===(m==='RC'?'P':m)),m+' missed');assert.equal(Math.max(...h.map(e=>e.n)),h.length,'combo dropped')});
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
