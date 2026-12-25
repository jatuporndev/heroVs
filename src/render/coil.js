// COIL: a sleepy night-shift electrician. The curls are the coil: black until the ring wakes, violet after. No mask, the face is painted on in ink.
import * as THREE from 'three';
import {PI,V,clamp,lerp,hash} from './math.js';
import {B,DIM,P} from './rig.js';
import {owner,scene,U,toon,inkClip,part} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,wardrobe} from './bodies.js';
owner.id='coil';
const SK='#eaa676',GLOW='#c43bff',CLIPC='vec3(1.5,.25,2.6)';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
const lathe=(l,n=40,a=0,b=2*PI)=>new THREE.LatheGeometry(l.map(([x,y])=>new THREE.Vector2(x,y)),n,a,b);
/* rest-pose landmarks: hip 1.02, chest 1.33, shoulder (.172,1.545), elbow .28 and wrist .54 along the arm */
const ARM=`float ax=abs(p.x);vec2 q=vec2(ax,p.y)-vec2(.172,1.545);float s=dot(q,vec2(.727,-.687));bool arm=ax>.21&&p.y>1.05&&s>0.;`;
const hSpec=[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.1},{b:'hips',m:1,a:[.06,-.045,-.03],r:.094},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.1,r2:.106},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.112,r2:.12},{b:'chest',m:1,a:[.082,.125,-.006],r:.1},{b:'chest',a:[0,.19,-.005],e:[0,.32,.014],r:.05,r2:.046,k:.05},
 {b:'ua*',a:[.004,-.012,0],r:.074},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.06,r2:.052},{b:'fa*',a:[0,0,0],e:[0,-.24,0],r:.046,r2:.034},
 {b:'th*',a:[0,-.02,0],e:[0,-.46,0],r:.09,r2:.06},{b:'sh*',a:[0,0,.004],e:[0,-.2,0],r:.058,r2:.056},{b:'sh*',a:[0,-.17,0],e:[0,-.43,0],r:.066,r2:.05,k:.012},
 {b:'ft*',a:[0,-.005,-.02],e:[0,-.04,.14],r:.05,r2:.038,k:.03},{b:'ft*',a:[0,-.045,-.045],r:.036,k:.03}];
const hPaint=`vec3 wh=rgb(244.,242.,238.),gy=rgb(196.,196.,206.),bk=rgb(30.,28.,40.),gl=rgb(190.,50.,255.);${ARM}col=bk;
 if(!arm){if(p.y>1.075){col=wh;float e=ax-(.02+max(p.y-1.18,0.)*.42);if(p.z>0.&&e<0.&&p.y>1.18)col=bk;if(p.z>0.&&abs(e)<.006&&p.y>1.18)gGlow+=gl*1.5;if(p.z>0.&&ax<.0045&&p.y<=1.18)col=bk;if(p.z>0.&&abs(ax-.105)<.004&&p.y<1.4)col=gy;if(p.z<0.&&ax<.006)gGlow+=gl*1.2;}
  if(abs(p.y-1.05)<.028){col=rgb(52.,46.,60.);if(p.z>0.&&ax<.034)col=rgb(206.,124.,66.);if(p.z>0.&&ax<.016)gGlow+=gl*1.2;}
  if(p.y>1.575&&ax<.08)col=rgb(234.,166.,118.);
  if(p.y<.36){col=wh;if(p.y>.33)gGlow+=gl*1.4;if(p.z>.05&&p.y<.11||p.y<.03)col=bk;if(abs(p.y-.2)<.007)col=gy;}}
 if(arm){col=wh;if(abs(s-.1)<.005)col=gy;if(s>.262)col=bk;if(s>.25&&s<.264)gGlow+=gl*1.4;}`;
export const coil=new Fighter(DIM.coil,REST,hSpec,.0168,.018,toon({paint:hPaint,rest:true,rim:.5,clip:'uFc-p.y',clipC:CLIPC}),inkClip('uFc-p.y'));
const hero=[coil.mesh,coil.ink],civ=[],cut=m=>{m.userData.clip=true;return m},put=(l,m)=>{l.push(m);return m};hero.forEach(cut);

