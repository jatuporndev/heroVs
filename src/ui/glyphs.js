// What a button looks like on the device in the player's hands. Text everywhere names the keyboard key
// (<kbd>J</kbd>); this file redraws those caps for a gamepad or a touch screen, and again when the player switches.
const S=(d,x='')=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/>${x}</svg>`;
/* the moves, as the touch buttons draw them */
export const ICON={
 J:S('M4.5 9.2h3.2v4.6H4.5zM8.6 7.8h3.2v6H8.6zM12.7 7.8h3.2v6h-3.2zM16.8 9.2H20v4.6h-3.2zM4.5 14.8H20v1.6a4 4 0 0 1-4 4H8.5a4 4 0 0 1-4-4z'),
 K:S('M12 1.5l2.4 5.8 5.2-3-2 5.6 5.4 2.1-5.4 2.1 2 5.6-5.2-3L12 22.5l-2.4-5.8-5.2 3 2-5.6L1 12l5.4-2.1-2-5.6 5.2 3z'),
 L:S('M16 5.5l6.5 6.5-6.5 6.5L9.5 12zM1.5 11h6.2v2H1.5zM4.5 6.5h7v2h-7zM4.5 15.5h7v2h-7z'),
 O:S('M3 18.5C3 10 7 5.5 13 5.5c3 0 5 1.8 5.7 4.5H22l-5 6.2L12 10h3.4c-.5-1-1.3-1.6-2.6-1.6-3.7 0-6.3 3-6.3 10.1z'),
 U:S('M12 2l8.5 3v6.5c0 5.2-3.5 8.7-8.5 10.5-5-1.8-8.5-5.3-8.5-10.5V5z'),
 Space:S('M12 3l8 7.5-2.3 2.3L12 7.5l-5.7 5.3L4 10.5zM12 11l8 7.5-2.3 2.3L12 15.5l-5.7 5.3L4 18.5z'),
 Shift:S('M21 12l-7.5 8-2.3-2.3 5.3-5.7-5.3-5.7L13.5 4zM13 12l-7.5 8-2.3-2.3L8.5 12 3.2 6.3 5.5 4z'),
 Q:S('M12 1l4 4-4 4-4-4zM6.3 7.6a8 8 0 1 0 11.4 0l-1.9 1.9a5.3 5.3 0 1 1-7.6 0z'),
 I:S('M12 1l4 4-4 4-4-4zM6.3 7.6a8 8 0 1 0 11.4 0l-1.9 1.9a5.3 5.3 0 1 1-7.6 0z','<circle cx="12" cy="13.3" r="3.2"/>'),
 Esc:S('M6 4h4v16H6zM14 4h4v16h-4z')};
/* small names under the icons. The two attacks go without: they are told apart by colour, light pale and heavy the hero's own */
const WORD={th:{U:'กัน',Shift:'พุ่ง',L:'สกิล'},en:{U:'GUARD',Shift:'DASH',L:'SKILL'}};
export const word=k=>WORD[document.documentElement.lang==='en'?'en':'th'][k]||'';
const cap=k=>`<b class="cap c${k}">${ICON[k]}</b>`;
const thumb=k=>k==='O'?`${cap('U')}<u>→</u>${cap('J')}`:k==='Space'?`${cap('K')}<u>↑</u>`:ICON[k]?cap(k):null;
const stick=(d='')=>`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${d?4:4.5}"/><path d="${{'':'M12 0l3.5 4.5h-7zM12 24l-3.5-4.5h7zM0 12l4.5-3.5v7zM24 12l-4.5 3.5v-7z',l:'M0 12l6.5-5v10z',r:'M24 12l-6.5 5V7z'}[d]}"/></svg>`;
const ps={x:'M5 5l14 14M19 5L5 19',o:'M12 4.5a7.5 7.5 0 1 0 .01 0z',s:'M5 5h14v14H5z',t:'M12 4l9 15.5H3z'},P=k=>`<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d="${ps[k]}"/></svg>`;
/* by position: bottom, right, left, top, shoulders, triggers, start */
const PADS={xbox:['A','B','X','Y','LB','RB','LT','RT','☰'],ps:[P('x'),P('o'),P('s'),P('t'),'L1','R1','L2','R2','☰'],nin:['B','A','Y','X','L','R','ZL','ZR','+']};
let kind='xbox';export let device='keys';
export const brand=id=>/054c|playstation|dualshock|dualsense|ps[345]/i.test(id)||/^wireless controller/i.test(id)?'ps':/057e|nintendo|pro controller|joy-?con/i.test(id)?'nin':'xbox';
function pad(k,menu){const p=PADS[kind],f=i=>`<i class="f${i}">${p[i]}</i>`;return{J:f(2),K:f(3),L:f(1),Space:f(0),Shift:p[5],U:p[4],Q:p[6],I:p[7],O:`${p[4]}<u>+</u>${f(2)}`,Enter:f(0),Esc:menu?f(1):p[8],'↑':'▲','↓':'▼'}[k]}
/* W A S D is one stick everywhere but the keyboard */
function dir(e,k){const quad=[...e.parentNode.querySelectorAll('kbd')].some(x=>(x.dataset.k||x.textContent)==='W');return quad?k==='W'?stick():null:stick(k==='A'?'l':'r')}
function dress(e){const k=e.dataset.k??=e.textContent;if(device==='keys'){e.hidden=false;e.classList.remove('ic','wide');e.textContent=k;return}
 const h=/^[WASD]$/.test(k)?dir(e,k):device==='touch'?thumb(k):pad(k,!!e.closest('button'));e.hidden=h==null;if(h!=null){e.innerHTML=h;e.classList.toggle('ic',h.startsWith('<svg'));e.classList.toggle('wide',device==='pad'&&k==='O')}}
const all=r=>{if(r.nodeType!==1)return;if(r.tagName==='KBD')dress(r);else r.querySelectorAll('kbd').forEach(dress)};
export const redraw=()=>all(document.body);
export function watch(root){all(root);new MutationObserver(l=>{if(device!=='keys')for(const m of l)m.addedNodes.forEach(all)}).observe(root,{childList:true,subtree:true})}
export function setDevice(d,id){const k=id!=null?brand(id):kind;if(d===device&&k===kind)return;device=d;kind=k;const h=document.documentElement;h.dataset.in=d;h.dataset.pad=k;all(document.body)}
/* running text that names keys: turn the names into caps */
export const keyed=s=>s.replace(/\b(Shift|Space|Esc|[JKLUIOQ])\b/g,'<kbd>$1</kbd>');
