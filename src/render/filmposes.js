// Key poses drawn for the film; anim.js builds the playable move set from them.
import {PI,lerp,clamp} from './math.js';
import {P,X} from './rig.js';
const W=t=>t;
const gaitFoot=(ph,Am,lift)=>{const s=((ph%(2*PI))+2*PI)%(2*PI);if(s<PI){const u=s/PI;return[0,Am*(1-2*u),lerp(-.25,.55,u*u)]}const u=(s-PI)/PI;return[lift*Math.sin(u*PI),-Am*Math.cos(u*PI),lerp(.7,-.3,u)]};
const AS=P({hy:.95,cp:.12,aL:[.34,-.82,.12],aR:[.34,-.82,.12],fL:[.27,0,.1],fR:[.27,0,-.1]});
const AG=X(AS,{hy:.85,hp:.12,cp:.18,aL:[.2,-.3,.55],aR:[.2,-.35,.5],fL:[.3,0,.28],fR:[.3,0,-.25],np:-.05});
const aWalk=(phase,o={})=>t=>{const ph=phase(t),Am=o.A||.5,l=gaitFoot(ph,Am,o.lift||.16),r=gaitFoot(ph+PI,Am,o.lift||.16),c=Math.cos(ph);
 return P({hy:(o.hy||.92)+.025*Math.cos(2*ph),hr:.05*Math.sin(ph),hw:-.12*c,cy:.28*c,cr:-.06*Math.sin(ph),hp:o.lean||.04,cp:.12+(o.lean||0),np:-(o.lean||0)*.8,
  aL:[.36,-.72,-.42*c+.12],aR:[.36,-.72,.42*c+.12],fL:[.2,l[0],l[1]],fR:[.2,r[0],r[1]],lp:l[2],rp:r[2]})};
const float=t=>{const w=W(t)*7;return P({hy:.9,cp:-.15,cr:.2*Math.sin(w*.8),aL:[.75,.25+.25*Math.sin(w),.2],aR:[.75,.3+.25*Math.cos(w*1.1),.1],fL:[.35,.12+.1*Math.sin(w),.25],fR:[.3,.05+.1*Math.cos(w),-.2],np:.2,lp:.5,rp:.5})};
const KS=P({hy:.985,cp:.02,aL:[.16,-.92,.08],aR:[.16,-.92,.08],fL:[.13,0,.05],fR:[.15,0,-.08]});
const KG=P({hy:.88,hp:.12,cp:.16,cy:-.35,hw:-.3,np:-.05,ny:.4,aL:[-.05,-.12,.62],aR:[-.18,-.18,.42],fL:[.14,0,.3],fR:[.2,0,-.3],rp:.35});
const kBounce=t=>{const s=Math.abs(Math.sin(W(t)*7.5));return X(KG,{hy:.86+.07*s,fL:[.14,.03*s,.28],fR:[.18,.045*s,-.26],lp:.25*s,rp:.4,aL:[-.05,-.12+.05*s,.6]})};
const KC=P({hy:.52,hp:1.0,cp:.35,np:-.85,aL:[.02,-.25,.95],aR:[.12,-.72,-.42],fL:[.12,0,.25],fR:[.14,.03,-.55],lp:.1,rp:.85});
const kRun=(f=3.4,o={})=>t=>{const ph=2*PI*f*W(t),A=.62,z=o.z??-.12,l=gaitFoot(ph,A,.42),r=gaitFoot(ph+PI,A,.42),c=Math.cos(ph);
 return P({hy:(o.hy||.84)+.05*Math.cos(2*ph+.6),hp:o.lean??.42,cp:.22,np:-.45,hw:-.18*c,cy:.42*c,aL:[.12,-.42+.12*c,-.62*c-.02],aR:[.12,-.42-.12*c,.62*c-.02],fL:[.07,l[0],l[1]+z],fR:[.07,r[0],r[1]+z],lp:l[2]+.2,rp:r[2]+.2})};
