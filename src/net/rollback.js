// Rollback session: runs the match on local input at once, guesses the other side, and replays the last few frames when a guess was wrong.
// Transport-agnostic: give it send(bytes), feed it receive(bytes).
import {step} from '../sim/game.js';
const clone=g=>({...g,fs:g.fs.map(f=>({...f})),pj:g.pj.map(p=>({...p})),pl:g.pl.slice(),cine:g.cine?{...g.cine}:null,ev:[]});
// these change the screen or end things, so they wait until both inputs for the frame are known
const SURE=new Set(['ko','winpose','reset','match','round','fight','skip','ult','ultend','awaken']);
const key=e=>e.k+'|'+(e.i??'')+'|'+(e.v??'')+'|'+(e.mv??e.kind??'')+'|'+(e.n??'');
export function checksum(g){let h=2166136261;const add=x=>{x=Math.round(x*1e4)|0;for(let i=0;i<4;i++){h^=x&255;h=Math.imul(h,16777619);x>>=8}};add(g.wf);add(g.round);add(g.time);add(g.pj.length);for(const f of g.fs)for(const k of['x','y','z','vx','vz','hp','en','f','sn','wins'])add(f[k]);return h>>>0}
export class Rollback{
 constructor({g,me,id=0,delay=2,max=10,send,on}){Object.assign(this,{g,me,id,delay,max,send,on});this.n=0;this.mine=Array(delay).fill(0);this.theirs=[];this.used=[];this.snaps=[];this.conf=-1;this.ack=0;this.bad=1e9;this.sent=new Map();this.wait=new Map();this.sums=new Map();this.told=null;this.desync=false;this.adv=0;this.radv=0;this.skip=0;this.rolls=0;this.stalls=0;this.heard=0}
 /* false while the other side is too far behind to guess any further */
 can(){return this.n-this.conf-1<this.max}
 guess(f){return f<=this.conf?this.theirs[f]:(this.conf>=0?this.theirs[this.conf]:0)}
 one(f,replay){const g=this.g,r=this.guess(f),m=this.mine[f];this.used[f]=r;this.snaps[f]=clone(g);this.me?step(g,r,m):step(g,m,r);
  let s=this.sent.get(f);if(!s)this.sent.set(f,s=new Set());const sure=[];for(const e of g.ev){if(SURE.has(e.k)){sure.push(e);continue}const k=key(e);if(s.has(k))continue;s.add(k);if(!replay||f>this.n-12)this.on(e)}this.wait.set(f,sure)}
 tick(input){
  if(this.bad<this.n){const from=this.bad;this.rolls++;const best=this.g.best;Object.assign(this.g,clone(this.snaps[from]));this.g.best=best;for(let f=from;f<this.n;f++)this.one(f,true)}this.bad=1e9;
  this.settle();
  if(!this.can()){this.stalls++;this.flush();return false}
  // whoever runs ahead gives up a frame now and then, so both feel the same delay
  if((this.adv-this.radv)/2>1&&++this.skip>=8){this.skip=0;this.flush();return false}
  this.mine[this.n+this.delay]=input;this.flush();this.one(this.n,false);this.n++;this.settle();return true}
 settle(){for(const[f,l]of this.wait){if(f>this.conf||f>=this.bad)break;this.wait.delete(f);for(const e of l)this.on(e)}
  const c=Math.min(this.conf+1,this.n-1),q=c-c%30;if(q>0&&this.bad>=q&&!this.sums.has(q)&&this.snaps[q]){this.sums.set(q,checksum(this.snaps[q]));this.last=q}
  if(this.told&&this.sums.has(this.told[0])){if(this.sums.get(this.told[0])!==this.told[1])this.desync=true;this.told=null}
  const old=this.n-90;if(old>=0){delete this.snaps[old];this.sent.delete(old);this.sums.delete(old-300)}}
 flush(){const a=this.ack,l=Math.min(48,this.mine.length-a),b=new Uint8Array(20+Math.max(0,l)*2),d=new DataView(b.buffer);d.setUint8(0,this.id&255);d.setUint32(1,this.n);d.setUint32(5,this.conf+1);d.setInt8(9,Math.max(-99,Math.min(99,Math.round(this.adv))));d.setUint16(10,(this.last||0)/30);d.setUint32(12,this.last?this.sums.get(this.last):0);d.setUint32(16,a);for(let i=0;i<l;i++)d.setUint16(20+i*2,this.mine[a+i]);this.send(b)}
 receive(b){if(b.length<20||b[0]!==(this.id&255))return;const d=new DataView(b.buffer,b.byteOffset,b.length);this.heard++;const rn=d.getUint32(1);this.adv+=(this.n-rn-this.adv)*.1;this.radv+=(d.getInt8(9)-this.radv)*.2;this.ack=Math.min(this.mine.length,Math.max(this.ack,d.getUint32(5)));const s=d.getUint16(10);if(s)this.told=[s*30,d.getUint32(12)];
  const a=d.getUint32(16),n=(b.length-20)>>1;for(let i=0;i<n;i++){const f=a+i;if(f!==this.conf+1)continue;const v=d.getUint16(20+i*2);if(f>this.n+120)break;this.theirs[f]=v;this.conf=f;if(f<this.n&&this.used[f]!==v&&f<this.bad)this.bad=f}
  // later frames were guessed from the last known input; if that changed they are wrong too
  for(let f=this.conf+1;f<this.n&&f<this.bad;f++)if(this.used[f]!==this.theirs[this.conf]){this.bad=f;break}}}
