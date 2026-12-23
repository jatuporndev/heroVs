// On-screen controls for phones and tablets: a stick that appears under the left thumb and a fan of buttons
// under the right one. Thumbs may roll from button to button. The ring button is the hero's own ring: hold it
// to charge, tap it when full for the finisher. Two moves have no button of their own: flick heavy upward to
// jump, and go from guard to light (slide the thumb, or a second finger) to throw.
import {BTN} from '../sim/input.js';
import {HP} from '../sim/game.js';
import {ICON,word} from './glyphs.js';
import {t} from '../i18n.js';
/* key · bit · centre from the right and bottom edge, diameter, all in --u */
const B=[['J',BTN.L,17,17.5,25,'โจมตีเบา'],['K',BTN.H,38,35,22,'โจมตีหนัก'],['U',BTN.G,43,12.5,17.5,'กัน'],['Shift',BTN.D,14,43.5,18,'พุ่งเข้าหา'],['L',BTN.S,34.5,58,17,'สกิล'],['ring',0,13.5,65,18,'พลังแหวน']];
const root=document.createElement('div');root.id='touch';root.hidden=true;
root.innerHTML=`<div class="stick"><i></i></div>${B.map(([k,,x,y,d])=>`<div class="tb" data-b="${k}" role="button" style="--x:${x};--y:${y};--d:${d}">${k==='ring'?`<svg class="gauge" viewBox="0 0 78 86"><circle class="bed" cx="39" cy="47" r="30"/><circle class="band" cx="39" cy="47" r="30"/><circle class="fill" cx="39" cy="47" r="30"/><path class="gem" d="M39 3l11 12-11 12-11-12z"/><path class="star" d="M39 33l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/></svg>`:ICON[k]+(k==='J'||k==='K'?'':'<b></b>')}</div>`).join('')}<div class="tb stop" data-b="stop" role="button">${ICON.Esc}</div>`;
document.getElementById('ui').prepend(root);
const el={};root.querySelectorAll('.tb').forEach(e=>{el[e.dataset.b]=e});const base=root.querySelector('.stick'),knob=base.firstChild,bit={};for(const[k,b]of B)bit[k]=b;
const P=new Map();/* pointer id -> what that thumb is doing */
let spots=null,R=50,tapped=0,mode='',f=null,onStop=()=>{},x=0,y=0,en=-1,hero='';
export const bind=stop=>{onStop=stop};
const measure=()=>{spots=[...root.querySelectorAll('.tb')].map(e=>{const r=e.getBoundingClientRect();return{k:e.dataset.b,x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2}});R=base.offsetWidth/2};
addEventListener('resize',()=>{spots=null});
const at=(px,py)=>{if(!spots)measure();let b=null,m=1.32;for(const s of spots){const q=Math.hypot(px-s.x,py-s.y)/s.r;if(q<m){m=q;b=s.k}}return b};
const awaken=()=>f&&!f.used&&f.hp<=HP*.35;
const now=()=>performance.now(),guarding=()=>[...P.values()].some(o=>o.b===BTN.G);
/* full ring: a tap is the finisher. If the hero can also awaken, only letting go early counts as a tap */
function press(p,k,e){const from=p.last;p.last=k;p.k=k;p.b=0;if(!k)return;el[k].classList.add('dn');if(k==='ring'){if(!f||f.en<100)p.b=BTN.C;else if(awaken()){p.b=BTN.C;p.t=now()}else{p.b=BTN.U}}else if(k==='J'&&(from==='U'||guarding()))p.b=BTN.T;
 else if(k==='K'&&e){p.due=now()+65;p.y0=e.clientY;return}/* wait a moment: a tap, or the start of a flick? */else p.b=bit[k];tapped|=p.b}
