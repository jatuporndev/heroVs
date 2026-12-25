// Boot, fixed 60 Hz simulation loop, and the glue from simulation events to sound, effects and HUD.
import {newGame,step,INTRO1,INTRO,SEG,HP,revs} from './sim/game.js';
import {CHARS} from './sim/moves.js';
import {makeBot} from './sim/bot.js';
import {Rollback} from './net/rollback.js';
import {makeTutorial} from './tutorial.js';
import {BTN} from './sim/input.js';
import * as pad from './controls.js';
import * as touch from './ui/touch.js';
import {device} from './ui/glyphs.js';
import {t,guess} from './i18n.js';
import {clean,randomName} from './name.js';
import * as ui from './ui/ui.js';
import * as snd from './audio/audio.js';

const saved=(()=>{try{return JSON.parse(localStorage.getItem('herovs')||'{}')}catch{return{}}})();
const st={hero:'kite',foe:'anvil',level:'normal',rumble:'1',gfx:'auto',fps:'0',music:.7,sfx:.85,...saved};const save=()=>{try{localStorage.setItem('herovs',JSON.stringify(st))}catch{}};
const Q=new URLSearchParams(location.search);
if(!clean(st.name)){st.name=randomName();save()}
ui.setLanguage(st.lang||guess());snd.preload();snd.setVol(st);
await new Promise(r=>setTimeout(r,30)); // let the loading screen paint before the heavy geometry work
let R;try{R=await import('./render/view.js')}catch(e){console.error(e);ui.loadErr(t('เปิดกราฟิก 3D ไม่ได้ ลองเปิดการเร่งด้วยฮาร์ดแวร์ (WebGL) ในเบราว์เซอร์แล้วรีเฟรชหน้า'));throw e}

/* ── the local player: one of the interchangeable input sources ── */
/* the entrances are always watched to the end: nothing pressed before the heroes are ready reaches the match */
const local=()=>{const i=pad.read(R.camYaw());return g.ph==='intro'&&g.f<INTRO1-80?0:i};
addEventListener('keydown',e=>{if(ui.current||!g)return;if(e.code==='Escape'){pause();e.preventDefault();e.stopImmediatePropagation();return}pad.key(e)});
const away=()=>{pad.clear();if(g&&!net&&!ui.current&&!Q.has('demo'))pause()};addEventListener('blur',away);
pad.init({menu:()=>!g&&!ui.current||ui.current,pause:()=>{if(g&&!ui.current)pause()},rumble:()=>st.rumble!=='0',lost:away});
/* phones: fill the screen and turn it sideways where the browser allows; otherwise the page asks for it */
const flat=matchMedia('(orientation:portrait)'),wide=()=>{if(device!=='touch'||!document.fullscreenEnabled)return;(document.fullscreenElement?Promise.resolve():document.documentElement.requestFullscreen({navigationUI:'hide'})).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})};
flat.addEventListener('change',()=>{if(flat.matches&&device==='touch')away()});ui.turn.addEventListener('click',wide);

/* ── match ── */
let net=null,room=null,rb=null,me=0,quiet=0,looking=0;
let tut=null,g=null,prev,cur,src=[],acc=0,last=0,paused=false,hinted=0,over=0;
const snap=()=>({fs:g.fs.map(f=>({...f})),pj:g.pj.map(p=>({...p})),cine:g.cine?{...g.cine}:null,ph:g.ph,f:g.f});
/* again: the same two as last time, who need no introduction */
function fight(again){tut=null;net=rb=null;me=0;ui.lesson(null);g=newGame(st.hero,ui.foeOf(st.hero,st.foe));if(again===true)g.f=INTRO1-INTRO;g.best=0;cue=g.f;prev=cur=snap();acc=0;paused=false;over=0;hinted=0;pad.clear();
 const sd=(Math.random()*1e9)|0;src=[Q.has('demo')?makeBot(0,'hard',sd^77):local,makeBot(1,st.level,sd)];
 ui.show('');ui.setupHud(g);ui.showHud(false);ui.cineHud(false);R.resetMatch();snd.music('battle');snd.setHot(0);snd.suspend(false)}
