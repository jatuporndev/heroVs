// The local player: keyboard, gamepad and touch, read as one input. Whichever was used last decides what the game
// draws on its button caps. The simulation only ever sees the packed integer.
import {BTN,pack,vecToDir} from './sim/input.js';
import {device,setDevice} from './ui/glyphs.js';
import * as touch from './ui/touch.js';
const KEY={KeyJ:BTN.L,KeyK:BTN.H,KeyL:BTN.S,KeyI:BTN.U,KeyU:BTN.G,KeyO:BTN.T,KeyQ:BTN.C,Space:BTN.J,ShiftLeft:BTN.D,ShiftRight:BTN.D};
const MOVE={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const down=new Set();let tapped=0,bits=0,sx=0,sy=0,host={menu:()=>true,rumble:()=>true};

/* ── gamepad, standard layout. Guard + light is the throw, as is pressing the right stick ── */
const PAD=[BTN.J,BTN.S,BTN.L,BTN.H,BTN.G,BTN.D,BTN.C,BTN.U,0,0,0,BTN.T],GRIP=BTN.G|BTN.L;
let any=false,pad=null,was=[],mask=0,held=0,px=0,py=0,grip=false,rep=null,repT=0;
const send=(code,key=code)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',{code,key,bubbles:true,cancelable:true}));
/* thumbstick, d-pad, or the hat some older pads report as an axis */
function lean(p){let x=p.axes[0]||0,y=-(p.axes[1]||0);if(Math.hypot(x,y)<.35)x=y=0;const b=i=>p.buttons[i]?.pressed?1:0,dx=b(15)-b(14),dy=b(12)-b(13);if(dx||dy)return[dx,dy];
 if(p.mapping!=='standard'&&p.axes.length>9){const h=p.axes[9];if(h>=-1.01&&h<=1.01){const a=Math.round((h+1)*3.5)*Math.PI/4;return[Math.round(Math.sin(a)),Math.round(Math.cos(a))]}}return[x,y]}
/* once a frame. In menus a pad is a set of arrow keys, so every screen that works by keyboard works by pad */
export function poll(now){if(!any)return;let list;try{list=navigator.getGamepads()}catch{return}
 for(const p of list){if(!p)continue;const hit=p.buttons.some(b=>b.pressed)||Math.hypot(...lean(p))>.6;if(hit&&(p.index!==pad||device!=='pad')){if(p.index!==pad)was=p.buttons.map(()=>false);pad=p.index;setDevice('pad',p.id)}}
 const p=pad!=null&&list[pad];if(!p||!p.connected){held=px=py=0;return}
 const on=p.buttons.map(b=>b.pressed||b.value>.45),edge=i=>on[i]&&!was[i],menu=host.menu();let h=0;on.forEach((v,i)=>{if(v)h|=PAD[i]||0});[px,py]=lean(p);
 if(menu){mask=h;held=0;grip=false;const c=Math.abs(px)>Math.abs(py)?px>.5?'ArrowRight':px<-.5?'ArrowLeft':'':py>.5?'ArrowUp':py<-.5?'ArrowDown':'';
  if(on.some((v,i)=>v&&!was[i])&&menu==='splash')send('Enter');else if(edge(0)){const a=document.activeElement;send(a?.type==='text'?'Enter':'KeyJ')}else if(edge(1)||edge(9))send('Escape');
  if(c!==rep||c&&now>repT){repT=now+(c!==rep?380:110);rep=c;if(c){const a=document.activeElement;if(a?.type==='range'&&/Left|Right/.test(c)){a[c==='ArrowLeft'?'stepDown':'stepUp']();a.dispatchEvent(new Event('input',{bubbles:true}))}else send(c)}}}
 else{rep='';mask&=h;h&=~mask;/* a button still down from the menu does nothing until it is let go */
  if((h&GRIP)===GRIP&&!(held&BTN.L)&&held&BTN.G)grip=true;else if(!(h&BTN.L))grip=false;if(grip)h=h&~GRIP|BTN.T;tapped|=h&~held;held=h;if(edge(9))send('Escape')}
 was=on}
addEventListener('gamepadconnected',()=>{any=true});
addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index!==pad)return;pad=null;held=px=py=0;if(device==='pad'){setDevice(coarse?'touch':'keys');host.lost?.()}});

/* ── which device ── */
const coarse=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;if(coarse)setDevice('touch');
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')setDevice('touch');else if(e.pointerType==='mouse'&&device==='touch'&&e.isTrusted&&!coarse)setDevice('keys')},true);
addEventListener('keydown',e=>{if(e.isTrusted&&e.code&&e.target.type!=='text')setDevice('keys')},true);
addEventListener('keyup',e=>down.delete(e.code));

/* h: {menu, pause, rumble, lost} */
export function init(h){host=h;touch.bind(h.pause)}
export function key(e){if(!KEY[e.code]&&!MOVE[e.code])return;e.preventDefault();if(!e.repeat){down.add(e.code);tapped|=KEY[e.code]||0}}
export function clear(){down.clear();tapped=held=0;mask=~0;px=py=0;touch.clear()}
export function read(yaw){const m=touch.read();let b=tapped|held|m.b,x=m.x||px,y=m.y||(m.x?0:py);tapped=0;for(const k of down){b|=KEY[k]||0;const m=MOVE[k];if(m){x+=m[0];y+=m[1]}}bits=b;sx=x;sy=y;
 if(!x&&!y)return pack(b,0);const fx=-Math.cos(yaw),fz=-Math.sin(yaw);return pack(b,vecToDir(-fz*x+fx*y,fx*x+fz*y))}
/* is the thing this cap names being pressed? */
const CAP={J:BTN.L,K:BTN.H,L:BTN.S,I:BTN.U,U:BTN.G,O:BTN.T,Q:BTN.C,Space:BTN.J,Shift:BTN.D};
export const pressing=k=>CAP[k]?!!(bits&CAP[k]):device!=='keys'&&k==='W'?!!(sx||sy):k==='W'?sy>.4:k==='S'?sy<-.4:k==='A'?sx<-.4:sx>.4;
export function rumble(power,ms){if(!host.rumble())return;if(device==='pad'){const v=pad!=null&&navigator.getGamepads()[pad]?.vibrationActuator;v?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:power,weakMagnitude:Math.min(1,power*1.3)}).catch(()=>{})}else if(device==='touch')navigator.vibrate?.(Math.round(ms*.35*(.5+power)))}
