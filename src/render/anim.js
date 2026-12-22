// Turns simulation state into poses: state/move -> 26-float pose + root transform, cross-faded, then solved onto the skeleton.
import {PI,R,V,clamp,lerp,inv,sm,step,hash,wrap,E} from './math.js';
import {B,DIM,P,X,newOut,solveRig,track} from './rig.js';
import {gaitFoot,AS,AG,aWalk,float,KS,KG,kBounce,KC,kRun,DASH,ST,TUCK,flail,LAND,PRONE,KNEE,CS,RISE} from './filmposes.js';
import {CHARS} from '../sim/moves.js';
import {INTRO1} from '../sim/game.js';
import {kite,anvil,_one} from './bodies.js';
const TAU=2*PI;
export const H={kite:.96,anvil:1.23},THICK={kite:.15,anvil:.42};

/* ── strike poses: [wind-up, contact, recovery?, options] ── options.rot(f,move) adds to the root, options.hand/foot marks the limb */
const KA=X(KG,{hy:.9,fL:[.1,.32,.2],fR:[.12,.25,-.3],lp:.6,rp:1}); // KITE airborne base
const spin=(a,b,turns=1,k='yaw',e='s')=>f=>({[k]:TAU*turns*E[e](inv(a,b,f))-(f>=b?TAU*turns:0)});
const K={
 L1:[X(KG,{cy:-.75,aR:[.2,-.3,-.15]}),X(ST.pR,{hy:.84,fL:[.14,0,.45],fR:[.16,0,-.5]}),0,{hand:1}],
 L2:[X(KG,{cy:.5,aL:[.2,-.3,-.1]}),X(ST.pL,{hy:.84,fR:[.14,0,.45],fL:[.16,0,-.5]}),0,{hand:0}],
 L3:[X(KG,{hp:-.1,hw:.3,fR:[.05,.45,.25],aL:[.3,-.3,.4]}),ST.kR,0,{foot:1}],
 L4:[KG,KG,0,{fn:f=>{const s=Math.sin(f*TAU/10),a=clamp(.5+s*.95),b=1-a;return P({hy:.8,hp:.22,cp:.12,cy:.6*(a-b),np:-.25,aR:[-.1*a,lerp(-.25,.05,a),lerp(.2,1,a)],aL:[-.1*b,lerp(-.25,.05,b),lerp(.2,1,b)],fL:[.16,0,.35],fR:[.18,0,-.35],rp:.4})}}],
 X:[KC,X(ST.kR,{hw:.8,fR:[-.05,.7,1.0],aL:[.8,-.1,.2]}),0,{foot:1,late:9,rot:spin(9,14,-1,'yaw','i')}],
 A4:[X(TUCK,{hy:.95,hp:.1}),X(ST.kF,{hy:.98}),KA,{foot:1,rot:spin(0,7,-1)}],
 L5:[X(TUCK,{hy:.86,hp:.2}),ST.kF,X(LAND,{hy:.62}),{foot:1,rot:spin(1,10,-1)}],
 H1:[X(KG,{hy:.78,hp:.15,fR:[.2,.2,-.3],aL:[.6,-.3,.2],aR:[.6,-.3,-.2]}),X(ST.kR,{fR:[-.05,.98,1.02],hw:.9,aL:[.8,-.1,.2]}),0,{foot:1,rot:spin(2,14,-1,'yaw','i')}],
 LH:[X(KC,{np:-.4}),P({hy:1,hp:-.75,cp:.15,np:.2,aL:[.6,-.5,-.3],aR:[.7,-.4,-.4],fL:[.05,0,-.05],fR:[.0,1.62,.62],lp:.9,rp:-.8}),0,{foot:1}],
 A1:[X(KA,{cy:-.8,aR:[.2,-.3,-.2]}),X(ST.pR,{fL:[.1,.35,.3],fR:[.1,.2,-.5]}),KA,{hand:1}],
 A2:[X(KA,{hw:.4,fR:[.05,.5,.1]}),ST.kR,KA,{foot:1}],
 A3:[X(TUCK,{hp:-.3,fR:[.05,1.2,.5]}),P({hy:.95,hp:.35,cp:.4,np:-.2,aL:[.7,.1,-.4],aR:[.7,.1,-.4],fL:[.1,.4,.1],fR:[.02,.12,.95],rp:.5,lp:.9}),KA,{foot:1,rot:spin(0,9,1,'pitch')}],
 DA:[DASH,ST.kF,X(LAND,{hy:.65}),{foot:1}],
 T:[X(KG,{hp:.3,aL:[.2,-.1,.5],aR:[.2,-.1,.5]}),P({hy:.8,hp:.45,cp:.2,np:-.5,aL:[-.05,.1,.95],aR:[-.05,.1,.95],fL:[.14,0,.5],fR:[.16,0,-.5],rp:.6}),0,{}],
 S:[X(KG,{hy:.78,cy:-1.0,cp:.25,aR:[.5,-.1,-.6],aL:[0,-.1,.6]}),X(KG,{hy:.8,cy:.9,cp:.2,hp:.2,aR:[.35,.1,.9],aL:[.5,-.4,-.4],fL:[.16,0,.5],fR:[.2,0,-.5]}),0,{rot:spin(2,12,-1,'yaw')}],
 B:[KC,ST.kF,X(LAND,{hy:.65}),{foot:1,late:12}],
 U:[KC,DASH,KG,{}]};