function versus(){g=null;ui.versus(st.hero,ui.foeOf(st.hero,st.foe));snd.play('heavy',.6);snd.play('clang',.5);setTimeout(()=>set(st.hero,ui.foeOf(st.hero,st.foe)).then(()=>{if(ui.current==='vs')fight()}),1700)}
/* ── online: the same match, run through a rollback session ── */
let api=null,meeting=0;const lobbyState={me:null,foe:null},mine=()=>({name:st.name,hero:st.hero,...lobbyState.me}),draw=()=>ui.lobby(mine(),lobbyState.foe,room?.p2p);
/* somebody turned up: hold on the search screen while they step in, then open the room */
const unmeet=()=>{clearTimeout(meeting);meeting=0},meet=()=>{if(net||meeting)return;ui.found(mine(),lobbyState.foe);snd.play('boom0',.7);snd.play('clang',.5);snd.play('swell',.35);meeting=setTimeout(()=>{meeting=0;if(room?.peer&&!net&&ui.current==='wait'){ui.show('room');draw()}},1800)};
const WHY={none:'ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง',full:'ห้องนี้เต็มแล้ว'};
const cbs=()=>{const id=looking;return{peer(on){if(id!==looking)return;if(on){if(room){api.closeLobby(room);room.lastPair=''}lobbyState.foe=null;meet()}else{unmeet();lobbyState.foe=null;if(net)dropped(t('คู่ต่อสู้ออกจากห้อง'));else backToWait(ui.current==='room'?t('คู่ต่อสู้ออกจากห้อง'):'')}},
 state(s){if(id!==looking)return;if(s.foe?.ready&&!lobbyState.foe?.ready)snd.play('clang',.35);Object.assign(lobbyState,{me:s.me,foe:s.foe});if(ui.current==='room')draw();else if(meeting)ui.found(mine(),s.foe)},link(){if(ui.current==='room')draw()},go(v){goOnline(v)},gone(){if(id!==looking)return;unmeet();room=null;if(net)dropped(t('คู่ต่อสู้ออกจากห้อง'));else left()}}};
const backToWait=(msg='',listed=false)=>{if(!room)return online();ui.waiting(room.open_?'seek':'host',room.open_?'':room.code,msg);if(room.open_&&!listed)api.relist(room).catch(()=>{})};
function online(){net=null;ui.show('online')}
const seek=()=>enter((a,alive)=>{const mk=()=>cbs();mk.swap=r=>{room=r;window.__game.room=r;meet()};return a.quick(st.hero,mk,alive)},'seek');
async function enter(fn,mode,code=''){again=()=>enter(fn,mode,code);unmeet();const id=++looking;Object.assign(lobbyState,{me:null,foe:null});ui.waiting(mode,code);try{let late;const work=(async()=>{api??=await import('./net/online.js');api.setName(st.name);return fn(api,()=>id===looking)})();work.then(r=>{if(id!==looking)r?.leave()},()=>{});
 const r=await Promise.race([work,new Promise((_,no)=>{late=setTimeout(()=>no(new Error('timeout')),15000)})]).finally(()=>clearTimeout(late));if(id!==looking)return;room=r;window.__game.room=r;if(!r.peer)backToWait('',true);else{api.closeLobby(r);meet()}}catch(e){console.warn(e);if(id!==looking)return;looking++;unmeet();if(WHY[e.message]){ui.show('join');ui.joinErr(t(WHY[e.message]))}else offline(e.message==='timeout'?t('เซิร์ฟเวอร์ไม่ตอบกลับ ตรวจอินเทอร์เน็ตแล้วลองใหม่ หรือสู้กับบอทได้เลย'):t('ระบบออนไลน์ใช้ไม่ได้ในตอนนี้ แต่ยังสู้กับบอทได้ตามปกติ'))}}
