import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTutorial,STEPS} from '../src/tutorial.js';
import {step} from '../src/sim/game.js';
import {BTN,pack,vecToDir} from '../src/sim/input.js';
for(const touch of[false,true])test('every lesson can be completed with the keys it names'+(touch?', touch':''),()=>{
 let over=false,i=-1;const seq=[];const ui={lesson(){},lessonCount(){},lessonOk(){}};const T=makeTutorial(ui,()=>{over=true},touch),g=T.g;let t=0,since=0,n=0;
 while(!over&&t++<60*240){if(T.index!==i){i=T.index;since=t;seq.push(t)}
  const[a,b]=g.fs,dx=b.x-a.x,dz=b.z-a.z,gap=Math.hypot(dx,dz)-1.12,to=vecToDir(dx,dz),side=vecToDir(-dz,dx),q=t%6===0;let k=0;
  const near=f=>gap>.5&&a.st==='idle'?pack(0,to):f();
  const str=(...m)=>near(()=>{const M={idle:0,L1:1,LH:2,A1:3,A2:4}[a.st==='atk'?a.mv:'idle']??-1;return q&&M>=0&&(M===0||a.con)?m[M]||0:0});
  const j=!touch||i<3?i:i===3?'jump':i-1;switch(j){case'jump':k=q?BTN.J:0;break;case 0:k=pack(0,side);break;case 1:k=q?BTN.D:0;break;case 2:k=pack(q?BTN.D:0,side);break;case 3:k=near(()=>q?BTN.L:0);break;case 4:k=str(BTN.L,BTN.H);break;case 5:k=str(BTN.L,BTN.H,BTN.L,BTN.L,BTN.H);break;
   case 6:k=BTN.G;break;case 7:k=near(()=>q?BTN.T:0);break;case 8:k=a.st==='hit'&&q?BTN.D:0;break;case 9:k=q?BTN.S:0;break;case 10:case 12:k=BTN.C;break;case 11:k=near(()=>q?BTN.U:0);break}
  step(g,k,T.foe());T.after()}
 assert.ok(over,'stuck on step '+i+' '+STEPS[i]?.t);console.log('step start seconds',seq.map(x=>+(x/60).toFixed(1)).join(' '))});
