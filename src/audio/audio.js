// Playback only: buffers come from worker.js. Everything is safe to call before audio is unlocked or ready.
import {camera} from '../render/gfx.js';
import {V,clamp} from '../render/math.js';
const buf={};let ac=null,out,mus,sfx,wet,layers=null,want='menu',raw=[],vol={music:.7,sfx:.85},hot=0;const v=V();
export function preload(){try{const w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});w.onmessage=e=>{if(e.data.done){w.terminate();return}ac?store(e.data):raw.push(e.data)};w.onerror=e=>console.warn('Sound worker failed, playing silent:',e.message)}catch(e){console.warn('No sound:',e.message)}}
function store({name,l,r}){const b=ac.createBuffer(r?2:1,l.length,44100);b.copyToChannel(l,0);if(r)b.copyToChannel(r,1);buf[name]=b;if(name==='rage'||name==='menu')music(want)}
export function unlock(){if(ac){ac.resume();return}try{ac=new AudioContext()}catch{return}out=ac.createDynamicsCompressor();out.threshold.value=-12;out.ratio.value=3;out.attack.value=.004;out.connect(ac.destination);mus=ac.createGain();sfx=ac.createGain();mus.connect(out);sfx.connect(out);
 wet=ac.createGain();wet.gain.value=.22;const c=ac.createConvolver(),n=1.4*ac.sampleRate|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*6)*.5}c.buffer=b;wet.connect(c).connect(out);setVol(vol);for(const m of raw.splice(0))store(m)}
export function setVol(o){vol={...vol,...o};if(!ac)return;mus.gain.setTargetAtTime(vol.music*.55,ac.currentTime,.05);sfx.gain.setTargetAtTime(vol.sfx,ac.currentTime,.05)}
export function play(name,g=1,pos=null,rate=1){const b=buf[name];if(!b||!ac||ac.state!=='running')return;const s=ac.createBufferSource(),a=ac.createGain(),p=ac.createStereoPanner();s.buffer=b;s.playbackRate.value=rate*(.96+Math.random()*.08);if(pos){v.copy(pos).project(camera);p.pan.value=v.z>1?0:clamp(v.x,-1,1)*.6}a.gain.value=g;s.connect(a).connect(p);p.connect(sfx);p.connect(wet);s.start()}
export function music(k){want=k;if(!ac)return;const t=ac.currentTime,names=k==='menu'?['menu']:['battle','rage'];if(names.some(n=>!buf[n])||layers&&layers.k===k)return;
 if(layers)for(const{s,g}of layers.l){g.gain.setTargetAtTime(0,t,.25);s.stop(t+1.5)}
 layers={k,l:names.map((n,i)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;g.gain.value=0;g.gain.setTargetAtTime(i===0||hot&&i?1:0,t,.4);s.connect(g).connect(mus);s.start(t+.05);return{s,g}})};if(k!=='menu')setHot(hot,true)}
export function setHot(h,force){if(h===hot&&!force)return;hot=h;if(!layers||layers.k==='menu')return;layers.l[0].g.gain.setTargetAtTime(h?0:1,ac.currentTime,.3);layers.l[1].g.gain.setTargetAtTime(h?1:0,ac.currentTime,.3)}
export const locked=()=>!ac||ac.state!=='running';
export const suspend=p=>{if(ac)p?ac.suspend():ac.resume()};
