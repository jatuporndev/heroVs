// Turns simulation state into poses: state/move -> 26-float pose + root transform, cross-faded, then solved onto the skeleton.
import * as THREE from 'three';
import {PI,R,V,clamp,lerp,inv,sm,step,hash,wrap,E} from './math.js';
import {B,DIM,P,X,newOut,solveRig,track} from './rig.js';
import {gaitFoot,AS,AG,aWalk,float,KS,KG,kBounce,KC,kRun,DASH,ST,TUCK,flail,LAND,PRONE,KNEE,CS,RISE} from './filmposes.js';
import {CHARS} from '../sim/moves.js';
import {SEG,onbeat} from '../sim/game.js';
import {kite,anvil} from './bodies.js';
import {spindle,STAND} from './spindle.js';
import {gong,STAND as GSTAND} from './gong.js';
import {top,STAND as TSTAND} from './top.js';
import {coil,STAND as QSTAND} from './coil.js';
import {chair,seat,tip,STAND as VSTAND} from './chair.js';
import {tree,tip as ttip,STAND as ESTAND} from './tree.js';
import {guitar,tip as gtip,STAND as RSTAND,PLAY,FOOT,BREAK} from './guitar.js';
const TAU=2*PI;
export const H={kite:.96,anvil:1.23,spindle:1.2,gong:1.02,top:.93,coil:1.02,chair:.95,guitar:1.02,tree:1.02},THICK={kite:.15,anvil:.42,spindle:.14,gong:.15,top:.16,coil:.15,chair:.15,guitar:.15,tree:.24};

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
/* SPINDLE: every strike also says where the needle points, in the body's own frame: [wind-up, contact, follow-through] */
const SG=STAND.hero,SC=STAND.civ,FW=[0,-.02,1],GUARD=[.12,-.16,1];
const two=(l,r,o)=>({aL:l,aR:r,...o});
const N={
 L1:[X(SG,{cy:-.95,aR:[.3,-.22,-.5],aL:[0,-.05,.85]}),X(ST.pR,{hy:.86,cy:.75,aR:[-.05,-.02,1],aL:[.4,-.3,-.35],fL:[.14,0,.5],fR:[.18,0,-.55],rp:.5}),0,{aim:[[.05,0,1],FW,FW]}],
 L2:[X(SG,{cy:-1.1,aR:[.7,-.1,-.2],aL:[.1,-.2,.7]}),X(SG,{cy:.35,hp:.2,aR:[.15,-.08,.98],aL:[.5,-.3,-.2],fL:[.16,0,.45]}),X(SG,{cy:.95,aR:[-.45,-.1,.8]}),{aim:[[-1,.1,-.1],[-.15,0,1],[1,.05,.35]]}],
 L3:[X(SG,{hy:.98,cp:-.3,np:.1,...two([-.1,.75,.1],[-.05,.85,.05])}),X(SG,{hy:.74,hp:.55,cp:.4,np:-.4,...two([-.05,-.35,.75],[-.1,-.25,.85],{fL:[.14,0,.55],fR:[.2,0,-.45]})}),0,{aim:[[0,.8,.6],[0,-.72,.7],[0,-.72,.7]]}],
 TH:[X(SG,{cy:1.0,aL:[.55,.1,-.6]}),X(ST.pL,{hy:.86,aL:[-.02,.06,1],aR:[.5,-.35,-.3],fR:[.18,0,-.5],fL:[.14,0,.45],lp:0}),X(SG,{cy:1.0,hp:-.15,aL:[.35,-.15,-.55],aR:[.45,-.3,.1]}),{aim:[GUARD,[-.35,-.5,-.8],[-.2,-.3,.9]]}],
 CT:[X(SG,{hy:.78,cy:-1.0,cp:.3,aR:[.5,-.6,-.4]}),X(SG,{hy:.92,cy:.7,cp:-.2,aR:[-.05,.35,.92],aL:[.6,-.2,-.3],fL:[.14,0,.42]}),X(SG,{hy:.94,cy:1.1,cp:-.3,aR:[-.4,.8,.3],aL:[.6,-.2,-.3]}),{aim:[[-.6,-.7,-.4],[-.05,.2,1],[.55,.85,.1]],rot:spin(1,9,-1)}],
 PN:[X(SG,{hy:.92,cy:-.6,aR:[.25,.5,-.1],aL:[0,.2,.7]}),X(SG,{hy:.66,hp:.5,cp:.35,cy:.35,np:-.35,aR:[-.02,-.4,.88],aL:[.4,-.2,-.4],fL:[.14,0,.6],fR:[.2,0,-.6],rp:.8}),0,{aim:[[0,.1,1],[0,-.62,.8],[0,-.62,.8]]}],
 RC:[X(SG,{cy:.6,aL:[-.05,.1,.95],aR:[.5,-.5,0]}),X(SG,{hy:.9,cy:-.7,cp:-.25,np:-.1,aL:[.35,.55,-.45],aR:[.45,-.45,.1],fR:[.2,0,-.45]}),0,{aim:[[-.3,-.5,.8],[-.3,-.2,.95],GUARD]}],
 H1:[X(SG,{hy:.8,cy:-1.1,cp:.2,aR:[.65,-.05,-.4],aL:[0,-.1,.6]}),X(SG,{hy:.82,cy:.5,cp:.15,hp:.15,aR:[.25,-.05,.95],aL:[.7,-.2,-.2],fL:[.2,0,.5],fR:[.22,0,-.5]}),X(SG,{hy:.82,cy:1.0,aR:[-.3,0,.9],aL:[.7,-.2,-.2]}),{aim:[[-.9,.05,-.4],[-.1,-.02,1],[1,.05,.3]],rot:spin(3,16,1,'yaw','i')}],
 A1:[X(SG,{hy:.95,cy:-.8,aR:[.3,.1,-.4],fL:[.12,.35,.2],fR:[.12,.2,-.3],lp:.6,rp:.8}),X(SG,{hy:.95,cy:.7,hp:.35,aR:[-.05,-.15,.98],aL:[.6,0,-.4],fL:[.1,.35,.25],fR:[.1,.15,-.55],rp:.9}),X(SG,{hy:.95,fL:[.12,.3,.2],fR:[.14,.15,-.3]}),{aim:[[0,-.2,1],[0,-.4,1],[0,-.4,1]]}],
 A3:[X(TUCK,{hy:.95,cp:-.2,...two([.05,.7,.2],[.05,.8,.15])}),X(SG,{hy:.98,hp:.35,cp:.3,np:-.2,...two([.0,-.3,.6],[0,-.25,.65]),fL:[.1,.35,-.2],fR:[.1,.2,-.4],lp:.9,rp:.9}),X(SG,{hy:.9}),{aim:[[0,.6,.8],[0,-1,.45],[0,-1,.45]]}],
 DA:[X(DASH,{aR:[.2,-.25,-.4],aL:[.1,-.1,.6]}),X(SG,{hy:.72,hp:.45,cp:.1,cy:.7,np:-.3,aR:[-.03,.02,1],aL:[.5,-.1,-.6],fL:[.12,0,.7],fR:[.16,.02,-.8],rp:1}),0,{aim:[FW,FW,FW]}],
 T:[X(SG,{hp:.2,aL:[.3,0,.4],aR:[.4,-.2,.1]}),X(SG,{hy:.84,hp:.35,cp:.2,np:-.3,aL:[-.05,.1,.95],aR:[.2,-.1,.7],fL:[.14,0,.5],fR:[.18,0,-.5]}),0,{aim:[[-.4,.5,.5],[-1,.3,.5],[-1,.4,.3]]}],
 S:[X(SG,{hy:.9,cy:1.1,cp:-.1,aL:[.5,.55,-.5]}),X(SG,{hy:.84,cy:-.5,hp:.25,cp:.2,aL:[-.05,0,1],aR:[.5,-.35,-.25],fL:[.14,0,.5]}),0,{aim:[GUARD,[-.4,-.4,-.7],GUARD]}],
 B:[X(SG,{hy:.7,hp:.3,...two([.1,-.4,.7],[.05,-.4,.7])}),X(TUCK,{hy:.9}),X(LAND,{hy:.7,aR:[.5,0,.2]}),{aim:[[0,-.7,.7],[0,.5,.9],GUARD],rot:spin(4,20,-1,'pitch')}],
 U:[X(SG,{hy:.72,hp:.4,cy:-.9,aR:[.3,-.2,-.5],aL:[0,0,.9]}),X(DASH,{aR:[.15,-.1,.6],aL:[.3,-.3,-.6]}),SG,{aim:[FW,FW,FW]}]};
/* GONG: elbows, knees and shins; the aims say where the gong looks. dy lifts her off the ground */
const MS=GSTAND.hero,MC=GSTAND.civ,SH=[.42,.05,.9],FR=[0,.04,1],hop=(a,b,h)=>f=>({dy:h*Math.sin(PI*inv(a,b,f))});
const KNE=P({hy:1,hp:-.32,cp:.32,np:.02,aL:[.02,.12,.62],aR:[.35,-.5,-.25],fL:[.08,0,-.14],fR:[.02,.62,.28],lp:.55,rp:.95}),FKN=X(KNE,{hy:1.02,hp:-.12,cp:.3,aL:[-.05,.1,.6],aR:[.1,.5,-.1],fL:[.1,.2,-.6],fR:[.02,.7,.42],lp:1.2});
const ELB=X(MS,{hy:.86,hp:.2,cp:.12,cy:1.0,aR:[-.42,.14,.4],aL:[.3,-.25,.15],fL:[.13,0,.45],fR:[.18,0,-.5],rp:.8}),BASH=X(MS,{hy:.84,hp:.24,cp:.12,cy:-.85,ny:.7,aL:[-.12,-.02,.98],aR:[.35,-.35,-.2],fL:[.14,0,.52],fR:[.2,0,-.5],rp:.7});
const G_={
 L1:[X(MS,{cy:-.75,aR:[.55,.05,-.1]}),ELB,0,{aim:[SH,[.8,0,.5],SH]}],
 L2:[X(MS,{hy:.88,hp:.12,fR:[.16,.06,-.4],aL:[.0,.05,.7]}),KNE,0,{aim:[SH,SH,SH]}],
 L3:[X(MS,{hy:.86,hw:.2,cy:.5,fR:[.1,.15,-.35]}),X(ST.kR,{hy:.97,hp:-.62,hw:.85,fR:[-.05,1.28,.9],aL:[.35,-.1,.5],aR:[.6,-.5,-.35]}),0,{foot:1,rot:spin(2,11,-1,'yaw','i'),aim:[SH,[.8,.1,.4],SH]}],
 LK:[X(MS,{hw:.15,cy:.35,fR:[.2,.05,-.45]}),X(ST.kR,{hy:.9,hp:-.12,hw:.95,fR:[-.18,.36,1.0],aL:[.1,.05,.55],aR:[.55,-.5,-.3]}),0,{foot:1,aim:[SH,SH,SH]}],
 KN:[X(MS,{hy:.7,hp:.35,cp:.3,aL:[.1,-.3,.5],aR:[.2,-.4,.3]}),FKN,X(LAND,{hy:.7,aL:[0,-.1,.7]}),{rot:hop(4,24,.55),aim:[SH,SH,SH]}],
 KK:[MS,MS,0,{fn:f=>{const s=Math.sin(f*TAU/14),a=clamp(.5+s),b=1-a;return P({hy:.97,hp:-.12*(a+b)+.02,cp:.3,np:-.1,hw:.25*(b-a),aL:[-.12,.12,.78],aR:[-.12,.12,.78],fL:[.08,.6*b,lerp(-.12,.3,b)],fR:[.08,.6*a,lerp(-.12,.3,a)],lp:.2+.7*b,rp:.2+.7*a})},aim:[[.9,.2,.3],[.9,.2,.3],[.9,.2,.3]]}],
 GG:[X(MS,{hy:.82,cy:1.1,cp:.15,aL:[.6,-.2,-.4],aR:[-.1,.05,.5]}),BASH,X(BASH,{cy:-1.1}),{hand:0,aim:[[.9,.1,-.2],FR,FR]}],
 H1:[X(MS,{hy:.76,hp:.18,cy:1.2,cp:.12,aL:[.65,-.05,-.5],aR:[-.1,.05,.55],fL:[.14,0,.35],fR:[.2,0,-.4]}),X(BASH,{hy:.82}),X(BASH,{cy:-1.15}),{hand:0,rot:spin(3,17,1,'yaw','i'),aim:[[.8,.1,-.5],FR,FR]}],
 CR:[X(MS,{hy:.74,hp:.25,cp:.25,cy:.7,aL:[-.05,-.35,.6],aR:[.3,-.3,.1]}),X(MS,{hy:.98,hp:-.08,cp:-.2,cy:-.9,np:-.1,aL:[-.02,.42,.88],aR:[.5,-.5,-.2],fL:[.13,0,.45],fR:[.18,0,-.4],rp:.9}),X(MS,{hy:.97,cp:-.25,cy:-1.1,aL:[.1,.75,.55],aR:[.5,-.5,-.2]}),{aim:[[0,-.3,1],[0,.25,1],[0,.6,.8]]}],
 A1:[X(MS,{hy:.97,cy:-.7,aR:[.5,.1,-.2],fL:[.1,.3,.2],fR:[.12,.2,-.3],lp:.6,rp:.9}),X(ELB,{hy:.97,hp:.3,fL:[.1,.35,.2],fR:[.12,.15,-.5]}),X(MS,{hy:.97,fL:[.12,.25,.15],fR:[.14,.12,-.25]}),{aim:[SH,SH,SH]}],
 A3:[X(TUCK,{hy:.97,cp:-.3,aL:[.1,.6,.3],aR:[.1,.92,-.1]}),X(MS,{hy:.98,hp:.5,cp:.45,np:-.35,cy:.5,aR:[-.1,-.3,.6],aL:[.6,.2,-.2],fL:[.1,.42,-.05],fR:[.12,.3,-.45],lp:.9,rp:1}),X(MS,{hy:.92}),{aim:[SH,[.9,.3,0],SH]}],
 DA:[X(DASH,{aL:[.1,-.05,.6]}),FKN,X(LAND,{hy:.68,aL:[0,-.1,.7]}),{rot:hop(2,20,.4),aim:[SH,SH,SH]}],
 T:[X(MS,{hp:.2,aL:[.25,.05,.5],aR:[.25,.05,.5]}),X(MS,{hy:.86,hp:.35,cp:.2,np:-.35,cy:0,aL:[-.05,.12,.95],aR:[-.05,.12,.95],fL:[.14,0,.5],fR:[.16,0,-.5],rp:.6}),0,{aim:[SH,[.95,.1,.2],SH]}],
 S:[X(MS,{hy:.84,hp:.06,cp:.18,cy:.25,ny:-.1,aL:[-.2,.1,.72],aR:[.5,.1,.1],fL:[.16,0,.35],fR:[.2,0,-.35]}),X(MS,{hy:.86,hp:.12,cp:.1,cy:.75,ny:-.4,aL:[-.12,.08,.8],aR:[-.38,.1,.74],fL:[.16,0,.42],fR:[.2,0,-.4],rp:.5}),X(MS,{cy:.1,aL:[0,.06,.85],aR:[.5,.1,.2]}),{aim:[FR,FR,FR]}],
 B:[X(MS,{hy:.7,hp:.4,cy:-.7,aR:[.5,-.1,-.2],aL:[-.1,.05,.7]}),X(ELB,{hy:.8,hp:.32,cy:1.15,fL:[.13,0,.62],fR:[.18,0,-.7],rp:1}),0,{aim:[FR,[.85,0,.4],SH]}],
 U:[X(MS,{hy:.7,hp:.4,aL:[-.1,.1,.7]}),X(DASH,{aL:[0,.05,.7]}),MS,{aim:[FR,FR,FR]}]};
