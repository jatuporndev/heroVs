// Camera director. Far apart: behind the player's shoulder, arena style. Close: swings to the side, versus style.
// Movement keys are read relative to this camera, so both views control the same way.
import {PI,V,clamp,lerp,inv,sm,wrap,REDUCED} from './math.js';
import {camera} from './gfx.js';
import {fx} from './fx.js';
import {cinePlay,WALK,POSE} from './anim.js';
import {SEG} from '../sim/game.js';
const p=V(),l=V(),tp=V(),tl=V();let th=PI/2,sgn=1,fov=42,cut=true,mode='';
export const camYaw=()=>th;
/* on a touch screen the right thumb covers part of the picture, so the fight is framed a little to the left */
export const thumb={on:false};let off=0;
export const cutCam=()=>{cut=true;sgn=1};
function fight(a,b,dt){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),phi=Math.atan2(dz,dx),k=lerp(.16,1.16,sm(inv(3,7.5,d))),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,R=3.8+d*.55+Math.max(a.y,b.y)*.45;
 const cost=s=>{const t=phi+s*(PI/2+k),r=Math.hypot(mx+Math.cos(t)*R,mz+Math.sin(t)*R);return Math.abs(wrap(t-th))*.5+Math.max(0,r-13.4)*.8};if(!cut&&cost(-sgn)+.7<cost(sgn))sgn=-sgn;
 const t=phi+sgn*(PI/2+k);th=cut?t:th+wrap(t-th)*(1-Math.exp(-dt*(d<1?1.5:4.2)));th=wrap(th);
 let x=mx+Math.cos(th)*R,z=mz+Math.sin(th)*R,r=Math.hypot(x,z),up=0;if(r>13.7){up=(r-13.7)*.35;x*=13.7/r;z*=13.7/r}
 const hy=Math.max(a.y,b.y);tp.set(x,1.55+d*.11+hy*.35+up,z);tl.set(mx,1.12+hy*.55-d*.012,mz);return 42+up*2.5}
