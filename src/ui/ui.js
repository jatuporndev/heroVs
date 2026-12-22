// HUD and menus. Fights are keyboard only; menus take mouse or keyboard.
import {HP,WINS} from '../sim/game.js';
import {CHARS} from '../sim/moves.js';
import {LEVELS} from '../sim/bot.js';
const root=document.getElementById('ui'),el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild},$=(s,p=root)=>p.querySelector(s);
const name=(id,c='')=>`<span class="${id} ${c}">${CHARS[id].name}</span>`;
export const load=el(`<div id="load"><svg viewBox="0 0 32 32"><circle cx="16" cy="18" r="10" fill="none" stroke="#f4ead0" stroke-width="3.5"/><path d="M16 1l6 6-6 6-6-6z" fill="#ff3d8b"/></svg><div>กำลังปลุกพลังในแหวน…</div></div>`);root.append(load);
export const loadErr=m=>{load.innerHTML=`<div>${m}</div>`};
const side=n=>`<div class="side p${n}"><svg class="ring" viewBox="0 0 78 86"><circle class="bed" cx="39" cy="47" r="30"/><circle class="band" cx="39" cy="47" r="30"/><circle class="fill" cx="39" cy="47" r="30"/><path class="gem" d="M39 3l11 12-11 12-11-12z"/><text x="39" y="57">0</text></svg><div class="hp"><i class="lag"></i><i class="now"></i></div><div class="meta"><span class="nm"></span><span class="wins">${'<b></b>'.repeat(WINS)}</span><span class="pips">${'<b></b>'.repeat(4)}</span><span class="gd"><i></i></span></div></div>`;
const hud=el(`<div id="hud" class="bars off">${side(1)}${side(2)}<div id="time">80</div><div class="combo p1"><b></b><span></span></div><div class="combo p2"><b></b><span></span></div><div id="shout"><div></div></div><div id="note"></div><div id="lesson" hidden></div></div>`);root.prepend(hud);
const S=[...hud.querySelectorAll('.side')].map(e=>({e,ring:$('.ring',e),fill:$('.fill',e),en:$('text',e),now:$('.now',e),lag:$('.lag',e),nm:$('.nm',e),wins:[...$('.wins',e).children],pips:[...$('.pips',e).children],gd:$('.gd',e),l:1,c:{}}));
const C=[...hud.querySelectorAll('.combo')].map(e=>({e,b:$('b',e),s:$('span',e),n:0,t:0}));const time=$('#time'),shoutE=$('#shout div'),note=$('#note');
const put=(o,k,v,f)=>{if(o[k]!==v){o[k]=v;f(v)}}; // touch the DOM only when something changed
export const showHud=v=>hud.classList.toggle('off',!v),cineHud=v=>hud.classList.toggle('cine',v);
export function setupHud(g){S.forEach((s,i)=>{const id=g.fs[i].id;s.e.className=`side p${i+1} of-${id}`;C[i].e.className=`combo p${i+1} of-${id}`;C[i].n=0;C[i].t=0;C[i].e.style.opacity=0;s.nm.innerHTML=name(id);s.l=1;s.c={}});shoutE.getAnimations().forEach(a=>a.cancel())}
let noteT=0;export function say(t,ms=1400){note.innerHTML=t;note.classList.add('on');noteT=performance.now()+ms}
const tc={};
export function updHud(g,dt){put(tc,'t',g.ph==='intro'?80:Math.max(0,Math.ceil(g.time/60)),v=>time.textContent=v);
 g.fs.forEach((f,i)=>{const s=S[i],c=s.c,h=f.hp/HP;put(c,'h',h,v=>s.now.style.transform=`scaleX(${v})`);if(f.combo===0||h>s.l)s.l=h>s.l?h:Math.max(h,s.l-dt*.7);put(c,'l',Math.round(s.l*500),v=>s.lag.style.transform=`scaleX(${v/500})`);put(c,'low',h<=.35&&h>0,v=>s.e.classList.toggle('low',v));
  put(c,'e',Math.floor(f.en),v=>{s.fill.style.strokeDasharray=`${v*1.885} 200`;s.en.textContent=v>=100?'I':v;s.ring.classList.toggle('full',v>=100)});f.wins!==c.w&&(c.w=f.wins,s.wins.forEach((b,k)=>b.classList.toggle('on',k<f.wins)));
  s.pips.forEach((b,k)=>put(c,'p'+k,Math.round(Math.max(0,Math.min(1,f.sub-k))*20)/20,v=>b.style.setProperty('--v',v>=1?1:v*.6)));put(c,'g',Math.round(f.gd),v=>{s.gd.classList.toggle('on',v<100);s.gd.firstChild.style.transform=`scaleX(${v/100})`});
  const o=C[1-i];if(f.combo>=2&&f.combo!==o.n){o.b.textContent=f.combo;o.s.textContent=`ฮิต  ${f.tot} ดาเมจ`;o.e.classList.remove('pop');void o.e.offsetWidth;o.e.classList.add('pop');o.e.style.opacity=1;o.t=1.1}if(f.combo===0||f.combo<o.n)o.n=0;o.n=f.combo;if(o.t>0&&(o.t-=dt)<=0)o.e.style.opacity=0});
 if(noteT&&performance.now()>noteT){note.classList.remove('on');noteT=0}}
