// Camera director. Far apart: behind the player's shoulder, arena style. Close: swings to the side, versus style.
// Movement keys are read relative to this camera, so both views control the same way.
import {PI,V,clamp,lerp,inv,sm,wrap,REDUCED} from './math.js';
import {camera} from './gfx.js';
import {fx} from './fx.js';
import {cinePlay} from './anim.js';
const p=V(),l=V(),tp=V(),tl=V();let th=PI/2,sgn=1,fov=42,cut=true,mode='';
export const camYaw=()=>th;
export const cutCam=()=>{cut=true;sgn=1};
function fight(a,b,dt){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),phi=Math.atan2(dz,dx),k=lerp(.16,1.16,sm(inv(3,7.5,d))),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,R=3.8+d*.55+Math.max(a.y,b.y)*.45;
 const cost=s=>{const t=phi+s*(PI/2+k),r=Math.hypot(mx+Math.cos(t)*R,mz+Math.sin(t)*R);return Math.abs(wrap(t-th))*.5+Math.max(0,r-13.4)*.8};if(!cut&&cost(-sgn)+.7<cost(sgn))sgn=-sgn;
 const t=phi+sgn*(PI/2+k);th=cut?t:th+wrap(t-th)*(1-Math.exp(-dt*(d<1?1.5:4.2)));th=wrap(th);
 let x=mx+Math.cos(th)*R,z=mz+Math.sin(th)*R,r=Math.hypot(x,z),up=0;if(r>13.7){up=(r-13.7)*.35;x*=13.7/r;z*=13.7/r}
 const hy=Math.max(a.y,b.y);tp.set(x,1.55+d*.11+hy*.35+up,z);tl.set(mx,1.12+hy*.55-d*.012,mz);return 42+up*2.5}
const S=(p,l,f=44)=>({p,l,f});
const CINE={kite:(f,q)=>{const v=q.v,a=q.a;return f<22?S([a.l-1.2,1.3,2.6],[v.l,1.5,0],40):f<62?(u=>S([v.l+Math.cos(1.1+u*1.2)*7.2,lerp(4.6,1.5,u),Math.sin(1.1+u*1.2)*7.2],[v.l,1.4,0],46))(inv(22,62,f)):f<170?(u=>S([v.l+Math.cos(1.9-u*.9)*8,1.4+u*1.6,Math.sin(1.9-u*.9)*8],[v.l,v.y+.7,0],50))(inv(62,170,f)):f<188?S([v.l-3.2,3.4,3],[v.l,6.4,0],56):f<208?S([v.l+1.2,1.1,6.6],[v.l,Math.max(1.3,v.y*.75+.3),0],50):S([-4.6,1.9,3.4],[1.2,.9,0],44)},
 anvil:(f,q)=>{const v=q.v,a=q.a;return f<20?S([.2,1.5,3.9],[.6,1.35,0],42):f<72?S([2.2,.8,6.2],[.7,1.9,0],46):f<108?S([4.4,1.5,-4.8],[.6,1.7,0],48):f<136?S([-2.4,.45,3.2],[.8,3.4,0],58):f<171?S([2.4,Math.max(1,v.y-1.6),6.4],[1.4,(v.y+a.y)/2+.8,0],52):f<210?S([5.2,1.2,5.6],[1.2,Math.max(1.5,v.y*.8+.5),0],50):S([-3.6,2.3,4.4],[1.3,1,0],44)},
 spindle:(f,q)=>{const v=q.v,a=q.a;return f<18?S([.1,1.45,3.6],[.3,1.3,0],42):f<50?S([-1.2,1.0,6.4],[.2,1.9,0],50):f<138?(u=>S([v.l+Math.cos(1.95-u*1.1)*7.6,1.5+u*1.3,Math.sin(1.95-u*1.1)*7.6],[v.l-.5,2.2,0],50))(inv(50,138,f)):f<172?S([a.l+2.1,1.75,1.15],[a.l+.1,1.55,0],38):f<208?S([-5.2,1.5,5.2],[.3,2,0],50):S([-4.9,1.25,1.9],[-.6,1.15,0],42)}};