/* TOP: everything turns the same way round. tw spins the body about its own axis, under whatever lean the root has; wh [from,to] closes the whirl round it */
const TG=TSTAND.hero,TC=TSTAND.civ,tw=(a,b,turns,x)=>f=>({tw:TAU*turns*E.s(inv(a,b,f)),...(x&&x(f))});
const PROP=X(TG,{hy:.84,hp:0,hw:0,cp:.05,cy:0,np:-.05,ny:0,aL:[.92,.02,.2],aR:[.92,.02,.2],fL:[.1,0,.12],fR:[.12,0,-.12],lp:.5,rp:.5}),PEG=P({hy:1,hp:0,cp:.04,np:.02,aL:[-.12,-.2,.42],aR:[-.12,-.14,.42],fL:[.035,.0,.02],fR:[.05,.06,-.05],lp:1.2,rp:1.3});
const lean=(p,r=0)=>()=>({pitch:p,roll:r});
const T_={
 L1:[X(TG,{cy:.65,aR:[.2,-.1,.4],aL:[.4,-.2,-.2]}),X(TG,{hy:.84,hp:.12,hw:0,cp:.06,cy:.55,np:-.05,ny:-.4,aR:[-.12,.04,1],aL:[.75,.05,-.6],fL:[.14,0,.42],fR:[.18,0,-.46],rp:.8}),0,{hand:1,rot:tw(0,8,1)}],
 L2:[X(TG,{cy:-.5,aL:[.2,-.1,.4],aR:[.4,-.2,-.2]}),X(TG,{hy:.82,hp:.14,hw:0,cp:.08,cy:-.55,np:-.05,ny:.4,aL:[-.12,.06,1],aR:[.75,.05,-.6],fR:[.14,0,.42],fL:[.18,0,-.46],lp:.8}),0,{hand:0,rot:tw(0,8,1)}],
 L3:[X(PROP,{hy:.8,hp:.15,fR:[.12,.15,-.2]}),X(ST.kR,{hy:.94,hp:-.42,hw:.8,fR:[-.05,.8,1.02],aL:[.8,.05,.1],aR:[.75,0,-.4]}),0,{foot:1,rot:tw(0,9,1)}],
 L4:[X(PEG,{hy:.8,hp:.1}),X(ST.kF,{hy:1,hp:-.55,aL:[.85,.1,-.2],aR:[.85,.1,-.2]}),X(LAND,{hy:.64}),{foot:1,rot:tw(0,12,2,f=>({dy:.42*Math.sin(PI*inv(2,20,f))})),wh:[1,10]}],
 SW:[X(TG,{hy:.52,hp:.4,cp:.2,aR:[.3,-.5,.2],fR:[.3,.03,-.1]}),X(TG,{hy:.4,hp:-.1,hw:.5,cp:.35,np:0,aL:[.6,.1,.3],aR:[.55,-.75,-.35],fL:[.1,0,.02],fR:[-.08,.06,1.12],lp:.7,rp:-.3}),X(TG,{hy:.55,hp:.2}),{foot:1,rot:tw(0,10,1)}],
 WH:[PROP,PROP,0,{fn:()=>PROP,rot:tw(0,40,5,lean(.16,-.06)),wh:[4,36]}],
 DR:[X(PEG,{hy:.9}),X(PEG,{hy:1,aL:[-.1,-.1,.4],aR:[-.1,-.05,.4]}),X(LAND,{hy:.62}),{rot:f=>({tw:TAU*4*E.s(inv(1,24,f)),pitch:-1.42*sm(inv(2,9,f))*(1-sm(inv(20,29,f))),dy:.28*sm(inv(2,8,f))*(1-sm(inv(18,28,f)))}),wh:[4,21]}],
 H1:[X(PROP,{hy:.7,hp:.2}),X(ST.kR,{hy:.94,hp:-.5,hw:.9,fR:[-.05,.92,1.05],aL:[.9,.1,.2],aR:[.85,0,-.4]}),0,{foot:1,rot:tw(1,17,3),wh:[4,15]}],
 A1:[X(PROP,{hy:.96,fL:[.1,.3,.15],fR:[.12,.25,-.15]}),X(PROP,{hy:.96,hp:.25,cy:.4,aR:[.0,-.1,1],aL:[.8,.1,-.5],fL:[.1,.35,.2],fR:[.12,.2,-.4]}),X(TG,{hy:.96,fL:[.12,.25,.15],fR:[.14,.12,-.25]}),{hand:1,rot:tw(0,8,1)}],
 A3:[X(TUCK,{hy:.95}),PEG,X(LAND,{hy:.7}),{rot:tw(1,24,4),wh:[4,24]}],
 DA:[X(DASH,{aL:[.7,-.2,-.5],aR:[.7,-.2,-.5]}),X(PROP,{hp:.3,cy:.5,aR:[-.05,.05,1],aL:[.8,.1,-.5],fL:[.12,0,.55],fR:[.16,.02,-.6],rp:1}),0,{hand:1,rot:tw(0,14,2),wh:[2,12]}],
 T:[X(TG,{hp:.3,aL:[.25,-.1,.5],aR:[.25,-.1,.5]}),X(TG,{hy:.8,hp:.4,cp:.2,np:-.4,cy:0,ny:0,aL:[-.05,.1,.95],aR:[-.05,.1,.95],fL:[.14,0,.5],fR:[.16,0,-.5],rp:.6}),0,{}],
 S:[X(TG,{hy:.82,cy:-1.0,cp:.1,aR:[.5,.25,-.55],aL:[.0,-.1,.7]}),X(TG,{hy:.7,hp:.45,cp:.25,cy:.7,np:-.3,ny:-.3,aR:[-.05,-.5,.82],aL:[.6,0,-.5],fL:[.14,0,.55],fR:[.2,0,-.5],rp:.9}),0,{}],
 B:[PROP,PROP,0,{fn:()=>PROP,rot:tw(1,46,7,f=>({pitch:.34*sm(inv(5,14,f))*(1-sm(inv(36,46,f)))})),wh:[4,42]}],
 U:[X(PROP,{hy:.7}),X(DASH,{}),TG,{}]};
/* COIL: one hand stays in the pocket for as long as it can. gone [from,to]: he is lightning, not a body */
const QG=QSTAND.hero,QC=QSTAND.civ,PKT=[.16,-.84,.16],UPR=X(QG,{hy:.94,hp:.02,cp:-.04,cy:.1,ny:0,np:-.06,aL:PKT,aR:[.02,.42,.82],fL:[.14,0,.22],fR:[.18,0,-.26]});
const SNAP=X(UPR,{hp:.1,cp:.06,cy:.45,ny:-.3,aR:[-.04,.14,1],fL:[.14,0,.36],fR:[.18,0,-.4],rp:.5});
const C_={
 L1:[X(QG,{cy:-.35,aR:[.2,-.15,.3]}),X(QG,{hy:.91,hp:.14,hw:-.1,cp:.06,cy:.6,ny:-.3,aR:[-.06,.04,1],fL:[.14,0,.44],fR:[.18,0,-.46],rp:.6}),0,{hand:1}],
 L2:[X(QG,{hy:.9,cy:.95,ny:-.4,aR:[-.52,.12,.42]}),X(QG,{hy:.9,hp:.12,cp:.02,cy:-.5,ny:.45,aR:[.34,.1,.94],fL:[.14,0,.46],fR:[.18,0,-.46],rp:.6}),0,{hand:1}],
 L3:[X(QG,{hy:.86,cy:-.75,cp:.15,aL:[.45,-.2,-.45],aR:[.1,-.1,.6]}),X(QG,{hy:.86,hp:.28,hw:0,cp:.12,cy:-.55,np:-.15,ny:.4,aL:[-.06,.02,1],aR:[.4,-.35,-.35],fL:[.14,0,.56],fR:[.2,0,-.55],rp:.8}),0,{hand:0}],
 SH:[X(QG,{hy:.88,hp:.1,cy:-.5,aR:[.25,-.4,.2]}),X(QG,{hy:.84,hp:.3,cp:.22,cy:.55,np:-.3,ny:-.3,aR:[-.08,-.08,1],fL:[.14,0,.5],fR:[.19,0,-.55],rp:.8}),0,{hand:1}],
 PM:[X(QG,{hy:.78,hp:.25,cp:.2,cy:-.2,...two([.3,-.35,.1],[.3,-.35,.1])}),X(QG,{hy:.84,hp:.36,hw:0,cp:.16,cy:0,np:-.35,ny:0,...two([-.12,.0,.98],[-.12,.06,.98]),fL:[.14,0,.6],fR:[.2,0,-.62],rp:.9}),0,{}],
 ZP:[X(UPR,{hy:.92,cy:-.2,aR:[.12,-.1,.55]}),SNAP,X(UPR,{cy:.35,ny:-.2,aR:[.1,.5,.72]}),{}],
 H1:[X(QG,{hy:.88,cy:-1.0,ny:.6,cp:.1,aR:[.55,.45,-.45]}),X(SNAP,{hy:.86,hp:.22,cy:.7,aR:[-.1,-.1,1],fL:[.14,0,.5],fR:[.2,0,-.5]}),X(SNAP,{cy:.8,aR:[-.25,-.4,.8]}),{}],
 SK:[X(UPR,{hy:.97,cp:-.16,np:-.28,aR:[.08,.98,.06]}),X(UPR,{hy:.9,hp:.16,cp:.2,cy:.3,np:.06,aR:[.0,-.42,.82],fL:[.14,0,.34],fR:[.2,0,-.36]}),0,{}],
 A1:[X(QG,{hy:.97,cy:-.6,aR:[.4,0,-.2],fL:[.12,.3,.15],fR:[.12,.2,-.25],lp:.6,rp:.8}),X(QG,{hy:.97,hp:.3,cy:.6,ny:-.3,aR:[-.05,-.12,1],fL:[.1,.36,.2],fR:[.12,.18,-.45],rp:.9}),X(QG,{hy:.97,fL:[.12,.25,.15],fR:[.14,.12,-.25]}),{hand:1}],
 A3:[X(TUCK,{hy:.97,cp:-.3,...two([.4,.2,.2],[.05,.98,.05])}),X(QG,{hy:.98,hp:.45,cp:.35,np:-.3,cy:.3,...two([.6,.2,-.3],[-.05,-.62,.72]),fL:[.1,.42,-.05],fR:[.12,.28,-.45],lp:.9,rp:1}),X(QG,{hy:.92}),{}],
 DA:[X(DASH,{aL:PKT,aR:[.35,-.3,-.4]}),X(QG,{hy:.8,hp:.32,cp:.06,cy:.75,ny:-.5,aR:[-.06,.02,1],fL:[.13,0,.66],fR:[.18,.02,-.7],rp:1}),0,{hand:1}],
 T:[X(QG,{hp:.2,aL:PKT,aR:[.25,.05,.5]}),X(QG,{hy:.88,hp:.3,cp:.16,np:-.3,cy:.3,ny:-.1,aL:PKT,aR:[-.08,.2,.95],fL:[.14,0,.5],fR:[.16,0,-.5],rp:.6}),0,{}],
 S:[X(QG,{hy:.88,cy:-.8,ny:.4,aR:[.4,-.65,-.4]}),X(QG,{hy:.9,hp:.12,cp:.04,cy:.5,ny:-.25,aR:[-.02,.0,.98],fL:[.14,0,.42],fR:[.18,0,-.42],rp:.4}),0,{}],
 B:[X(QG,{hy:.76,hp:.35,cy:-.6,aR:[.4,-.35,-.4]}),X(QG,{hy:.8,hp:.34,cp:.1,cy:.7,np:-.2,ny:-.5,aR:[-.06,.02,1],fL:[.13,0,.68],fR:[.18,0,-.72],rp:1}),0,{hand:1,gone:[7,13]}],
 U:[X(QG,{hy:.76,hp:.35,aR:[.4,-.3,-.4]}),X(DASH,{}),QG,{}]};
/* CHAIR: right hand on the backrest. aim is where the legs of the chair point, her right being -x. ride [from,to]: she is sitting on it, front: it stands before her */
const VG=VSTAND.hero,VC=VSTAND.civ,VB=X(KG,{hy:.93,hp:.04,hw:-.15,cy:-.1,ny:.12}),SHD=[-.42,-.3,-.86],DOWN=[-.08,-1,.02],SHLD=[.1,.02,1],SHG=[1,-.12,.12],SAG={hit:[-.6,-.5,.5],launch:[-.5,.5,.5],stagger:[-.35,-.85,.35]};
const SIT=P({hy:.532,hz:-.01,hp:-.06,cp:.06,cy:0,np:.02,ny:.05,aL:[.12,-.52,.42],aR:[.12,-.52,.42],fL:[.13,0,.5],fR:[.13,0,.46]}),LEGX=X(SIT,{hp:-.12,cp:.02,fL:[.08,0,.5],fR:[.0,.3,.66],rp:.5});
const Y_={
 L1:[X(VG,{hy:.9,cy:-.55,aR:[.2,-.12,.05],aL:[.05,-.1,.5]}),X(VG,{hy:.88,hp:.2,hw:-.1,cp:.08,cy:.42,ny:-.2,aR:[-.02,-.04,.86],aL:[.0,-.02,.66],fL:[.14,0,.46],fR:[.18,0,-.48],rp:.6}),0,{aim:[[-.08,.05,1],[0,-.02,1],[0,.05,1]]}],
 L2:[X(VG,{hy:.88,cy:-1.0,ny:.6,aR:[.7,.02,-.1],aL:[.1,-.1,.5]}),X(VG,{hy:.86,hp:.14,cp:.08,cy:.55,ny:-.35,aR:[-.05,-.06,.94],aL:[.3,-.3,.3],fL:[.14,0,.44],fR:[.18,0,-.46],rp:.6}),X(VG,{cy:1.0,ny:-.6,aR:[-.5,-.05,.6]}),{aim:[[-1,.12,-.3],[-.1,0,1],[1,-.05,.2]]}],
 L3:[X(VG,{hy:.99,hp:-.1,cp:-.35,np:.1,...two([-.06,.95,-.05],[-.06,.95,-.05])}),X(VG,{hy:.76,hp:.42,hw:0,cp:.4,cy:0,np:-.35,ny:0,...two([-.06,-.28,.84],[-.06,-.28,.84]),fL:[.14,0,.5],fR:[.2,0,-.52],rp:.8}),0,{aim:[[-.05,.4,-.9],[0,-.42,.9],[0,-.7,.7]]}],
 TR:[X(VG,{hy:.72,cy:-.9,ny:.5,cp:.3,aR:[.6,-.5,.1]}),X(VG,{hy:.62,hp:.35,cp:.3,cy:.45,np:-.45,ny:-.3,aR:[.0,-.52,.8],aL:[.6,-.1,-.2],fL:[.16,0,.5],fR:[.2,0,-.5],rp:.8}),X(VG,{hy:.7,cy:.9,aR:[-.4,-.5,.5]}),{aim:[[-1,-.25,.2],[-.1,-.1,1],[1,-.1,.4]]}],
 ST:[X(TUCK,{hy:.95,aL:[.5,.3,.1],aR:[.5,.3,.1]}),X(SIT,{hp:.05,cp:.12,aL:[.55,-.1,.2],aR:[.55,-.1,.2],fL:[.2,.05,.45],fR:[.2,.05,.45]}),LEGX,{ride:[3,33],rot:f=>({dy:f<14?.95*Math.sin(PI*Math.min(1,inv(1,14,f)*.86)):f<33?.18*(1-sm(inv(26,33,f))):0})}],
 KT:[X(VG,{hy:.9,hp:-.1,cp:-.1,aL:[.5,-.2,.2],aR:[.5,-.2,.2],fR:[.05,.4,.05],rp:.4}),X(ST.kF,{}),VB,{foot:1,front:1}],
 F1:[X(VB,{fR:[.05,.42,.15]}),X(ST.kF,{hy:.93}),0,{foot:1}],F2:[X(VB,{cy:.4,hw:.4,fR:[.1,.4,-.1]}),ST.kR,0,{foot:1}],
 F3:[X(TUCK,{hy:.88,hp:.2}),X(ST.kF,{hy:.96}),X(LAND,{hy:.7}),{foot:1,rot:spin(1,9,-1)}],
 FH:[X(VB,{hy:.8,hp:.15,fR:[.18,.25,-.2]}),X(ST.kR,{hy:.95,hw:.9,fR:[-.05,.8,1.05],aL:[.7,-.1,.1]}),0,{foot:1,rot:spin(2,12,-1,'yaw','i')}],
 H1:[X(VG,{hy:.84,cy:-1.1,ny:.6,aR:[.75,.05,-.2],aL:[.0,-.1,.6]}),X(VG,{hy:.82,hp:.2,cp:.12,cy:.7,ny:-.4,...two([-.2,-.02,.9],[-.04,.0,.96]),fL:[.16,0,.52],fR:[.2,0,-.55],rp:.7}),X(VG,{hy:.86,cy:1.1,ny:-.6,aR:[-.5,.1,.6]}),{aim:[[-1,.15,-.3],[-.05,.02,1],[1,.2,.1]],rot:spin(3,16,-1,'yaw','i')}],
 A1:[X(KA,{cy:.3,fR:[.05,.5,.1]}),X(ST.kF,{hy:.98}),KA,{foot:1}],
 A3:[X(TUCK,{hy:.97,cp:-.3,...two([-.05,.97,-.1],[-.05,.97,-.1])}),X(VG,{hy:.98,hp:.45,cp:.45,np:-.3,cy:0,hw:0,...two([-.05,-.5,.8],[-.05,-.5,.8]),fL:[.1,.42,-.05],fR:[.12,.28,-.45],lp:.9,rp:1}),X(VG,{hy:.92}),{aim:[[0,.4,-.9],[0,-.85,.5],[0,-.95,.3]]}],
 DA:[X(DASH,{}),P({hy:.42,hz:-.2,hp:-.75,cp:.35,np:.45,aL:[.5,-.5,-.4],aR:[.5,.1,-.1],fL:[.12,.12,.2],fR:[.05,.1,1.05],lp:.2,rp:-.3}),X(LAND,{hy:.6}),{foot:1,aim:[[-.4,.3,-.9],[-.5,.4,-.7],SHD]}],
 T:[X(VG,{hp:.2,...two([.2,-.05,.5],[.2,-.05,.5])}),X(VG,{hy:.84,hp:.4,cp:.18,np:-.45,...two([-.05,.08,.95],[-.05,.08,.95]),fL:[.14,0,.5],fR:[.16,0,-.5],rp:.6}),0,{aim:[SHD,SHD,SHD]}],
 S:[X(VG,{hy:.84,cy:-1.1,ny:.6,cp:.1,aR:[.7,.1,-.4],aL:[0,-.05,.7]}),X(VG,{hy:.86,hp:.2,cp:.1,cy:.75,ny:-.4,aR:[-.05,.05,.98],aL:[.45,-.35,-.3],fL:[.14,0,.48],fR:[.18,0,-.5],rp:.6}),VB,{aim:[[-.9,.2,-.5],[0,0,1],SHD]}],
 B:[X(SIT,{hp:.1,cp:.2,aL:[.4,-.4,-.2],aR:[.4,-.4,-.2],fR:[.12,.05,.3]}),X(SIT,{hp:-.25,cp:.15,np:.1,aL:[.42,-.62,-.12],aR:[.42,-.62,-.12],fL:[.1,.42,.86],fR:[.08,.5,.95],lp:-.2,rp:-.2}),X(SIT,{}),{ride:[1,42]}],
 GT:[VB,VB,0,{fn:f=>X(kRun(1/TAU,{lean:.6})(f*.42),{aR:[.1,-.5,.7]})}],
 U:[X(VG,{hy:.8,hp:.3,...two([.3,.6,-.2],[.2,.8,-.2])}),X(DASH,{}),VG,{aim:[[-.1,.5,-.9],[-.1,.5,-.9],SHD]}]};