const leave=()=>{looking++;unmeet();room?.leave();room=null;online()},toBot=()=>{looking++;unmeet();room?.leave();room=null;net=rb=null;ui.pickHero()};
/* whatever broke online, the bot is one key away */
let again=()=>online();const offline=why=>{net=null;ui.offline(why)},left=()=>{net=null;again=seek;ui.offline(t('หาคู่ใหม่ได้ทันที หรือไปซ้อมกับบอทก่อน'),t('คู่ต่อสู้ออกจากห้อง'))};
function goOnline(v){unmeet();const F=lobbyState.foe?.name;net={n:v.n,names:[st.name,F||t('คู่ต่อสู้')]};me=room.me;tut=null;ui.lesson(null);ui.versus(...(me?[v.b,v.a]:[v.a,v.b]),net.names);snd.play('heavy',.6);const mine=net;g=null;
 /* wait for both heroes, but not for ever: the other side hangs up after 8 seconds of silence */
 const both=Promise.race([set(v.a,v.b),new Promise(f=>setTimeout(f,6000))]);
 setTimeout(()=>both.then(()=>{if(net!==mine||!room)return;g=newGame(v.a,v.b);g.best=0;cue=0;const pr=v.a+v.b;mine.again=room.lastPair===pr;room.lastPair=pr;prev=cur=snap();acc=0;paused=false;over=0;hinted=0;quiet=performance.now();pad.clear();const r=room;rb=new Rollback({g,me,id:v.n,delay:r.p2p?2:4,max:r.p2p?10:14,on,send:b=>r.send(b)});r.data=b=>{quiet=performance.now();rb?.receive(b)};
  ui.show('');ui.setupHud(g,me,net.names);ui.showHud(false);ui.cineHud(false);R.resetMatch();snd.music('battle');snd.setHot(0);snd.suspend(false)}),1700)}
function dropped(why,gone=true){if(over){net=rb=null;return}net=rb=null;g=null;ui.showHud(false);R.resetMatch();snd.music('menu');if(room)backToWait(why);else if(gone)left();else offline(why)}
function netTick(){const now=performance.now();if(now-quiet>8000&&!over){const r=room;room=null;r?.leave();dropped(t('ขาดการติดต่อกับคู่ต่อสู้ ลองใหม่ หรือสู้กับบอทได้เลย'),false);return false}if(now-quiet>1200)ui.say(t('รอสัญญาณจากคู่ต่อสู้…'),300);
 if(rb.desync){const r=room;room=null;r?.leave();dropped(t('ข้อมูลสองเครื่องไม่ตรงกัน จึงต้องจบแมตช์นี้ ลองใหม่ หรือสู้กับบอทได้เลย'),false);return false}
 const w=g.wf,r=rb.rolls,ran=rb.tick(rb.can()?((ui.current?0:local())|(net.again&&g.ph==='intro'&&g.f>24&&g.f<90&&g.f%8<2?BTN.L:0)):0);if(!g)return false;if(ran&&g.wf!==w||rb.rolls!==r){prev=cur;cur=snap()}return ran}
