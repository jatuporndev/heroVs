// Dev only, from the console on ?demo: contact sheets of any moment. await (await import('/tools/shots.js')).default([...])
import {BTN} from '/src/sim/input.js';
const B={J:BTN.L,K:BTN.H,L:BTN.S,I:BTN.U,U:BTN.G,O:BTN.T,Q:BTN.C,_:BTN.J,S:BTN.D};
/* s: {a,b, intro:frame} or {a,b, keys:'JJ', gap, at:[frames after first press]} */
export default async function(list,cols=4){const G=window.__game,R=G.R,cells=[];G.pauseLoop(true);const {newGame,step}=await import('/src/sim/game.js');const cam=R.debug.renderer.domElement;
 for(const s of list){R.resetMatch();const g=newGame(s.a,s.b);const V=(F,c)=>({me:0,fs:g.fs.map(f=>({...f,F:f.f})),pj:g.pj,cine:g.cine?{...g.cine,F:g.cine.f}:null,intro:g.ph==='intro'?g.f:null,ko:null,win:null});
  const snap=t=>{const c=document.createElement('canvas');c.width=480;c.height=300;R.render(V(),.0001);c.getContext('2d').drawImage(cam,0,0,480,300);const x=c.getContext('2d');x.fillStyle='#fff';x.font='18px sans-serif';x.fillText(t,8,20);cells.push(c)};
  if(s.intro){let k=0;for(let i=0;i<700&&k<s.intro.length;i++){step(g,0,0);R.render(V(),1/60);if(i===s.intro[k]){snap('intro '+i);k++}}continue}
  g.ph='fight';g.f=0;const d=s.gap??1.6;g.fs[0].x=-d/2;g.fs[1].x=d/2;g.fs[0].en=g.fs[1].en=100;if(s.nd)g.fs[0].nd=s.nd;for(let i=0;i<20;i++){step(g,0,0);R.render(V(),1/60)}
  let n=0,k=0,p=g.fs[0].sn;const end=Math.max(...s.at);for(let i=0;i<=end;i++){const me=g.fs[0],M=me.st==='atk';let inp=0;if(n<s.keys.length&&(!n||me.con||me.st==='throwing')&&i%2===0){inp=B[s.keys[n]]|0}if(s.hold)inp=B[s.hold];step(g,inp,s.foe?B[s.foe]:0);if(me.sn!==p){n++;p=me.sn}for(const e of g.ev)R.event(e,g);R.render(V(),1/60);if(i===s.at[k]){snap(`${s.keys||s.hold} ${i} ${me.st} ${me.mv}`);k++}}}
 let o=document.getElementById('sheet');o?.remove();o=document.createElement('div');o.id='sheet';o.style=`position:fixed;inset:0;z-index:99;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px;align-content:start`;for(const c of cells){c.style.cssText='position:static;width:100%;height:auto;display:block';o.append(c)}document.body.append(o);return cells.length}