const cuts={kite:[0,22,62,170,188,208],anvil:[0,20,72,108,136,171,210],spindle:[0,18,50,138,172,208]};
/* v: {a,b (interpolated sim fighters, a = player), A:{kite,anvil} actors, cine, intro, ko, title} */
export function updCam(v,w,dt){let f=42,k=9,m='fight';
 if(v.title){m='t'+v.title.view;k=2.6;const q=v.title.view,s=Math.sin(w*.22);if(q==='splash'){tp.set(-1.75+s*.3,1.15,6.3);tl.set(-1.55,1.75,0);f=40}else if(q==='home'){tp.set(-1.5+s*.3,1.05,4.9);tl.set(-1.15,1.3,0);f=44}else{tp.set(s*.25,1.15,5.7);tl.set(0,.72,0);f=42}k=3}
 else if(v.cine){const c=v.cine,q=cinePlay(c),s=CINE[c.k](c.F,q),W=(o,q)=>o.set(c.x+c.ax*q[0]+c.az*q[2],q[1],c.z+c.az*q[0]-c.ax*q[2]);W(tp,s.p);W(tl,s.l);f=s.f;m='c'+cuts[c.k].filter(x=>c.F>=x).length;k=60;th=Math.atan2(tp.z-tl.z,tp.x-tl.x)}
 else if(v.intro!=null&&v.intro<322){const i=v.intro,on=v.on,A=on.includes('anvil')?v.A.anvil:v.A.spindle,K=on.includes('kite')?v.A.kite:v.A.spindle,sz=A.id==='anvil'?1:.72,ah=A.out.p[3],kh=K.out.p[3],as=Math.sign(A.root.x)||1,ks=-as;
  if(i<62){m='i1';const u=sm(inv(0,62,i));tp.set(ah.x-as*lerp(2.9,2.2,u)*sz,ah.y-.3*sz,1.9*sz);tl.set(ah.x-as*.12,ah.y-.22,ah.z);f=36}
  else if(i<148){m='i2';const u=inv(62,148,i);tp.set(ah.x-as*lerp(3.4,4.1,u),.5+u*.4,2.7);tl.set(ah.x,1.65,0);f=46}
  else if(i<196){m='i3';const u=sm(inv(148,196,i));tp.set(kh.x-ks*lerp(1.7,1.2,u),kh.y-.02,.95);tl.set(kh.x,kh.y-.1,kh.z);f=36}
  else if(i<276){m='i4';const u=inv(196,276,i),a=lerp(.9,-.1,u);tp.set(kh.x-ks*Math.cos(a)*3.5,1.0+u*.5,.6+Math.sin(a)*3.2);tl.set(kh.x,1.35,0);f=44}
  else{m='fight0';f=fight(v.a,v.b,dt)}k=20}
 else if(v.ko!=null&&v.win){m='win';const o=v.win,H={kite:1.1,anvil:1.55,spindle:1.3}[o.id],u=Math.min(1,(v.ko-100)/120),b=Math.atan2(o.fz,o.fx)+.55-u*.35,R={kite:3.1,anvil:4.4,spindle:3.7}[o.id];tp.set(o.x+Math.cos(b)*R,H*.75,o.z+Math.sin(b)*R);tl.set(o.x,H,o.z);f=42;th=b;k=20}
 else{f=fight(v.a,v.b,dt);if(v.ko!=null){k=4;f-=6}}
 const hard=m!==mode&&!(m==='fight'&&mode==='fight0')&&!(m[0]==='t'&&mode[0]==='t');mode=m;
 if(cut||hard){p.copy(tp);l.copy(tl);fov=f;cut=false}else{const e=1-Math.exp(-dt*k);p.lerp(tp,e);l.lerp(tl,e);fov=lerp(fov,f,1-Math.exp(-dt*7))}
 const a=fx.shake*(REDUCED?.2:1),n=(q,o)=>Math.sin(w*q+o)+.6*Math.sin(w*q*1.7+o*2);fx.kick*=Math.exp(-dt*9);
 camera.position.set(p.x+n(61,0)*a*.5,Math.max(.22,p.y+n(73,2)*a*.5),p.z+n(57,4)*a*.5);camera.lookAt(l.x+n(67,1)*a*.4,l.y+n(71,3)*a*.4,l.z);camera.rotateZ(n(49,5)*a*.05);
 const asp=camera.aspect,ff=fov-fx.kick*5;camera.fov=clamp(asp<1.6?2*Math.atan(Math.tan(ff*PI/360)*1.6/asp)*180/PI:ff,20,85);camera.updateProjectionMatrix();camera.updateMatrixWorld()}