/* first run goes straight here from the splash screen; later it lives in the main menu */
/* the very first visit can get here before the effects are in */
async function tutorial(){if(!['fx','kite','anvil'].every(R.ready)){ui.load.classList.remove('off');await set('kite','anvil');ui.load.classList.add('off')}net=rb=null;me=0;tut=makeTutorial(ui,()=>{st.learned=1;save();ui.shout(t('พร้อมสู้'),'',1400);setTimeout(()=>{if(tut)quit('title')},1700)},device==='touch');g=tut.g;prev=cur=snap();acc=0;paused=false;hinted=1;pad.clear();src=[local,()=>tut.foe()];ui.show('');ui.setupHud(g);ui.showHud(true);ui.cineHud(false);R.resetMatch();snd.music('battle');snd.setHot(0);snd.suspend(false);ui.shout(t('บทฝึก<small>กด <kbd>Esc</kbd> เพื่อหยุดหรือข้าม</small>'),'',1300)}
const start=()=>{snd.unlock();wide();if(device==='pad')setTimeout(()=>{if(snd.locked())ui.toast(t('คลิกหรือกดคีย์บอร์ดหนึ่งครั้งเพื่อเปิดเสียง'))},500);snd.play('clang',.4);st.learned?ui.show('title'):tutorial()};
function pause(){if(!g||g.ph==='over')return;if(net){pad.clear();document.querySelector('#pause .quit').textContent=t('ออกจากแมตช์');ui.show('pause');return}paused=true;pad.clear();document.querySelector('#pause .quit').textContent=tut?t('ข้ามบทฝึก'):t('กลับเมนูหลัก');ui.show('pause');snd.suspend(true)}
function quit(v='title'){if(tut){st.learned=1;save();tut=null;ui.lesson(null)}if(net){net=rb=null;room?.leave();room=null}me=0;g=null;paused=false;ui.showHud(false);ui.show(v);R.resetMatch();snd.suspend(false);snd.music('menu')}
const rematch=want=>{g=null;net=rb=null;ui.showHud(false);R.resetMatch();snd.music('menu');if(!room)left();else if(!room.peer)backToWait();else{ui.show('room');draw();if(want)room.ready(true)}};
ui.initMenus(st,{full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>device==='touch'&&screen.orientation?.lock?.('landscape')).catch(()=>{})},fight:()=>net?rematch(true):fight(true),versus,online:()=>online(),quick:seek,host:()=>enter(a=>a.host(st.hero,cbs()),'host'),join:()=>{const c=ui.joinCode();if(c.length<5){ui.joinErr(t('ใส่รหัสห้องให้ครบ 5 ตัว'));return}enter(a=>a.join(c,st.hero,cbs()),'join',c)},leave,bot:toBot,retry:()=>again(),lang(l){st.lang=l;save();ui.setLanguage(l);ui.show('splash')},copy(){navigator.clipboard?.writeText(room?.code||'').then(()=>ui.copied()).catch(()=>{})},ready:()=>room?.ready(!lobbyState.me?.ready).catch(()=>{}),pickOnline(h){if(!lobbyState.me?.ready)room?.pick(h).then(q=>{if(q){st.hero=q;save()}})},tutorial,start,restart:()=>tut?tutorial():fight(true),resume(){paused=false;ui.show('');snd.suspend(false)},quit:()=>quit(),again:()=>net?rematch(false):quit('select'),view(k){if(k==='room')draw()},sound:k=>{snd.unlock();snd.play(k==='click'?'pluck2':'stick',k==='click'?.4:.25)},change(k){save();if(k==='lang')ui.setLanguage(st.lang);if(k==='gfx')R.setQuality(st.gfx);if(k==='music'||k==='sfx')snd.setVol(st)}});
for(const k of['pointerdown','pointerup','click','keydown'])addEventListener(k,e=>{if(e.isTrusted&&!paused)snd.unlock()});/* iOS only counts the finger coming up */

