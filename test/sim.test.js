import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,step,INTRO1,HP} from '../src/sim/game.js';
import {makeBot} from '../src/sim/bot.js';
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
test('same inputs give the same match; state survives JSON (rollback ready)',()=>{
 let a=newGame(),b=newGame();const A=makeBot(0,'hard',5),B=makeBot(1,'hard',6);
 for(let i=0;i<5000;i++){const x=A(a),y=B(a);step(a,x,y);step(b,x,y);if(i%50===0)b=JSON.parse(JSON.stringify(b))}assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))});
for(const[c,o]of[['kite','anvil'],['anvil','kite']])test(c+': string, launcher into air combo, throw, guard, finisher',()=>{
 let g=near(ready(c,o)),ev=run(g,120,mash(BTN.L));assert.ok(ev.filter(e=>e.k==='hit').length>=3,'string');
 g=near(ready(c,o));ev=run(g,110,mash(BTN.L,BTN.L,BTN.H,BTN.H,BTN.L));const n=Math.max(...ev.filter(e=>e.k==='hit').map(e=>e.n));assert.ok(n>=4,'juggle '+n);
 g=near(ready(c,o));ev=run(g,60,i=>i===0?BTN.T:0,()=>BTN.G);assert.ok(ev.some(e=>e.k==='grab'));assert.ok(g.fs[1].hp<HP);
 g=near(ready(c,o));ev=run(g,40,i=>i===12?BTN.L:0,()=>BTN.G);assert.ok(ev.some(e=>e.k==='block'));assert.equal(g.fs[1].hp,HP);
 g=near(ready(c,o),4);g.fs[0].en=100;ev=run(g,360,i=>i===0?BTN.U:0);assert.ok(ev.some(e=>e.k==='ultend'));assert.ok(g.fs[1].hp<HP-250&&g.fs[1].hp>500)});
test('substitution escapes a combo and awakening needs low health',()=>{
 let g=near(ready());let ev=run(g,60,mash(BTN.L),(i,g)=>g.fs[1].combo>=2&&i%2?BTN.D:0);assert.ok(ev.some(e=>e.k==='sub'));
 g=ready();run(g,60,()=>BTN.C);assert.equal(g.fs[0].awake,0);g.fs[0].hp=300;run(g,60,()=>BTN.C);assert.equal(g.fs[0].awake,1)});