const S=(p,l,f=44)=>({p,l,f});
const CINE={kite:(f,q)=>{const v=q.v,a=q.a;return f<22?S([a.l-1.2,1.3,2.6],[v.l,1.5,0],40):f<62?(u=>S([v.l+Math.cos(1.1+u*1.2)*7.2,lerp(4.6,1.5,u),Math.sin(1.1+u*1.2)*7.2],[v.l,1.4,0],46))(inv(22,62,f)):f<170?(u=>S([v.l+Math.cos(1.9-u*.9)*8,1.4+u*1.6,Math.sin(1.9-u*.9)*8],[v.l,v.y+.7,0],50))(inv(62,170,f)):f<188?S([v.l-3.2,3.4,3],[v.l,6.4,0],56):f<208?S([v.l+1.2,1.1,6.6],[v.l,Math.max(1.3,v.y*.75+.3),0],50):S([-4.6,1.9,3.4],[1.2,.9,0],44)},
 anvil:(f,q)=>{const v=q.v,a=q.a;return f<20?S([.2,1.5,3.9],[.6,1.35,0],42):f<72?S([2.2,.8,6.2],[.7,1.9,0],46):f<108?S([4.4,1.5,-4.8],[.6,1.7,0],48):f<136?S([-2.4,.45,3.2],[.8,3.4,0],58):f<171?S([2.4,Math.max(1,v.y-1.6),6.4],[1.4,(v.y+a.y)/2+.8,0],52):f<210?S([5.2,1.2,5.6],[1.2,Math.max(1.5,v.y*.8+.5),0],50):S([-3.6,2.3,4.4],[1.3,1,0],44)},
 spindle:(f,q)=>{const v=q.v,a=q.a;return f<18?S([.1,1.45,3.6],[.3,1.3,0],42):f<50?S([-1.2,1.0,6.4],[.2,1.9,0],50):f<138?(u=>S([v.l+Math.cos(1.95-u*1.1)*7.6,1.5+u*1.3,Math.sin(1.95-u*1.1)*7.6],[v.l-.5,2.2,0],50))(inv(50,138,f)):f<172?S([a.l+2.1,1.75,1.15],[a.l+.1,1.55,0],38):f<208?S([-5.2,1.5,5.2],[.3,2,0],50):S([-4.9,1.25,1.9],[-.6,1.15,0],42)},
 gong:(f,q)=>{const a=q.a;return f<20?S([.1,1.25,3.7],[.4,1.15,0],42):f<50?S([-4.3,1.0,2.6],[1.3,1.75,0],50):f<120?(u=>S([lerp(-1.6,.2,u),1.35+u*.35,lerp(4.4,5.0,u)],[1.45,1.45,0],46))(inv(50,120,f)):f<166?S([a.l-2.3,.75,1.5],[1.6,1.65,0],48):f<208?S([-.9,1.0,6.6],[1.0,1.75,0],50):S([-4.9,1.5,2.7],[-.7,1.05,0],42)},
 top:(f,q)=>{const v=q.v,a=q.a;return f<18?S([.1,1.2,3.6],[.35,1.1,0],42):f<60?S([-2.6,.55,3.9],[.5,1.35,0],50):f<150?(u=>S([Math.cos(2.0-u*1.3)*8.2+.4,1.2+u*2.6,Math.sin(2.0-u*1.3)*8.2],[.4,1.6+a.y*.62,0],52))(inv(60,150,f)):f<176?S([a.l+2.1,a.y+2.3,2.9],[.4,a.y-.1,0],54):f<212?S([-3.4,1.0,6.0],[.5,Math.max(1.4,a.y*.7+.6),0],52):S([-4.7,1.35,2.6],[-.6,1.0,0],42)},
 coil:(f,q)=>{const v=q.v,a=q.a;return f<20?S([.1,1.4,3.7],[.35,1.25,0],42):f<42?S([-4.6,1.0,2.9],[-.2,1.25,0],48):f<70?(u=>S([a.l+lerp(1.75,1.35,u),1.72,lerp(.75,.5,u)],[a.l,1.68,-.02],34))(inv(42,70,f)):f<142?(u=>S([Math.cos(2.0-u*1.0)*7.4-.3,1.1+u*1.2,Math.sin(2.0-u*1.0)*7.4],[-.2,1.7+u*.5,0],50))(inv(70,142,f)):f<174?S([a.l-1.7,.6,1.5],[.4,2.3,0],54):f<214?S([-1.4,1.0,7.0],[.1,2.0,0],52):S([-5.0,1.35,2.2],[-1.6,1.25,0],40)},
 chair:(f,q)=>{const a=q.a;return f<18?S([.1,1.3,3.6],[.3,1.1,0],42):f<46?S([-4.6,.9,2.6],[-.2,1.1,0],48):f<62?S([a.l+1.7,1.55,.8],[a.l,1.42,-.02],36):f<146?(u=>S([Math.cos(2.0-u*1.1)*6.4+.4,1.0+u*1.3,Math.sin(2.0-u*1.1)*6.4],[.3,1.35,0],48))(inv(62,146,f)):f<168?S([a.l-1.7,.5,1.7],[.6,2.4+a.y*.4,0],56):f<212?S([-1.0,1.0,6.6],[.6,Math.max(1.3,a.y*.55+.5),0],52):S([-4.3,1.15,2.3],[-2.0,.92,0],38)},
 guitar:(f,q)=>{const v=q.v,a=q.a;return f<18?S([.1,1.4,3.7],[.35,1.2,0],42):f<46?S([-4.8,1.0,2.8],[-.2,1.25,0],48):f<62?S([a.l+1.75,1.5,.95],[a.l,1.38,-.02],38):f<148?(u=>S([Math.cos(2.05-u*1.2)*7-.2,1.0+u*1.1,Math.sin(2.05-u*1.2)*7],[-.35,1.55,0],48))(inv(62,148,f)):f<172?S([a.l-1.8,.5,1.8],[.5,1.9+a.y*.4,0],56):f<212?S([-.8,1.0,6.4],[.6,Math.max(1.2,a.y*.5+.6),0],50):S([-2.7,1.05,3.5],[-1.75,.98,0],38)},
 tree:(f,q)=>{const a=q.a;return f<18?S([.1,1.4,3.9],[.2,1.25,0],44):f<48?S([-4.6,1.0,3.0],[-.1,1.25,0],48):f<62?S([a.l+1.8,1.65,1.0],[a.l,1.72,-.02],42):f<148?(u=>S([Math.cos(2.0-u*1.1)*7+.3,.8+u*1.0,Math.sin(2.0-u*1.1)*7],[.35,2.0,0],50))(inv(62,148,f)):f<174?S([a.l-2.0,.5,2.4],[.5,1.9+a.y*.5,0],58):f<214?S([-.6,.9,6.6],[.8,Math.max(1.35,a.y*.6+1.0),0],50):S([-4.3,1.2,3.1],[-2.15,1.22,0],42)},
 bulb:(f,q)=>{const a=q.a;return f<18?S([.1,1.4,3.8],[.3,1.25,0],43):f<42?S([-4.7,1.0,2.9],[-.2,1.25,0],48):f<76?(u=>S([a.l+lerp(2.0,1.55,u),1.74,lerp(1.0,.7,u)],[a.l,1.74,-.02],38))(inv(42,76,f)):f<146?(u=>S([Math.cos(1.85-u*.6)*5.6+.9,1.35+u*.4,Math.sin(1.85-u*.6)*5.6],[1.05,1.25,0],46))(inv(76,146,f)):f<186?(u=>S([a.l+lerp(3.4,2.5,u),lerp(.7,1.0,u),lerp(1.9,1.4,u)],[a.l,1.45,0],46))(inv(146,186,f)):f<210?S([-.6,1.1,7.0],[.4,1.45,0],50):S([-4.5,1.25,2.9],[-2.35,1.25,0],41)}};
