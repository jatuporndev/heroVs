import test from 'node:test';import assert from 'node:assert/strict';
import {newGame,step} from '../src/sim/game.js';import {makeBot} from '../src/sim/bot.js';import {Rollback} from '../src/net/rollback.js';
/* two machines, a bad line between them: delay, jitter, reordering and loss */
function play({lat,jit,loss,a,b,frames=5400,drift=0}){let s=9;const rnd=()=>{s=(s*1664525+1013904223)|0;return(s>>>0)/4294967296},q=[],ev=[[],[]],rec=[[],[]];let t=0;const P=[0,1].map(me=>{const g=newGame(a,b);return new Rollback({g,me,on:e=>ev[me].push(e),send:x=>{if(rnd()>=loss)q.push([t+lat+rnd()*jit,1-me,x.slice()])}})}),B=[makeBot(0,'hard',3),makeBot(1,'hard',8)];
 for(;t<frames;t++){for(let i=q.length;i--;)if(q[i][0]<=t){const[,to,x]=q.splice(i,1)[0];P[to].receive(x)}for(const i of[0,1]){if(i&&t<drift)continue;P[i].tick(P[i].can()?B[i](P[i].g):0)}}
 for(let k=0;k<200;k++)for(const i of[0,1]){P[i].flush();t++;for(let j=q.length;j--;){const[,to,x]=q.splice(j,1)[0];P[to].receive(x)}}
 const n=Math.min(P[0].conf,P[1].conf,P[0].n,P[1].n)-1,ref=newGame(a,b),kinds=[];for(let f=0;f<n;f++){step(ref,P[0].mine[f],P[1].mine[f]);for(const e of ref.ev)if(['ko','match','reset','ult'].includes(e.k))kinds.push(e.k)}
 return{P,ref,n,ev,kinds}}
for(const[name,o]of Object.entries({clean:{lat:2,jit:0,loss:0},'bad line':{lat:4,jit:4,loss:.15},'late start':{lat:3,jit:2,loss:.05,drift:90}}))test('rollback stays in step: '+name,()=>{for(const[a,b]of[['kite','spindle'],['anvil','kite'],['gong','kite'],['gong','gong'],['top','kite'],['top','top'],['coil','kite'],['coil','coil'],['chair','kite'],['chair','chair'],['guitar','kite'],['guitar','guitar'],['tree','kite'],['tree','tree'],['bulb','kite'],['bulb','bulb']]){const r=play({...o,a,b}),[p,q]=r.P;assert.ok(!p.desync&&!q.desync,'desync');assert.ok(r.n>4000,'ran only '+r.n);if(o.lat>2)assert.ok(p.rolls>0,'no rollbacks');
  for(const x of r.P){let last=0;for(const[f,h]of x.sums){last=f;const o=(x===p?q:p).sums.get(f);if(o!=null)assert.equal(h,o)}assert.ok(last>3000)}
  // the big moments fire exactly once and in the right order on both screens
  for(const e of r.ev)assert.deepEqual(e.map(x=>x.k).filter(k=>['ko','match','reset','ult'].includes(k)).slice(0,r.kinds.length),r.kinds)}});
test('stops guessing when the other side goes silent',()=>{const r=new Rollback({g:newGame(),me:0,on(){},send(){}});let n=0;for(let i=0;i<60;i++)n+=r.tick(0);assert.equal(n,10)});