const pick=n=>Math.random()*n|0;
function on(e){R.event(e,g);const P=e.x!=null?{x:e.x,y:e.y??1,z:e.z}:null,p=snd.play,you=e.i===me;
 switch(e.k){
 case'round':ui.showHud(true);ui.shout(`Round ${e.n}`,'',1000);p('taiko',.9);break;
 case'fight':ui.shout('Fight','',750);p('boom1',.6);break;
 case'swing':p(e.p>2||e.id==='anvil'?'heavy':'whoosh',.3+.08*e.p,null,e.id==='kite'?1.25:e.id==='top'?1+.16*revs(g.fs[e.i]):.9);break;
 case'hit':p('hit'+pick(3),.45+.16*e.p,P,e.p>2?.85:1);if(g.fs[e.i].id==='chair'&&/^(L|H1|TR|ST|KT|A3|P|B)/.test(e.mv))p('clack'+pick(3),.35+.14*e.p,P,e.p>2?.85:1.05);if(g.fs[e.i].id==='guitar'){const m=e.mv;if(m==='L2')p('gtr1',.55,P,1.1);else if(m==='RF')p('pluck2',.5,P,[.67,.75,.8,.89,1,1.19][e.n%6]);else if(m==='B')p('gtr2',.6,P,1.2);else if(/^(L1|L3|SM|H1|A3|DA)$/.test(m)){p('clack'+pick(3),.35+.12*e.p,P,.62);p('gtr0',.12+.12*e.p,P,.94)}}if(g.fs[e.i].id==='tree'){const m=e.mv;if(/^(L|H1|A1|B)/.test(m)){p('crack',.45+.13*e.p,P,m==='H1'||m==='L3'?.8:1.05);p('bell'+pick(3),.2,P,1.1)}else if(m==='TW')p('zap',.22,P,1.35);else if(/^(GS|GB|A3)$/.test(m)){p('step1',.6,P,1.2);p('bell'+pick(3),.35,P)}else if(m==='DA')p('bell0',.4,P,1.2)}if(g.fs[e.i].id==='bulb'){const m=e.mv;p('tap'+pick(3),.35+.1*e.p,P,1.35);if(m==='P')p('glass',.55,P);else if(m==='FB'||m==='B')p('zap',.35,P,1.5);else if(e.p>2)p('pluck2',.3,P,1.3)}if(e.v===me)pad.rumble(e.p>2?.8:.4,e.p>2?170:80);if(e.p>2)p('boom'+pick(2),.42,P);if(you&&e.n>g.best)g.best=e.n;break;
 case'chit':pad.rumble(e.last?1:.35,e.last?320:70);p('hit'+pick(3),.7);if(e.kind==='chair'){p('clack'+pick(3),.9,null,e.last?.7:1+.05*e.n);if(e.last)p('crumble',.8)}if(e.kind==='guitar'){p('gtr'+[0,1,2,1,2,3,0][e.n%7],.95,null,e.last?.7:1);if(e.last){p('clack0',1,null,.5);p('crumble',.9)}}if(e.kind==='tree'){p('bell'+e.n%3,.7,null,.85+.07*e.n);if(!e.n)p('crack',.9);else p('step1',.8,null,1.15);if(e.last){p('bell1',.9,null,.7);p('crumble',.7)}}if(e.kind==='bulb'){p('zap',.6,null,1.1+.1*e.n);if(e.last){p('boom1',1);p('bell1',.6,null,.8);p('clang',.6,null,1.5)}}if(e.kind==='coil')p('thunder',e.last?1:.7,null,e.last?.7:1);if(e.p>2||e.kind==='anvil')p('boom0',e.last?1:.6);if(you)g.best=Math.max(g.best,e.n+1);break;
 case'block':if(e.v===me)pad.rumble(.2,50);p('tap'+pick(3),.75,P);if(e.p>1)p('stick',.4,P);break;
 case'parry':p('clang',.6,P);if(!tut)ui.say(you?t('กันพอดีจังหวะ สวนเลย'):t('ศัตรูอ่านทางออก'),900);break;
 case'clash':p('clang',.8,P);p('boom1',.4,P);break;
 case'armor':p('clang',.35,P,1.3);p('hit0',.5,P);break;
 case'counter':p('clang',1,P,.5);p('boom1',.5,P);if(!tut)ui.say(you?t('รับไว้แล้ว สวนกลับ'):t('ศัตรูรับไว้ได้'),900);break;
 case'beat':p('pluck2',.5,P,.8+.2*e.n);break;
 case'rev':p('zip',.3+.1*e.n,P,.8+.25*e.n);p('pluck2',.35,P,.9+.2*e.n);if(e.n>2&&you&&!tut)ui.say(t('หมุนเต็มกำลัง'),900);break;
 case'tag':p('zap',.22+.08*e.n,P,1.5+.18*e.n);if(e.n>2&&e.up&&you&&!tut)ui.say(t('ประจุครบ สั่งฟ้าผ่าได้'),900);break;
 case'chair':p('clack'+pick(3),.5,P,.9);break;
 case'pick':p('clack1',.28,P,1.35);break;
 case'crash':p('clack0',.9,P,.8);p('clack2',.7,P,1.1);p('boom1',.45,P);if(you)pad.rumble(.5,120);break;
 case'gift':p('tap1',.4,P,1.2);p('bell2',.22,P,1.2);break;
 case'burst':p('boom1',.55,P,1.3);p('bell'+pick(3),.6,P);if(you)pad.rumble(.3,90);break;
 case'treat':p('bell0',.5,P,1.35);p('pluck2',.45,P,1.2);if(you&&!tut)ui.say(t('เปิดกล่องของตัวเอง เลือดคืน'),900);break;
 case'lit':p('pluck2',.25+.08*e.n,P,.9+.25*e.n);if(e.n>2){p('bell2',.35,P,1.2);if(you&&!tut)ui.say(t('แสงเต็มแล้ว ปล่อยก่อนหลอดขาด'),1400)}break;
 case'flash':p('boom1',.35+.15*e.n,P,1.35);p('zap',.3+.1*e.n,P,1.3);if(e.n>1)p('clang',.2*e.n,P,1.8);break;
 case'daze':p('bell2',.3,P,.8);if(!you&&!tut)ui.say(t('ตาพร่า'),900);break;
 case'hum':p('zap',.35,P,.5);if(you&&!tut)ui.say(t('หลอดใกล้ขาดแล้ว'),1000);break;
 case'blown':p('glass',.9,P);p('tap1',.5,P,.7);if(you&&!tut)ui.say(t('หลอดขาด รอสักครู่'),1300);break;
 case'relit':p('stick',.5,P,1.6);p('pluck2',.35,P,1.2);break;
 case'onbeat':p('gtr'+Math.min(3,e.n),.3+.1*e.n,P,1);if(e.n>2&&you&&!tut)ui.say(t('เข้าจังหวะเต็มที่'),900);break;
 case'echo':p('hit'+pick(3),.3+.08*e.n,P,1.3);p('pluck2',.4,P,.8+.2*e.n);break;
 case'turn':p('gtr2',.3,P,1.3);break;
 case'leak':p('tap1',.3,null,1.4);break;
 case'mark':p('zap',.35,P,.6);break;
 case'bolt':p('thunder',.75,P,.9);p('boom0',.55,P);break;
 case'zap':p('thunder',.45+.13*e.n,P,1.15-.1*e.n);if(e.n>1)p('boom1',.2+.15*e.n,P);break;
 case'stall':p('tap1',.5,P,.7);break;
 case'toll':p('clang',.7+.1*e.n,P,.62-.07*e.n);p('boom0',.3+.2*e.n,P);break;
 case'break':pad.rumble(.7,220);p('boom0',.7,P);p('crumble',.8,P);ui.say(you?t('การ์ดศัตรูแตก'):t('การ์ดแตก'),1100);break;
 case'grab':p('tap0',.9,P);break;
 case'dash':p('zip',e.side?.25:.4,P,e.id==='kite'?1.1:.7);break;
 case'jump':p('whoosh',.25,P);break;
 case'landed':p(e.id==='anvil'?'step0':'tap1',.4,P);break;
 case'fall':p('step1',.8,P);p('hit1',.3,P,.7);break;
 case'slam':p('boom'+pick(2),.6,P);p('crumble',.4,P);break;
 case'pillar':p('boom0',.9,P);p('crumble',1,P);break;
 case'plant':p('stick',.45,P,1.3);break;
 case'recall':p('zip',.6,P,1.5);p('pluck2',.5,P);break;
 case'shot':if(e.kind==='chord')p('gtr1',.7,P);p(e.kind==='wave'?'boom1':e.kind==='orb'?'zap':'zip',.5,P);if(e.kind==='wave')p('crumble',.5,P);break;
 case'sub':p('pluck2',.6,P);p('zip',.5,P,1.4);break;
 case'vanish':case'appear':p('zip',.4,P,1.3);break;
 case'awaken':if(you)pad.rumble(.8,400);p('roar',e.x!=null&&g.fs[e.i].id==='anvil'?.9:0,P);p('boom0',.8,P);p('swell',.4,P,1.5);ui.shout(you?t('ปลดพลัง'):t('ศัตรูปลดพลัง'),'',900);break;
 case'ult':ui.cineHud(true);ui.shout(e.name,e.id,1050);p('swell',.6);p('clang',.4);break;
 case'ultend':ui.cineHud(false);break;
 case'noen':if(you&&!tut)ui.say(t('พลังแหวนไม่พอ กด <kbd>Q</kbd> ค้างเพื่อชาร์จ'),1200);break;
 case'ko':ui.cineHud(false);ui.shout(e.why==='time'?'Time':'K.O.','',1700);p('boom0',1);p('drop',.6);break;
 case'winpose':ui.showHud(false);if(g.fs[e.i].id==='anvil')p('roar',.6);break;
 case'reset':ui.showHud(true);ui.setupHud(g,me,net?.names);break;
 case'match':over=1;ui.endScreen(g,me,net?.names);break}}