const settle=p=>{if(p.due){p.due=0;p.b=BTN.H;tapped|=p.b}};
function release(p,up){if(!p.k)return;settle(p);if(![...P.values()].some(o=>o!==p&&o.k===p.k))el[p.k].classList.remove('dn');if(up&&p.t&&now()-p.t<220)tapped|=BTN.U;p.k=null;p.b=0;p.t=0}
function lean(p,e){let dx=e.clientX-p.x,dy=e.clientY-p.y,d=Math.hypot(dx,dy);if(d>R*1.15){const o=(d-R*1.15)/d;p.x+=dx*o;p.y+=dy*o;dx-=dx*o;dy-=dy*o;d=R*1.15;put(p)}const q=Math.min(1,R*.72/(d||1));knob.style.transform=`translate(${dx*q}px,${dy*q}px)`;if(d<R*.24)x=y=0;else{x=dx/d;y=-dy/d}}
const put=p=>{base.style.left=p.x+'px';base.style.top=p.y+'px';base.style.bottom='auto'};
root.addEventListener('pointerdown',e=>{e.preventDefault();const k=at(e.clientX,e.clientY);if(k==='stop'){onStop();return}if(mode)return;const p={k:null,b:0,t:0};try{root.setPointerCapture(e.pointerId)}catch{}
 if(!k&&e.clientX<innerWidth*.45){if([...P.values()].some(o=>o.st))return;p.st=1;p.x=e.clientX;p.y=e.clientY;P.set(e.pointerId,p);put(p);base.classList.add('dn');lean(p,e)}else{P.set(e.pointerId,p);press(p,k,e)}});
root.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;if(p.st){lean(p,e);return}if(p.due){if(p.y0-e.clientY>el.K.offsetWidth*.17){p.due=0;p.up=1;p.b=BTN.J;tapped|=p.b}return}if(p.up)return;const k=at(e.clientX,e.clientY);if(k!==p.k&&k&&k!=='stop'){release(p);press(p,k)}});
const end=e=>{const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);if(p.st)rest();else release(p,e.type==='pointerup')};
function rest(){x=y=0;knob.style.transform='';base.style.cssText='';base.classList.remove('dn')}
for(const k of['pointerup','pointercancel','lostpointercapture'])root.addEventListener(k,end);root.addEventListener('contextmenu',e=>e.preventDefault());
export function clear(){for(const p of P.values())if(!p.st)release(p);P.clear();tapped=0;rest()}
/* bits and stick for one simulation tick */
export function read(){for(const p of P.values())if(p.due&&now()>=p.due)settle(p);let b=tapped;tapped=0;for(const p of P.values())b|=p.b;if(b&BTN.T)b&=~BTN.G;return{b,x,y}}
/* on: show at all · intro: the entrances, only pause is on show · quiet: a scripted moment, buttons step back */
export function update(on,m,me){if(root.hidden===on){root.hidden=!on;spots=null;if(!on)clear();else for(const[k,,,,,l]of B){el[k].setAttribute('aria-label',t(l));const n=el[k].querySelector('b');if(n)n.textContent=word(k)}}if(!on)return;f=me;if(m!==mode){mode=m;root.classList.toggle('intro',m==='intro');root.classList.toggle('quiet',m==='quiet');clear()}
 if(me.id!==hero){hero=me.id;root.dataset.mine=hero;el.ring.className='tb of-'+hero;en=-1}const v=Math.floor(me.en)+(awaken()?1000:0);if(v!==en){en=v;el.ring.querySelector('.fill').style.strokeDasharray=`${(v%1000)*1.885} 200`;el.ring.classList.toggle('full',me.en>=100);el.ring.classList.toggle('wake',!!awaken())}}
/* the lesson points at the buttons it is about */
export const want=keys=>{const w=new Set((keys||[]).flatMap(k=>({Q:'ring',I:'ring',O:['U','J'],Space:'K'})[k]||k));root.classList.toggle('teach',!!keys);el.K.classList.toggle('flick',!!keys?.includes('Space'));for(const k in el)el[k].classList.toggle('want',w.has(k));base.classList.toggle('want',['W','A'].some(k=>w.has(k)))};