/* ── the face, drawn the way a comic draws it. y .115 is the eye line ── */
const face=`float ax=abs(p.x);vec3 ink=rgb(22.,16.,26.),sh=rgb(214.,128.,78.);bool f=p.z>.03;float w=step(p.y+1.63,uFc);
 if(p.y<-.0||p.z<-.02&&p.y<.05)col=sh;
 if(f){vec2 e=vec2(ax-.036,p.y-.112);float top=.0032-e.x*e.x*5.-e.x*.05,bot=-.0108+e.x*e.x*21.;
  if(abs(e.x)<.0235&&e.y<top&&e.y>bot){col=rgb(250.,248.,246.);vec2 i=vec2(e.x+(p.x>0.?.002:-.002),e.y+.0005);i.y+=.0022;float r=length(i*vec2(1.,.92));if(r<.0094){col=mix(rgb(70.,44.,36.),rgb(168.,20.,226.),w);gGlow+=rgb(190.,40.,255.)*.9*w;}if(r<.0042){col=ink;gGlow=vec3(0.);}}
  if(abs(e.x)<.0265&&e.y>top-.001&&e.y<top+.0048)col=ink;
  if(abs(e.x)<.021&&abs(e.y-bot+.0008)<.0011)col=ink;
  if(abs(e.x)<.018&&abs(e.y-bot+.0062)<.0014)col=sh;
  if(abs(e.x)<.02&&abs(e.y-top-.0085)<.0012)col=sh;
  float b=p.y-(.1335+(ax-.02)*.1);if(ax>.0125&&ax<.0635&&abs(b)<.0044-.0018*smoothstep(.045,.0635,ax))col=ink;
  if(ax<.0075&&abs(p.y-.127+ax*.6)<.0012)col=sh;
  if(p.y>.062&&p.y<.069&&ax<.014)col=sh;
  float m=p.y-(.0545-ax*.09+.0009*sin(ax*900.));if(ax<.03&&ax>.0012&&abs(m)<.0026)col=ink;
  if(ax<.022&&abs(p.y-.0415+ax*.05)<.0014)col=rgb(120.,52.,44.);if(ax<.012&&abs(p.y-.031)<.0016)col=sh;
  if(p.y<.008+.0022*sin(p.x*1500.)&&ax<.021-(.012-p.y)*.2)col=ink;}`;
const head=part(sdfGeo(both([{b:'head',a:[0,.125,-.008],r3:[.084,.106,.098]},{b:'head',a:[0,.05,.03],r3:[.06,.056,.06],k:.05},{b:'head',a:[0,.012,.054],r3:[.032,.022,.026],k:.03},{b:'head',m:1,a:[.05,.04,.012],r:.026,k:.03},{b:'head',m:1,a:[.045,.085,.05],r:.026,k:.03},
 {b:'head',a:[0,.112,.088],e:[0,.076,.108],r:.0075,r2:.0125,k:.016},{b:'head',m:1,a:[.087,.1,-.006],r3:[.013,.028,.02],k:.01}]),null,.0078),toon({color:SK,paint:face,rim:.4}),coil.at('head'));
hero.push(head);civ.push(head);