const DASH=P({hy:.8,hp:.75,cp:.25,np:-.7,aL:[.25,-.4,-.75],aR:[.25,-.4,-.75],fL:[.1,.1,.35],fR:[.1,.35,-.75],lp:.4,rp:1.3});
const ST={pR:P({hy:.84,hp:.35,cp:.15,cy:.7,np:-.3,aR:[0,.08,1],aL:[.2,-.35,-.3],fL:[.12,0,.4],fR:[.12,.12,-.65],rp:1}),
 pL:P({hy:.84,hp:.35,cp:.15,cy:-.7,np:-.3,aL:[0,.08,1],aR:[.2,-.35,-.3],fR:[.12,0,.4],fL:[.12,.12,-.65],lp:1}),
 kR:P({hy:.95,hp:-.5,hw:.7,cp:.1,np:.1,aL:[.5,-.2,.4],aR:[.6,-.4,-.4],fL:[.05,.05,-.15],fR:[-.05,1.0,.95],rp:-.5,lp:.6}),
 kF:P({hy:1,hp:-.7,cp:.25,np:.3,aL:[.6,.1,-.2],aR:[.6,-.1,-.3],fL:[.1,.45,.1],fR:[.02,.85,1.0],lp:.9,rp:-.6})};
const TUCK=P({hy:.8,hp:.5,cp:.6,np:.3,aL:[.05,-.55,.5],aR:[.05,-.55,.5],fL:[.1,.35,.22],fR:[.1,.38,.15],lp:.8,rp:.8});
const flail=t=>{const w=W(t)*13;return P({hy:.92,cp:-.35,np:-.3+.2*Math.sin(w),cr:.2*Math.sin(w*.7),aL:[.7,.3+.4*Math.sin(w),.3],aR:[.7,.3+.4*Math.cos(w*1.1),.2],fL:[.2,.2+.14*Math.sin(w),.3],fR:[.2,.12+.14*Math.cos(w),-.3],lp:.8,rp:.8})};
const flurry=t=>{const s=Math.sin(W(t)*2*PI*4.6),a=clamp(.5+s*.9),b=1-a;return P({hy:.8,hp:.22,cp:.12,cy:.55*(a-b),np:-.25,aR:[-.12*a,lerp(-.25,.02,a),lerp(.25,1,a)],aL:[-.12*b,lerp(-.25,.02,b),lerp(.25,1,b)],fL:[.16,0,.35],fR:[.18,0,-.35],rp:.4})};
const LEAN=P({hy:.62,hz:.12,hp:-.95,cp:-.35,np:.5,aL:[.75,-.55,-.2],aR:[.7,-.65,-.1],fL:[.2,0,.28],fR:[.22,0,-.12],rp:.35});
const LAND=P({hy:.46,hp:.65,cp:.35,np:-.7,aL:[.1,-.54,.84],aR:[.75,.05,-.45],fL:[.24,0,.32],fR:[.3,0,-.42],rp:.6});
const PRONE=P({hy:1,cp:-.02,np:-.05,ny:.5,aL:[.45,.55,.1],aR:[.35,-.75,.05],fL:[.16,.02,0],fR:[.2,.1,.02],lp:1.3,rp:1.3});
const KNEE=P({hy:.5,hz:-.05,hp:.35,cp:.45,np:.35,aL:[-.02,-.35,.62],aR:[.15,-.72,.66],fL:[.14,0,.42],fR:[.15,.02,-.52],rp:1.1});

const CS=P({hy:.985,cp:.02,aL:[.15,-.94,.06],aR:[.17,-.92,.06],fL:[.12,0,.05],fR:[.13,0,-.06]});
const RISE=t=>P({hy:1,cp:-.22+.04*Math.sin(t*5),np:-.38,aL:[.8,-.18+.05*Math.sin(t*4),.02],aR:[.8,.05+.05*Math.sin(t*4+1),.12],fL:[.1,.03,.06],fR:[.12,.09,-.14],lp:.8,rp:1});
export {gaitFoot,AS,AG,aWalk,float,KS,KG,kBounce,KC,kRun,DASH,ST,TUCK,flail,flurry,LEAN,LAND,PRONE,KNEE,CS,RISE};
