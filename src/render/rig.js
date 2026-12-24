// Skeleton + pose solver, lifted from the film. A pose is a 26-float vector, a root is {x,y,z,yaw,pitch,roll}.
import * as THREE from 'three';
import {PI,V,Qt,clamp,lerp,inv,E} from './math.js';
/* ───────────────────────── 2. Rig ───────────────────────── */
const BN=['hips','spine','chest','head','uaL','faL','haL','uaR','faR','haR','thL','shL','ftL','thR','shR','ftR'];
const B=Object.fromEntries(BN.map((n,i)=>[n,i]));
const DIM={
 kite:{leg:.44,shin:.44,ank:.08,hw:.085,sp:.12,ch:.18,shY:.215,sw:.165,ua:.27,fa:.25,nk:.30,nz:.012},
 anvil:{leg:.56,shin:.54,ank:.13,hw:.19,sp:.2,ch:.30,shY:.34,sw:.50,ua:.52,fa:.50,nk:.50,nz:.13},
 spindle:{leg:.56,shin:.56,ank:.08,hw:.09,sp:.14,ch:.2,shY:.23,sw:.175,ua:.34,fa:.33,nk:.31,nz:.02},
 gong:{leg:.47,shin:.47,ank:.08,hw:.09,sp:.125,ch:.185,shY:.215,sw:.17,ua:.28,fa:.265,nk:.3,nz:.015},
 top:{leg:.43,shin:.42,ank:.08,hw:.088,sp:.12,ch:.18,shY:.21,sw:.165,ua:.265,fa:.25,nk:.3,nz:.012},
 coil:{leg:.47,shin:.47,ank:.08,hw:.088,sp:.125,ch:.185,shY:.215,sw:.172,ua:.28,fa:.265,nk:.3,nz:.014},
 chair:{leg:.44,shin:.43,ank:.08,hw:.084,sp:.12,ch:.18,shY:.205,sw:.15,ua:.255,fa:.24,nk:.262,nz:.013},
 guitar:{leg:.47,shin:.47,ank:.08,hw:.088,sp:.125,ch:.185,shY:.215,sw:.17,ua:.28,fa:.265,nk:.3,nz:.014},
 tree:{leg:.46,shin:.46,ank:.08,hw:.09,sp:.125,ch:.185,shY:.215,sw:.17,ua:.28,fa:.265,nk:.3,nz:.014},
 bulb:{leg:.46,shin:.46,ank:.08,hw:.09,sp:.125,ch:.185,shY:.215,sw:.17,ua:.28,fa:.265,nk:.3,nz:.014}};
/* pose vector layout */
const IX={hx:0,hy:1,hz:2,hp:3,hw:4,hr:5,cp:6,cy:7,cr:8,np:9,ny:10,nr:11,aL:12,aR:15,fL:18,fR:21,lp:24,rp:25};
const BASE={hx:0,hy:.97,hz:0,hp:0,hw:0,hr:0,cp:0,cy:0,cr:0,np:0,ny:0,nr:0,aL:[.12,-.9,.1],aR:[.12,-.9,.1],fL:[.13,0,.04],fR:[.13,0,-.04],lp:0,rp:0};
const P=(o,b=BASE)=>{const m={...b,...o},a=new Float32Array(26);for(const k in IX){const v=m[k];if(Array.isArray(v))v.forEach((q,i)=>a[IX[k]+i]=q);else a[IX[k]]=v}a.src=m;return a};
const X=(p,o)=>P(o,p.src);
const _a=V(),_b=V(),_c=V(),_d=V(),_e=new THREE.Euler(),_q=Qt(),_q2=Qt(),_m=new THREE.Matrix4(),ID=Qt();
const eul=(x,y,z,q)=>q.setFromEuler(_e.set(x,y,z,'YXZ'));
function limb(o,iU,iL,S,Tg,l1,l2,pole){
 _a.copy(Tg).sub(S);let d=_a.length()||1e-4;_a.divideScalar(d);const D=clamp(d,Math.abs(l1-l2)+.02,(l1+l2)*.998);
 _b.copy(pole).addScaledVector(_a,-pole.dot(_a)).normalize();
 const c=(l1*l1+D*D-l2*l2)/(2*l1*D),s=Math.sqrt(Math.max(0,1-c*c));
 const El=V().copy(S).addScaledVector(_a,l1*c).addScaledVector(_b,l1*s),En=V().copy(S).addScaledVector(_a,D);
 return{El,En,ax:_a.clone(),pl:_b.clone()}}