const cuts={kite:[0,22,62,170,188,208],anvil:[0,20,72,108,136,171,210],spindle:[0,18,50,138,172,208],gong:[0,20,50,120,166,208],top:[0,18,60,150,176,212],coil:[0,20,42,70,142,174,214],chair:[0,18,46,62,146,168,212],guitar:[0,18,46,62,148,172,212],tree:[0,18,48,62,148,174,214],bulb:[0,18,42,76,146,186,210]};
/* v: {a,b (interpolated sim fighters, a = player), first,second (actors in the order the intro shows them), cine, intro, ko, title} */
export function updCam(v,w,dt){let f=42,k=9,m='fight';
 if(v.title){m='t'+v.title.view;k=2.6;const q=v.title.view,s=Math.sin(w*.22);if(q==='splash'){tp.set(-1.75+s*.3,1.15,6.3);tl.set(-1.55,1.75,0);f=40}else if(q==='home'){tp.set(-1.5+s*.3,1.05,4.9);tl.set(-1.15,1.3,0);f=44}else{tp.set(s*.25,1.15,5.7);tl.set(0,.72,0);f=42}k=3}
 else if(v.cine){const c=v.cine,q=cinePlay(c),s=CINE[c.k](c.F,q),W=(o,q)=>o.set(c.x+c.ax*q[0]+c.az*q[2],q[1],c.z+c.az*q[0]-c.ax*q[2]);W(tp,s.p);W(tl,s.l);f=s.f;m='c'+cuts[c.k].filter(x=>c.F>=x).length;k=60;th=Math.atan2(tp.z-tl.z,tp.x-tl.x)}
 else if(v.intro!=null&&v.intro<2*SEG){// one hero at a time: walk in, the ring, the change, the pose
  const b=v.intro>=SEG?1:0,o=b?v.second:v.first,s=(v.intro-b*SEG)/60,big=o.id==='anvil'?1.32:o.id==='spindle'?1.12:o.id==='tree'?1.16:o.id==='bulb'?1.12:o.id==='coil'||o.id==='guitar'?1.07:1,dx=-(Math.sign(o.root.x)||1),x=o.root.x,h=o.out.p[3];k=20;
  if(s<WALK){m='i0';const u=s/WALK;tp.set(x+dx*lerp(2.9,2.3,u)*big,lerp(.34,.8,u),1.55*big);tl.set(x+dx*.15,lerp(.86,1.05,u)*big,0);f=42}
  else if(s<2.05){m='i1';const u=inv(WALK,2.05,s),q=o.out.p[o.id==='anvil'?6:9];tp.set(x+dx*lerp(1.5,1.25,u)*big,q.y+.12,.62*big);tl.copy(q).lerp(h,.35);f=36;if(o.id==='chair'){tp.y=h.y-.1;tl.copy(h).lerp(q,.3);tl.y=h.y-.16}}
  else if(s<POSE-.1){m='i2';const u=inv(2.05,POSE-.1,s),a=lerp(1.05,-.1,sm(u)),r=lerp(3.1,3.7,u)*big;tp.set(x+dx*Math.cos(a)*r,.5+u*.9,.2+Math.sin(a)*r);tl.set(x,1.05*big+o.root.y*.6,0);f=44}
  else{m='i3';const u=inv(POSE-.1,SEG/60,s);tp.set(x+dx*lerp(2.5,2.1,u)*big,.8,1.35*big);tl.set(x-dx*.05,h.y-.3*big,0);f=40}m+=b}
 else if(v.ko!=null&&v.win){m='win';const o=v.win,H={kite:1.1,anvil:1.55,spindle:1.3,gong:1.15,top:1.05,coil:1.2,chair:.9,guitar:1.15,tree:1.25,bulb:1.3}[o.id],u=Math.min(1,(v.ko-100)/120),b=Math.atan2(o.fz,o.fx)+.55-u*.35,R={kite:3.1,anvil:4.4,spindle:3.7,gong:3.3,top:3.2,coil:3.5,chair:3.1,guitar:3.4,tree:3.9,bulb:3.7}[o.id];tp.set(o.x+Math.cos(b)*R,H*.75,o.z+Math.sin(b)*R);tl.set(o.x,H,o.z);f=42;th=b;k=20}
 else{f=fight(v.a,v.b,dt);if(v.ko!=null){k=4;f-=6}}
 const hard=m!==mode&&!(m[0]==='t'&&mode[0]==='t');mode=m;
 if(cut||hard){p.copy(tp);l.copy(tl);fov=f;cut=false}else{const e=1-Math.exp(-dt*k);p.lerp(tp,e);l.lerp(tl,e);fov=lerp(fov,f,1-Math.exp(-dt*7))}
 const a=fx.shake*(REDUCED?.2:1),n=(q,o)=>Math.sin(w*q+o)+.6*Math.sin(w*q*1.7+o*2);fx.kick*=Math.exp(-dt*9);
 camera.position.set(p.x+n(61,0)*a*.5,Math.max(.22,p.y+n(73,2)*a*.5),p.z+n(57,4)*a*.5);camera.lookAt(l.x+n(67,1)*a*.4,l.y+n(71,3)*a*.4,l.z);camera.rotateZ(n(49,5)*a*.05);
 const asp=camera.aspect,ff=fov-fx.kick*5;camera.fov=clamp(asp<1.6?2*Math.atan(Math.tan(ff*PI/360)*1.6/asp)*180/PI:ff,20,85);const to=thumb.on&&m==='fight'?.06:0;off=hard?to:lerp(off,to,1-Math.exp(-dt*6));if(off>.001)camera.setViewOffset(1000*asp,1000,1000*asp*off,0,1000*asp,1000);else if(camera.view?.enabled)camera.clearViewOffset();camera.updateProjectionMatrix();camera.updateMatrixWorld()}