const both=(a,o)=>({aL:a,aR:a,...o});
const smash=X(AG,both([-.25,-.35,.85],{hy:.6,hp:.65,cp:.6,np:-.5})),raise=X(AG,both([.0,.9,-.1],{hy:.98,cp:-.4,np:.3}));
const legsUp={fL:[.25,.35,.15],fR:[.25,.4,-.2],lp:.6,rp:.6};
const A={
 L1:[X(AG,{cy:-.8,aR:[.6,-.05,-.4]}),X(AG,{cy:.62,cp:.3,aR:[0,-.12,1],fL:[.3,0,.42],fR:[.3,0,-.4]}),0,{hand:1}],
 L2:[X(AG,{cy:.7,aL:[.6,0,-.3]}),X(AG,{cy:-.75,cp:.3,aL:[-.1,-.05,.98]}),0,{hand:0}],
 L3:[raise,smash,0,{}],
 H1:[X(AG,{hy:.74,hp:.15,cp:.05,cy:-1.05,aR:[.55,.15,-.65],aL:[0,-.05,.75],fL:[.3,0,.45],fR:[.3,0,-.5]}),X(AG,{hy:.78,hp:.3,cp:.2,cy:.8,aR:[0,-.1,1],aL:[.4,-.3,-.3],fL:[.3,0,.5],fR:[.3,0,-.6],rp:.4}),0,{hand:1}],
 GB:[X(AG,{hy:.72,hp:.2,cp:.25,cy:.95,aL:[.5,-.55,-.45],fL:[.3,0,.3],fR:[.3,0,-.4]}),X(AG,{hy:.74,hp:.3,cp:.3,cy:-.75,aL:[-.15,-.42,.92],aR:[.5,-.3,-.2],fL:[.3,0,.5],fR:[.3,0,-.5]}),0,{}],
 CS:[X(AG,both([.4,-.1,.5],{})),X(AG,both([.02,-.05,.98],{hp:.3,cp:.25,fL:[.3,0,.5]})),0,{}],
 HR:[X(AG,{hy:.74,cy:-1.15,aR:[.65,.1,-.5],aL:[-.6,.05,.25],fL:[.32,0,.4],fR:[.32,0,-.4]}),X(AG,{hy:.8,hp:.12,cy:1.0,aR:[-.15,.1,.98],aL:[.1,.12,.9],fL:[.32,0,.5],fR:[.3,.03,-.5],rp:.5}),X(AG,{cy:1.25,aR:[-.6,.3,.55],aL:[.5,.3,.2]}),{rot:spin(1,13,-1,'yaw','i')}],
 RM:[AG,AG,0,{fn:f=>mix(aWalk(()=>f*.36,{A:.8,lift:.35,lean:.5,hy:.76})(0),X(AG,{hy:.76,hp:.55,cp:.35,cy:1.0,np:-.45,aL:[-.1,-.4,.5],aR:[.35,-.7,-.4]}),.5)}],
 A1:[X(AG,{...legsUp,cy:-.9,aR:[.7,.2,-.4]}),X(AG,{...legsUp,cy:.8,cp:.35,aR:[-.1,-.1,1]}),X(AG,legsUp),{hand:1}],
 A3:[X(raise,legsUp),X(smash,{...legsUp,hy:.9}),X(AG,legsUp),{}],
 DA:[X(AG,{hy:.8,hp:.4,cy:.5}),X(AG,{hy:.78,hp:.5,cp:.3,cy:1.1,np:-.4,aL:[-.1,-.45,.5],aR:[.35,-.7,-.4],fL:[.25,0,.5],fR:[.25,.05,-.6],rp:.8}),0,{}],
 T:[X(AG,both([.4,-.1,.5],{})),X(AG,both([.02,-.1,.98],{hp:.3,cp:.25,fL:[.3,0,.5]})),0,{}],
 S:[raise,smash,smash,{}],
 B:[X(AG,both([.5,-.6,-.5],{hy:.58,hp:.5,cp:.3,np:-.6})),smash,smash,{air:X(raise,{fL:[.25,.35,.1],fR:[.25,.4,-.2],lp:.6,rp:.6}),leap:[8,40]}],
 U:[X(AG,both([.7,-.2,-.3],{hy:.75,hp:.3,np:-.5})),null,AG,{}]};