export function shout(html,cls='',ms=1000){shoutE.className=cls+' big';shoutE.innerHTML=html;shoutE.getAnimations().forEach(a=>a.cancel());shoutE.animate([{opacity:0,transform:'scale(1.5)'},{opacity:1,transform:'scale(1)',offset:.12,easing:'linear'},{opacity:1,transform:'scale(.97)',offset:.8},{opacity:0,transform:'scale(.95)'}],{duration:ms,easing:'cubic-bezier(.1,.8,.3,1)'})}

/* ── lesson card ── */
const les=$('#lesson');let caps=[];
export function lesson(s,i,n){les.hidden=!s;if(!s)return;const row=k=>k.map(x=>`<kbd data-k="${x}">${x}</kbd>`).join('');les.className='';les.innerHTML=`<div class="bar" style="--n:${n}">${Array.from({length:n},(_,k)=>`<i class="${k<i?'on':k===i?'now':''}"></i>`).join('')}</div><div class="caps${s.hold?' hold':''}">${row(s.keys)}${s.or?`<em>หรือ</em>${row(s.or)}`:''}</div><div class="say"><b>${s.t}</b><span>${s.s}</span></div><span class="n">${(s.n||1)>1&&!s.quiet?`0/${s.n}`:''}</span>`;caps=[...les.querySelectorAll('kbd')]}
export const lessonCount=(c,n)=>{if(n>1)$('.n',les).textContent=`${Math.min(c,n)}/${n}`},lessonOk=()=>{les.className='ok'};
export const lessonKeys=down=>{for(const k of caps){const c=k.dataset.k;k.classList.toggle('dn',c==='Shift'?down.has('ShiftLeft')||down.has('ShiftRight'):down.has('Key'+c))}};
/* ── versus card ── */
export const faces={};export function setFaces(f){Object.assign(faces,f);root.querySelectorAll('.face img').forEach(i=>i.src=f[i.parentNode.dataset.hero])}
export function versus(a,b){for(const[q,id]of[['a',a],['b',b]]){const e=$(`#vs .${q}`);e.className=`half ${q} of-${id}`;$('img',e).src=faces[id];$('div',e).innerHTML=name(id)}show('vs')}
export const foeOf=id=>Object.keys(CHARS).find(k=>k!==id);