const build=(id,T,idle)=>Object.fromEntries(Object.entries(T).map(([k,[w,h,rec,o]])=>{const m=CHARS[id].moves[k],e=m.s+m.a+m.r;let keys;
 if(o.fn){const e0=m.s+m.a;return[k,{pose:f=>mix(o.fn(Math.min(f,e0)),idle,sm(inv(e0,e0+Math.min(12,m.r),f))),o,m}]}
 if(o.air){const[a,b]=o.leap;keys=[[0,w],[a-1,w],[a+5,o.air,'o'],[b-5,o.air],[b,h,'i'],[b+10,h],[e,idle]]}
 else if(!h)keys=[[0,w],[m.s,w],[m.s+m.a,w],[e,rec||idle]];
 else{const s0=o.late||0;keys=[[0,w],[s0+(m.s-s0)*.62,w],[m.s,h,'i'],[m.s+m.a+Math.min(3,m.r*.2),h],[m.s+m.a+m.r*.6,rec||h],[e,idle]]}
 return[k,{pose:track(keys),o,m}]}));
/* GUITAR. play: it hangs across the body and the left hand is on the neck (a: where on the chest the sound hole sits); otherwise it is held by the neck in the right hand and aim is where its body points */
const RG=RSTAND.hero,RC=RSTAND.civ,TRAIL=[-.35,-.45,-.82],STR=(k,o={})=>({aR:[lerp(.12,-.1,k),lerp(.1,-.92,k),lerp(.56,.34,k)],...o});
const SLIDE=P({hy:.5,hz:-.05,hp:-.3,cp:-.3,cy:.1,np:-.3,ny:.1,nr:.12,aL:[.5,-.05,.52],aR:[-.1,-.7,.46],fL:[.2,.03,-.36],fR:[.2,.03,-.4],lp:1.2,rp:1.2});
const O_={
 L1:[X(RG,{hy:.9,cy:.5,ny:-.3,aL:[.2,-.35,.5]}),X(RG,{hy:.88,hp:.2,hw:-.1,cp:.08,cy:-.35,ny:.3,aL:[-.12,-.1,.98],aR:[.12,-.72,.2],fL:[.14,0,.48],fR:[.18,0,-.48],rp:.6}),0,{play:1,a:[-.12,-.2,.12],z:[-1,.2,.1]}],
 L2:[X(RG,{hy:.9,cp:-.12,np:-.1,cy:-.2,...STR(0,{aR:[.2,.5,.35]})}),X(RG,{hy:.88,hp:.16,cp:.12,cy:-.12,ny:.4,np:-.1,...STR(1),fL:[.15,0,.4],fR:[.19,0,-.38],rp:.4}),0,{play:1}],
 L3:[X(RG,{hy:.8,hp:.2,cy:-.9,ny:.5,cp:.25,...two([-.35,-.75,.3],[.3,-.85,-.1])}),X(RG,{hy:.95,hp:-.02,cp:-.12,cy:.5,ny:-.3,np:-.1,...two([-.1,.1,.85],[-.05,.02,.95]),fL:[.14,0,.42],fR:[.18,0,-.44],rp:.6}),X(RG,{hy:.98,cp:-.25,cy:.9,ny:-.5,...two([-.1,.8,.4],[-.15,.75,.5])}),{aim:[[-.5,-.75,-.4],[0,.2,1],[.3,1,-.2]]}],
 KK:[X(RG,{hy:.9,cp:.1,fR:[.12,.25,-.3],rp:.8}),X(RG,{hy:.9,hp:-.14,cp:.05,hw:.25,fL:[.1,0,-.05],fR:[.0,.2,.92],rp:-.1,np:.2}),0,{play:1,foot:1}],
 RF:[RG,RG,0,{play:1,fn:f=>{const k=.5+.5*Math.sin(f*1.45),u=inv(0,8,f),b=Math.sin(f*.36);return mix(RG,X(RG,{hy:.9+.02*Math.abs(b),hp:-.05,cp:-.2,cy:-.2+.12*Math.sin(f*.7),np:-.2+.22*k,nr:.16*b,ny:.05,...STR(k),aL:[.44,-.3+.12*Math.sin(f*.5),.5],fL:[.15,.12*Math.max(0,b),.22+.16*b],fR:[.19,.12*Math.max(0,-b),-.2-.16*b],lp:.3,rp:.5}),u)}}],
 SM:[X(RG,{hy:.99,hp:-.1,cp:-.35,np:.1,...two([-.06,.95,-.05],[-.06,.95,-.05])}),X(RG,{hy:.74,hp:.42,hw:0,cp:.4,cy:0,np:-.35,ny:0,...two([-.06,-.28,.84],[-.06,-.28,.84]),fL:[.14,0,.5],fR:[.2,0,-.52],rp:.8}),0,{aim:[[-.05,.4,-.9],[0,-.42,.9],[0,-.6,.8]]}],
 H1:[X(RG,{hy:.84,cy:-1.1,ny:.6,aR:[.7,.02,-.2],aL:[.0,-.1,.6]}),X(RG,{hy:.82,hp:.2,cp:.12,cy:.7,ny:-.4,...two([-.2,-.02,.9],[-.04,.0,.96]),fL:[.16,0,.52],fR:[.2,0,-.55],rp:.7}),X(RG,{hy:.86,cy:1.1,ny:-.6,aR:[-.5,.1,.6]}),{aim:[[-1,.15,-.3],[-.05,.02,1],[1,.2,.1]],rot:spin(3,16,-1,'yaw','i')}],
 A1:[X(KA,{cy:.2,...PLAY,fR:[.05,.5,.1]}),X(ST.kF,{hy:.98,...PLAY}),X(KA,PLAY),{play:1,foot:1}],
 A3:[X(TUCK,{hy:.97,cp:-.3,...two([-.05,.97,-.1],[-.05,.97,-.1])}),X(RG,{hy:.98,hp:.45,cp:.45,np:-.3,cy:0,hw:0,...two([-.05,-.5,.8],[-.05,-.5,.8]),fL:[.1,.42,-.05],fR:[.12,.28,-.45],lp:.9,rp:1}),X(RG,{hy:.92}),{aim:[[0,.4,-.9],[0,-.85,.5],[0,-.95,.3]]}],
 DA:[X(DASH,{...PLAY,aL:[.1,-.3,.7]}),X(RG,{hy:.78,hp:.42,cp:.1,cy:-.3,np:-.4,ny:.2,aL:[-.12,-.05,.98],aR:[.1,-.7,.15],fL:[.13,0,.66],fR:[.18,.02,-.7],rp:1}),0,{play:1,a:[-.12,-.2,.12],z:[-1,.2,.1]}],
 T:[X(RG,{hp:.2,...two([.2,-.05,.5],[.2,-.05,.5])}),X(RG,{hy:.86,hp:.36,cp:.18,np:-.4,...two([-.05,.08,.95],[-.05,.08,.95]),fL:[.14,0,.5],fR:[.16,0,-.5],rp:.6}),0,{back:1}],
 S:[X(RG,{hy:.92,hp:-.05,cp:-.2,cy:-.25,np:-.12,aL:[.44,-.25,.52],aR:[.25,.92,.15]}),X(RG,{hy:.84,hp:.18,cp:.14,cy:-.1,ny:.4,np:-.15,...STR(1.05),fL:[.16,0,.42],fR:[.2,0,-.42],rp:.4}),0,{play:1}],
 B:[X(RG,{hy:.72,hp:.3,cp:.1}),X(RG,{}),0,{play:1,fn:f=>X(SLIDE,{hp:lerp(.35,-.3,sm(inv(3,11,f))),hy:lerp(.8,.5,sm(inv(1,8,f))),...STR(.5+.5*Math.sin(f*1.2)),nr:.12*Math.sin(f*.5)})}],
 U:[X(RG,{hy:.8,hp:.3,...two([.3,.6,-.2],[.2,.8,-.2])}),X(DASH,{}),RG,{aim:[[-.1,.5,-.9],[-.1,.5,-.9],TRAIL]}]};
/* CHRISTMAS TREE. lash: how the string of lights goes out (see mkPose in tree.js) · box: from which frame to which a present is in both hands (from contact: +) */
const EG=ESTAND.hero,EC=ESTAND.civ,OPEN={aL:[.8,-.12,.12],aR:[.8,-.12,.12]},CARRY=both([-.05,-.52,.42],{}),STOMP=P({hy:.99,hp:.02,cp:.02,np:0,aL:[.78,-.34,.08],aR:[.78,-.34,.08],fL:[.07,0,.02],fR:[.07,0,-.02]});
const E_={
 L1:[X(EG,{hy:.9,cy:-.75,ny:.6,aR:[.72,.18,-.35],aL:[.1,-.25,.55]}),X(EG,{hy:.86,hp:.16,cy:.6,cp:.06,ny:-.35,aR:[.02,.02,.98],aL:[.5,-.4,-.25],fL:[.14,0,.46],fR:[.18,0,-.46],rp:.55}),X(EG,{hy:.88,cy:.85,ny:-.5,aR:[-.35,-.05,.75]}),{lash:{a:[-2.7,.1],el:.03}}],
 L2:[X(EG,{hy:.88,cy:.85,ny:-.5,aR:[-.45,.12,.55]}),X(EG,{hy:.87,hp:.12,cy:-.35,ny:.3,aR:[.45,.02,.85],aL:[.55,-.3,-.1],fR:[.14,0,.42],fL:[.18,0,-.42],lp:.5}),X(EG,{hy:.88,cy:-.75,ny:.5,aR:[.9,.05,.1]}),{lash:{a:[2.6,-.2],el:.02}}],
 L3:[X(EG,{hy:.97,hp:-.12,cp:-.3,cy:-.4,ny:.2,np:.05,aR:[.15,.95,-.2],aL:[.3,.1,.6]}),X(EG,{hy:.8,hp:.38,cp:.3,cy:.35,np:-.3,ny:-.1,aR:[-.02,-.18,.95],aL:[.5,-.3,-.4],fL:[.15,0,.52],fR:[.2,0,-.5],rp:.75}),0,{lash:{v:1,a:[2.75,-.16]}}],
 TW:[X(EG,{hy:.9,cy:-.7,ny:.5,aR:[.6,.4,-.4],aL:[0,-.2,.6]}),X(EG,{hy:.86,hp:-.1,cp:-.12,cy:.1,...two([-.12,-.12,.62],[-.05,-.05,.72]),fL:[.17,0,.42],fR:[.2,0,-.36],rp:.3}),0,{lash:{a:[-2.2,0],el:.03,wrap:1},fn:f=>{const q=f<10?0:1,j=q*Math.sin(f*2.3);return f<10?mix(E_.TW[0],E_.TW[1],E.i(inv(4,10,f))):X(E_.TW[1],{cr:.03*j,hp:-.1-.1*sm(inv(10,28,f)),aR:[-.05,-.05+.03*j,lerp(.72,.45,sm(inv(10,28,f)))],aL:[-.12,-.12-.03*j,lerp(.62,.35,sm(inv(10,28,f)))]})}}],
 GS:[X(EG,{hy:.98,hp:-.12,cp:-.38,np:.1,hw:0,cy:0,ny:0,...two([-.02,.95,-.1],[-.02,.95,-.1])}),X(EG,{hy:.74,hp:.42,cp:.42,hw:0,cy:0,np:-.35,ny:0,...two([-.03,-.32,.84],[-.03,-.32,.84]),fL:[.15,0,.5],fR:[.2,0,-.52],rp:.8}),0,{box:[2,3]}],
 GB:[X(EG,{hy:.84,hp:.12,cp:.15,cy:-.45,ny:.35,hw:0,...two([-.02,-.42,.34],[-.02,-.42,.34])}),X(EG,{hy:.86,hp:.24,cp:.12,cy:0,ny:0,hw:0,np:-.2,...two([-.03,-.02,.95],[-.03,-.02,.95]),fL:[.14,0,.46],fR:[.18,0,-.48],rp:.6}),0,{box:[2,0]}],
 H1:[X(EG,{hy:.82,hp:.05,cy:-1.15,ny:.8,aR:[.75,.1,-.45],aL:[.2,-.1,.55]}),X(EG,{hy:.82,hp:.18,cp:.1,cy:.7,ny:-.4,aR:[.05,.02,.98],aL:[.8,-.1,-.2],fL:[.18,0,.54],fR:[.22,0,-.55],rp:.7}),X(EG,{hy:.85,cy:1.15,ny:-.7,aR:[-.5,.12,.6],aL:[.85,0,-.2]}),{lash:{a:[-4.6,.75],el:.0},rot:spin(3,16,-1,'yaw','i')}],
 A1:[X(KA,{cy:-.7,aR:[.4,.75,-.3],aL:[.5,.1,.2]}),X(KA,{hy:.95,hp:.25,cp:.2,cy:.55,aR:[0,-.25,.95],aL:[.7,.1,-.3]}),KA,{lash:{v:1,a:[2.5,-.42]}}],
 A3:[X(TUCK,{hy:.97,cp:-.35,...two([-.02,.95,-.1],[-.02,.95,-.1])}),X(EG,{hy:.98,hp:.42,cp:.45,np:-.3,hw:0,cy:0,ny:0,...two([-.03,-.55,.72],[-.03,-.55,.72]),fL:[.12,.42,-.05],fR:[.14,.28,-.45],lp:.9,rp:1}),X(EG,{hy:.92}),{box:[2,7]}],
 // the star goes first
 DA:[X(DASH,{...OPEN}),X(DASH,{hy:.76,hp:.98,cp:.32,np:.1,ny:0,cy:0,aL:[.5,-.3,-.75],aR:[.5,-.3,-.75],fL:[.14,0,.5],fR:[.16,.05,-.75],rp:1.1}),0,{}],
 T:[X(EG,{hy:.92,cy:-.5,aR:[.7,.3,-.2],aL:[.3,0,.5]}),X(EG,{hy:.86,hp:.3,cp:.15,cy:.2,np:-.3,...two([.1,.05,.9],[-.02,.05,.95]),fL:[.14,0,.5],fR:[.18,0,-.5],rp:.6}),0,{lash:{a:[-2.4,0],el:.02,wrap:1}}],
 S:[X(EG,{hy:.8,hp:.25,cp:.25,cy:-.5,hw:0,ny:.4,...two([-.02,-.55,.3],[-.02,-.55,.3])}),X(EG,{hy:.92,hp:.05,cp:-.1,cy:.1,hw:0,ny:0,...two([0,.32,.85],[0,.32,.85]),fL:[.15,0,.42],fR:[.19,0,-.42],rp:.6}),0,{box:[2,0]}],
 B:[X(EG,{hy:.76,hp:.2,cp:.25,np:.2,cy:-.6,aR:[-.1,-.2,.5],aL:[-.1,-.35,.45]}),X(EG,{hy:.97,hp:-.03,hw:0,cp:-.12,cy:0,np:-.2,ny:0,aR:[.7,.42,.15],aL:[.85,.08,.0],fL:[.12,0,.05],fR:[.12,0,-.05]}),0,{spin:1,rot:spin(9,30,-2,'yaw','s')}],
 U:[X(EG,{hy:.8,hp:.3,...OPEN}),X(DASH,{}),EG,{}]};
/* needle direction during a move, same beats as the pose */
const aimAt=(q,f,G=GUARD)=>{const a=q.o.aim,m=q.m,s=m.s,e=s+m.a,L=(x,y,u)=>x.map((v,i)=>lerp(v,y[i],u));return f<s*.6?a[0]:f<s?L(a[0],a[1],E.i(inv(s*.6,s,f))):f<e+4?L(a[1],a[2],E.o(inv(s,e+4,f))):L(a[2],G,sm(inv(e+4,e+m.r*.8,f)))};
const MOVES={kite:build('kite',K,KG),anvil:build('anvil',A,AG),spindle:build('spindle',N,SG),gong:build('gong',G_,MS),top:build('top',T_,TG),coil:build('coil',C_,QG),chair:build('chair',Y_,VG),guitar:build('guitar',O_,RG),tree:build('tree',E_,EG)};