function tick(){const w=g.wf;step(g,src[0](g),src[1](g));if(g.wf!==w){prev=cur;cur=snap()}for(const e of g.ev)on(e);if(tut){tut.after();ui.lessonKeys(pad.pressing);if(!tut)return}
 low()}
/* what the opening says and sounds like. A rematch online cuts it short by sending a press of its own, so both machines do it on the same tick */
let cue=0,hint=false;function opening(){const f=g.f,on=g.ph==='intro'&&f<2*SEG;if(!on){if(hint){hint=false;if(g.ph==='intro')ui.showHud(f>=INTRO1-70)}return}const from=f-cue>6?f-1:cue;cue=f;const p=snd.play,ids=g.fs.map(x=>x.id),flip=R.slot(...ids);
 for(let k=from+1;k<=f;k++){const b=k>SEG?1:0,q=k-b*SEG,i=b^flip,id=ids[i];
  if(q===118)p('swell',.35);if(q===144)p('boom1',.5);if(q===206&&id==='gong')p('clang',.9,null,.5);if(id==='top'&&q>=138&&q<204&&(q-138)%11===0)p('zip',.35,null,.6+(q-138)*.011);if(id==='guitar'){if(q===137)p('gtr0',.8);if(q>144&&q<200&&q%14===0)p('pluck2',.3,null,.67+(q-144)*.01);if(q===224)p('gtr3',.9)}if(id==='bulb'){if(q===137)p('stick',.8,null,1.5);if(q>186&&q<206&&q%6===0)p('zap',.16,null,1.7);if(q===208){p('boom1',.6,null,1.3);p('bell1',.5,null,1.1);p('clang',.35,null,1.8)}}if(id==='tree'){if(q===138)p('bell0',.7);if(q>150&&q<200&&q%12===0)p('bell'+q%3,.18,null,.9+(q-150)*.008);if(q===206){p('bell1',.9);p('clang',.4,null,1.7)}}if(id==='chair'){if(q===96)p('clack1',.45,null,.9);if(q===212)p('clack0',.9,null,.8)}if(id==='coil'){if(q===137)p('stick',.8,null,1.2);if(q===143)p('thunder',1,null,.75);if(q>150&&q<196&&q%15===0)p('zap',.3,null,1+(q-150)*.01)}if(q===206&&id==='top')p('clang',.55,null,1.4);if(q===226){p(id==='anvil'?'clang':'heavy',.6);p('boom0',.5);const s=document.createElement('small');s.textContent=net?net.names[i===me?0:1]:'';hint=true;ui.introHud();ui.shout(CHARS[id].name+s.outerHTML,id+' enter',1050)}}}