function basis(xa,from,to,q){const y=_c.copy(from).sub(to).normalize(),x=_d.copy(xa).addScaledVector(y,-xa.dot(y)).normalize();const z=V().crossVectors(x,y);return q.setFromRotationMatrix(_m.makeBasis(x,y,z))}
const newOut=()=>({p:BN.map(()=>V()),q:BN.map(()=>Qt()),c:V()});
function solveRig(d,root,ps,reach,o=newOut()){
 const L=d.leg+d.shin,H=L+d.ank,A=d.ua+d.fa,rq=root.q||eul(root.pitch||0,root.yaw||0,root.roll||0,Qt());
 const g=(i)=>ps[i],w=v=>{v.y-=H;v.applyQuaternion(rq);v.x+=root.x;v.y+=root.y+H;v.z+=root.z;return v};
 o.c.set(root.x,root.y+H,root.z);
 const hp=o.p[0].set(g(0)*L,g(1)*L+d.ank,g(2)*L),hq=eul(g(3),g(4),g(5),o.q[0]);
 const full=eul(g(6),g(7),g(8),_q).clone();
 o.q[1].copy(ID).slerp(full,.5).premultiply(hq);o.q[2].copy(full).premultiply(hq);
 o.p[1].set(0,d.sp,0).applyQuaternion(hq).add(hp);o.p[2].set(0,d.ch,0).applyQuaternion(o.q[1]).add(o.p[1]);
 const cq=o.q[2],cp=o.p[2];o.p[3].set(0,d.nk,d.nz).applyQuaternion(cq).add(cp);
 o.q[3].copy(cq).slerp(eul(0,g(4)+g(7),0,_q2),.65).multiply(eul(g(9),g(10),g(11),_q));
 for(let i=0;i<3;i++){}
 // spine and head to world
 for(let i=0;i<4;i++){w(o.p[i]);o.q[i].premultiply(rq)}
 for(let s=0;s<2;s++){const sg=s?-1:1,u=4+s*3,k=12+s*3;
  const S=V(sg*d.sw,d.shY,0).applyQuaternion(cq).add(cp);
  const Tg=V(sg*g(k),g(k+1),g(k+2)).multiplyScalar(A).applyQuaternion(cq).add(S);
  if(reach)for(const r of reach)if(r.s===s&&r.w>0)Tg.lerp(r.p,r.w);
  const pole=V(sg*.55,-.6,-.6).applyQuaternion(cq),R=limb(o,0,0,S,Tg,d.ua,d.fa,pole),xa=V().crossVectors(R.ax,R.pl);
  o.p[u].copy(S);o.p[u+1].copy(R.El);o.p[u+2].copy(R.En);basis(xa,S,R.El,o.q[u]);basis(xa,R.El,R.En,o.q[u+1]);o.q[u+2].copy(o.q[u+1]);
  const f=10+s*3,j=18+s*3;
  const Sh=V(sg*d.hw,-.02,0).applyQuaternion(hq.clone()).add(hp);
  const F=w(V(sg*g(j)*L,d.ank+g(j+1)*L,g(j+2)*L)),pk=V(sg*.22,.45,1).applyQuaternion(hq),Rk=limb(o,0,0,Sh,F,d.leg,d.shin,pk),xk=V().crossVectors(Rk.pl,Rk.ax);
  o.p[f].copy(Sh);o.p[f+1].copy(Rk.El);o.p[f+2].copy(Rk.En);basis(xk,Sh,Rk.El,o.q[f]);basis(xk,Rk.El,Rk.En,o.q[f+1]);
  o.q[f+2].copy(rq).multiply(eul(g(24+s),sg*.18+g(4)*.4,0,_q));
 }
 return o}
const track=(keys)=>{keys.sort((a,b)=>a[0]-b[0]);const val=(k,t)=>typeof k[1]==='function'?k[1](t):k[1],out=new Float32Array(26);
 return t=>{let i=0;while(i<keys.length-1&&keys[i+1][0]<=t)i++;const a=keys[i],b=keys[i+1];if(!b)return val(a,t);const u=E[b[2]||'s'](inv(a[0],b[0],t)),x=val(a,t),y=val(b,t);
  const r=new Float32Array(26);for(let j=0;j<26;j++)r[j]=x[j]+(y[j]-x[j])*u;return r}};
export {BN,B,DIM,IX,BASE,P,X,_a,_b,_c,_d,_e,_q,_q2,_m,ID,eul,newOut,solveRig,track};
