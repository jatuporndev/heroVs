// Dev only: `(await import('/tools/sheet.js')).sheet({...})` steps a match by hand and lays frames out as a contact sheet.
import {newGame,step} from '/src/sim/game.js';
const G=window.__game,D=G.R.debug;
export function sheet({a='kite',b='anvil',setup,in0=()=>0,in1=()=>0,from=0,every=4,n=12,cols=4,dist=2.2,cam,intro=false,quiet=true}){
 G.pauseLoop(true);const g=newGame(a,b);if(!intro)while(g.ph==='intro')step(g,0,0);if(!intro){g.fs[0].x=-dist/2;g.fs[1].x=dist/2}setup?.(g);G.R.resetMatch();
 document.getElementById('sheet')?.remove();const c=document.createElement('canvas');c.id='sheet';c.width=innerWidth;const w=c.width/cols,h=w*innerHeight/innerWidth;c.height=h*Math.ceil(n/cols);c.style.cssText='position:fixed;inset:0;z-index:99;width:100%;height:auto;background:#000';const x=c.getContext('2d');x.font='14px monospace';x.fillStyle='#fff';
 const snap=()=>({...g,fs:g.fs.map(f=>({...f,F:f.f})),cine:g.cine?{...g.cine,F:g.cine.f}:null,intro:g.ph==='intro'?g.f:null,ko:g.ph==='ko'?g.f:null,win:g.ph==='ko'&&g.f>=100&&g.win>=0?{...g.fs[g.win]}:null,frozen:g.hs>0,slow:g.slow>0});
 let k=0,t=0;const log=[];for(let i=0;i<20;i++)G.R.render(snap(),1/60);
 while(k<n&&t<3000){step(g,in0(t,g),in1(t,g));for(const e of g.ev){G.R.event(e,g);if(e.k!=='move'&&e.k!=='swing')log.push(t+':'+e.k)}G.R.render(snap(),1/60);if(t>=from&&(t-from)%every===0){x.drawImage(D.renderer.domElement,(k%cols)*w,(k/cols|0)*h,w,h);x.fillText(`${t} ${g.fs[0].st}/${g.fs[0].mv}/${g.fs[0].f} ${g.fs[1].st}`,(k%cols)*w+4,(k/cols|0)*h+14);k++}t++}
 document.body.append(c);return log.join(' ')}