/* ── the curls: one puff per point of a spiral over the skull, with a fringe that stops at the hairline ── */
const puffs=[{b:'head',a:[0,.182,-.042],r3:[.12,.115,.1]}],HC=[0,.19,-.03],HR=[.142,.128,.132];
for(let i=0;i<78;i++){const y=1-2*(i+.5)/78,r=Math.sqrt(1-y*y),a=i*2.39996,x=Math.cos(a)*r*HR[0]+HC[0],z=Math.sin(a)*r*HR[2]+HC[2],h=y*HR[1]+HC[1];if(h<.062||z>.0&&h<.2&&Math.abs(x)<.1||z>.03&&h<.17)continue;puffs.push({b:'head',a:[x,h,z],r:.036+.011*hash(i+3),k:.009})}
for(const[x,y,z,r]of[[-.082,.178,.05,.026],[-.06,.182,.076,.021],[-.034,.187,.092,.02],[-.004,.176,.1,.025],[.026,.186,.095,.02],[.053,.181,.081,.022],[.08,.176,.056,.027],[-.104,.15,.02,.03],[.104,.148,.022,.031],[-.112,.11,-.012,.028],[.112,.108,-.012,.029],[-.045,.222,.08,.034],[.01,.228,.088,.036],[.058,.222,.072,.034]])puffs.push({b:'head',a:[x,y,z],r,k:.008});
puffs.push({b:'head',m:1,a:[.084,.13,.026],e:[.077,.066,.03],r:.0115,r2:.008,k:.006});
export const hair=part(sdfGeo(both(puffs),null,.0098),toon({rim:.5,paint:`float w=step(p.y+1.63,uFc);vec3 c=(p-vec3(0.,.19,-.03))/vec3(.178,.164,.168);float d=length(c),t=smoothstep(.06,.27,p.y);
 vec3 lo=mix(rgb(30.,24.,34.),rgb(112.,0.,190.),w),hi=mix(rgb(62.,52.,66.),rgb(172.,14.,250.),w);col=mix(lo,hi,t);if(d<.8&&p.z<.02)col=mix(rgb(16.,12.,18.),rgb(70.,0.,124.),w);gGlow+=col*.22*w;`}),coil.at('head'));
hero.push(hair);civ.push(hair);

/* ── the stand-up collar both jackets share ── */
{const g=lathe([[.074,.195],[.084,.225],[.096,.275],[.104,.325],[.101,.33]],36,.5,2*PI-1),c=part(g,toon({side:THREE.DoubleSide,rim:.45,paint:`col=rgb(244.,242.,238.);if(length(p.xz)<.0+.074+(p.y-.195)*.2)col=rgb(190.,190.,202.);if(abs(p.y-.312)<.0035)col=rgb(176.,176.,190.);`}),coil.at('chest'),[0,0,-.004],[.05,0,0]);c.scale.set(1.04,1,1.02);hero.push(c);civ.push(c)}