const kHit=[X(KG,{hy:.9,hp:-.15,cp:-.5,cy:.5,np:-.55,aL:[.6,-.2,.3],aR:[.65,-.4,.1]}),X(KG,{hy:.78,hz:-.15,hp:.3,cp:.65,cy:-.3,np:.35,aL:[.35,-.5,.5],aR:[.35,-.5,.5]})];
const aHit=[X(AG,{hy:.8,hp:-.25,cp:-.45,cy:.35,np:-.6,nr:.3,aL:[.8,.1,.3],aR:[.8,.1,.3]}),X(AG,{hy:.76,hp:.1,cp:.45,cy:-.35,np:.3,aL:[.5,-.4,.4],aR:[.55,-.5,.3]})];
const SET={
 kite:{hit:kHit,fold:X(KNEE,{hy:.74,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.2,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),guard:X(KG,{hy:.78,cp:.32,cy:-.1,np:.05,aL:[-.32,.06,.42],aR:[-.32,.12,.46]}),daze:X(KNEE,{hy:.66,cp:.5}),charge:X(KG,{hy:.76,hp:.05,cp:-.08,cy:0,hw:0,ny:0,np:-.2,aL:[.42,-.6,.2],aR:[.42,-.6,.2],fL:[.24,0,.1],fR:[.24,0,-.1]}),
  win:X(CS,{hy:.98,cp:-.08,np:-.12,ny:.35,aR:[-.1,.95,.05],aL:[.35,-.6,.1]}),jump:TUCK,up:X(KS,{hy:1,aL:[.4,.4,.2],aR:[.4,.4,.1],fL:[.1,.02,.05],fR:[.1,.2,-.15],lp:1,rp:1})},
 anvil:{hit:aHit,fold:X(AG,{hy:.72,hp:.55,cp:.7,np:.4,aL:[-.2,-.5,.4],aR:[-.2,-.5,.4]}),guard:X(AG,{hy:.8,hp:.12,cp:.28,np:.08,aL:[-.42,0,.55],aR:[-.42,.02,.55]}),daze:X(AG,{hy:.68,hp:.3,cp:.5,np:.4,aL:[.3,-.85,.3],aR:[.3,-.85,.3]}),charge:X(AG,{hy:.78,hp:.05,cp:-.1,np:-.2,aL:[.5,-.6,.25],aR:[.5,-.6,.25]}),
  win:X(AS,{hy:.97,cp:-.18,np:-.25,aL:[.55,.62,.2],aR:[.55,.62,.2]}),jump:X(AG,{...legsUp,aL:[.5,.1,.3],aR:[.5,.1,.3]}),up:X(AG,{hy:1,cp:-.15,aL:[.4,.4,.3],aR:[.4,.4,.3],fL:[.2,-.05,-.1],fR:[.2,-.05,-.3],lp:1,rp:1})}};
SET.spindle={hit:[X(SG,{hy:.92,hp:-.15,cp:-.5,cy:.4,np:-.5,aL:[.65,-.1,.3],aR:[.7,-.2,.1]}),X(SG,{hy:.82,hz:-.14,hp:.28,cp:.6,cy:-.3,np:.35,aL:[.35,-.5,.45],aR:[.45,-.4,.3]})],fold:X(KNEE,{hy:.78,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.2,-.35,.4],aR:[.2,-.5,.3],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(SG,{hy:.84,cp:.2,cy:-.1,np:0,ny:.1,aL:[.12,.12,.62],aR:[.12,-.22,.6]}),daze:X(KNEE,{hy:.7,cp:.5,aR:[.3,-.6,.3]}),charge:X(SG,{hy:.86,cp:-.08,cy:0,hw:0,ny:0,np:-.2,aL:[.6,-.1,.35],aR:[.35,-.1,.5],fL:[.2,0,.1],fR:[.2,0,-.1]}),
 win:X(KS,{hy:.985,cp:-.06,np:-.05,ny:.3,cy:.15,aL:[-.12,-.12,.5],aR:[.35,-.1,.35]}),jump:X(TUCK,{aR:[.4,-.1,.3],aL:[.4,-.1,.2]}),up:X(KS,{hy:1,aL:[.5,.4,.1],aR:[.45,.2,.2],fL:[.1,.02,.05],fR:[.1,.2,-.15],lp:1,rp:1})};
SET.gong={hit:[X(MS,{hy:.9,hp:-.15,cp:-.45,cy:.4,np:-.5,aL:[.4,-.1,.4],aR:[.6,-.3,.1]}),X(MS,{hy:.8,hz:-.14,hp:.3,cp:.6,cy:-.3,np:.35,aL:[.2,-.45,.5],aR:[.3,-.5,.45]})],fold:X(KNEE,{hy:.75,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.1,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(MS,{hy:.85,hp:.08,cp:.26,cy:.15,np:.08,ny:-.1,aL:[-.24,.1,.6],aR:[-.3,.14,.42]}),daze:X(KNEE,{hy:.68,cp:.5}),charge:X(MS,{hy:.84,hp:.04,cp:.05,cy:0,hw:0,ny:0,np:-.1,aL:[-.2,.02,.52],aR:[-.3,.05,.42],fL:[.24,0,.08],fR:[.24,0,-.08]}),
 win:X(MC,{hy:.985,cp:-.1,np:-.14,ny:.25,aL:[-.05,-.3,.5],aR:[.12,.95,.02]}),jump:X(TUCK,{aL:[-.05,-.1,.6],aR:[-.1,-.05,.5]}),up:X(MS,{hy:1,fL:[.1,.02,.05],fR:[.1,.25,-.15],lp:1,rp:1})};
SET.top={hit:[X(TG,{hy:.86,hp:-.15,cp:-.45,cy:.4,np:-.5,aL:[.6,-.1,.3],aR:[.7,-.2,.1]}),X(TG,{hy:.76,hz:-.14,hp:.3,cp:.6,cy:-.3,np:.35,aL:[.35,-.45,.5],aR:[.4,-.5,.4]})],fold:X(KNEE,{hy:.74,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.1,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(TG,{hy:.76,hp:.1,cp:.34,cy:0,np:.22,ny:0,aL:[-.3,.1,.46],aR:[-.3,.16,.5]}),daze:X(KNEE,{hy:.66,cp:.5}),charge:X(PROP,{hy:.74,hp:.04,cp:-.04,np:-.1,aL:[.6,-.45,.2],aR:[.6,-.45,.2],fL:[.24,0,.06],fR:[.24,0,-.06],lp:0,rp:0}),
 win:X(TC,{hy:.98,cp:-.06,cy:.3,np:-.04,ny:-.1,aR:[.3,.86,.14],aL:[.42,-.55,-.05],fL:[.16,0,.14],fR:[.18,0,-.14]}),jump:X(TUCK,{aL:[.75,.0,.2],aR:[.75,.0,.2]}),up:X(TG,{hy:1,aL:[.6,.35,.1],aR:[.6,.35,.1],fL:[.08,.02,.05],fR:[.08,.2,-.12],lp:1.1,rp:1.1})};
const tRise=track([[0,TC],[.35,X(TC,{cp:.12,np:.14,ny:-.12,aR:[-.05,-.12,.62]})],[.75,X(TC,{cp:.08,np:.1,ny:-.12,aR:[-.05,-.02,.64]})],[.98,X(TC,{hy:.9,hp:.1,cp:.3,np:.2,aL:[-.15,-.2,.42],aR:[-.15,-.14,.42],fL:[.1,0,.06],fR:[.1,0,-.06]}),'i'],[1.35,X(PEG,{hy:.99})],[1.7,X(PROP,{hy:.97})],[2.0,PROP],[2.2,X(LAND,{hy:.56,aL:[.7,.1,-.3]}),'i'],[2.6,TG]]);
SET.coil={hit:[X(QG,{hy:.92,hp:-.15,cp:-.45,cy:.4,np:-.5,aL:[.55,-.2,.3],aR:[.65,-.2,.1]}),X(QG,{hy:.82,hz:-.14,hp:.3,cp:.6,cy:-.3,np:.35,aL:[.3,-.5,.5],aR:[.4,-.5,.4]})],fold:X(KNEE,{hy:.76,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.1,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(QG,{hy:.88,hp:.06,cp:.12,cy:.35,np:.02,ny:-.3,aL:PKT,aR:[-.34,.26,.5],fL:[.14,0,.26],fR:[.2,0,-.34]}),daze:X(KNEE,{hy:.7,cp:.5}),charge:X(QG,{hy:.93,hp:0,hw:0,cp:-.1,cy:0,np:-.16,ny:0,aL:[.5,-.62,.18],aR:[.5,-.62,.18],fL:[.2,0,.05],fR:[.2,0,-.05]}),
 win:X(QC,{hy:.985,cp:-.12,np:-.2,cy:.1,aL:PKT,aR:[-.3,.3,.36]}),jump:X(TUCK,{aL:[.3,-.6,0],aR:[.55,.0,.2]}),up:X(QG,{hy:1,fL:[.1,.02,.05],fR:[.1,.22,-.14],lp:1,rp:1})};
/* a yawn, a snap of the fingers, and the sky does the rest */
const FNG=X(QC,{cp:.02,np:.06,ny:0,aL:PKT,aR:[-.06,.12,.62]}),JOLT=X(QG,{hy:.985,hp:0,hw:0,cp:-.24,cy:0,np:-.34,ny:0,aL:[.55,-.5,.12],aR:[.55,-.44,.12],fL:[.16,0,.05],fR:[.16,0,-.05]});
const cRise=track([[0,QC],[.35,FNG],[.86,FNG],[.95,X(FNG,{cp:.1,aR:[.02,.0,.7]}),'i'],[1.02,X(FNG,{cp:.1,aR:[.02,.0,.7]})],[1.1,JOLT,'o'],[1.75,JOLT],[2.05,X(QG,{hy:.9,cp:.24,np:.26,ny:0})],[2.3,X(QG,{hy:.93,cp:.1,np:.06})],[2.6,QG]]);
SET.chair={hit:[X(VG,{hy:.92,hp:-.15,cp:-.45,cy:.4,np:-.5,aL:[.55,-.2,.3],aR:[.65,-.2,.1]}),X(VG,{hy:.82,hz:-.14,hp:.3,cp:.6,cy:-.3,np:.35,aL:[.3,-.5,.5],aR:[.4,-.5,.4]})],fold:X(KNEE,{hy:.76,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.1,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(VG,{hy:.84,hp:.1,hw:-.1,cp:.2,cy:-.05,np:.02,ny:.05,aL:[.0,-.12,.62],aR:[.0,-.08,.58],fL:[.14,0,.26],fR:[.2,0,-.34]}),daze:X(KNEE,{hy:.7,cp:.5}),charge:SIT,win:X(LEGX,{aR:[-.12,.12,.4],aL:[.02,-.5,.5],np:.02,nr:-.1}),jump:X(TUCK,{aL:[.4,-.3,.2],aR:[.3,.0,.3]}),up:X(VG,{hy:1,fL:[.1,.02,.05],fR:[.1,.22,-.14],lp:1,rp:1})};
/* she sits down on it, the ring does its work, and she is up again swinging */
const vRise=track([[0,VC],[.32,X(VC,{hy:.9,hp:.12})],[.55,SIT],[.8,X(SIT,{aR:[-.05,.1,.6],np:.1})],[.98,X(SIT,{aR:[.1,.92,.12],cp:-.1,np:-.25}),'o'],[1.2,X(SIT,{cp:-.2,np:-.35,aL:[.75,.1,.1],aR:[.75,.1,.1],fL:[.16,.12,.4],fR:[.16,.12,.4]})],[1.8,X(SIT,{cp:-.2,np:-.35,aL:[.78,.16,.1],aR:[.78,.16,.1],fL:[.16,.14,.42],fR:[.16,.14,.42]})],[1.98,X(SIT,{hp:.3,cp:.3})],[2.1,X(TUCK,{hy:.95,aL:[.2,.8,-.1],aR:[.1,.95,-.1]}),'o'],[2.25,Y_.L3[1],'i'],[2.38,Y_.L3[1]],[2.6,VG]]);
SET.guitar={hit:[X(RG,{hy:.92,hp:-.15,cp:-.45,cy:.4,np:-.5,aL:[.55,-.2,.3],aR:[.6,-.3,.2]}),X(RG,{hy:.82,hz:-.14,hp:.3,cp:.6,cy:-.3,np:.35,aL:[.3,-.5,.5],aR:[.4,-.5,.4]})],fold:X(KNEE,{hy:.76,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.1,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(RG,{hy:.86,hp:.08,hw:-.05,cp:.18,cy:0,np:.04,ny:0,aL:[.05,-.22,.6],aR:[.36,-.16,.56],fL:[.14,0,.26],fR:[.2,0,-.34]}),daze:X(KNEE,{hy:.7,cp:.5}),charge:X(RG,{hy:.92,hw:0,cp:-.16,np:-.2,ny:0,aL:[.46,-.2,.5],fL:[.2,0,.06],fR:[.2,0,-.06]}),
 win:X(RC,{hy:.985,hr:.04,cp:-.04,np:.1,ny:.12,nr:.12,aL:[.4,-.86,.16],aR:[-.06,.46,.38],fL:[.12,0,.04],fR:[.02,.02,.2],rp:.9}),jump:X(TUCK,{aL:[.5,-.1,.2],aR:[.5,-.3,-.1]}),up:X(RG,{hy:1,aL:[.5,.3,.2],aR:[.5,-.3,-.1],fL:[.1,.02,.05],fR:[.1,.22,-.14],lp:1,rp:1})};
/* off the back, one soft chord, and everything it touches turns to wood and light */
const RP_=X(RC,{...PLAY,np:.22,cp:.06,ny:-.05}),RUP=X(RG,{hy:.985,hp:-.08,hw:0,cp:-.3,cy:0,np:-.36,ny:0,aL:[.46,-.2,.5],fL:[.12,0,.02],fR:[.12,.02,-.06],lp:.5,rp:.6});
const rRise=track([[0,RC],[.28,X(RC,{aL:[.35,.1,.1],aR:[.3,-.6,-.1],np:.1})],[.55,RP_],[.82,X(RP_,STR(0))],[.96,X(RP_,STR(1)),'i'],[1.1,RUP,'o'],...[1.25,1.4,1.55,1.7].map((t,i)=>[t,X(RUP,STR(i%2?.1:.9))]),[1.95,X(RG,{hp:-.05,cp:-.22,np:-.15,aL:[.44,-.25,.52],aR:[.25,.92,.15]})],[2.12,X(RG,{hp:-.05,cp:-.24,np:-.15,aL:[.44,-.25,.52],aR:[.25,.95,.1]})],[2.24,O_.S[1],'i'],[2.4,O_.S[1]],[2.6,RG]]);
SET.tree={hit:[X(EG,{hy:.92,hp:-.15,cp:-.45,cy:.4,np:-.5,aL:[.75,.05,.2],aR:[.8,-.05,.1]}),X(EG,{hy:.82,hz:-.14,hp:.3,cp:.6,cy:-.3,np:.35,aL:[.45,-.4,.45],aR:[.5,-.4,.4]})],fold:X(KNEE,{hy:.76,hz:-.2,hp:.6,cp:.8,np:.45,aL:[-.1,-.35,.4],aR:[-.2,-.4,.4],fL:[.16,0,.2],fR:[.18,0,-.1]}),
 guard:X(EG,{hy:.8,hp:.12,hw:0,cp:.32,cy:0,np:.3,ny:0,aL:[-.28,.04,.5],aR:[-.24,.1,.54],fL:[.14,0,.2],fR:[.18,0,-.24]}),daze:X(KNEE,{hy:.7,cp:.5}),charge:X(STOMP,{hy:.96,cp:-.1,np:-.18,aL:[.62,-.6,.1],aR:[.62,-.6,.1]}),
 win:X(STOMP,{np:-.06,ny:.1}),jump:X(TUCK,{aL:[.7,.05,.1],aR:[.7,.05,.1]}),up:X(EG,{hy:1,aL:[.7,.3,.1],aR:[.7,.3,.1],fL:[.1,.02,.05],fR:[.1,.22,-.14],lp:1,rp:1})};
/* the parcel is let go, the branches grow up from the ground, and the star is the last thing to arrive */
const EB=X(EC,{cp:-.02,...CARRY}),EUP=X(STOMP,{cp:-.12,np:-.34});
const eRise=track([[0,EB],[.4,EB],[.72,X(EB,{cp:-.1,np:-.32})],[.96,X(EC,{hy:.99,cp:-.22,np:-.42,...both([-.02,.9,.2],{})}),'i'],[1.15,X(EUP,both([.7,.45,.1],{})),'o'],[1.5,EUP],[1.98,X(EUP,{np:-.42})],[2.08,X(STOMP,{hy:.9,cp:.12,np:.24,aL:[.7,-.5,.1],aR:[.7,-.5,.1]}),'i'],[2.28,X(STOMP,{hy:1,cp:-.12,np:-.12,aL:[.85,.3,.1],aR:[.85,.3,.1]}),'o'],[2.6,EG]]);
const GP={tree:EG,guitar:RG,kite:KG,anvil:AG,spindle:SG,gong:MS,top:TG,coil:QG,chair:VG};
const WAI={hy:.99,cp:.12,np:.22,cy:0,ny:0,aL:[-.3,-.02,.44],aR:[-.3,-.02,.44]};
const gRise=track([[0,MC],[.3,MC],[.62,X(MC,WAI)],[.92,X(MC,WAI)],[1.08,X(MC,{hy:.99,cp:-.25,np:-.3,aL:[.75,-.2,.2],aR:[.75,-.1,.2]}),'o'],[1.45,X(MC,{hy:.99,cp:-.25,np:-.3,aL:[.78,-.15,.2],aR:[.78,-.05,.2]})],[1.75,X(MS,{hy:.88,cy:.3,ny:-.1,aL:[-.18,.1,.74],aR:[.7,.2,.05]})],[1.95,X(MS,{hy:.86,cy:.75,ny:-.4,aL:[-.12,.08,.8],aR:[-.38,.1,.74]}),'i'],[2.15,X(MS,{hy:.88,cy:.7,aL:[-.1,.08,.8],aR:[-.2,.1,.8]})],[2.6,MS]]);
const sRise=track([[0,SC],[.35,X(SC,{cp:.2,np:.15,aR:[-.2,.02,.5]})],[.75,X(SC,{cp:.1,np:.05,aR:[-.12,.15,.5]})],[1.0,X(KS,{hy:.99,cp:-.2,np:-.3,aR:[.12,.92,.15],aL:[.5,-.6,0]}),'o'],[1.3,RISE],[2.0,RISE],[2.25,X(LAND,{hy:.6,aR:[.5,.1,.2]}),'i'],[2.6,SG]]);
const kRise=track([[4.0,X(CS,{aR:[-.2,-.25,.5],np:.3})],[4.6,X(CS,{hy:.97,cp:.05,aR:[-.22,-.08,.55],np:.22})],[4.95,X(CS,{hy:.98,cp:-.25,np:-.3,aR:[.1,.9,.2],aL:[.4,-.7,-.1]}),'o'],[5.25,RISE],[6.2,RISE],[6.45,X(KC,{hy:.6}),'i'],[6.75,KC],[7.1,KG]]);
const aRise=track([[-1.6,AS],[-1.1,X(AG,{hy:.93,hp:0,cp:.06,np:.04,aL:[-.3,-.12,.86],aR:[.34,-.8,.1]})],[-.28,X(AG,{hy:.93,hp:0,cp:.08,np:.06,aL:[-.3,-.12,.86],aR:[.34,-.8,.1]})],[0,X(AG,{hy:.92,hp:-.1,cp:-.3,np:-.35,aL:[.72,.12,.3],aR:[.82,-.15,.05]}),'o'],[.85,X(AG,{hy:.94,hp:-.1,cp:-.34,np:-.4,aL:[.76,.16,.25],aR:[.86,-.05,.05]})],[1.12,X(AG,both([.6,-.02,.55],{cp:-.15,np:-.1}))],[1.35,X(AG,both([-.34,-.1,.74],{hp:.1,cp:.2,np:-.15})),'i'],[1.8,X(AG,both([-.34,-.12,.74],{hp:.1,cp:.2,np:-.2}))],[2.3,AG]]);
/* who the intro shows first (0) and second (1): the heavier one leads, Kite always follows */
/* who is introduced first: one list, so two heroes can never both claim the same turn */
export const slot=(id,foe)=>{const Q=['anvil','spindle','coil','gong','chair','guitar','tree','top','kite'];return id===foe?+(id==='kite'):+(Q.indexOf(id)>Q.indexOf(foe))};
/* The opening, seconds within a hero's own segment: walk in, look at the ring, change, hold a pose. The change itself keeps the clock it was drawn to (tS, tA, tK). In a mirror match both go through it together, twice, so whoever is on show is always the one doing it. */
export const WALK=1.35,POSE=3.85;
const clock=ks=>s=>{let i=0;while(i<ks.length-2&&ks[i+1][0]<=s)i++;const[a,x]=ks[i],[b,y]=ks[i+1];return s>=ks.at(-1)[0]?ks.at(-1)[1]+s-ks.at(-1)[0]:lerp(x,y,inv(a,b,s))};
const cG=clock([[WALK,.3],[1.62,.62],[2.05,.92],[2.3,1.05],[3.4,1.95],[3.75,2.25],[4.2,2.6]]),cS=clock([[WALK,0],[2.3,.95],[3.4,1.95],[3.75,2.25],[4.2,2.6]]),cA=clock([[WALK,-1.05],[2,-.35],[3.5,1.12],[3.8,1.4],[4.83,1.8]]),cK=clock([[WALK,4.1],[1.95,4.6],[3.5,6.2],[3.8,6.7],[4.2,7.1]]);
export const formTimes=(f,id,foe)=>{if(f>=2*SEG)return{s:99,tS:99,tA:99,tK:99};const s=(id===foe?f%SEG:Math.max(0,f-slot(id,foe)*SEG))/60;return{s,tS:(id==='gong'?cG:cS)(s),tA:cA(s),tK:cK(s)}};
/* everyday walks. from: metres back from the mark, A: half a stride */
const GAIT={kite:{b:CS,from:2.7,A:.37,sw:.3},anvil:{b:AS,from:2.2,A:.42,sw:.2},spindle:{b:SC,from:2.3,A:.4,sw:.05},gong:{b:MC,from:2.4,A:.35,sw:.2},top:{b:TC,from:2.4,A:.36,sw:.26},coil:{b:QC,from:2.2,A:.34,sw:.03},chair:{b:VC,from:2.3,A:.34,sw:.2},guitar:{b:RC,from:2.4,A:.38,sw:.16},tree:{b:EC,from:2.4,A:.35,sw:0}};
const HOLD={kite:X(KG,{hy:.84,hp:.08,cp:.05,cy:.55,ny:-.45,aR:[.02,.1,.96],aL:[-.02,-.3,.3],fL:[.14,0,.36],fR:[.2,0,-.4]}),spindle:X(SG,{hy:.93,hw:-.1,cp:-.12,cy:-.1,ny:.1,aR:[.3,.72,.3],aL:[.55,-.45,-.1]}),gong:X(MS,{hy:.88,cy:.1,ny:0,aL:[.3,-.5,.55],aR:[-.12,.12,.5],fL:[.14,0,.42],fR:[.2,0,-.42]}),top:X(PEG,{hy:.99,hp:-.06,cp:-.02,cy:.12,np:0,ny:.1,aL:[.9,.22,.1],aR:[.88,.3,.2],fL:[.02,0,.02],fR:[-.06,.42,.12],lp:.5,rp:1.1}),coil:X(QG,{hy:.955,hp:-.04,hw:-.2,cp:-.06,cy:-.05,np:.05,ny:.12,nr:.1,aL:PKT,aR:[-.02,.62,.34],fL:[.14,0,.12],fR:[.19,0,-.16]}),chair:X(VG,{hy:.965,hz:-.05,hp:.1,hw:-.1,cp:.08,cy:.1,np:-.02,ny:-.05,nr:-.08,aL:[.42,-.56,.0],aR:[-.06,-.02,.95],fL:[.12,0,-.08],fR:[.03,.5,.5]}),guitar:X(RG,{hy:.93,hp:-.04,hw:-.2,cp:-.16,cy:-.1,np:-.02,ny:.2,nr:.14,aL:[.5,-.02,.5],aR:[-.1,-.72,.44],fL:[.14,0,.3],fR:[.19,0,-.26],rp:.5}),tree:X(STOMP,{hr:.04,np:-.02,ny:.1,nr:-.08,aL:[.84,.16,.12],aR:[.84,-.05,.2]})};
function stroll(id,s){const{b,from,A,sw}=GAIT[id],u=clamp(s/WALK),q=b.src,W_=u<.75?u*8/7:1-(1-u)**2*16/7,k=u<.75?1:(1-u)*4,back=from*(1-W_),ph=-back*PI/(2*A),l=gaitFoot(ph,A,.13),r=gaitFoot(ph+PI,A,.13),c=Math.cos(ph)*k,n=Math.sin(ph)*k,x=id==='spindle'?.45:.8,av=id==='anvil';
 const o={hy:q.hy-.015+.018*Math.cos(2*ph)*k,hr:(av?.06:.035)*n,cr:(av?-.09:-.03)*n,hw:-.12*c,cy:(q.cy||0)+.18*c,fL:[lerp(q.fL[0],q.fL[0]*x,k),l[0]*k,lerp(q.fL[2],l[1],k)],fR:[lerp(q.fR[0],q.fR[0]*x,k),r[0]*k,lerp(q.fR[2],r[1],k)],lp:l[2]*.6*k,rp:r[2]*.6*k,aL:[q.aL[0],q.aL[1],q.aL[2]-sw*c],aR:[q.aR[0],q.aR[1],q.aR[2]+sw*c]};
 // Kite straightens his tie on the way
 if(id==='kite'){const w=sm(inv(.3,.65,s)),h=[-.2,-.02+.03*Math.sin(s*16),.46];o.aR=o.aR.map((v,i)=>lerp(v,h[i],w));o.np=.18*w}
 // COIL yawns behind a hand
 if(id==='coil'){const w=sm(inv(.12,.4,s))*(1-sm(inv(.85,1.15,s))),h=[-.3,.27,.34];o.aR=o.aR.map((v,i)=>lerp(v,h[i],w));o.np=lerp(.1,-.22,w)}
 // CHAIR carries hers along by its back
 if(id==='chair'){o.aR=[.36,-.79+.012*Math.sin(s*17),.12];o.ny=.12*Math.sin(s*3)}
 // GUITAR holds the strap and nods to something only they can hear
 if(id==='guitar'){const w=sm(inv(.1,.4,s));o.aL=o.aL.map((v,i)=>lerp(v,[-.12,-.12,.36][i],w));o.np=.1+.12*Math.sin(s*13)*w}
 // CHRISTMAS TREE has a parcel to deliver
 if(id==='tree'){o.aL=o.aR=[-.05,-.52+.012*Math.sin(s*17),.42];o.np=.05;o.nr=.06*Math.sin(s*8.5)}
 // TOP has the toy going in one palm, and eyes only for it
 if(id==='top'){o.aR=[.02,-.2+.02*Math.sin(s*11),.6];o.np=.16;o.ny=-.12}
 return{pose:X(b,o),back,ph}}

/* ── finishers, in local axes: l along attacker→victim, y up, s sideways ── */
const TH=[0,2.4,-.6,1.9,-2.5,.9,3.6]; // KITE's strike angles
const KS_=['kF','pR','kR','pL','kF','kR','kF'],HT=[62,92,108,124,140,156];
const lying=k=>k==='anvil'?X(AS,{hy:1,cp:-.1,np:-.1,aL:[.9,-.2,-.1],aR:[.9,-.1,-.1],fL:[.35,0,0],fR:[.3,0,0]}):X(PRONE,{ny:.5});
function cineKite(f,vk='anvil'){const vl=lerp(.9,2.2,sm(inv(0,40,f)));let v,a;
 const up=f<62?0:f<176?4.3*E.o(inv(62,150,f)):4.3,sw=f*.055;
 if(f<62)v={l:vl,y:.0,s:0,yaw:PI-.0+(f>40?sm(inv(40,62,f))*-1.5:0),pose:SET[vk].daze};
 else if(f<188)v={l:vl,y:up,s:0,yaw:PI-1.5-(f-62)*.05,pitch:-1.3*sm(inv(62,95,f)),pose:float(f/60),mid:1};
 else v={l:vl,y:lerp(4.3,0,E.i(inv(188,196,f))),s:0,yaw:PI,pitch:-R,pose:lying(vk),lie:1,mid:f<196?1:0};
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
function cineAnvil(f,vk='kite'){const big=vk==='anvil';const c=SW(f),hold=f>18&&f<116;const v={l:c[0],y:c[1],s:c[2],mid:1,abs:1,yaw:PI,pose:f<18?SET[vk].hit[1]:f>=186?lying(vk):big?float(f/60):flail(f/60)};
 v.pitch=f<14?0:f<24?-.3:f<116?-R*(.75+.25*Math.sin(f*.1)):f<172?-R-TAU*inv(116,168,f):-R;if(f<18){v.y=0;v.abs=0;v.mid=0}
 let y=0,l=-.2;if(f>=134&&f<186){const u=inv(134,170,f);y=f<170?9.0*E.o(u):lerp(9.0,0,E.i(inv(170,186,f)));l=lerp(-.2,1.1,sm(u))}else if(f>=186)l=lerp(1.1,-.2,sm(inv(214,248,f)));
 return{a:{l,y,s:0,yaw:0,pose:aSw(f)},v,hold}}
/* SPINDLE: run through, hung in the air, stitched four times between the pillars, then one tug closes every seam */
export const SEAMS=[[-.75,5.2,.7,52],[.85,4.7,.9,76],[-.2,.8,4.6,100],[1.5,4.2,1.1,124]],SY=2.75;
const sTug=track([[0,X(SG,{cy:-.95,aR:[.3,-.22,-.5]})],[9,X(SG,{cy:-.95,aR:[.3,-.22,-.5]})],[14,X(ST.pR,{hy:.86,aR:[-.05,0,1]}),'i'],[20,X(ST.pR,{hy:.86,aR:[-.05,0,1]})],[26,TUCK],[40,LAND],[48,X(SG,{cy:.6,aL:[.4,.3,-.3]})],[52,X(SG,{cy:-.4,aL:[-.1,.2,.95]}),'i'],[70,X(SG,{cy:.7,aL:[.6,.3,-.2]})],[76,X(SG,{cy:-.5,aL:[-.3,.3,.9]}),'i'],[94,X(SG,{cy:.7,aL:[.6,-.3,-.1]})],[100,X(SG,{cy:-.4,aL:[0,.55,.8]}),'i'],[118,X(SG,{cy:.8,aL:[.6,.4,-.2]})],[124,X(SG,{cy:-.5,aL:[-.1,.05,.98]}),'i'],
 [142,X(SG,{hy:.88,hp:.15,cp:.2,np:-.1,ny:0,cy:0,aL:[.02,-.02,.75],aR:[.05,-.1,.6]})],[172,X(SG,{hy:.84,hp:.22,cp:.28,np:-.25,ny:0,cy:0,aL:[-.02,.05,.85],aR:[.02,-.05,.75]})],[186,X(SG,{hy:.8,hp:-.2,cp:-.2,cy:-.9,np:0,aL:[.4,.1,-.55],aR:[.5,-.1,-.3],fL:[.14,0,.55],fR:[.22,0,-.55]}),'i'],[206,X(SG,{hy:.8,hp:-.2,cp:-.2,cy:-.9,aL:[.4,.1,-.55],aR:[.5,-.1,-.3],fL:[.14,0,.55],fR:[.22,0,-.55]})],[232,X(KS,{cp:.02,np:.12,aR:[.3,-.35,.3],aL:[-.05,-.2,.5]})]]);
function cineSpindle(f){const up=SY*E.o(inv(18,48,f)),sq=step(172,190,f)*(f<192?1:0);let v,a;
 if(f<14)v={l:.95,y:0,s:0,yaw:PI,pose:kHit[1]};else if(f<190)v={l:lerp(.95,1.5,sm(inv(14,48,f))),y:Math.max(H.kite,up+.02*Math.sin(f*.3)+sq*.15),s:0,yaw:PI+.5*sm(inv(20,120,f)),pitch:-.35*sm(inv(14,40,f)),abs:1,mid:1,pose:f<50?float(f/60):X(KS,{hy:1,cp:-.25-.2*sq,np:-.35,aL:[.8,.5-.4*sq,0],aR:[.8,.35-.4*sq,.1],fL:[.25-.1*sq,.05,.1],fR:[.22-.1*sq,.15,-.15],lp:.8,rp:.9})};
 else v={l:1.5,y:lerp(SY,0,E.i(inv(192,206,f))),s:0,yaw:PI,pitch:-R*sm(inv(190,204,f)),pose:PRONE,mid:f<206?1:0,abs:f<206?1:0};
 const u=inv(20,40,f);a={l:f<14?lerp(-1.3,-.75,E.i(inv(0,14,f))):lerp(-.75,-2.4,sm(u)),y:f<206?4*1.5*u*(1-u):0,s:0,yaw:f>210?-2.5*sm(inv(210,234,f)):0,pitch:u>0&&u<1?-TAU*u:0,pose:sTug(f)};
 return{a,v,aim:f<20?FW:f<44?[0,.6,.8]:f<142?[-.35,-.75,.45]:f<210?[-.7,.5,.3]:[0,1,.05]}}
/* GONG: rings the final bell with her opponent. Four strikes against the great gong, then a flying knee from across the ring */
const PIN=X(KS,{hy:1,cp:-.22,np:-.3,aL:[.8,.35,-.1],aR:[.8,.25,-.1],fL:[.25,.05,0],fR:[.22,.12,-.1],lp:.8,rp:.9});
const gB=track([[0,X(MS,{hy:.8,hp:.25})],[10,X(MS,{hy:.8,hp:.25})],[16,KNE,'i'],[23,KNE],[31,X(MC,WAI)],[43,X(MC,WAI)],[48,DASH],[54,ELB,'i'],[59,ELB],[67,X(MS,{hy:.86,fR:[.16,.06,-.45]})],[74,KNE,'i'],[79,KNE],[87,X(MS,{hy:.86,hw:.2,fR:[.1,.15,-.35]})],[94,G_.L3[1],'i'],[99,G_.L3[1]],[107,X(MS,{cy:-1.0,aR:[.6,.1,-.2]})],[114,X(ELB,{cy:1.2}),'i'],[120,ELB],[126,TUCK],[138,TUCK],[142,LAND],[152,X(MS,{hy:.7,hp:.4,cp:.3,aL:[-.1,.05,.6],aR:[.3,-.6,-.2]})],[164,X(MS,{hy:.64,hp:.5,cp:.3,aL:[-.1,.05,.6],aR:[.3,-.6,-.4]})],[180,X(TUCK,{hy:1})],[188,FKN,'i'],[196,FKN],[204,LAND],[210,LAND],[216,TUCK],[228,TUCK],[234,LAND],[246,MS]]);
function cineGong(f,vk='kite'){const h=H[vk],vl=vk==='anvil'?1.92:2.12,near=vk==='anvil'?.95:.78,shake=[54,74,94,114].reduce((a,t)=>a+(f>=t?Math.exp(-(f-t)/6)*.16:0),0);let v,a;
 if(f<16)v={l:.95,y:0,s:0,yaw:PI,pose:SET[vk].hit[1]};
 else if(f<190)v={l:lerp(.95,vl,E.o(inv(16,40,f)))+shake*.5,y:h+.38*E.o(inv(16,40,f))+.03*Math.sin(f*.25),s:0,yaw:PI,pitch:-.12-shake,abs:1,mid:1,pose:f<44?(vk==='anvil'?float(f/60):flail(f/60)):PIN};
 else v={l:vl,y:f<206?lerp(h+.38,THICK[vk]+.05,E.i(inv(192,206,f))):0,s:0,yaw:PI,pitch:-R*sm(inv(192,206,f)),pose:lying(vk),abs:f<206?1:0,mid:f<206?1:0};
 const at=vl-near,ks=track1([[0,-1.2,0],[10,-.9,0],[16,.2,0,'i'],[24,.2,0],[31,-1.3,0],[46,-1.3,0],[54,at,0,'i'],[62,at-.1,0],[67,at-.5,0],[74,at,.05,'i'],[80,at,.05],[87,at-.45,0],[94,at-.3,0,'i'],[107,at-.45,0],[114,at,0,'i'],[122,at,0],[142,-3.3,0,'l'],[164,-3.3,0],[178,-.6,.35,'i'],[188,at,.62,'l'],[196,at,.62],[204,at-.15,0,'i'],[212,at-.15,0],[234,-2.1,0,'l'],[250,-2.1,0]])(f),arc=(p,q,k)=>k*4*inv(p,q,f)*(1-inv(p,q,f));
 a={l:ks[0],y:ks[1]+arc(122,142,1.5)+arc(212,234,1.3),s:0,yaw:f>104&&f<116?-TAU*E.i(inv(104,114,f)):0,pitch:f>122&&f<142?-TAU*inv(122,142,f):f>212&&f<234?-TAU*inv(212,234,f):0,pose:gB(f)};
 return{a,v,aim:f<26?SH:f<46?[.9,.2,.4]:f<140?SH:f<170?FR:SH}}
/* TOP: becomes the storm, winds the victim up into it, then comes down through them on one point */
const tTurn=f=>{const k=.14;return TAU*(f<20?0:f<50?k*(f-20)**2/60:f<206?k*(f-35):k*171+k*(Math.min(f-206,29.43)-Math.min(f-206,29.43)**2/58.86))};
const tK=track([[0,X(TG,{hy:.8,hp:.2})],[8,X(TG,{hy:.8,hp:.2})],[14,X(ST.kR,{hy:.94,hp:-.5,hw:.8,fR:[-.05,.95,1.0]}),'i'],[20,X(ST.kR,{hy:.94,hp:-.5,hw:.8,fR:[-.05,.95,1.0]})],[30,X(PEG,{hy:.8})],[48,PROP],[150,X(PROP,{hy:.96,aL:[.92,.14,.1],aR:[.92,.14,.1]})],[164,X(TUCK,{hy:.95})],[174,X(PEG,{aL:[-.05,.9,.05],aR:[-.05,.92,.05]})],[206,X(PEG,{aL:[-.05,.9,.05],aR:[-.05,.92,.05]})],[214,TUCK],[226,TUCK],[234,X(LAND,{hy:.6,aL:[.7,.1,-.3]})],[248,TG]]);
const OR=TAU*3;
function cineTop(f,vk='kite'){const h=H[vk],c=.4,up=4.4*sm(inv(56,150,f)),big=vk==='anvil'?.35:0;let v,a;
 const an=OR*(1-(1-inv(30,152,f))**1.25*1),r=f<56?lerp(.95-(-.35),1.75+big,sm(inv(14,44,f))):lerp(1.75+big,1.35+big,inv(56,120,f))*(1-sm(inv(142,164,f))),cl=lerp(-.35,c,sm(inv(14,40,f)));
 if(f<14)v={l:.95,y:0,s:0,yaw:PI,pose:SET[vk].hit[1]};
 else if(f<178)v={l:cl+Math.cos(an)*r,s:Math.sin(an)*r,y:h+.25*sm(inv(14,40,f))+up*(1+.12*Math.sin(f*.13)*(f<140?1:0)),yaw:PI-an,pitch:-.5-.8*sm(inv(30,80,f)),roll:.4*Math.sin(f*.11),abs:1,mid:1,pose:vk==='anvil'?float(f/60):flail(f/60)};
 else v={l:c,s:0,y:f<190?lerp(h+4.4,THICK[vk]+.02,inv(178,190,f)):0,yaw:PI,pitch:-R,pose:lying(vk),abs:f<190?1:0,mid:f<190?1:0};
 const onto=THICK[vk]*2,yy=f<56?0:f<150?up*.92:f<168?lerp(4.05,8.2,E.o(inv(150,168,f))):f<178?lerp(8.2,h+4.4+onto*.5,E.i(inv(168,178,f))):f<190?lerp(h+4.4+onto*.5,onto,inv(178,190,f)):f<206?onto+.03*Math.sin(f*2.2):0,u=inv(206,234,f);
 a={l:f<14?lerp(-1.25,-.35,E.i(inv(0,14,f))):f<206?cl:lerp(c,-2.2,u),s:0,y:f<206?yy:onto*(1-u)+4*1.7*u*(1-u),yaw:0,tw:tTurn(f),pitch:f>206&&f<234?-TAU*sm(u):f>24&&f<150?.1:0,roll:f>24&&f<150?.08*Math.sin(f*.2):0,pose:tK(f),wh:sm(inv(24,54,f))*(1-sm(inv(206,214,f)))};
 return{a,v}}
function track1(ks){return f=>{let i=0;while(i<ks.length-2&&ks[i+1][0]<=f)i++;const a=ks[i],b=ks[i+1],u=E[b[3]||'s'](inv(a[0],b[0],f));return[lerp(a[1],b[1],u),lerp(a[2],b[2],u)]}}
/* COIL: one touch, a walk back, and the lights go out. Four bolts lift the victim, the last one brings them down */
const cK_=track([[0,X(QG,{hy:.84,hp:.25,cy:-.5,aR:[.3,-.3,-.2]})],[9,X(QG,{hy:.84,hp:.25,cy:-.5,aR:[.3,-.3,-.2]})],[16,C_.SH[1],'i'],[24,C_.SH[1]],[30,X(LAND,{hy:.74,aL:PKT})],[40,UPR],[50,X(FNG,{})],[55,X(FNG,{aR:[-.04,.16,.6]})],[58,X(FNG,{cp:.08,aR:[.02,.02,.7]}),'i'],[68,UPR],[72,SNAP,'i'],[84,UPR],[96,SNAP,'i'],[106,UPR],[116,SNAP,'i'],[124,UPR],[132,SNAP,'i'],[142,SNAP],[158,C_.SK[0]],[180,X(C_.SK[0],{cp:-.22})],[187,C_.SK[1],'i'],[210,C_.SK[1]],[228,X(QC,{aL:PKT,aR:[-.3,.27,.34],np:-.2,cp:-.05})],[250,X(QC,{aL:PKT,aR:[-.3,.27,.34],np:-.1})]]);
function cineCoil(f,vk='kite'){const h=H[vk],big=vk==='anvil',vl=big?1.35:1.05,kick=[72,96,116,132].reduce((a,t)=>a+(f>=t?Math.exp(-(f-t)/7):0),0);let v;const up=1.9*sm(inv(70,140,f))+.28*kick;
 if(f<16)v={l:vl-.1,y:0,s:0,yaw:PI,pose:SET[vk].hit[1]};
 else if(f<72)v={l:vl+.012*Math.sin(f*2.7),y:0,s:0,yaw:PI,roll:.03*Math.sin(f*3.1),pose:X(SET[vk].daze,{cr:.12*Math.sin(f*2.3),nr:.2*Math.sin(f*1.9)})};
 else if(f<186)v={l:lerp(vl,1.3,sm(inv(72,130,f))),y:h+up,s:0,yaw:PI+.8*Math.sin((f-72)*.035),pitch:-.35-.5*sm(inv(72,140,f))-.25*kick,roll:.25*Math.sin(f*.09)+.1*kick*Math.sin(f*2.4),abs:1,mid:1,pose:big?float(f/60):kick>.35?PIN:flail(f/60)};
 else v={l:1.3,y:f<193?lerp(h+1.9,THICK[vk]+.02,E.i(inv(186,193,f))):0,s:0,yaw:PI,pitch:-R*sm(inv(184,192,f)),pose:lying(vk),abs:f<193?1:0,mid:f<193?1:0};
 const u=inv(25,40,f);return{a:{l:f<16?lerp(-1.3,-.4,E.i(inv(0,16,f))):lerp(-.4,-2.6,E.o(u)),s:0,y:4*.35*u*(1-u),yaw:-2.3*sm(inv(214,236,f)),pose:cK_(f)},v}}
/* CHAIR: one swing, a clap, and it rains chairs until somebody sits on the pile */
const SWAY=[66,84,102,120,138],vK_=track([[0,Y_.L3[0]],[8,Y_.L3[0]],[14,Y_.L3[1],'i'],[23,Y_.L3[1]],[32,X(TUCK,{aL:[.6,0,.2],aR:[.6,0,.2]})],[42,X(LAND,{hy:.7,aL:[.42,-.56,.02],aR:[.42,-.56,.02]})],[50,VB],[56,X(VB,{hy:.98,cp:-.12,np:-.2,...two([-.14,.9,.2],[-.14,.9,.2])}),'o'],
 ...SWAY.flatMap((t,i)=>{const k=i&1,u=X(VB,{hy:.97,cp:-.08,np:-.12,[k?'aL':'aR']:[.05,.96,.05],[k?'aR':'aL']:[.42,-.56,.02]}),d=X(VB,{hy:.91,hp:.14,cp:.1,cy:k?-.4:.4,np:.0,[k?'aL':'aR']:[-.02,-.12,.98],[k?'aR':'aL']:[.42,-.56,.02],fL:[.14,0,.3],fR:[.18,0,-.3]});return[[t-7,u],[t,d,'i']]}),
 [146,X(KC,{aL:[.3,-.4,-.5],aR:[.3,-.4,-.5]})],[156,X(KC,{aL:[.3,-.4,-.5],aR:[.3,-.4,-.5]})],[162,X(VB,{hy:1,aL:[.3,.9,0],aR:[.3,.9,0],fL:[.1,0,.0],fR:[.1,.2,-.15],lp:1,rp:1}),'o'],[175,TUCK],[186,X(SIT,{aL:[.7,.3,0],aR:[.7,.3,0]})],[192,SIT],[197,TUCK],[208,TUCK],[214,SIT],[226,SET.chair.win],[250,SET.chair.win]]);
function cineChair(f,vk='kite'){const big=vk==='anvil',vl=big?1.4:1.1,base=big?.5:.24,top=base+.68;let v;
 if(f<14)v={l:vl-.1,y:0,s:0,yaw:PI,pose:SET[vk].hit[1]};
 else if(f<66)v={l:lerp(vl,1.3,sm(inv(14,40,f))),y:0,s:0,yaw:PI,pose:X(SET[vk].daze,{cr:.14*Math.sin(f*.12),nr:.2*Math.sin(f*.11),np:f>54?-.5*sm(inv(54,60,f)):SET[vk].daze.src.np})};
 else v={l:1.3,y:f>188?.5*Math.max(0,Math.sin(inv(188,204,f)*PI)):0,s:0,yaw:PI,pitch:-R*E.i(inv(64,71,f)),pose:lying(vk),mid:0};
 const u=inv(24,42,f),j=inv(156,188,f),q=inv(191,213,f);let l=f<14?lerp(-1.3,-.35,E.i(inv(0,14,f))):lerp(-.35,-1.85,E.o(u)),y=4*.4*u*(1-u),pitch=0;
 if(f>=156){l=lerp(-1.85,1.3,j);y=j<1?lerp(0,top,j)+4*4.3*j*(1-j):top}
 if(f>=191){l=lerp(1.3,-2.4,q);y=lerp(top,0,q*q)+4*1.5*q*(1-q);pitch=-TAU*sm(inv(.05,.9,q))}
 return{a:{l,s:0,y,yaw:0,pitch:q>0&&q<1?pitch:0,flip:1,pose:vK_(f)},v}}
/* GUITAR: one swing, five chords that will not let the victim land, and the oldest ending in music */
/* turned to the camera's side of the ring */
const RK=X(RG,{hw:.05,cy:.16,ny:-.06}),CH_=[70,88,106,124,142],rK=track([[0,O_.L3[0]],[8,O_.L3[0]],[14,O_.L3[1],'i'],[23,O_.L3[2]],[32,X(TUCK,{aL:[.6,0,.2],aR:[.6,0,.2]})],[42,X(LAND,{hy:.7,...PLAY})],[54,RK],
 ...CH_.flatMap((t,i)=>[[t-13,X(RK,{cp:-.18,np:-.2,cy:-.05,nr:i%2?.15:-.15,aL:[.44,-.3+.08*(i%3),.5],aR:[.25,.8,.25]})],[t-6,X(RK,{hy:.87,hp:.12,cp:.1,cy:.3,np:.1,nr:i%2?-.1:.1,aL:[.44,-.3+.08*(i%3),.5],...STR(1),fL:[.16,0,.34],fR:[.2,0,-.34]}),'i']]),
 [150,RK],[158,X(KC,{...two([.1,-.4,.3],[.1,-.4,.3])})],[163,X(RG,{hy:1,...two([-.06,.9,.1],[-.06,.9,.1]),fL:[.1,0,.0],fR:[.1,.25,-.2],lp:1,rp:1}),'o'],[182,X(TUCK,{hy:.97,cp:-.4,...two([-.06,.95,-.2],[-.06,.95,-.2])})],[190,O_.SM[1],'i'],[206,O_.SM[1]],[214,X(TUCK,{aL:[.6,0,.2],aR:[.6,-.2,.1]})],[222,X(RC,{hy:.94,cp:.1})],[232,X(RC,{hp:.32,cp:.72,np:.3,hz:-.16,aL:[-.22,-.42,.42],aR:[.8,-.2,-.05],fL:[.12,0,.06],fR:[.14,0,-.14]})],[250,X(RC,{hp:.36,cp:.76,np:.32,hz:-.18,aL:[-.22,-.42,.42],aR:[.84,-.16,-.05],fL:[.12,0,.06],fR:[.14,0,-.14]})]]);
function cineGuitar(f,vk='kite'){const h=H[vk],big=vk==='anvil',vl=big?1.35:1.05,kick=CH_.reduce((a,t)=>a+(f>=t?Math.exp(-(f-t)/7):0),0),n=CH_.filter(t=>f>=t).length;let v;const up=(big?1.0:1.25)*sm(inv(66,140,f))+.3*kick;
 if(f<14)v={l:vl-.1,y:0,s:0,yaw:PI,pose:SET[vk].hit[1]};
 else if(f<CH_[0])v={l:lerp(vl,1.3,sm(inv(14,40,f))),y:0,s:0,yaw:PI,pose:X(SET[vk].daze,{cr:.14*Math.sin(f*.12),nr:.2*Math.sin(f*.11)})};
 else if(f<186)v={l:1.3+.25*kick,y:lerp(h+up,h+.5,E.i(inv(166,186,f))),s:0,yaw:PI+n*1.1*(1-kick*.2),pitch:-.45-.8*sm(inv(150,184,f))-.3*kick,roll:.3*kick*(n%2?1:-1),abs:1,mid:1,pose:big?float(f/60):kick>.4?PIN:flail(f/60)};
 else v={l:1.3,y:f<190?lerp(h+.5,THICK[vk]+.02,inv(186,190,f)):.45*Math.max(0,Math.sin(inv(191,206,f)*PI)),s:0,yaw:PI,pitch:-R,pose:lying(vk),abs:f<190?1:0,mid:f<190?1:0};
 const u=inv(24,42,f),j=inv(160,189,f),q=inv(207,221,f);let l=f<14?lerp(-1.3,-.35,E.i(inv(0,14,f))):lerp(-.35,-2.1,E.o(u)),y=4*.4*u*(1-u);if(f>=160){l=lerp(-2.1,big?.1:.3,j);y=4*2.1*j*(1-j)}if(f>=207){l=lerp(big?.1:.3,-1.9,q);y=4*.7*q*(1-q)}
 return{a:{l,s:0,y,yaw:1.25*sm(inv(216,228,f)),pitch:0,flip:1,pose:rK(f)},v,aim:f<20?[0,.3,1]:f<30?[.3,1,-.2]:f<176?[0,.3,-.9]:f<186?[0,.5,-.8]:[0,-.42,.9]}}
/* CHRISTMAS TREE: tied up in lights, five presents out of the sky, and the tree goes on top */
export const DROPS=[70,88,106,124,142];
const EP=X(EG,{hw:.05,cy:.1,ny:-.05}),eK=track([[0,E_.L1[0]],[8,E_.L1[0]],[14,E_.L1[1],'i'],[26,X(EG,{hy:.86,hp:-.12,cp:-.15,...two([-.1,-.1,.6],[0,-.1,.4])})],[40,X(EG,{hy:.86,hp:-.14,cp:-.18,...two([-.1,-.12,.5],[.1,-.1,.2])})],[54,X(EP,{cp:-.12,np:-.3,aL:[.2,.92,.1]})],
 ...DROPS.flatMap((t,i)=>[[t-8,X(EP,{cp:-.14,np:-.26,...(i%2?{aR:[.25,.92,.1]}:{aL:[.25,.92,.1]})})],[t,X(EP,{hy:.92,hp:.08,cp:.12,np:0,...(i%2?{aR:[.0,-.05,.95]}:{aL:[.0,-.05,.95]})}),'i']]),
 [150,EP],[158,X(KC,{aL:[.5,-.4,-.3],aR:[.5,-.4,-.3]})],[163,X(EG,{hy:1,aL:[.5,.8,.1],aR:[.5,.8,.1],fL:[.08,0,0],fR:[.08,.2,-.15],lp:1,rp:1}),'o'],[180,X(STOMP,{aL:[.6,.6,.1],aR:[.6,.6,.1],lp:.7,rp:.7})],[190,X(STOMP,{hy:.86,cp:.12,np:.1,aL:[.85,-.3,.1],aR:[.85,-.3,.1]}),'i'],[197,X(STOMP,{hy:1})],[207,STOMP],[213,X(TUCK,{...OPEN})],[222,X(LAND,{hy:.72,...OPEN})],[232,X(STOMP,{aL:[.84,.16,.12],aR:[.84,.16,.12],np:-.1})],[250,X(STOMP,{aL:[.86,.2,.12],aR:[.86,.2,.12],np:-.12,nr:-.08})]]);
function cineTree(f,vk='kite'){const big=vk==='anvil',vl=big?1.35:1.1,kick=DROPS.reduce((a,t)=>a+(f>=t?Math.exp(-(f-t)/6):0),0),n=DROPS.filter(t=>f>=t).length,bound=X(big?AS:KS,{hy:.98-.035*n-.14*Math.min(1,kick),hp:.03*n,cp:.06*n+.25*kick,np:.1+.4*kick,cr:.1*Math.sin(f*.13),nr:.18*Math.sin(f*.12),aL:[big?.3:.02,-.9,.1],aR:[big?.3:.02,-.9,.1]});
 const v=f<14?{l:vl,y:0,s:0,yaw:PI,pose:SET[vk].hit[1]}:f<184?{l:vl,y:0,s:0,yaw:PI,pose:bound}:{l:lerp(vl,1.25,inv(184,190,f)),y:f<190?0:.35*Math.max(0,Math.sin(inv(191,204,f)*PI)),s:0,yaw:PI,pitch:-R*E.i(inv(184,190,f)),pose:f<188?bound:lying(vk)};
 const u=inv(28,46,f),j=inv(160,190,f),q=inv(208,221,f);let l=f<14?lerp(-1.3,-.75,E.i(inv(0,14,f))):lerp(-.75,-2.0,E.o(u)),y=4*.22*u*(1-u);if(f>=160){l=lerp(-2.0,1.0,j);y=4*2.7*j*(1-j)+.28*j}if(f>=208){l=lerp(1.0,-2.2,q);y=4*.8*q*(1-q)+.28*(1-q)}
 return{a:{l,s:0,y,yaw:f>=160&&f<190?TAU*sm(inv(162,188,f)):1.25*sm(inv(216,228,f)),pitch:0,flip:1,pose:eK(f)},v,aim:FW}}
export const cinePlay=c=>c.k==='tree'?cineTree(c.F,c.vk):c.k==='guitar'?cineGuitar(c.F,c.vk):c.k==='chair'?cineChair(c.F,c.vk):c.k==='coil'?cineCoil(c.F,c.vk):c.k==='top'?cineTop(c.F,c.vk):c.k==='gong'?cineGong(c.F,c.vk):c.k==='kite'?cineKite(c.F,c.vk):c.k==='anvil'?cineAnvil(c.F,c.vk):cineSpindle(c.F);

const _tq=new THREE.Quaternion(),_up=V(0,1,0),_ai=V(),_eu=new THREE.Euler();
/* ── one fighter on screen ── */
export class Actor{constructor(id,body){this.id=id;this.body=body||{kite,anvil,spindle,gong,top,coil,chair,guitar,tree}[id];this.wh=0;this.ang=0;this.aim=V(0,0,1);this.d=DIM[id];this.H=H[id];this.out=this.body.out;this.pose=GP[id];this.root={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};
  this.sn=-1;this.ph=0;this.bl=1;this.bd=1;this.from=null;this.hist=[];this.steps=0;this.vis=true;this.run=0;this.lx=null}
 /* s: interpolated sim state, g: {intro,cine,ph,other} */
 update(s,g,w,dt){let pose,ex={yaw:0,pitch:0,roll:0,dy:0,tw:0},wh=0,reach=null,abs=null,D=6;const id=this.id,S=SET[id],kit=id!=='anvil',spi=id==='spindle',gng=id==='gong',tp=id==='top',cl=id==='coil',vh=id==='chair',held=vh&&!s.kd,gt=id==='guitar',tr=id==='tree',G=GP[id],f=s.F,t=w;let aim=vh?SHD:gt?TRAIL:GUARD,ride=0,md='play',an=null,az=null;this.vis=true;this.form='hero';this.wire=0;this.box=0;this.drop=0;let lash='hold',lq=null;
  const base=Math.atan2(s.fx,s.fz),vx=s.vx,vz=s.vz,sp=Math.hypot(vx,vz),fw=(vx*s.fx+vz*s.fz)/(sp||1),sd=(vx*s.fz-vz*s.fx)/(sp||1);
  const run_=o=>spi?p=>X(kRun(1/TAU,{lean:.36,...o})(p),{aR:[.22,-.3,.25],cy:-.2}):gng?p=>X(kRun(1/TAU,{lean:.3,...o})(p),{aL:[-.05,-.12,.6]}):tp?p=>X(kRun(1/TAU,{lean:.34,...o})(p),{aL:[.72,-.22,-.42],aR:[.72,-.22,-.42],cy:.12*Math.sin(p)}):cl?p=>X(kRun(1/TAU,{lean:.3,...o})(p),{aL:[.18,-.8,.05],aR:[.4,-.5,-.55]}):vh?p=>held?X(kRun(1/TAU,{lean:.28,...o})(p),{aR:[.55,-.45,-.1]}):kRun(1/TAU,o)(p):gt?p=>X(kRun(1/TAU,{lean:.3,...o})(p),{aR:[.42,-.72,-.2]}):tr?p=>X(kRun(1/TAU,{lean:.26,...o})(p),{aL:[.7,-.45,-.25],aR:[.7,-.45,-.25],cr:.08*Math.sin(p)}):kRun(1/TAU,o);
  const idle=()=>spi?X(SG,{hy:.935+.012*Math.sin(t*2.2),cp:.06+.02*Math.sin(t*2.2),aL:[.02+.03*Math.sin(t*1.3),-.02+.04*Math.sin(t*1.7),.76]}):gng?(b=>X(MS,{hy:.925+.022*Math.abs(Math.sin(t*4.4)),fL:[.13,.05*b,.22],lp:.35*b,aL:[-.08,.02*Math.sin(t*4.4),.64],aR:[-.24,.1+.02*Math.cos(t*4.4),.36]}))(Math.max(0,Math.sin(t*4.4))):tp?(ex.pitch+=.045*Math.sin(t*3.1),ex.roll+=.045*Math.cos(t*3.1),X(TG,{hy:.875+.014*Math.sin(t*6.2),aL:[.12+.05*Math.sin(t*3.1),-.2,.62],aR:[.42,-.26+.04*Math.cos(t*3.1),-.02]})):cl?X(QG,{hy:.952+.009*Math.sin(t*1.7),cp:.06+.025*Math.sin(t*1.7),nr:-.05+.05*Math.sin(t*.9),aR:[.3+.02*Math.sin(t*1.3),.06+.05*Math.sin(t*1.7),.62]}):held?X(VG,{hy:.95+.01*Math.sin(t*2.3),hw:-.28+.03*Math.sin(t*1.15),cp:.02+.022*Math.sin(t*2.3),nr:-.05+.04*Math.sin(t*1.1),aR:[.5,-.5+.018*Math.sin(t*2.3),.02]}):tr?(ex.roll+=.022*Math.sin(t*2.1),X(EG,{hy:.952+.012*Math.sin(t*4.2),cp:.03+.02*Math.sin(t*2.1),cr:.04*Math.sin(t*2.1+.6),nr:-.05+.05*Math.sin(t*2.1+1.2),aL:[.5,-.6+.04*Math.sin(t*2.1),.06],aR:[.42,-.46+.03*Math.sin(t*2.1+1),.42]})):gt?(k=>X(RG,{hy:.952+.012*Math.sin(t*4.6),cp:.05+.02*Math.sin(t*2.3),nr:-.04+.05*Math.sin(t*2.3),np:.04+.05*Math.sin(t*4.6),fR:[.17,.0,-.15],rp:.12+.18*k,aL:[.42,-.42+.03*Math.sin(t*1.15),.44],aR:[-.1+.02*k,-.7+.13*k,.46]}))(.5+.5*Math.sin(t*9.2)):kit?kBounce(t*.8):X(AG,{hy:.85+.012*Math.sin(t*2.6),cp:.18+.025*Math.sin(t*2.6),aL:[.2,-.3+.02*Math.sin(t*2.6),.55]});
  const key=g.cine?'cine':g.intro!=null?'intro':s.sn;
  let runK=0,walk=false;
  if(g.cine){const q=cinePlay(g.cine),r=s.i===g.cine.i?q.a:q.v,c=g.cine;D=5;const Y0=Math.atan2(c.ax,c.az);pose=r.run!=null?kRun(1/TAU)(r.run*.42):r.pose;if(spi)aim=s.i===c.i?q.aim:[.6,-.6,.3];if(gng)aim=s.i===c.i?q.aim:[.9,-.2,.3];if(gt){if(s.i===c.i){md=c.F<28||c.F>=154?'grip':'play';aim=q.aim}else{md=c.F>150&&r.lie||r.pose===PRONE?'lie':'grip';aim=[.6,-.6,.3]}}
   if(tr){const F=c.F;if(s.i===c.i){lash=F<14?'lash':F<44?'wrap':F<188?'coil':'hold';lq=F<14?{a:[-2.7,0],el:.03,p:inv(6,14,F)}:{r:c.vk==='anvil'?.62:.36,hot:F<188?.5+.5*Math.exp(-((F-14)%18)/5):F<222?1:.35};if(F>=222)lq.hot=.6}else lash='drag'}
  abs={x:c.x+c.ax*r.l+c.az*r.s,z:c.z+c.az*r.l-c.ax*r.s,y:r.y,yaw:Y0+r.yaw,pitch:r.pitch||0,roll:r.roll||0,tw:r.tw||0};wh=r.wh||0;
   if(r.abs)abs.y=Math.max(r.y,s.i===c.i?0:THICK[id])-this.H;else abs.y+=(THICK[id]-this.H)*(r.mid?0:Math.abs(Math.sin(abs.pitch)));if(r.lie&&r.mid)abs.y=Math.max(abs.y,THICK[id]-this.H);if(r.flip)abs.y=r.y;
   if(q.hold&&s.i===c.i&&g.other)reach=[{s:1,w:1,p:g.other.grip}];this.cineCut=true}
  else if(g.intro!=null){const{s:sec,tA,tK,tS}=formTimes(g.intro,id,g.foe);D=10;if(gng||spi||tp||cl||vh||gt||tr){this.line=lerp(-.05,tr?2.4:cl||gt?2.08:1.95,inv(1,1.9,tS));this.form=tS<=1?'civ':tS<1.9?'mix':'hero'}if(gng)pose=tS>2.6?idle():gRise(tS);else if(tr){pose=tS>2.6?idle():eRise(tS);this.box=tS<.96?1:0;this.drop=5*(1-E.i(inv(1.7,2.06,tS)));lq={hot:Math.exp(-Math.max(0,tS-2.06)*2.2)*(tS>2.06?1:0)};ex.dy=.12*sm(inv(1.05,1.3,tS))*(1-sm(inv(1.9,2.06,tS)))}else if(gt){pose=tS>2.6?idle():rRise(tS);md=tS<.34?'back':'play';ex.dy=.22*sm(inv(1.02,1.25,tS))*(1-sm(inv(1.85,2.1,tS)))}else if(vh){pose=tS>2.6?idle():vRise(tS);aim=tS<.45?DOWN:tS<2.05?SHD:tS<2.2?[-.1,.6,-.7]:tS<2.42?[0,-.5,.85]:SHD;ride=tS>.36&&tS<2.04?1:0;const z=sm(inv(1.0,1.25,tS))*(1-sm(inv(1.75,1.97,tS)));ex.dy=.34*z+(tS>2.04&&tS<2.25?.5*Math.sin(PI*inv(2.04,2.25,tS)):0);ex.yaw=TAU*2*E.s(inv(1.02,1.95,tS))}else if(cl){pose=tS>2.6?idle():cRise(tS);const z=sm(inv(1.03,1.1,tS))*(1-sm(inv(1.7,1.95,tS)));ex.dy=.12*z;ex.roll=.022*z*Math.sin(tS*95);ex.yaw=.03*z*Math.sin(tS*71)}else if(tp){pose=tS>2.6?idle():tRise(tS);ex.tw=TAU*9*E.s(inv(.95,2.2,tS));wh=sm(inv(1.02,1.3,tS))*(1-sm(inv(1.95,2.15,tS)));ex.dy=.16*sm(inv(1.1,1.4,tS))*(1-sm(inv(2,2.2,tS)))}else if(spi){pose=tS>2.6?idle():sRise(tS);if(tS>1.1&&tS<2.25)ex.dy=.45*sm(inv(1.1,1.5,tS))*(1-sm(inv(2.05,2.25,tS)));aim=tS<2?[Math.sin(tS*16),.25,Math.cos(tS*16)]:GUARD}else pose=kit?(tK>7.1?idle():kRise(tK)):(tA>2.3?idle():aRise(tA));if(id==='kite'&&tK>5&&tK<6.45)ex.dy=.55*sm(inv(5,5.5,tK))*(1-sm(inv(6.2,6.45,tK)));
   if(sec<WALK){const q=stroll(id,sec);pose=mix(q.pose,pose,sm(inv(.82,1,sec/WALK)));this.ph=q.ph;walk=true;if(vh)aim=DOWN;if(gt)md='back';abs={x:s.x-s.fx*q.back,y:0,z:s.z-s.fz*q.back,yaw:base,pitch:0,roll:0}}
   else if(HOLD[id]&&sec<90&&sec>POSE-.1){pose=mix(pose,X(HOLD[id],{hy:HOLD[id].src.hy+.006*Math.sin(t*5)}),sm(inv(POSE-.1,POSE+.12,sec)));if(spi)aim=[-.35,.9,.3];if(vh)ride=2;if(tp){const k=1-inv(POSE,POSE+.9,sec);ex.tw=TAU*2*(1-E.o(inv(POSE-.1,POSE+.65,sec)));wh=.8*k*k;ex.roll=.05*Math.sin(t*5)}}}
  else switch(s.st){
   case'idle':{const c=CHARS[id],mv=inv(.5,2.2,sp);pose=idle();if(mv>0){runK=inv(c.walk*1.25,c.run*.8,sp)*(fw>-.35?1:0);this.ph+=sp*dt*PI/(kit?lerp(.8,1.75,runK):lerp(1.0,1.6,runK));
     const A_=kit?.34:.36,l=gaitFoot(this.ph,A_,kit?.12:.1),r=gaitFoot(this.ph+PI,A_,kit?.12:.1),b=G.src,sg=Math.abs(fw)>Math.abs(sd)?1:.75;
     const wk=X(G,{hy:b.hy+.02*Math.cos(2*this.ph),hr:.04*Math.sin(this.ph),fL:[b.fL[0]+l[1]*sd*sg,l[0],b.fL[2]*.6+l[1]*fw],fR:[b.fR[0]-r[1]*sd*sg,r[0],b.fR[2]*.6+r[1]*fw],lp:l[2]*.4*Math.abs(fw),rp:r[2]*.4*Math.abs(fw)});
     let mp=wk;if(runK>0){const rp=kit?run_({})(this.ph):aWalk(()=>this.ph,{A:.7,lift:.3,lean:.3,hy:.85})(0);mp=mix(wk,rp,runK)}pose=mix(pose,mp,mv);if(runK>.5)md='grip'}break}
   case'guard':pose=vh&&!held?X(SET.kite.guard,{}):X(S.guard,{hy:S.guard.src.hy+.008*Math.sin(t*5)});D=3;aim=vh?SHLD:gt?SHG:[.95,.42,.12];md='face';break;
   case'bstun':pose=mix(X(S.guard,{hy:S.guard.src.hy-.05,cp:S.guard.src.cp+.18,hz:-.1}),S.guard,sm(inv(3,s.stun,f)));D=2;aim=vh?SHLD:gt?SHG:[.95,.42,.12];md='face';break;
   case'charge':{aim=[.05,1,.05];const j=.012*Math.sin(t*63);pose=X(S.charge,{hy:S.charge.src.hy+j,cr:j*1.5});if(vh){ride=held?1:0;if(!held)pose=X(SET.kite.charge,{hy:.76+j})}D=8;break}
   case'awaken':aim=[.3,1,0];pose=mix(X(S.charge,{hy:.6,cp:.5,np:.4}),X(S.charge,both([.85,-.05,.1],{hy:.96,cp:-.42,np:-.55,cr:.02*Math.sin(t*70)})),E.o(inv(8,16,f)));break;
   case'jump':pose=s.vy>5?S.up:s.vy>-3?mix(S.jump,S.up,inv(-1,5,s.vy)):mix(S.jump,X(G,{hy:1,fL:[.18,0,.15],fR:[.2,.08,-.15],lp:.7,rp:.7,aL:[.6,.1,.2],aR:[.6,.1,.2]}),inv(-3,-8,s.vy));break;
   case'dash':if(s.side===0){D=3;this.ph+=sp*dt*PI/1.7;aim=FW;pose=kit?mix(spi?X(DASH,{aR:[.2,-.2,.2]}):DASH,run_({lean:.75})(this.ph),s.y>.2?0:.6):aWalk(()=>this.ph,{A:.8,lift:.35,lean:.5,hy:.8})(0);ex.pitch=kit?.12:0}
     else{D=3;const u=inv(0,15,f),k=Math.sin(PI*u);pose=X(G,{hy:(kit?.88:.85)-.16*k,fL:[.2+.16*k,.1*k,s.side===2?.4*k:.1],fR:[.22+.16*k,.05*k,-.25-.2*k]});ex.roll=s.side===2?0:-s.side*.38*k;ex.pitch=s.side===2?-.22*k:0;ex.dy=.14*k}break;
   case'atk':{const M=MOVES[id][s.mv],m=CHARS[id].moves[s.mv];pose=M.pose(f);D=3;if(gng)aim=aimAt(M,f,SH);if(tr){const b=M.o.box,q=M.o.lash;if(b&&f>=b[0]&&f<m.s+b[1])this.box=1;if(q&&f>=m.s*.35){const e=m.s+m.a;lash=q.wrap&&s.con&&f>=m.s&&f<e+3?'wrap':f<e+(m.a>9?0:5)?'lash':'drag';lq={...q,p:inv(m.s*.4,m.s+Math.min(m.a,4)*.45,f),k:sm(inv(m.s*.35,m.s*.35+3,f)),hot:lash==='wrap'?.6+.6*Math.abs(Math.sin(f*1.4)):inv(m.s*.5,m.s,f)}}if(M.o.spin&&f>=5&&f<m.s+m.a+7){lash='spin';lq={w:-(base+.6*f),x:s.x,z:s.z,p:sm(inv(6,m.s,f)),k:sm(inv(5,9,f)),hot:1}}if(s.mv==='U')lash='drag'}if(gt){md=M.o.back?'back':M.o.play||f>m.s+m.a+m.r*.72?'play':'grip';if(M.o.aim)aim=aimAt(M,f,TRAIL);if(M.o.a&&f<m.s+m.a+m.r*.5){an=M.o.a;az=M.o.z}if(s.mv==='U'&&f>=m.s)aim=TRAIL}if(vh){if(M.o.aim)aim=aimAt(M,f,SHD);if(M.o.ride&&f>=M.o.ride[0]&&f<M.o.ride[1])ride=1;if(M.o.front&&f>=2&&f<m.s)ride=2}if(spi){aim=aimAt(M,f);if(m.thread&&f>=m.s-2&&f<m.s+m.a+9)this.wire=1}if(s.mv==='U'&&f>=m.s&&f<m.s+m.a){this.ph+=sp*dt*PI/1.6;const r=kit?run_({lean:.8})(this.ph):aWalk(()=>this.ph,{A:.8,lift:.3,lean:.45,hy:.82})(0);pose=kit?r:mix(r,X(AG,both([.75,-.05,.55],{hy:.82,hp:.4})),.55)}
     if(M.o.rot){const r=M.o.rot(f);for(const k in r)ex[k]+=r[k]}
     if(M.o.wh)wh=sm(inv(M.o.wh[0]-3,M.o.wh[0]+2,f))*(1-sm(inv(M.o.wh[1]-3,M.o.wh[1]+3,f)));if(tp&&s.mv==='U'&&f>=m.s-6&&f<m.s+m.a){wh=1;ex.tw=f*.8}
     if(m.blink&&f>=5&&f<m.blink||M.o.gone&&f>=M.o.gone[0]&&f<M.o.gone[1])this.vis=false;
     if(s.con&&M.o.hand!=null&&g.other&&f>=m.s-.5&&f<m.s+m.a+3){const h=M.o.hand,q=g.other.chest.clone();q.x-=s.fx*g.other.r*.75;q.z-=s.fz*g.other.r*.75;reach=[{s:h,w:.85*(1-inv(m.s+m.a,m.s+m.a+3,f)),p:q}]}break}
   case'hit':{aim=[-.5,-.3,.7];const p=s.hm===2?S.fold:S.hit[s.hm||0],k=E.o(inv(0,3,f))*(1-sm(inv(s.stun*.45,s.stun,f)));pose=mix(idle(),p,(s.hm===2?1:s.hv>1?1.15:.9)*k);D=2;ex.pitch=-(s.hv>1?.16:.07)*k*(s.hm?-1:1);if(s.hm===2)ex.dy=.1*Math.sin(PI*inv(0,9,f));break}
   case'stagger':aim=[-.4,-.7,.4];pose=X(S.daze,{cr:.18*Math.sin(t*5),nr:.3*Math.sin(t*5+1),hr:.06*Math.sin(t*5)});break;
   case'launch':{D=3;aim=[Math.sin(t*9),.4,Math.cos(t*9)];pose=kit?flail(t):mix(float(t),X(AG,{hy:.95,cp:-.3,np:-.4,aL:[.7,.4,.3],aR:[.7,.4,.3],...legsUp}),.4);ex.pitch=-1.32*sm(inv(0,16,f))+.12*Math.sin(t*6);break}
   case'down':case'ko':aim=[-1,.25,-.02];pose=kit?X(PRONE,{ny:.5}):X(AS,{hy:1,cp:-.08,np:-.1,aL:[.9,-.25,-.08],aR:[.85,-.3,-.08],fL:[.33,0,0],fR:[.27,0,0]});ex.pitch=-R;D=4;break;
   case'getup':{const u=inv(2,20,f);ex.pitch=-R*(1-sm(clamp(u*1.5)));aim=[-.6,.5,.6];pose=mix(kit?KNEE:X(AG,{hy:.55,hp:.5,cp:.6,np:.3,aL:[.2,-.8,.4],aR:[.2,-.8,.4]}),G,sm(inv(.45,1,u)));break}
   case'vanish':this.vis=f>2;pose=spi?X(KC,{aR:[.2,-.4,.4]}):kit?KC:X(AG,{hy:.6,hp:.4});D=1;break;
   case'throwing':if(kit){ex.yaw=f<21?TAU*sm(inv(3,20,f)):0;if(tp&&f<21)wh=.7*Math.sin(PI*inv(0,21,f));pose=f<21?K.T[1]:X(KG,{hp:.35,cp:.3,aL:[.1,0,.9],aR:[.1,0,.9]})}else if(s.th==='CS')pose=f<14?mix(X(AG,both([0,0,.95],{hp:.2,cp:.2})),X(AG,both([-.02,.38,.88],{hy:1,cp:-.35,np:-.4})),sm(inv(1,11,f))):mix(X(AG,both([-.02,.38,.88],{hy:1,cp:-.35,np:-.4})),smash,E.i(inv(14,20,f)));
    else{const u=sm(inv(2,20,f));pose=mix(X(AG,both([0,0,.95],{hp:.2,cp:.2})),X(AG,both([.05,.8,-.4],{hy:.98,cp:-.6,hp:-.2,np:-.3})),u)}if(f<21&&g.other)reach=[0,1].map(h=>({s:h,w:.9,p:g.other.grip}));break;
   case'thrown':{const o=g.other,u=inv(2,20,f);D=3;if(o){const oy=Math.atan2(o.fx,o.fz);if(o.id!=='anvil'){const a=oy+TAU*sm(inv(3,20,f)),r=1.35;abs={x:o.x+Math.sin(a)*r,z:o.z+Math.cos(a)*r,y:.75*Math.sin(PI*Math.min(1,u*.8)),yaw:a+PI,pitch:-1.2*sm(inv(0,.4,u)),roll:0}}else if(s.th==='CS')abs={x:o.x+o.fx*1.5,z:o.z+o.fz*1.5,y:f<14?1.0*sm(inv(1,11,f)):lerp(1.0,.5,E.i(inv(14,20,f))),yaw:oy+PI,pitch:-.25-1.15*sm(inv(8,19,f)),roll:0};else{const a=sm(u)*2.75,r=1.75;abs={x:o.x+o.fx*Math.cos(a)*r,z:o.z+o.fz*Math.cos(a)*r,y:.35+Math.sin(a)*2.1,yaw:oy+PI,pitch:-.4-a*.8,roll:0}}}pose=kit?flail(t):float(t);break}
   case'win':aim=[0,1,.02];if(vh)ride=1;pose=mix(idle(),X(S.win,{cr:.015*Math.sin(t*2)}),sm(inv(6,34,f)));D=12;if(tp){ex.tw=TAU*4*(1-E.o(inv(0,70,f)));wh=.9*(1-sm(inv(20,55,f)))}break;
   default:pose=idle()}
  if(gng&&!g.cine&&s.st!=='atk')aim=g.intro!=null?FR:{guard:FR,bstun:FR,charge:[0,.5,.85],awaken:[.4,.6,.7],dash:[.5,0,.85],hit:[.9,-.2,.3],launch:[.9,.2,.2],stagger:[.8,-.5,.3],thrown:[.9,.2,.2],throwing:[.95,.1,.2],win:[.3,.1,.95]}[s.st]||SH;
  if(vh&&!g.cine&&SAG[s.st])aim=SAG[s.st];
  if(gt&&!g.cine&&g.intro==null){if(SAG[s.st]){aim=SAG[s.st];md='grip'}if(s.st==='jump'||s.st==='dash'&&s.side===0||s.st==='vanish')md='grip',aim=TRAIL;if(s.st==='throwing')md='back';if(s.st==='thrown')md='grip';if(s.st==='down'||s.st==='ko'||s.st==='getup'&&f<12)md='lie';if(s.st==='win')md=f<14?'play':'stand'}
  if(tr&&!g.cine&&g.intro==null){if(s.st==='throwing'&&f<17&&g.other)lash='wrap',lq={hot:1};else if(['launch','down','ko','thrown','stagger','vanish','throwing'].includes(s.st)||s.st==='hit'&&s.hv>1)lash='drag';if(s.st==='win')lq={hot:.5+.4*Math.sin(t*5)}}
  // where the root wants to be
  this.run=lerp(this.run,runK,1-Math.exp(-14*dt));let yaw=base+ex.yaw;if(this.run>.01&&sp>.5)yaw+=wrap(Math.atan2(vx,vz)-base)*this.run;
  const tgt=abs||{x:s.x,y:s.y+ex.dy+(THICK[id]-this.H)*Math.abs(Math.sin(ex.pitch))*(s.st==='down'||s.st==='launch'||s.st==='getup'?1:0),z:s.z,yaw,pitch:ex.pitch,roll:ex.roll,tw:ex.tw};
  if(key!==this.key){this.from={p:this.pose,yaw:wrap(this.root.yaw-tgt.yaw),pitch:wrap(this.root.pitch-tgt.pitch),roll:wrap(this.root.roll-tgt.roll),tw:wrap((this.root.tw||0)-(tgt.tw||0)),y:this.root.y-tgt.y,x:this.root.x-tgt.x,z:this.root.z-tgt.z};const jump_=Math.hypot(this.from.x,this.from.z)>2.2;if(jump_||s.st==='vanish'||!this.key){this.from.x=this.from.z=0;this.from.y=0}
   this.bl=0;this.bd=D/60;this.key=key}
  this.bl+=dt;const u=sm(clamp(this.bl/this.bd)),F=this.from;const r=this.root;
  if(u<1&&F){pose=mix(F.p,pose,u);const q=1-u;r.x=tgt.x+F.x*q;r.y=tgt.y+F.y*q;r.z=tgt.z+F.z*q;r.yaw=tgt.yaw+F.yaw*q;r.pitch=tgt.pitch+F.pitch*q;r.roll=tgt.roll+F.roll*q;r.tw=(tgt.tw||0)+F.tw*q}else Object.assign(r,{x:tgt.x,y:tgt.y,z:tgt.z,yaw:tgt.yaw,pitch:tgt.pitch,roll:tgt.roll,tw:tgt.tw||0});
  if(tp){r.q=(this.rq??=new THREE.Quaternion()).setFromEuler(_eu.set(r.pitch,r.yaw,r.roll,'YXZ')).multiply(_tq.setFromAxisAngle(_up,r.tw));this.wh=lerp(wh,this.wh,Math.exp(-22*dt));this.ang=(this.ang+dt*(1.5+(s.rv||0)*.22+this.wh*26))%TAU}
  this.pose=pose;solveRig(this.d,r,pose,reach,this.out);
  if(vh)this.seat=this.place(s,g,r,ride,base,t);
  if(gt){const S_=Math.sin(base),C_=Math.cos(base),at=(l,q,o)=>({m:md,x:s.x+S_*l+C_*q,z:s.z+C_*l-S_*q,...o}),c=g.cine;this.broke=!!c&&s.i===c.i&&c.F>=BREAK;
   this.seat=md==='lie'?c?{m:'lie',x:c.x+c.ax*2.1-c.az*1.5,y:.06,z:c.z+c.az*2.1+c.ax*1.5,yaw:base+.6,pitch:-R}:at(.1,-.75,{y:.06,yaw:base+.5,pitch:-R}):md==='stand'?at(.1,.42,{y:-FOOT,yaw:base+.15,pitch:-.05}):md==='face'?{m:'grip',yaw:base,face:1}:{m:md,yaw:r.yaw,a:an,z:az,beat:!g.cine&&g.intro==null&&s.st==='atk'&&onbeat(s)}}
  if(tr){const o=g.other;if((lash==='wrap'||lash==='coil')&&!o)lash='hold';this.body.pose(this.out,null,t,{hot:0,...lq,m:lash,yaw:base,c:o?.chest,r:lq?.r||(o?.id==='anvil'?.6:.36)});this.swing=s.st==='atk'&&lash!=='hold'&&lash!=='drag'}
  else if(spi||gng||vh||gt){_ai.set(aim[0],aim[1],aim[2]).normalize().applyEuler(_eu.set(r.pitch,r.yaw,r.roll,'YXZ'));if(s.st==='down'||s.st==='ko')gng?_ai.set(.1,1,.1):_ai.set(Math.sin(r.yaw+1.4),.02,Math.cos(r.yaw+1.4));this.aim.lerp(_ai,s.st==='atk'?1-Math.exp(-55*Math.max(dt,.001)):1-Math.exp(-14*Math.max(dt,.001)));if(this.aim.lengthSq()<.05)this.aim.copy(_ai);this.body.pose(this.out,this.aim.clone(),t,this.seat)}else this.body.apply(this.out);
  const n=Math.floor(this.ph/PI);this.stepped=n!==this.steps&&(walk||s.st==='idle'&&sp>.8);this.steps=n;
  this.speed=this.hist.length?this.at(w-.03).distanceTo(this.out.c)/.03:0;
  // remember the last half second for trails, arcs, after-images and the scarf
  const h=this.hist.length>=72?this.hist.pop():{o:newOut(),w:0,yaw:0};h.w=w;h.yaw=r.yaw;for(let i=0;i<16;i++){h.o.p[i].copy(this.out.p[i]);h.o.q[i].copy(this.out.q[i])}h.o.c.copy(this.out.c);if(gt)gtip(this.body.seat,h.tip??=V());if(tr)ttip(this.body,h.tip??=V());if(vh)tip(this.body.seat,h.tip??=V());this.hist.unshift(h);if(gt)this.swing=s.st==='atk'&&(md==='grip'||s.mv==='L1'||s.mv==='DA');if(vh)this.swing=s.st==='atk'&&held&&!ride}
 /* where CHAIR's chair is: in her hand, under her (ride 1), in front of her (2), in the air or on the floor */
 place(s,g,r,ride,base,t){const c=g.cine,S=Math.sin(base),C=Math.cos(base),at=(l,q,o={})=>({m:'at',x:s.x+S*l+C*q,y:0,z:s.z+C*l-S*q,yaw:base,...o});
  if(c){const p=(l,q,o={})=>({m:'at',x:c.x+c.ax*l+c.az*q,y:0,z:c.z+c.az*l-c.ax*q,yaw:Math.atan2(c.ax,c.az),...o});return s.i===c.i?c.F<26?{m:'grip',yaw:r.yaw}:p(-2.4,0):p(2.1,-1.5,{roll:PI/2,y:.21,yaw:.6})}
  // she won with it lying somewhere: it comes back to be sat on
  if(s.kd&&s.st!=='win'){if(s.kd===1)return{m:'fly',x:s.kx,y:1.02,z:s.kz,yaw:t*21,pitch:.35};if(s.kd===2)return{m:'at',x:s.kx,y:0,z:s.kz,yaw:base+PI*.12,...(this.yk===undefined||this.kk!==s.kx?(this.kk=s.kx,this.yk=base+.5,{yaw:this.yk}):{yaw:this.yk})}}
  if(ride===1)return{m:'at',on:!s.kd,x:r.x,y:Math.max(0,this.out.p[0].y-.545),z:r.z,yaw:r.yaw,pitch:r.pitch};if(ride===2)return at(.52,.02,{yaw:base+PI});
  if(s.st==='throwing'||s.st==='thrown')return at(-.3,-1.05);if(s.st==='down'||s.st==='ko'||s.st==='getup'&&s.F<12)return at(.2,-.85,{roll:PI/2,y:.21,yaw:base+.7});return{m:'grip',yaw:r.yaw}}
 find(w){const h=this.hist;let i=0;while(i<h.length-2&&h[i+1].w>w)i++;return i}
 sample(w,fn){const h=this.hist;if(h.length<2)return fn(h[0]||{o:this.out,yaw:this.root.yaw});const i=this.find(w),a=h[i],b=h[i+1],u=clamp((a.w-w)/(a.w-b.w||1));return fn(a).lerp(fn(b),u)}
 at(w){return this.sample(w,h=>h.o.c.clone())}
 /* what the other fighter needs to know to grab or hit this one */
 info(s){const o=this.out;return{id:this.id,x:s.x,z:s.z,fx:s.fx,fz:s.fz,r:CHARS[this.id].r,chest:o.p[B.chest].clone().addScaledVector(V(0,1,0).applyQuaternion(o.q[B.chest]),.1),grip:o.p[B.spine].clone()}}}
function mix(a,b,u){if(u<=0)return a;const r=new Float32Array(26);for(let i=0;i<26;i++)r[i]=a[i]+(b[i]-a[i])*u;r.src=(u>.5?b:a).src;return r}