/* ── menus ── */
const STAT={kite:['ความเร็ว',5,'พลังโจมตี',2,'ความอึด',2],anvil:['ความเร็ว',2,'พลังโจมตี',5,'ความอึด',4]};
const stats=id=>{const s=STAT[id];return`<dl>${[0,2,4].map(i=>`<dt>${s[i]}</dt><dd>${'<i class="on"></i>'.repeat(s[i+1])}${'<i></i>'.repeat(5-s[i+1])}</dd>`).join('')}</dl>`};
const K=k=>`<kbd>${k}</kbd>`,row=(k,t,s)=>`<div><span>${k.split(' ').map(K).join('')}</span><span>${t}${s?`<small>${s}</small>`:''}</span></div>`;
const seg=(id,label,opts)=>`<div class="seg" data-seg="${id}" role="radiogroup" aria-label="${label}"><span>${label}</span>${opts.map(([v,t])=>`<button role="radio" data-v="${v}">${t}</button>`).join('')}</div>`;
const screens={
 splash:`<h1 class="logo" aria-label="Hero VS"><b>HERO</b><i>VS</i></h1><p class="press">กดปุ่มใดก็ได้เพื่อเริ่ม</p>`,
 title:`<h1 class="logo" aria-label="Hero VS"><b>HERO</b><i>VS</i></h1><nav class="list"><button class="main" data-go="select" data-tip="เลือกฮีโร่แล้วชนะให้ได้ 2 ใน 3 ยก">สู้กับบอท</button><button data-act="tutorial" data-tip="เรียนท่าทั้งหมดใหม่ตั้งแต่ต้น">บทฝึก</button><button disabled data-tip="">ออนไลน์<small>เร็ว ๆ นี้</small></button><button data-go="sets" data-tip="กราฟิก เสียง และปุ่มบังคับ">ตั้งค่า</button></nav><footer><span class="tip"></span><span>${K('↑')}${K('↓')} เลือก</span><span>${K('Enter')} ตกลง</span></footer>`,
 select:`<h2>เลือกตัวละคร</h2><div class="pick p1"><small>คุณ</small><div class="who"></div></div><div class="pick p2"><small>บอท</small><div class="who"></div>${seg('level','',Object.entries(LEVELS).map(([k,v])=>[k,v.name]))}</div>
<div class="roster" role="radiogroup" aria-label="ตัวละคร">${Object.keys(CHARS).map(id=>`<button class="face of-${id}" role="radio" data-hero="${id}" aria-label="${CHARS[id].name}"><img alt=""></button>`).join('')}${'<i class="face none"></i>'.repeat(4)}</div>
<footer><button data-go="title">${K('Esc')} กลับ</button><button class="main" data-act="versus">${K('Enter')} เข้าสนาม</button></footer>`,
 vs:`<div class="half a"><img alt=""><div></div></div><div class="half b"><img alt=""><div></div></div><b>VS</b>`,
 how:`<h2>ปุ่มบังคับ</h2><div class="how">${row('W A S D','เดิน','ทิศตามกล้อง ตัวละครล็อกเป้าคู่ต่อสู้เสมอ')}${row('Shift','พุ่งเข้าหา','กดพร้อมทิศข้างเพื่อหลบ หรือทิศหลังเพื่อถอย')}${row('J','โจมตีเบา','กดซ้ำเพื่อต่อคอมโบ')}${row('Shift','สลับร่างหนี','กดตอนโดนต่อย ใช้ช่องสีเขียว 1 ช่อง โผล่หลังศัตรู')}${row('K','โจมตีหนัก','กดต่อจาก J เพื่อเตะลอย แล้วกด J J K ต่อกลางอากาศ')}${row('U','กัน','กดพอดีจังหวะโดน ศัตรูจะเสียหลัก')}${row('L','สกิล','ยืนนิ่งคือท่าไกล กดพร้อมทิศคือท่าบุก')}${row('O','ทุ่ม','ชนะการกัน')}${row('I','ไม้ตาย','ใช้เมื่อแหวนเต็ม 100')}${row('Q','กดค้างชาร์จแหวน','เลือดต่ำกว่า 35% ค้างไว้เพื่อปลดพลัง ได้ยกละครั้ง')}${row('Space','กระโดด')}${row('Esc','หยุดเกม')}</div><div class="menu"><button class="main" data-back="sets">กลับ</button></div>`,
 sets:`<h2>ตั้งค่า</h2><div class="sets">${seg('gfx','กราฟิก',[['auto','อัตโนมัติ'],['low','เบา'],['med','กลาง'],['high','สวยสุด']])}${seg('fps','แสดง FPS',[['0','ปิด'],['1','เปิด']])}<label><span>เพลง</span><input type="range" min="0" max="1" step=".05" data-vol="music"></label><label><span>เสียงต่อสู้</span><input type="range" min="0" max="1" step=".05" data-vol="sfx"></label></div><div class="menu"><button class="main" data-go="how">ปุ่มบังคับ</button><button data-back>กลับ</button></div>`,
 pause:`<h2>หยุดพัก</h2><div class="menu col"><button class="main" data-act="resume">สู้ต่อ</button><button data-go="sets">ตั้งค่า</button><button data-act="restart">เริ่มใหม่</button><button data-act="quit" class="quit">กลับเมนูหลัก</button></div>`,
 end:`<h1></h1><p></p><div class="menu"><button class="main" data-act="fight">สู้อีกครั้ง</button><button data-act="again">เปลี่ยนฮีโร่</button><button data-act="quit">กลับเมนูหลัก</button></div>`};