/* ── coat tails, skinned half to the hips and half to whichever thigh is near ── */
{const N=36,M=9,pos=[],si=[],sw=[],ix=[];for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const v=j/M,a=lerp(.8+.1*v,2*PI-.8-.1*v,i/N),x=Math.sin(a)*lerp(.128,.25,v**.7),z=Math.cos(a)*lerp(.12,.25,v**(Math.cos(a)<0?.5:1))-.012*v,k=clamp(.5+x/.18),t=v*.62;pos.push(x,1.085-v*.56+.05*v*Math.cos(a),z);si.push(B.hips,B.thL,B.thR,0);sw.push(1-t,t*k,t*(1-k),0);if(i<N&&j<M){const q=j*(N+1)+i;ix.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('rest',new THREE.Float32BufferAttribute(pos.slice(),3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(ix);g.computeVertexNormals();
 const m=put(hero,cut(coil.skin(toon({rest:true,rim:.4,side:THREE.DoubleSide,clip:'uFc-p.y',clipC:CLIPC,paint:`float a=atan(p.x,p.z),b=1.085+.05*(1.085-p.y)/.56*cos(a)-p.y;col=rgb(244.,242.,238.);if(!gl_FrontFacing)col=rgb(120.,30.,160.);else{if(b>.5)col=rgb(196.,196.,206.);if(abs(b-.49)<.006)gGlow+=rgb(190.,50.,255.)*1.5;if(abs(abs(a)-1.57)<.02||abs(abs(a)-2.6)<.014)col=rgb(196.,196.,206.);}`}),g)));m.castShadow=m.receiveShadow=true;put(hero,cut(coil.skin(inkClip('uFc-p.y'),g)))}

/* ── copper windings on the forearms ── */
const wind=[[.0005,.002],[.05,0],[.056,-.008],[.056,-.02]];for(let i=0;i<=56;i++)wind.push([.0535-.006*i/56+.0095*Math.abs(Math.sin(i/56*PI*6)),-.022-.15*i/56]);wind.push([.053,-.174],[.053,-.188],[.046,-.194],[.0005,-.196]);
const windG=lathe(wind,24),windM=toon({rim:.9,paint:`col=rgb(214.,118.,58.);float r=length(p.xz),b=.0535+.006*(p.y+.022)/.15;gGlow+=rgb(214.,110.,50.)*.22;if(r>b+.0075)col=rgb(255.,186.,120.);if(r<b+.003)col=rgb(120.,52.,28.);if(p.y>-.021||p.y<-.173)col=rgb(40.,36.,52.);if(abs(p.y+.0975)<.0085)gGlow+=rgb(190.,50.,255.)*1.6;`});
for(const s of['L','R']){const g=put(hero,new THREE.Group());coil.at('fa'+s).add(g);part(windG,windM,g,[0,-.03,0],[0,0,0],false)}
const fg=fistGeo(SK);for(const s of['L','R']){const m=part(fg,toon({vc:true,rim:.35}),coil.at('ha'+s));m.scale.set((s==='L'?-1:1)*.95,1,.95);if(s==='R'){const r=ringMesh('#b8713c',GLOW,1);wear(m,r,.0102);r.scale.setScalar(1.3)}hero.push(m);civ.push(m)}

/* ── before the ring wakes: a white work jacket, black trousers, plain shoes ── */
const cSpec=[
 {b:'hips',a:[-.05,.01,0],e:[.05,.01,0],r:.108},{b:'hips',m:1,a:[.056,-.06,-.015],r:.1,k:.06},
 {b:'spine',a:[0,-.09,0],e:[0,.13,.005],r:.128,r2:.124,k:.02},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.122,r2:.126},{b:'chest',m:1,a:[.086,.13,-.008],r:.102},{b:'chest',a:[0,.2,-.005],e:[0,.32,.014],r:.05,r2:.046,k:.04},
 {b:'ua*',a:[.004,-.01,0],r:.08},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.068,r2:.06},{b:'fa*',a:[0,0,0],e:[0,-.2,0],r:.06,r2:.056},{b:'fa*',a:[0,-.2,0],e:[0,-.255,0],r:.033,r2:.031,k:.008},
 {b:'th*',a:[0,-.02,0],e:[0,-.46,0],r:.094,r2:.072},{b:'sh*',a:[0,0,0],e:[0,-.42,0],r:.07,r2:.058},{b:'ft*',a:[0,-.0,-.03],e:[0,-.036,.14],r:.05,r2:.04,k:.03},{b:'ft*',a:[0,-.042,-.05],r:.038,k:.03}];
const cPaint=`vec3 wh=rgb(240.,238.,234.),gy=rgb(192.,192.,202.),bk=rgb(38.,36.,46.);${ARM}col=wh;
 if(!arm){if(p.y<1.03)col=bk;if(p.y>1.03&&p.y<1.065)col=gy;if(p.z>0.&&ax<.004&&p.y>1.03)col=rgb(90.,88.,100.);if(p.z>.03&&p.y>1.12&&p.y<1.2){float e=ax-.1+(p.y-1.12)*.3;if(abs(e)<.0045)col=rgb(120.,118.,132.);}
  if(p.z>0.&&p.x>.05&&p.x<.115&&p.y>1.375&&p.y<1.44)col=(p.y>1.425)?gy*.8:gy;if(p.y>1.49&&abs(p.y-1.5-ax*.12)<.004)col=gy;if(p.y>1.575&&ax<.08)col=rgb(234.,166.,118.);
  if(p.y<.115){col=rgb(226.,224.,222.);if(p.y<.03)col=rgb(120.,40.,160.);if(p.z>.1&&p.y<.07)col=gy;}}
 if(arm){if(abs(s-.11)<.005)col=gy;if(s>.445)col=gy;if(s>.478)col=rgb(234.,166.,118.);}`;
{const g=sdfGeo(both(cSpec),coil.bn,.0168,true,.02),m=put(civ,cut(coil.skin(toon({paint:cPaint,rest:true,rim:.35,clip:'p.y-uFc',clipC:CLIPC}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(coil.skin(inkClip('p.y-uFc'),g)))}

const wearing=wardrobe(hero,civ,U.fc);
export const dress=(form,on,line)=>{wearing(form,on,line);hair.scale.setScalar(form==='civ'?.95:form==='mix'?lerp(.95,1.04,clamp((line-1.1)*2))+.12*Math.sin(PI*clamp((line-1.2)/.85)):1.04)};
export const STAND={
 hero:P({hy:.95,hz:-.02,hp:.06,hw:-.32,cp:.06,cy:-.12,np:.0,ny:.3,nr:-.05,aL:[.2,-.84,.16],aR:[.3,.1,.62],fL:[.14,0,.16],fR:[.18,0,-.2],rp:.15}),
 civ:P({hy:.975,hz:-.01,hp:-.04,cp:.2,cy:.05,np:.02,ny:.06,nr:.06,aL:[.08,-.86,.16],aR:[.08,-.86,.16],fL:[.13,0,.05],fR:[.17,0,-.05]})};

/* ── loose current: jagged ribbons that jump between two points and change shape a few times a second. Asked for anew every frame ── */
const mat=(h,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(h).multiplyScalar(k),side:THREE.DoubleSide}),bM=mat('#9448ff',2.1),bW=mat('#e6d2ff',2),K=8,mkBolt=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((K+1)*4*3),3));const ix=[];for(let k=0;k<K;k++)for(const o of[0,2]){const a=k*4+o;ix.push(a,a+1,a+4,a+1,a+5,a+4)}g.setIndex(ix);const m=new THREE.Mesh(g,bM);m.frustumCulled=false;m.visible=false;scene.add(m);return m},bolts=Array.from({length:32},mkBolt);let used=0;
export function bolt(a,b,w,seed,r=.008,amp=.12,hot=0){const m=bolts[used++];if(!m)return;m.visible=true;m.material=hot?bW:bM;const t=Math.floor(w*18)*7+seed*31,L=a.distanceTo(b)*amp,p=m.geometry.attributes.position;for(let k=0;k<=K;k++){const u=k/K,e=k&&k<K?1:0,j=n=>(hash(t+k*3.7+n)-.5)*2*L*e,x=lerp(a.x,b.x,u)+j(1),y=lerp(a.y,b.y,u)+j(2),z=lerp(a.z,b.z,u)+j(3),q=r*(e?1:.15);p.setXYZ(k*4,x-q,y,z);p.setXYZ(k*4+1,x+q,y,z);p.setXYZ(k*4+2,x,y-q,z);p.setXYZ(k*4+3,x,y+q,z)}p.needsUpdate=true}
/* lightning from the sky, alive for a moment. n: how many forks */
const sky=[];export function strike(x,y,z,w,r=.09,n=2,life=.2){sky.push({x,y,z,w,r,n,life});if(sky.length>8)sky.shift()}
/* charges: small lit beads, three to a victim; orbs: the thrown kind */
const bead=new THREE.SphereGeometry(1,12,8),core=mat('#efd8ff',1.7),shell=new THREE.MeshBasicMaterial({color:'#a02cff',transparent:true,opacity:.42,depthWrite:false}),mkBead=s=>{const g=new THREE.Group(),c=new THREE.Mesh(bead,core),o=new THREE.Mesh(bead,shell);o.scale.setScalar(1.75);g.add(c,o);g.scale.setScalar(s);g.visible=false;scene.add(g);return g};
const beads=[0,1].map(()=>[0,1,2].map(()=>mkBead(.05))),orbs=[0,1,2,3].map(()=>mkBead(.2)),_p=V(),_r=V();
/* who: {o the actor, foe its rival's actor, n charges, k how much current is running over him, hand 0..1, to a point the hand is wired to} */
export function currents(who,pj,w){used=0;for(let i=sky.length;i--;){const s=sky[i],x=(w-s.w)/s.life;if(x>=1||x<0){sky.splice(i,1);continue}for(let k=0;k<s.n;k++)bolt(_p.set(s.x+(hash(s.w*97+k)-.5)*3.5,15,s.z+(hash(s.w*57+k)-.5)*3.5),_r.set(s.x+(k?(hash(k+s.w*31)-.5)*.9:0),s.y,s.z+(k?(hash(k*3+s.w*31)-.5)*.9:0)),w,k+i*5,s.r*(k?.45:1)*(1-x*x),.055);bolt(_p.set(s.x+(hash(s.w*97)-.5)*3.5,15,s.z+(hash(s.w*57)-.5)*3.5),_r.set(s.x,s.y,s.z),w,i*5,s.r*.42*(1-x*x),.055,1)}
 for(let i=0;i<2;i++){const q=who[i],n=q?q.n:0;beads[i].forEach((b,j)=>{b.visible=j<n;if(!b.visible)return;const a=w*3.1+j*2*PI/3,R_=q.foe.id==='anvil'?.85:.56,c=q.foe.out.c;b.position.set(c.x+Math.cos(a)*R_,c.y+.28+.16*Math.sin(w*2.3+j*2.1),c.z+Math.sin(a)*R_);b.scale.setScalar(.05*(1+.2*Math.sin(w*17+j*3)));if(hash(Math.floor(w*9)+j*5+i)>.45)bolt(b.position,q.foe.out.p[j===1?1:2],w,40+j+i*3,.006,.2)});
  if(q?.dash){const a=q.o.at(w-.09),b=q.o.out.c;for(let j=0;j<3;j++)bolt(_p.set(a.x,a.y-.4+j*.4,a.z),_r.set(b.x,b.y-.3+j*.35,b.z),w,70+j+i*3,.03,.12)}
  if(!q||!q.k)continue;const o=q.o.out,h=o.p[3],T=Math.floor(w*7);for(let j=0;j<4;j++)if(hash(T+j*13+i*7)<q.k*.8){const a=hash(T*3+j)*6.28,b=a+.8;bolt(_p.set(h.x+Math.cos(a)*.16,h.y+.17+.12*hash(T+j),h.z+Math.sin(a)*.15),_r.set(h.x+Math.cos(b)*.27,h.y+.24+.2*hash(T+j*2),h.z+Math.sin(b)*.26),w,j+i*9,.0055,.22)}
  if(q.hand)for(let j=0;j<3;j++){const p=o.p[9],a=j*2.1+T;bolt(p,_r.set(p.x+Math.cos(a)*.22*q.hand,p.y+.16*Math.sin(a*1.7)*q.hand,p.z+Math.sin(a)*.22*q.hand),w,20+j+i*4,.007,.25)}
  if(q.to){bolt(o.p[9],q.to,w,60+i,.022,.09);bolt(o.p[9],q.to,w,60+i,.009,.09,1);bolt(o.p[9],q.to,w,64+i,.01,.16)}}
 let n=0;for(const p of pj)if(p.k==='orb'&&n<4){const g=orbs[n++];g.visible=true;g.position.set(p.x,1.12+(p.y||0)+.05*Math.sin(w*6+p.id),p.z);g.scale.setScalar(.2*(1+.1*Math.sin(w*31)));for(let j=0;j<3;j++){const a=j*2.1+Math.floor(w*12)*1.3;bolt(g.position,_r.set(p.x+Math.cos(a)*.52,1.12+.5*Math.sin(a*1.9),p.z+Math.sin(a)*.52),w,80+n*4+j,.009,.22)}}for(;n<4;n++)orbs[n].visible=false;
 for(let i=used;i<bolts.length;i++)bolts[i].visible=false}
/* the finisher puts the whole town out: 1 = black, and every bolt lights it again for an instant */
const HITS=[72,96,116,132,186];export const dark=c=>{if(!c||c.k!=='coil')return 0;const f=c.F,k=clamp((f-57)/3)*(1-clamp((f-206)/22));let l=0;for(const t of HITS)if(f>=t)l=Math.max(l,Math.exp(-(f-t)/(t>180?9:4.5)));return k*(1-.85*l)};
dress('hero',false);
owner.id=null;
