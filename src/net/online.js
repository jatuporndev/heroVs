// Rooms and matchmaking on Firebase Realtime Database. Fight inputs travel browser to browser (WebRTC) and fall back to the database.
// Loaded only when somebody opens the online menu.
import {initializeApp} from 'firebase/app';
import {initializeAuth,browserSessionPersistence,inMemoryPersistence,signInAnonymously,connectAuthEmulator} from 'firebase/auth';
import {getDatabase,ref,get,set,update,remove,onValue,onDisconnect,goOffline,goOnline,serverTimestamp,query,orderByChild,limitToFirst,connectDatabaseEmulator} from 'firebase/database';
const E=import.meta.env,ROOT='herovs',ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let db,uid,nick='';export const setName=n=>{nick=n};
/* The free plan allows 100 open connections, so nobody holds one while they are not in a room or looking for one. */
const live=new Set();let nap=0,asleep=false;const rest=()=>{clearTimeout(nap);nap=setTimeout(()=>{if(live.size)return;asleep=true;goOffline(db)},20000)};
export async function connect(){if(db)rest();if(uid&&!asleep)return uid;if(asleep){asleep=false;goOnline(db)}
 if(!E.VITE_FIREBASE_API_KEY||!E.VITE_FIREBASE_DATABASE_URL)throw new Error('config');
 if(!db){const app=initializeApp({apiKey:E.VITE_FIREBASE_API_KEY,authDomain:E.VITE_FIREBASE_AUTH_DOMAIN,databaseURL:E.VITE_FIREBASE_DATABASE_URL,projectId:E.VITE_FIREBASE_PROJECT_ID,appId:E.VITE_FIREBASE_APP_ID});
  const auth=initializeAuth(app,{persistence:E.DEV&&E.VITE_FIREBASE_EMULATOR?inMemoryPersistence:browserSessionPersistence});db=getDatabase(app);connect.auth=auth;
  if(E.DEV&&E.VITE_FIREBASE_EMULATOR){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectDatabaseEmulator(db,'127.0.0.1',+E.VITE_FIREBASE_EMULATOR_DB||9000)}}
 rest();if(!uid)uid=(await within(signInAnonymously(connect.auth),12000)).user.uid;
 await within(new Promise(r=>{const off=onValue(ref(db,'.info/connected'),s=>{if(s.val()){r();setTimeout(()=>off())}})}),12000);return uid}
const within=(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(new Error('timeout')),ms))]);
const at=(...p)=>ref(db,[ROOT,...p].join('/'));
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>ABC[b%ABC.length]).join('');
const b64=b=>btoa(String.fromCharCode(...b)),un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