const build=(id,T,idle)=>Object.fromEntries(Object.entries(T).map(([k,[w,h,rec,o]])=>{const m=CHARS[id].moves[k],e=m.s+m.a+m.r;let keys;
 if(o.fn){const e0=m.s+m.a;return[k,{pose:f=>mix(o.fn(Math.min(f,e0)),idle,sm(inv(e0,e0+Math.min(12,m.r),f))),o}]}
 if(o.air){const[a,b]=o.leap;keys=[[0,w],[a-1,w],[a+5,o.air,'o'],[b-5,o.air],[b,h,'i'],[b+10,h],[e,idle]]}
 else if(!h)keys=[[0,w],[m.s,w],[m.s+m.a,w],[e,rec||idle]];
 else{const s0=o.late||0;keys=[[0,w],[s0+(m.s-s0)*.62,w],[m.s,h,'i'],[m.s+m.a+Math.min(3,m.r*.2),h],[m.s+m.a+m.r*.6,rec||h],[e,idle]]}
 return[k,{pose:track(keys),o}]}));
const MOVES={kite:build('kite',K,KG),anvil:build('anvil',A,AG)};

const kHit=[X(KG,{hy:.9,hp:-.15,cp:-.5,cy:.5,np:-.55,aL:[.6,-.2,.3],aR:[.65,-.4,.1]}),X(KG,{hy:.78,hz:-.15,hp:.3,cp:.65,cy:-.3,np:.35,aL:[.35,-.5,.5],aR:[.35,-.5,.5]})];
const aHit=[X(AG,{hy:.8,hp:-.25,cp:-.45,cy:.35,np:-.6,nr:.3,aL:[.8,.1,.3],aR:[.8,.1,.3]}),X(AG,{hy:.76,hp:.1,cp:.45,cy:-.35,np:.3,aL:[.5,-.4,.4],aR:[.55,-.5,.3]})];
const SET={
 kite:{hit:kHit,fold:X(KNEE,{hy:.74,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.2,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),guard:X(KG,{hy:.78,cp:.32,cy:-.1,np:.05,aL:[-.32,.06,.42],aR:[-.32,.12,.46]}),daze:X(KNEE,{hy:.66,cp:.5}),charge:X(KG,{hy:.76,hp:.05,cp:-.08,cy:0,hw:0,ny:0,np:-.2,aL:[.42,-.6,.2],aR:[.42,-.6,.2],fL:[.24,0,.1],fR:[.24,0,-.1]}),
  win:X(CS,{hy:.98,cp:-.08,np:-.12,ny:.35,aR:[-.1,.95,.05],aL:[.35,-.6,.1]}),jump:TUCK,up:X(KS,{hy:1,aL:[.4,.4,.2],aR:[.4,.4,.1],fL:[.1,.02,.05],fR:[.1,.2,-.15],lp:1,rp:1})},
 anvil:{hit:aHit,fold:X(AG,{hy:.72,hp:.55,cp:.7,np:.4,aL:[-.2,-.5,.4],aR:[-.2,-.5,.4]}),guard:X(AG,{hy:.8,hp:.12,cp:.28,np:.08,aL:[-.42,0,.55],aR:[-.42,.02,.55]}),daze:X(AG,{hy:.68,hp:.3,cp:.5,np:.4,aL:[.3,-.85,.3],aR:[.3,-.85,.3]}),charge:X(AG,{hy:.78,hp:.05,cp:-.1,np:-.2,aL:[.5,-.6,.25],aR:[.5,-.6,.25]}),
  win:X(AS,{hy:.97,cp:-.18,np:-.25,aL:[.55,.62,.2],aR:[.55,.62,.2]}),jump:X(AG,{...legsUp,aL:[.5,.1,.3],aR:[.5,.1,.3]}),up:X(AG,{hy:1,cp:-.15,aL:[.4,.4,.3],aR:[.4,.4,.3],fL:[.2,-.05,-.1],fR:[.2,-.05,-.3],lp:1,rp:1})}};
const kRise=track([[4.0,X(CS,{aR:[-.2,-.25,.5],np:.3})],[4.6,X(CS,{hy:.97,cp:.05,aR:[-.22,-.08,.55],np:.22})],[4.95,X(CS,{hy:.98,cp:-.25,np:-.3,aR:[.1,.9,.2],aL:[.4,-.7,-.1]}),'o'],[5.25,RISE],[6.2,RISE],[6.45,X(KC,{hy:.6}),'i'],[6.75,KC],[7.1,KG]]);
const aRise=track([[-1.6,AS],[-1.1,X(AG,{hy:.93,hp:0,cp:.06,np:.04,aL:[-.3,-.12,.86],aR:[.34,-.8,.1]})],[-.28,X(AG,{hy:.93,hp:0,cp:.08,np:.06,aL:[-.3,-.12,.86],aR:[.34,-.8,.1]})],[0,X(AG,{hy:.92,hp:-.1,cp:-.3,np:-.35,aL:[.72,.12,.3],aR:[.82,-.15,.05]}),'o'],[.85,X(AG,{hy:.94,hp:-.1,cp:-.34,np:-.4,aL:[.76,.16,.25],aR:[.86,-.05,.05]})],[1.12,X(AG,both([.6,-.02,.55],{cp:-.15,np:-.1}))],[1.35,X(AG,both([-.34,-.1,.74],{hp:.1,cp:.2,np:-.15})),'i'],[1.8,X(AG,both([-.34,-.12,.74],{hp:.1,cp:.2,np:-.2}))],[2.3,AG]]);
export const formTimes=f=>({tA:f>=INTRO1-80?99:-1.25+(f-18)/60,tK:f>=INTRO1-80?99:4.05+Math.max(0,f-150)/60});

/* ── finishers, in local axes: l along attacker→victim, y up, s sideways ── */
const TH=[0,2.4,-.6,1.9,-2.5,.9,3.6]; // KITE's strike angles
const KS_=['kF','pR','kR','pL','kF','kR','kF'],HT=[62,92,108,124,140,156];
function cineKite(f){const vl=lerp(.9,2.2,sm(inv(0,40,f)));let v,a;
 const up=f<62?0:f<176?4.3*E.o(inv(62,150,f)):4.3,sw=f*.055;
 if(f<62)v={l:vl,y:.0,s:0,yaw:PI-.0+(f>40?sm(inv(40,62,f))*-1.5:0),pose:SET.anvil.daze};
 else if(f<188)v={l:vl,y:up,s:0,yaw:PI-1.5-(f-62)*.05,pitch:-1.3*sm(inv(62,95,f)),pose:float(f/60),mid:1};
 else v={l:vl,y:lerp(4.3,0,E.i(inv(188,196,f))),s:0,yaw:PI,pitch:-R,pose:X(AS,{hy:1,cp:-.1,np:-.1,aL:[.9,-.2,-.1],aR:[.9,-.1,-.1],fL:[.35,0,0],fR:[.3,0,0]}),lie:1,mid:f<196?1:0};
 if(f<58){const k=inv(0,58,f),an=PI+k*k*21,r=lerp(2.1,2.7,k);a={l:vl+Math.cos(an)*r,s:Math.sin(an)*r,y:0,yaw:an+PI/2,roll:-.25*inv(0,20,f),run:f}}
 else if(f<170){let i=0;while(i<5&&HT[i+1]<=f)i++;const c=[vl,up+.35,0],r=1.05,at=(j,q)=>[c[0]+Math.cos(TH[j])*q,c[1]+(j%2?.3:-.5)*q/2,Math.sin(TH[j])*q];let p,j=i,pose;const t0=HT[i],t1=HT[i+1]||172;
  if(f<62){p=at(0,lerp(3,r,inv(58,62,f)));j=0;pose=ST.kF}else{const u=inv(t0+3,t1,f);if(f<t0+3){p=at(i,r);pose=ST[KS_[i]]}else if(u<.5){const q=lerp(r,-4.2,E.o(u*2));p=at(i,q);pose=DASH}else{j=Math.min(i+1,6);p=at(j,lerp(5,r,E.i(u*2-1)));pose=u>.88?ST[KS_[j]]:DASH}}
  a={l:p[0],y:p[1],s:p[2],yaw:TH[j]+PI,pose}}
 else if(f<196){const u=E.i(inv(176,188,f)),y=f<188?lerp(8.6,5.3,u):lerp(5.3,.75,E.i(inv(188,196,f)));a={l:vl-.35,y,s:0,yaw:0,pitch:f<176?TAU*inv(170,176,f):.35,pose:f<176?TUCK:P({hy:1,hp:-.1,cp:.2,np:.4,aL:[.7,.4,-.2],aR:[.7,.4,-.3],fL:[.1,.4,.1],fR:[.02,-.12,.25],lp:.9,rp:.7})}}
 else if(f<206)a={l:vl-.35,y:.62,s:0,yaw:0,pose:X(LAND,{hy:.6})};
 else{const u=inv(206,232,f);a={l:lerp(vl-.35,-2.2,u),y:.62*(1-u)+4*1.9*u*(1-u),s:0,yaw:0,pitch:-TAU*sm(u)*(f<232?1:0),pose:f<206?LAND:f<230?TUCK:f<240?LAND:KG}}
 return{a,v}}
const SW=track0([[0,[1.3,1.0,0]],[14,[1.35,1.0,0]],[24,[1.2,1.6,0]],[42,[-.7,3.7,.1]],[58,[2.1,.16,.9],'i'],[63,[2.1,.16,.9]],[76,[-.3,3.8,0]],[88,[2.1,.16,-.9],'i'],[93,[2.1,.16,-.9]],[108,[-.5,2.6,0]],[116,[.7,3.8,0],'i'],[150,[1.8,8.6,0],'o'],[170,[2.0,8.2,0],'i'],[186,[2.3,.16,0],'i'],[250,[2.3,.16,0]]]);
function track0(ks){return f=>{let i=0;while(i<ks.length-2&&ks[i+1][0]<=f)i++;const a=ks[i],b=ks[i+1],u=E[b[2]||'s'](inv(a[0],b[0],f));return a[1].map((x,k)=>lerp(x,b[1][k],u))}}
const aSw=track([[0,X(AG,{cy:-.7,aR:[.6,-.05,-.4]})],[9,X(AG,{cy:-.8,aR:[.6,-.05,-.4]})],[14,X(AG,{cy:.6,cp:.4,aR:[.1,-.45,.85]}),'i'],[22,X(AG,{cy:.35})],[42,X(AG,{hy:.95,cp:-.25,cy:-.1})],[58,X(AG,{hy:.68,hp:.35,cp:.5,cy:.5}),'i'],[63,X(AG,{hy:.68,hp:.35,cp:.5,cy:.5})],[76,X(AG,{hy:.95,cp:-.25})],[88,X(AG,{hy:.68,hp:.35,cp:.45,cy:-.35}),'i'],[93,X(AG,{hy:.68,hp:.35,cp:.45,cy:-.35})],[108,X(AG,{hy:.7,hp:.2,cp:.2,cy:-.6})],[116,X(AG,{hy:1,cp:-.3,cy:.4,np:-.6}),'o'],
 [122,X(AG,{hy:.9,np:-.6})],[132,X(AG,both([.5,-.6,-.5],{hy:.52,hp:.5,cp:.3,np:-.8}))],[140,X(AG,both([.3,.6,.6],{hy:1,cp:-.2,fL:[.2,-.1,-.2],fR:[.2,-.15,-.4],lp:1,rp:1})),'o'],[158,X(AG,both([0,.92,-.2],{hy:.95,cp:-.5,fL:[.25,.35,.1],fR:[.25,.4,-.2],lp:.6,rp:.6}))],[166,X(raise,legsUp)],[171,X(smash,{...legsUp,hy:.9}),'i'],[186,X(smash,{hy:.55})],[212,smash],[232,AG]]);
function cineAnvil(f){const c=SW(f),hold=f>18&&f<116;const v={l:c[0],y:c[1],s:c[2],mid:1,abs:1,yaw:PI,pose:f<18?kHit[1]:f>=186?PRONE:flail(f/60)};
 v.pitch=f<14?0:f<24?-.3:f<116?-R*(.75+.25*Math.sin(f*.1)):f<172?-R-TAU*inv(116,168,f):-R;if(f<18){v.y=0;v.abs=0;v.mid=0}
 let y=0,l=-.2;if(f>=134&&f<186){const u=inv(134,170,f);y=f<170?9.0*E.o(u):lerp(9.0,0,E.i(inv(170,186,f)));l=lerp(-.2,1.1,sm(u))}else if(f>=186)l=lerp(1.1,-.2,sm(inv(214,248,f)));
 return{a:{l,y,s:0,yaw:0,pose:aSw(f)},v,hold}}
export const cinePlay=c=>c.k==='kite'?cineKite(c.F):cineAnvil(c.F);

/* ── one fighter on screen ── */
export class Actor{constructor(id){this.id=id;this.body=id==='kite'?kite:anvil;this.d=DIM[id];this.H=H[id];this.out=this.body.out;this.pose=id==='kite'?KG:AG;this.root={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};
  this.sn=-1;this.ph=0;this.bl=1;this.bd=1;this.from=null;this.hist=[];this.steps=0;this.vis=true;this.run=0;this.lx=null}
 /* s: interpolated sim state, g: {intro,cine,ph,other} */
 update(s,g,w,dt){let pose,ex={yaw:0,pitch:0,roll:0,dy:0},reach=null,abs=null,D=6;const id=this.id,S=SET[id],kit=id==='kite',f=s.F,t=w;this.vis=true;
  const base=Math.atan2(s.fx,s.fz),vx=s.vx,vz=s.vz,sp=Math.hypot(vx,vz),fw=(vx*s.fx+vz*s.fz)/(sp||1),sd=(vx*s.fz-vz*s.fx)/(sp||1);
  const idle=()=>kit?kBounce(t*.8):X(AG,{hy:.85+.012*Math.sin(t*2.6),cp:.18+.025*Math.sin(t*2.6),aL:[.2,-.3+.02*Math.sin(t*2.6),.55]});
  const key=g.cine?'cine':g.intro!=null?'intro':s.sn;
  let runK=0;
  if(g.cine){const q=cinePlay(g.cine),r=s.i===g.cine.i?q.a:q.v,c=g.cine;D=5;const Y0=Math.atan2(c.ax,c.az);pose=r.run!=null?kRun(1/TAU)(r.run*.42):r.pose;
   abs={x:c.x+c.ax*r.l+c.az*r.s,z:c.z+c.az*r.l-c.ax*r.s,y:r.y,yaw:Y0+r.yaw,pitch:r.pitch||0,roll:r.roll||0};
   if(r.abs)abs.y=r.y-this.H;else abs.y+=(THICK[id]-this.H)*(r.mid?0:Math.abs(Math.sin(abs.pitch)));if(r.lie&&r.mid)abs.y=Math.max(abs.y,THICK[id]-this.H);
   if(q.hold&&s.i===c.i&&g.other)reach=[{s:1,w:1,p:g.other.grip}];this.cineCut=true}
  else if(g.intro!=null){const{tA,tK}=formTimes(g.intro);D=10;pose=kit?(tK>7.1?idle():kRise(tK)):(tA>2.3?idle():aRise(tA));if(kit&&tK>5&&tK<6.45)ex.dy=.55*sm(inv(5,5.5,tK))*(1-sm(inv(6.2,6.45,tK)))}
  else switch(s.st){
   case'idle':{const c=CHARS[id],mv=inv(.5,2.2,sp);pose=idle();if(mv>0){runK=inv(c.walk*1.25,c.run*.8,sp)*(fw>-.35?1:0);this.ph+=sp*dt*PI/(kit?lerp(.8,1.75,runK):lerp(1.0,1.6,runK));
     const A_=kit?.34:.36,l=gaitFoot(this.ph,A_,kit?.12:.1),r=gaitFoot(this.ph+PI,A_,kit?.12:.1),b=(kit?KG:AG).src,sg=Math.abs(fw)>Math.abs(sd)?1:.75;
     const wk=X(kit?KG:AG,{hy:b.hy+.02*Math.cos(2*this.ph),hr:.04*Math.sin(this.ph),fL:[b.fL[0]+l[1]*sd*sg,l[0],b.fL[2]*.6+l[1]*fw],fR:[b.fR[0]-r[1]*sd*sg,r[0],b.fR[2]*.6+r[1]*fw],lp:l[2]*.4*Math.abs(fw),rp:r[2]*.4*Math.abs(fw)});
     let mp=wk;if(runK>0){const rp=kit?kRun(1/TAU)(this.ph):aWalk(()=>this.ph,{A:.7,lift:.3,lean:.3,hy:.85})(0);mp=mix(wk,rp,runK)}pose=mix(pose,mp,mv)}break}
   case'guard':pose=X(S.guard,{hy:S.guard.src.hy+.008*Math.sin(t*5)});D=3;break;
   case'bstun':pose=mix(X(S.guard,{hy:S.guard.src.hy-.05,cp:S.guard.src.cp+.18,hz:-.1}),S.guard,sm(inv(3,s.stun,f)));D=2;break;
   case'charge':{const j=.012*Math.sin(t*63);pose=X(S.charge,{hy:S.charge.src.hy+j,cr:j*1.5});D=8;break}
   case'awaken':pose=mix(X(S.charge,{hy:.6,cp:.5,np:.4}),X(S.charge,both([.85,-.05,.1],{hy:.96,cp:-.42,np:-.55,cr:.02*Math.sin(t*70)})),E.o(inv(8,16,f)));break;
   case'jump':pose=s.vy>5?S.up:s.vy>-3?mix(S.jump,S.up,inv(-1,5,s.vy)):mix(S.jump,X(kit?KG:AG,{hy:1,fL:[.18,0,.15],fR:[.2,.08,-.15],lp:.7,rp:.7,aL:[.6,.1,.2],aR:[.6,.1,.2]}),inv(-3,-8,s.vy));break;
   case'dash':if(s.side===0){D=3;this.ph+=sp*dt*PI/1.7;pose=kit?mix(DASH,kRun(1/TAU,{lean:.75})(this.ph),s.y>.2?0:.6):aWalk(()=>this.ph,{A:.8,lift:.35,lean:.5,hy:.8})(0);ex.pitch=kit?.12:0}
     else{D=3;const u=inv(0,15,f),k=Math.sin(PI*u);pose=X(kit?KG:AG,{hy:(kit?.88:.85)-.16*k,fL:[.2+.16*k,.1*k,s.side===2?.4*k:.1],fR:[.22+.16*k,.05*k,-.25-.2*k]});ex.roll=s.side===2?0:-s.side*.38*k;ex.pitch=s.side===2?-.22*k:0;ex.dy=.14*k}break;
   case'atk':{const M=MOVES[id][s.mv],m=CHARS[id].moves[s.mv];pose=M.pose(f);D=3;if(s.mv==='U'&&f>=m.s&&f<m.s+m.a){this.ph+=sp*dt*PI/1.6;const r=kit?kRun(1/TAU,{lean:.8})(this.ph):aWalk(()=>this.ph,{A:.8,lift:.3,lean:.45,hy:.82})(0);pose=kit?r:mix(r,X(AG,both([.75,-.05,.55],{hy:.82,hp:.4})),.55)}
     if(M.o.rot){const r=M.o.rot(f);for(const k in r)ex[k]+=r[k]}
     if(m.blink&&f>=5&&f<m.blink)this.vis=false;
     if(s.con&&M.o.hand!=null&&g.other&&f>=m.s-.5&&f<m.s+m.a+3){const h=M.o.hand,q=g.other.chest.clone();q.x-=s.fx*g.other.r*.75;q.z-=s.fz*g.other.r*.75;reach=[{s:h,w:.85*(1-inv(m.s+m.a,m.s+m.a+3,f)),p:q}]}break}
   case'hit':{const p=s.hm===2?S.fold:S.hit[s.hm||0],k=E.o(inv(0,3,f))*(1-sm(inv(s.stun*.45,s.stun,f)));pose=mix(idle(),p,(s.hm===2?1:s.hv>1?1.15:.9)*k);D=2;ex.pitch=-(s.hv>1?.16:.07)*k*(s.hm?-1:1);if(s.hm===2)ex.dy=.1*Math.sin(PI*inv(0,9,f));break}
   case'stagger':pose=X(S.daze,{cr:.18*Math.sin(t*5),nr:.3*Math.sin(t*5+1),hr:.06*Math.sin(t*5)});break;
   case'launch':{D=3;pose=kit?flail(t):mix(float(t),X(AG,{hy:.95,cp:-.3,np:-.4,aL:[.7,.4,.3],aR:[.7,.4,.3],...legsUp}),.4);ex.pitch=-1.32*sm(inv(0,16,f))+.12*Math.sin(t*6);break}
   case'down':case'ko':pose=kit?X(PRONE,{ny:.5}):X(AS,{hy:1,cp:-.08,np:-.1,aL:[.9,-.25,-.08],aR:[.85,-.3,-.08],fL:[.33,0,0],fR:[.27,0,0]});ex.pitch=-R;D=4;break;
   case'getup':{const u=inv(2,20,f);ex.pitch=-R*(1-sm(clamp(u*1.5)));pose=mix(kit?KNEE:X(AG,{hy:.55,hp:.5,cp:.6,np:.3,aL:[.2,-.8,.4],aR:[.2,-.8,.4]}),kit?KG:AG,sm(inv(.45,1,u)));break}
   case'vanish':this.vis=f>2;pose=kit?KC:X(AG,{hy:.6,hp:.4});D=1;break;
   case'throwing':if(kit){ex.yaw=f<21?TAU*sm(inv(3,20,f)):0;pose=f<21?K.T[1]:X(KG,{hp:.35,cp:.3,aL:[.1,0,.9],aR:[.1,0,.9]})}else if(s.th==='CS')pose=f<14?mix(X(AG,both([0,0,.95],{hp:.2,cp:.2})),X(AG,both([-.02,.38,.88],{hy:1,cp:-.35,np:-.4})),sm(inv(1,11,f))):mix(X(AG,both([-.02,.38,.88],{hy:1,cp:-.35,np:-.4})),smash,E.i(inv(14,20,f)));
    else{const u=sm(inv(2,20,f));pose=mix(X(AG,both([0,0,.95],{hp:.2,cp:.2})),X(AG,both([.05,.8,-.4],{hy:.98,cp:-.6,hp:-.2,np:-.3})),u)}if(f<21&&g.other)reach=[0,1].map(h=>({s:h,w:.9,p:g.other.grip}));break;
   case'thrown':{const o=g.other,u=inv(2,20,f);D=3;if(o){const oy=Math.atan2(o.fx,o.fz);if(o.id==='kite'){const a=oy+TAU*sm(inv(3,20,f)),r=1.35;abs={x:o.x+Math.sin(a)*r,z:o.z+Math.cos(a)*r,y:.75*Math.sin(PI*Math.min(1,u*.8)),yaw:a+PI,pitch:-1.2*sm(inv(0,.4,u)),roll:0}}else if(s.th==='CS')abs={x:o.x+o.fx*1.5,z:o.z+o.fz*1.5,y:f<14?1.0*sm(inv(1,11,f)):lerp(1.0,.5,E.i(inv(14,20,f))),yaw:oy+PI,pitch:-.25-1.15*sm(inv(8,19,f)),roll:0};else{const a=sm(u)*2.75,r=1.75;abs={x:o.x+o.fx*Math.cos(a)*r,z:o.z+o.fz*Math.cos(a)*r,y:.35+Math.sin(a)*2.1,yaw:oy+PI,pitch:-.4-a*.8,roll:0}}}pose=kit?flail(t):float(t);break}
   case'win':pose=mix(idle(),X(S.win,{cr:.015*Math.sin(t*2)}),sm(inv(6,34,f)));D=12;break;
   default:pose=idle()}
  // where the root wants to be
  this.run=lerp(this.run,runK,1-Math.exp(-14*dt));let yaw=base+ex.yaw;if(this.run>.01&&sp>.5)yaw+=wrap(Math.atan2(vx,vz)-base)*this.run;
  const tgt=abs||{x:s.x,y:s.y+ex.dy+(THICK[id]-this.H)*Math.abs(Math.sin(ex.pitch))*(s.st==='down'||s.st==='launch'||s.st==='getup'?1:0),z:s.z,yaw,pitch:ex.pitch,roll:ex.roll};
  if(key!==this.key){this.from={p:this.pose,yaw:wrap(this.root.yaw-tgt.yaw),pitch:wrap(this.root.pitch-tgt.pitch),roll:wrap(this.root.roll-tgt.roll),y:this.root.y-tgt.y,x:this.root.x-tgt.x,z:this.root.z-tgt.z};const jump_=Math.hypot(this.from.x,this.from.z)>2.2;if(jump_||s.st==='vanish'||!this.key){this.from.x=this.from.z=0;this.from.y=0}
   this.bl=0;this.bd=D/60;this.key=key}
  this.bl+=dt;const u=sm(clamp(this.bl/this.bd)),F=this.from;const r=this.root;
  if(u<1&&F){pose=mix(F.p,pose,u);const q=1-u;r.x=tgt.x+F.x*q;r.y=tgt.y+F.y*q;r.z=tgt.z+F.z*q;r.yaw=tgt.yaw+F.yaw*q;r.pitch=tgt.pitch+F.pitch*q;r.roll=tgt.roll+F.roll*q}else Object.assign(r,{x:tgt.x,y:tgt.y,z:tgt.z,yaw:tgt.yaw,pitch:tgt.pitch,roll:tgt.roll});
  this.pose=pose;solveRig(this.d,r,pose,reach,this.out);this.body.apply(this.out);
  const n=Math.floor(this.ph/PI);this.stepped=n!==this.steps&&s.st==='idle'&&sp>.8;this.steps=n;
  this.speed=this.hist.length?this.at(w-.03).distanceTo(this.out.c)/.03:0;
  // remember the last half second for trails, arcs, after-images and the scarf
  const h=this.hist.length>=72?this.hist.pop():{o:newOut(),w:0,yaw:0};h.w=w;h.yaw=r.yaw;for(let i=0;i<16;i++){h.o.p[i].copy(this.out.p[i]);h.o.q[i].copy(this.out.q[i])}h.o.c.copy(this.out.c);this.hist.unshift(h)}
 find(w){const h=this.hist;let i=0;while(i<h.length-2&&h[i+1].w>w)i++;return i}
 sample(w,fn){const h=this.hist;if(h.length<2)return fn(h[0]||{o:this.out,yaw:this.root.yaw});const i=this.find(w),a=h[i],b=h[i+1],u=clamp((a.w-w)/(a.w-b.w||1));return fn(a).lerp(fn(b),u)}
 at(w){return this.sample(w,h=>h.o.c.clone())}
 /* what the other fighter needs to know to grab or hit this one */
 info(s){const o=this.out;return{id:this.id,x:s.x,z:s.z,fx:s.fx,fz:s.fz,r:CHARS[this.id].r,chest:o.p[B.chest].clone().addScaledVector(V(0,1,0).applyQuaternion(o.q[B.chest]),.1),grip:o.p[B.spine].clone()}}}
function mix(a,b,u){if(u<=0)return a;const r=new Float32Array(26);for(let i=0;i<26;i++)r[i]=a[i]+(b[i]-a[i])*u;r.src=(u>.5?b:a).src;return r}
