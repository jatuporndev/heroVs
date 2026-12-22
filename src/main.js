// Boot, fixed 60 Hz simulation loop, and the glue from simulation events to sound, effects and HUD.
import {newGame,step,INTRO1,HP} from './sim/game.js';
import {makeBot} from './sim/bot.js';
import {makeTutorial} from './tutorial.js';
import {BTN,pack,vecToDir} from './sim/input.js';
import * as ui from './ui/ui.js';
import * as snd from './audio/audio.js';

const saved=(()=>{try{return JSON.parse(localStorage.getItem('herovs')||'{}')}catch{return{}}})();
const st={hero:'kite',level:'normal',gfx:'auto',fps:'0',music:.7,sfx:.85,...saved};const save=()=>{try{localStorage.setItem('herovs',JSON.stringify(st))}catch{}};
const Q=new URLSearchParams(location.search);
snd.preload();snd.setVol(st);
await new Promise(r=>setTimeout(r,30)); // let the loading screen paint before the heavy geometry work
let R;try{R=await import('./render/view.js')}catch(e){console.error(e);ui.loadErr('เปิดกราฟิก 3D ไม่ได้ ลองเปิดการเร่งด้วยฮาร์ดแวร์ (WebGL) ในเบราว์เซอร์แล้วรีเฟรชหน้า');throw e}