/* ── one room, seen from one side. me: 0 = host, 1 = guest ── */
class Room{
 constructor(c,me,hero,cb){Object.assign(this,{code:c,me,hero,cb});this.r=(...p)=>at('rooms',c,...p);this.v=null;this.off=[];this.pc=null;this.dc=null;this.peer=null;this.goN=0;this.data=()=>{};this.left=false;this.lastRelay=0;live.add(this)}
 async open(){const{me}=this;
  await(me?onDisconnect(this.r()).update({guest:null,'p/1':null,'sdp/1':null,'relay/1':null}):onDisconnect(this.r()).remove());
  await this.pick(this.hero);
  // Only the parts that matter. Watching the whole room would send every relayed input back down a second time.
  const w={sdp:{}},wait=new Set(),part=(path,put)=>{wait.add(path);return onValue(this.r(path),s=>{put(s.val());wait.delete(path);if(!wait.size&&all)this.see(w.host?{...w}:null)},()=>this.gone())};let all=false;
  this.off.push(part('host',v=>{w.host=v}),part('guest',v=>{w.guest=v}),part('p',v=>{w.p=v}),part('sdp/'+(1-me),v=>{w.sdp={[1-me]:v}}),part('go',v=>{w.go=v}));all=true;if(!wait.size)this.see(w.host?{...w}:null);if(this.left)return;
  this.off.push(onValue(this.r('relay',1-me),s=>{const v=s.val();if(v&&!this.p2p)this.data(un64(v))},()=>{}))}
 see(v){if(this.left)return;if(!v||this.me&&v.guest!==uid)return this.gone();this.v=v;const peer=this.me?v.host:v.guest||null;
  if(peer!==this.peer){this.peer=peer;this.drop();if(peer){if(!this.me)this.offer(peer)}else{this.goN=v.go?.n||0;update(this.r(),{'sdp/0':null,'relay/0':null,'p/0/ready':false}).catch(()=>{})}this.cb.peer(!!peer)}
  const s=v.sdp?.[1-this.me];if(s&&s.to===uid&&s.s!==this.seen){this.seen=s.s;this.me?this.answer(s.s):this.pc?.setRemoteDescription({type:'answer',sdp:s.s}).catch(()=>{})}
  const a=v.p?.[0],b=v.p?.[1];this.cb.state({me:v.p?.[this.me],foe:v.p?.[1-this.me]});
  if(v.go&&v.go.n>this.goN){this.goN=v.go.n;this.cb.go(v.go)}
  else if(!this.me&&peer&&a?.ready&&b?.ready&&this.asked!==this.goN+1){this.asked=this.goN+1;update(this.r(),{go:{n:this.asked,a:a.hero,b:b.hero},'p/0/ready':false}).catch(()=>{this.asked=0})}}
 async pick(h){try{await set(this.r('p',this.me),{hero:h,ready:false,...(nick&&{name:nick})});return this.hero=h}catch{}}
 ready(r){return set(this.r('p',this.me,'ready'),r)}
 /* ── direct line ── */
 make(peer){const pc=this.pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]});this.to=peer;pc.onconnectionstatechange=()=>{if(pc===this.pc&&/failed|closed/.test(pc.connectionState))this.dc=null};return pc}
 wire(dc){dc.binaryType='arraybuffer';dc.onopen=()=>{this.dc=dc;this.cb.link?.('p2p')};dc.onclose=()=>{if(this.dc===dc)this.dc=null};dc.onmessage=e=>this.data(new Uint8Array(e.data))}
 async tell(){const pc=this.pc;await Promise.race([new Promise(r=>{if(pc.iceGatheringState==='complete')r();pc.onicegatheringstatechange=()=>pc.iceGatheringState==='complete'&&r()}),new Promise(r=>setTimeout(r,2000))]);if(pc===this.pc)await set(this.r('sdp',this.me),{to:this.to,s:pc.localDescription.sdp})}
 async offer(peer){try{const pc=this.make(peer);this.wire(pc.createDataChannel('i',{ordered:false,maxRetransmits:0}));await pc.setLocalDescription(await pc.createOffer());await this.tell()}catch(e){console.warn('p2p',e)}}
 async answer(s){try{const pc=this.make(this.peer);pc.ondatachannel=e=>this.wire(e.channel);await pc.setRemoteDescription({type:'offer',sdp:s});await pc.setLocalDescription(await pc.createAnswer());await this.tell()}catch(e){console.warn('p2p',e)}}
 get p2p(){return this.dc?.readyState==='open'}
 send(b){if(this.p2p){try{this.dc.send(b)}catch{}return}const t=performance.now();if(t-this.lastRelay<48)return;this.lastRelay=t;set(this.r('relay',this.me),b64(b)).catch(()=>{})}
 drop(){this.pc?.close();this.pc=this.dc=null;this.seen=null}
 gone(){if(this.left)return;this.close();onDisconnect(this.r()).cancel().catch(()=>{});this.cb.gone()}
 close(){this.left=true;for(const f of this.off)f();this.off=[];this.drop();clearTimeout(this.scan);live.delete(this);rest()}
 async leave(){if(this.left)return;this.close();try{await onDisconnect(this.r()).cancel();if(this.me)await update(this.r(),{guest:null,'p/1':null,'sdp/1':null,'relay/1':null});else{if(this.open_)await remove(at('lobby',this.code)).catch(()=>{});await remove(this.r())}}catch{}}}

export async function host(hero,cb,open=false){await connect();
 for(let i=0;i<5;i++){const c=code();try{await set(at('rooms',c),{at:serverTimestamp(),host:uid})}catch(e){if(i===4)throw e;continue}
  const r=new Room(c,0,hero,cb);r.open_=open;await r.open();if(open)await relist(r);return r}}
export const relist=async r=>{if(r.left||r.peer)return;await set(at('lobby',r.code),{at:serverTimestamp(),uid});await onDisconnect(at('lobby',r.code)).remove()/* checked against the rules on registration, so the entry must exist */};
export async function join(c,hero,cb){await connect();c=c.toUpperCase();
 let s;try{s=await get(at('rooms',c))}catch{throw new Error('full')}if(!s.exists())throw new Error('none');
 try{await set(at('rooms',c,'guest'),uid)}catch{throw new Error('full')}
 const r=new Room(c,1,hero,cb);r.v=s.val();await r.open();return r}
/* quick match: take the oldest open room, or open one and keep looking for an older one, so two people searching at once still meet */
export async function quick(hero,mk,alive){await connect();
 const list=async()=>Object.entries((await get(query(at('lobby'),orderByChild('at'),limitToFirst(6)))).val()||{}).map(([c,v])=>({c,...v})).sort((a,b)=>a.at-b.at||(a.c<b.c?-1:1));
 const grab=async l=>{for(const e of l){if(e.uid===uid)continue;try{return await join(e.c,hero,mk())}catch{}}return null};
 const first=await grab(await list());if(first||!alive())return first;
 const mine=await host(hero,mk(),true);let gap=2500;
 // Newcomers join us straight away; looking again only settles two people opening rooms in the same instant, so it slows down quickly.
 const again=()=>{mine.scan=setTimeout(async()=>{if(mine.left||!alive())return;if(!mine.peer)try{const l=await list(),i=l.findIndex(e=>e.c===mine.code),older=i<0?l:l.slice(0,i);if(older.length){const r=await grab(older);if(r){if(mine.peer||!alive()){r.leave()}else{mine.leave();mk.swap(r)}}}}catch{}gap=Math.min(15000,gap*1.5);if(!mine.left)again()},gap*(.8+Math.random()*.5))};again();
 return mine}
export const closeLobby=r=>r.open_&&!r.me?remove(at('lobby',r.code)).catch(()=>{}):0;