const E={};for(const k in screens){E[k]=el(`<section class="screen ${['how','sets','pause'].includes(k)?'dim':''}" id="${k}" hidden>${screens[k]}</section>`);root.append(E[k])}
export let current='';let back='title';
export function initMenus(st,on){const mark=()=>{root.querySelectorAll('[data-hero]').forEach(b=>b.setAttribute('aria-checked',b.dataset.hero===st.hero));root.querySelectorAll('[data-seg] button').forEach(b=>b.setAttribute('aria-checked',String(st[b.parentNode.dataset.seg])===b.dataset.v));root.querySelectorAll('[data-vol]').forEach(i=>i.value=st[i.dataset.vol]);const foe=foeOf(st.hero);for(const[q,id]of[['p1',st.hero],['p2',foe]]){const e=$(`#select .${q}`);e.className=`pick ${q} of-${id}`;$('.who',e).innerHTML=name(id)+stats(id)}};mark();
 root.addEventListener('click',e=>{if(current==='splash'){on.start();return}const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;on.sound('click');if(d.go){if(d.go==='sets')back=current;show(d.go);on.view(d.go)}else if('back'in d){const to=d.back||back;show(to);on.view(to)}else if(d.act)on[d.act]();else if(d.hero){if(st.hero===d.hero&&e.detail===0||e.detail===2)on.versus();else{st.hero=d.hero;mark();on.change('hero')}}else if(b.parentNode.dataset.seg){st[b.parentNode.dataset.seg]=d.v;mark();on.change(b.parentNode.dataset.seg)}});
 root.addEventListener('input',e=>{const k=e.target.dataset.vol;if(k){st[k]=+e.target.value;on.change(k)}});
 root.addEventListener('mouseover',e=>{e.target.closest?.('.list button:not(:disabled)')?.focus()});
 root.addEventListener('focusin',e=>{if(e.target.dataset?.tip!=null)$('#title .tip').textContent=e.target.dataset.tip;const h=e.target.closest?.('[data-hero]');if(h&&h.dataset.hero!==st.hero){st.hero=h.dataset.hero;mark();on.change('hero')}});
 addEventListener('keydown',e=>{if(!current||current==='vs')return;if(current==='splash'){if(!e.repeat&&!/^(F\d+|Alt|Control|Meta|Tab)/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();on.start()}return}const list=[...E[current].querySelectorAll('button:not(:disabled),input')],i=list.indexOf(document.activeElement),K={ArrowRight:1,ArrowDown:1,KeyD:1,KeyS:1,ArrowLeft:-1,ArrowUp:-1,KeyA:-1,KeyW:-1}[e.code];
  if(K){if(document.activeElement?.type==='range'&&/Left|Right/.test(e.code))return;e.preventDefault();list[(i+K+list.length)%list.length]?.focus();on.sound('move')}else if((e.code==='KeyJ')&&!e.repeat){e.preventDefault();document.activeElement?.click?.()}
  else if(e.code==='Escape'&&!e.repeat){const b=E[current].querySelector('[data-back],[data-act=resume],[data-go=title]');if(b){e.preventDefault();e.stopImmediatePropagation();b.click()}}})}
export function show(k){if(current)E[current].hidden=true;current=k||'';if(!k){document.activeElement?.blur();return}E[k].hidden=false;(E[k].querySelector('[data-hero][aria-checked=true]')||E[k].querySelector('.main'))?.focus({preventScroll:true})}
export function endScreen(g,me){const i=g.fs[0].wins>=WINS?0:1,h=$('#end h1'),id=g.fs[i].id;h.className=id;h.textContent=CHARS[id].name+' wins';$('#end p').textContent=i===me?`คุณชนะ ${g.fs[i].wins}–${g.fs[1-i].wins} ยก คอมโบสูงสุด ${g.best||0} ฮิต`:`แพ้ ${g.fs[1-i].wins}–${g.fs[i].wins} ยก คอมโบสูงสุดของคุณ ${g.best||0} ฮิต`;show('end')}