/* ── local keyboard: one of the interchangeable input sources ── */
const KEY={KeyJ:BTN.L,KeyK:BTN.H,KeyL:BTN.S,KeyI:BTN.U,KeyU:BTN.G,KeyO:BTN.T,KeyQ:BTN.C,Space:BTN.J,ShiftLeft:BTN.D,ShiftRight:BTN.D};
const MOVE={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const down=new Set();let tapped=0;
addEventListener('keydown',e=>{if(ui.current||!g)return;if(e.code==='Escape'){pause();e.preventDefault();e.stopImmediatePropagation();return}if(KEY[e.code]||MOVE[e.code]){e.preventDefault();if(!e.repeat){down.add(e.code);tapped|=KEY[e.code]||0}}});
addEventListener('keyup',e=>down.delete(e.code));addEventListener('blur',()=>{down.clear();if(g&&!ui.current&&!Q.has('demo'))pause()});
const keyboard=()=>{let b=tapped,x=0,y=0;tapped=0;for(const k of down){b|=KEY[k]||0;const m=MOVE[k];if(m){x+=m[0];y+=m[1]}}if(!x&&!y)return pack(b,0);const t=R.camYaw(),fx=-Math.cos(t),fz=-Math.sin(t);return pack(b,vecToDir(-fz*x+fx*y,fx*x+fz*y))};

/* ── match ── */
let tut=null,g=null,prev,cur,src=[],acc=0,last=0,paused=false,hinted=0,over=0;
const snap=()=>({fs:g.fs.map(f=>({...f})),pj:g.pj.map(p=>({...p})),cine:g.cine?{...g.cine}:null,ph:g.ph,f:g.f});
function fight(){tut=null;ui.lesson(null);const me=st.hero;g=newGame(me,ui.foeOf(me));g.best=0;prev=cur=snap();acc=0;paused=false;over=0;hinted=0;down.clear();
 const sd=(Math.random()*1e9)|0;src=[Q.has('demo')?makeBot(0,'hard',sd^77):keyboard,makeBot(1,st.level,sd)]; // online play swaps src[1] for a network source
 ui.show('');ui.setupHud(g);ui.showHud(false);ui.cineHud(false);R.resetMatch();snd.music('battle');snd.setHot(0);snd.suspend(false)}
function versus(){g=null;ui.versus(st.hero,ui.foeOf(st.hero));snd.play('heavy',.6);snd.play('clang',.5);setTimeout(()=>{if(ui.current==='vs')fight()},1700)}
/* first run goes straight here from the splash screen; later it lives in the main menu */
function tutorial(){tut=makeTutorial(ui,()=>{st.learned=1;save();ui.shout('พร้อมสู้','',1400);setTimeout(()=>{if(tut)quit('title')},1700)});g=tut.g;prev=cur=snap();acc=0;paused=false;hinted=1;down.clear();src=[keyboard,()=>tut.foe()];ui.show('');ui.setupHud(g);ui.showHud(true);ui.cineHud(false);R.resetMatch();snd.music('battle');snd.setHot(0);snd.suspend(false);ui.shout('บทฝึก<small>กด Esc เพื่อหยุดหรือข้าม</small>','',1300)}
const start=()=>{snd.unlock();snd.play('clang',.4);st.learned?ui.show('title'):tutorial()};
function pause(){if(!g||g.ph==='over')return;paused=true;down.clear();document.querySelector('#pause .quit').textContent=tut?'ข้ามบทฝึก':'กลับเมนูหลัก';ui.show('pause');snd.suspend(true)}
function quit(v='title'){if(tut){st.learned=1;save();tut=null;ui.lesson(null)}g=null;paused=false;ui.showHud(false);ui.show(v);R.resetMatch();snd.suspend(false);snd.music('menu')}
ui.initMenus(st,{fight,versus,tutorial,start,restart:()=>tut?tutorial():fight(),resume(){paused=false;ui.show('');snd.suspend(false)},quit:()=>quit(),again:()=>quit('select'),view(){},sound:k=>{snd.unlock();snd.play(k==='click'?'pluck2':'stick',k==='click'?.4:.25)},change(k){save();if(k==='gfx')R.setQuality(st.gfx);if(k==='music'||k==='sfx')snd.setVol(st)}});
addEventListener('pointerdown',()=>snd.unlock());addEventListener('keydown',()=>snd.unlock());

const pick=n=>Math.random()*n|0;
function on(e){R.event(e,g);const P=e.x!=null?{x:e.x,y:e.y??1,z:e.z}:null,p=snd.play,you=e.i===0;
 switch(e.k){
 case'round':ui.showHud(true);ui.shout(`Round ${e.n}`,'',1000);p('taiko',.9);break;
 case'fight':ui.shout('Fight','',750);p('boom1',.6);break;
 case'swing':p(e.p>2||e.id==='anvil'?'heavy':'whoosh',.3+.08*e.p,null,e.id==='kite'?1.25:.9);break;
 case'hit':p('hit'+pick(3),.45+.16*e.p,P,e.p>2?.85:1);if(e.p>2)p('boom'+pick(2),.42,P);if(you&&e.n>g.best)g.best=e.n;break;
 case'chit':p('hit'+pick(3),.7);if(e.p>2||e.kind==='anvil')p('boom0',e.last?1:.6);if(you)g.best=Math.max(g.best,e.n+1);break;
 case'block':p('tap'+pick(3),.75,P);if(e.p>1)p('stick',.4,P);break;
 case'parry':p('clang',.6,P);if(!tut)ui.say(you?'กันพอดีจังหวะ สวนเลย':'ศัตรูอ่านทางออก',900);break;
 case'clash':p('clang',.8,P);p('boom1',.4,P);break;
 case'armor':p('clang',.35,P,1.3);p('hit0',.5,P);break;
 case'break':p('boom0',.7,P);p('crumble',.8,P);ui.say(you?'การ์ดศัตรูแตก':'การ์ดแตก',1100);break;
 case'grab':p('tap0',.9,P);break;
 case'dash':p('zip',e.side?.25:.4,P,e.id==='kite'?1.1:.7);break;
 case'jump':p('whoosh',.25,P);break;
 case'landed':p(e.id==='anvil'?'step0':'tap1',.4,P);break;
 case'fall':p('step1',.8,P);p('hit1',.3,P,.7);break;
 case'slam':p('boom'+pick(2),.6,P);p('crumble',.4,P);break;
 case'pillar':p('boom0',.9,P);p('crumble',1,P);break;
 case'shot':p(e.kind==='wave'?'boom1':'zip',.5,P);if(e.kind==='wave')p('crumble',.5,P);break;
 case'sub':p('pluck2',.6,P);p('zip',.5,P,1.4);break;
 case'vanish':case'appear':p('zip',.4,P,1.3);break;
 case'awaken':p('roar',e.x!=null&&g.fs[e.i].id==='anvil'?.9:0,P);p('boom0',.8,P);p('swell',.4,P,1.5);ui.shout(you?'ปลดพลัง':'ศัตรูปลดพลัง','',900);break;
 case'ult':ui.cineHud(true);ui.shout(e.name,e.id,1050);p('swell',.6);p('clang',.4);break;
 case'ultend':ui.cineHud(false);break;
 case'noen':if(you&&!tut)ui.say('พลังแหวนไม่พอ กด <kbd>Q</kbd> ค้างเพื่อชาร์จ',1200);break;
 case'ko':ui.cineHud(false);ui.shout(e.why==='time'?'Time':'K.O.','',1700);p('boom0',1);p('drop',.6);break;
 case'winpose':ui.showHud(false);if(g.fs[e.i].id==='anvil')p('roar',.6);break;
 case'reset':ui.showHud(true);ui.setupHud(g);break;
 case'match':over=1;ui.endScreen(g,0);break}}

function tick(){const w=g.wf;step(g,src[0](g),src[1](g));if(g.wf!==w){prev=cur;cur=snap()}for(const e of g.ev)on(e);if(tut){tut.after();ui.lessonKeys(down);if(!tut)return}
 const me=g.fs[0];if(g.ph==='fight'&&me.hp<=HP*.35&&!me.used&&hinted!==g.round){hinted=g.round;ui.say('กด <kbd>Q</kbd> ค้างไว้เพื่อปลดพลัง',3500)}}
function view(alpha){const fs=cur.fs.map((c,i)=>{const p=prev.fs[i],far=Math.abs(c.x-p.x)+Math.abs(c.z-p.z)>1.2,q=far?1:alpha;return{...c,x:p.x+(c.x-p.x)*q,y:p.y+(c.y-p.y)*q,z:p.z+(c.z-p.z)*q,F:Math.max(0,c.f-1+alpha)}});
 const c=cur.cine;return{fs,pj:cur.pj,cine:c?{...c,F:Math.max(0,c.f-1+alpha)}:null,intro:cur.ph==='intro'?cur.f-1+alpha:null,ko:cur.ph==='ko'||cur.ph==='over'?(cur.ph==='over'?290:cur.f):null,win:cur.ph==='over'||cur.ph==='ko'&&cur.f>=100&&g.win>=0?fs[cur.ph==='over'?(g.fs[0].wins>=2?0:1):g.win]:null,frozen:g.hs>0,slow:g.slow>0}}
const titleView=()=>ui.current==='select'||ui.current==='vs'?st.hero:ui.current==='splash'?'splash':'home';
let fpsE=null,fN=0,fT=0;
function frame(t){requestAnimationFrame(frame);let dt=Math.min(.1,(t-last)/1000||0);last=t;
 if(g&&!paused){acc+=dt;let n=0;while(acc>=1/60&&n++<6){acc-=1/60;tick();if(!g)break}if(n>=6)acc=0;
  if(g){const a=acc*60,al=g.hs>0?1:g.slow>0?(g.sp+a)/3:a;R.render(view(Math.min(1,al)),dt);ui.updHud(g,dt);snd.setHot(g.fs.some(f=>f.awake)?1:0)}}
 else if(g)R.render(null,0);else R.render({title:{view:titleView()}},dt);
 fN++;if(t-fT>500){if(st.fps==='1'){fpsE??=document.body.appendChild(Object.assign(document.createElement('div'),{id:'fps'}));const i=R.info();fpsE.textContent=`${Math.round(fN*1000/(t-fT))} FPS  ${i.level} ×${i.scale}  ${(i.tris/1e3)|0}k tris  ${i.calls} calls`}else if(fpsE){fpsE.remove();fpsE=null}fN=0;fT=t}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!Q.has('demo'))pause()});
R.setQuality(Q.get('gfx')||st.gfx);await R.warm();ui.setFaces(R.faces());ui.show('splash');snd.music('menu');requestAnimationFrame(t=>{last=t;frame(t)});ui.load.classList.add('off');
if(Q.has('demo'))fight();
window.__game={get g(){return g},R,st,fight,tick,view:a=>view(a),snapNow(){prev=cur=snap()},pauseLoop(v){paused=v}};
