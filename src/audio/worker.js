// Renders every sound off the main thread, so loading and play never hitch.
import {SR,I,S,ur,make} from './synth.js';
const post=(name,l,r)=>postMessage({name,l,r},r?[l.buffer,r.buffer]:[l.buffer]);
const one=(name,a)=>post(name,a.slice());
for(let i=0;i<3;i++){one('hit'+i,S.hit(i));one('tap'+i,S.tap(i))}
one('zip',S.whoosh(.32,1));one('whoosh',S.whoosh(.4,0));one('heavy',S.whoosh(.6,0));for(let i=0;i<2;i++){one('boom'+i,S.boom(i));one('step'+i,S.step(i))}
one('clang',S.clang());one('zap',S.zap(.45));for(const v of[0,1,2])one('clack'+v,S.clack(v));for(const v of[0,1,2,3])one('gtr'+v,S.gtr(v));for(const v of[0,1,2])one('bell'+v,S.bell(v));one('crack',S.crack(0));one('glass',S.glass(0));one('thunder',S.zap(1.1));one('skid',S.skid(.4));one('roar',S.roar(1.1));one('drop',S.drop(1.6));one('swell',I.swell(1.2));one('stick',I.stick(0));one('taiko',I.taiko(0));one('pluck',I.pluck(74,1));one('pluck2',I.pluck(81,1));
{const n=.9*SR|0,o=new Float32Array(n);for(let i=0;i<26;i++){const g=S.grain(i),p=(ur(0,.65)*SR)|0;for(let k=0;k<g.length&&p+k<n;k++)o[p+k]+=g[k]*ur(.4,.8)}one('crumble',o)}
/* D phrygian, 138 bpm, seamless: tails wrap round to the start */
const OST=[0,0,12,0,7,0,12,3,0,0,12,0,8,7,3,1],LO=[1,0,0,.6,0,0,.85,0,.4,0,.7,0,0,.75,0,.3],HI=[0,0,.4,0,.8,0,0,.35,0,.4,0,0,.85,0,.45,.6];
function loop(name,sec,fn,peak=.8){const n=Math.round(sec*SR),l=new Float32Array(n),r=new Float32Array(n);
 const M=(a,t,g=1,pan=0)=>{const o=Math.round(t*SR),x=(Math.max(-1,Math.min(1,pan))+1)*Math.PI/4,gl=Math.cos(x)*g*1.2,gr=Math.sin(x)*g*1.2;for(let i=0;i<a.length;i++){const k=(o+i)%n;l[k]+=a[i]*gl;r[k]+=a[i]*gr}};
 fn(M);let e=0;for(let i=0;i<n;i++)e+=l[i]*l[i]+r[i]*r[i];const g=.17/Math.sqrt(e/(2*n)+1e-9);for(let i=0;i<n;i++){l[i]=Math.tanh(l[i]*g*1.1)*peak;r[i]=Math.tanh(r[i]*g*1.1)*peak}post(name,l,r)}
const bt=60/138,q=bt/4;
const battle=(hot)=>M=>{const roots=[38,38,39,36,38,41,39,36];for(let i=0;i<256;i++){const t=i*q,s=i%16,r=roots[(i>>5)%8],bar=i>>4,ac=s%4===0?1:s%2?.62:.78,full=hot||bar>=4;
  M(I.spic(r+OST[s],i%4===0?1:.6),t,.4*ac,-.28);if(full&&(hot||bar%4>1))M(I.spic(r+12+OST[(s+4)%16],.8),t,.22*ac,.34);if(LO[s])M(I.taiko(i%3),t,.68*LO[s],-.05);if(HI[s]&&full)M(I.tom(i%3),t,.42*HI[s],s%8<4?-.45:.45);if(s%2)M(I.shake(i%4),t,.3*(s%4===3?1:.7),.5);if(hot)M(I.stick(i%4),t,.16*(s%3?.5:1),-.55);
  if(s===0&&(hot||bar%2===0))for(const c of[0,7,12])M(I.brass(r+c,.6),t,.2,c?(c-9)*.06:0);if(hot&&s===8&&bar%2)for(const c of[12,15])M(I.brass(r+c,.4),t,.18,.2);if(bar%8===7&&s>9)M(I.tom(i%3),t,.35+.04*s,-.5+s*.06)}
 if(hot)[[69,0],[74,2],[72,5],[69,6],[70,8],[69,10],[65,12],[64,14]].forEach(([n,x])=>{for(const o of[0,32])M(I.brass(n,.8),(x+o)*bt,.17,.25)})};
loop('battle',256*q,battle(false));loop('rage',256*q,battle(true));
loop('menu',19.2,M=>{[[50,57,62,66],[47,54,59,62],[43,50,58,62],[45,52,57,61]].forEach((c,b)=>c.forEach((n,i)=>{M(I.pad(n,4.2,.6,0),b*4.8,.3,-.5+.25*i);M(I.pad(n,4.2,.6,1),b*4.8,.3,.5-.25*i)}));for(const o of[0,9.6])[[69,0],[74,1],[72,2.5],[69,3],[70,4],[69,5],[65,6],[64,7],[62,8]].forEach(([n,x])=>M(I.pluck(n,.6),o+x*.8,.34,-.2));for(let i=0;i<8;i++)M(I.taiko(i),i*2.4,.2)},.6);
postMessage({done:1});