function low(){opening();const f=g.fs[me];if(g.ph==='fight'&&f.hp<=HP*.35&&!f.used&&hinted!==g.round){hinted=g.round;ui.say(t('กด <kbd>Q</kbd> ค้างไว้เพื่อปลดพลัง'),3500)}}
function view(alpha){const fs=cur.fs.map((c,i)=>{const p=prev.fs[i],far=Math.abs(c.x-p.x)+Math.abs(c.z-p.z)>1.2,q=far?1:alpha;return{...c,x:p.x+(c.x-p.x)*q,y:p.y+(c.y-p.y)*q,z:p.z+(c.z-p.z)*q,F:Math.max(0,c.f-1+alpha)}});
 const c=cur.cine;return{me,fs,pj:cur.pj,cine:c?{...c,F:Math.max(0,c.f-1+alpha)}:null,intro:cur.ph==='intro'?cur.f-1+alpha:null,ko:cur.ph==='ko'||cur.ph==='over'?(cur.ph==='over'?290:cur.f):null,win:cur.ph==='over'||cur.ph==='ko'&&cur.f>=100&&g.win>=0?fs[cur.ph==='over'?(g.fs[0].wins>=2?0:1):g.win]:null,frozen:g.hs>0,slow:g.slow>0}}
/* everything a match between these two needs */
const set=(...ids)=>R.need(['fx',...ids]);
const titleView=()=>{const c=ui.scene();return c==='select'||c==='vs'&&!net?{view:'select',a:st.hero,b:ui.foeOf(st.hero,st.foe),lit:ui.step()-1}:c==='room'||c==='wait'?{view:'select',a:lobbyState.me?.hero||st.hero,b:lobbyState.foe?.hero||null}:{view:c==='splash'||c==='lang'?'splash':'home'}};
/* the on-screen buttons: only for a thumb, and out of the way of anything scripted */
const touching=()=>{const on=!!g&&device==='touch'&&!ui.current&&!Q.has('demo');R.thumb.on=!!g&&device==='touch';touch.update(on,!on?'':g.ph==='intro'&&g.f<INTRO1-80?'intro':g.cine||g.ph==='ko'||g.ph==='over'?'quiet':'',on?g.fs[me]:null)};
let fpsE=null,fN=0,fT=0;
/* Fights draw at the screen's rate but never past about 100 a second, menus at 30, and a paused match only now and then: the picture is not changing */
let stale=true;for(const k of['resize','input','click'])addEventListener(k,()=>{stale=true});
function frame(t){requestAnimationFrame(frame);pad.poll(t);const still=g&&paused,gap=t-last;if(still?!stale&&gap<500:gap<(g?9.4:30))return;stale=false;let dt=Math.min(.1,(t-last)/1000||0);last=t;
 if(g&&!paused){acc+=dt;let n=0;while(acc>=1/60&&n++<6){acc-=1/60;if(net){if(rb)netTick();if(g&&rb)low()}else tick();if(!g)break}if(n>=6)acc=0;
  if(g){const a=acc*60,al=g.hs>0?1:g.slow>0?(g.sp+a)/3:a;R.render(view(Math.min(1,al)),dt);ui.updHud(g,dt);touching();for(const id of R.steps.splice(0))snd.play(id==='anvil'?'step0':'tap1',id==='anvil'?.7:.3);snd.setHot(g.fs.some(f=>f.awake)?1:0)}}
 else if(g)R.render(null,0);else R.render({title:titleView()},dt,true);
 if(!g||ui.current)touching();fN++;if(t-fT>500){if(st.fps==='1'){fpsE??=document.body.appendChild(Object.assign(document.createElement('div'),{id:'fps'}));const i=R.info();fpsE.textContent=`${Math.round(fN*1000/(t-fT))} FPS  ${i.level} ×${i.scale}  ${(i.tris/1e3)|0}k tris  ${i.calls} calls`}else if(fpsE){fpsE.remove();fpsE=null}fN=0;fT=t}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!net&&!Q.has('demo'))pause()});
R.setQuality(Q.get('gfx')||st.gfx);/* the bars are practised while the shaders compile elsewhere */const hud=ui.rehearse();await Promise.all([R.warm(),hud]);ui.setFaces();ui.setLanguage(st.lang||guess());ui.show(st.lang?'splash':'lang');snd.music('menu');requestAnimationFrame(t=>{last=t;frame(t)});ui.load.classList.add('off');setTimeout(R.rest,60);
if(Q.has('demo')){st.hero=Q.get('a')||st.hero;st.foe=Q.get('b')||st.foe;await set(st.hero,ui.foeOf(st.hero,st.foe));fight()}
window.__game={get g(){return g},get rb(){return rb},get net(){return net},R,st,fight,tick,view:a=>view(a),snapNow(){prev=cur=snap()},pauseLoop(v){paused=v}};
