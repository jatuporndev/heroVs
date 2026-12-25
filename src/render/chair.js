// CHAIR: a Thai university student and the red plastic chair every street stall owns. The uniform turns into red moulded armour; the chair stays exactly what it was.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PI,V,Qt,clamp,lerp,inv,sm,hash,E} from './math.js';
import {B,DIM,P} from './rig.js';
import {owner,scene,U,toon,inkClip,part} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,wardrobe} from './bodies.js';
owner.id='chair';
const SK='#efb48a',GLOW='#ff4a2e',CLIPC='vec3(2.6,.5,.25)',LN='uFp';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.13,0,0],fR:[.13,0,0]});
/* rest-pose landmarks: hip .95, chest 1.25, shoulder (.15,1.455), elbow .255 and wrist .495 along the arm, head 1.512 */
const ARM=`float ax=abs(p.x);vec2 q=vec2(ax,p.y)-vec2(.15,1.455);float s=dot(q,vec2(.727,-.687));bool arm=ax>.19&&p.y>.97&&s>0.;`;
const body=(o={})=>[
 {b:'hips',a:[-.045,0,0],e:[.045,0,0],r:.1},{b:'hips',m:1,a:[.056,-.05,-.024],r:.092},
 {b:'spine',a:[0,-.04,0],e:[0,.12,.004],r:.088+(o.t||0),r2:.088+(o.t||0)},{b:'chest',a:[0,0,0],e:[0,.12,0],r:.094+(o.t||0),r2:.1},{b:'chest',m:1,a:[.066,.118,-.006],r:.08},{b:'chest',m:1,a:[.046,.07,.042],r:.064,k:.075},{b:'chest',a:[0,.18,-.005],e:[0,.31,.013],r:.043,r2:.039,k:.05},
 {b:'ua*',a:[.002,-.02,0],r:.048+(o.s||0)},{b:'ua*',a:[0,-.03,0],e:[0,-.15,0],r:.043+(o.s||0),r2:.044+(o.s||0)},{b:'ua*',a:[0,-.1,0],e:[0,-.25,0],r:.038,r2:.034,k:.012},{b:'fa*',a:[0,0,0],e:[0,-.225,0],r:.034,r2:.026},
 {b:'th*',a:[0,-.02,0],e:[0,-.43,0],r:.086,r2:.055},{b:'sh*',a:[0,0,.006],e:[0,-.41,0],r:.051,r2:.036},{b:'sh*',a:[0,-.12,-.018],r:.052}];
const hSpec=[...body(),{b:'fa*',a:[0,-.03,0],e:[0,-.19,0],r:.045,r2:.037,k:.008},{b:'sh*',a:[0,-.07,.002],e:[0,-.4,0],r:.061,r2:.052,k:.01},{b:'sh*',a:[0,.015,.03],r3:[.05,.06,.04],k:.012},
 {b:'ft*',a:[0,-.002,-.02],e:[0,-.036,.125],r:.05,r2:.04,k:.03},{b:'ft*',a:[0,-.042,-.045],r:.037,k:.03}];
/* the slats of the chair's back: a fan of five, on her back and on her guards */
const FAN=`float fan(vec2 q){float r=length(q),a=atan(q.x,q.y);return(r>.05&&r<.2&&abs(a)<.62)?smoothstep(.1,.05,abs(fract(a/.25+.5)-.5)*.25*r/.03):0.;}`;
const hPaint=`vec3 rd=rgb(214.,30.,26.),dk=rgb(120.,10.,16.),wh=rgb(244.,240.,232.),bk=rgb(30.,28.,34.),gl=rgb(255.,66.,36.);${ARM}col=bk;
 if(!arm){if(p.y>1.1){col=rd;float e=ax-(.012+max(p.y-1.2,0.)*.32);if(p.z>0.&&e<0.&&p.y>1.2)col=wh;if(p.z>0.&&abs(e)<.005&&p.y>1.2)gGlow+=gl*1.4;if(p.z>0.&&ax<.004&&p.y<=1.2)col=dk;if(p.y<1.122)col=wh;
   if(p.z<0.){vec2 q=vec2(p.x,p.y-1.17);float r=length(q),a=atan(q.x,q.y);if(r>.05&&r<.24&&abs(a)<.6&&abs(fract(a/.24+.5)-.5)*.24*r<.0065)col=wh;if(abs(r-.05)<.008&&abs(a)<.7)col=wh;}}
  else if(p.y>1.02)col=bk;
  if(p.y>1.475&&ax<.07)col=rgb(239.,180.,138.);if(p.y>1.455&&p.y<1.482&&ax<.075)col=wh;
  if(p.y<.45){float t=p.y;if(t<.452){col=rd;if(p.z>.03&&abs(fract(ax*0.+(p.x-sign(p.x)*.113)/.021+.5)-.5)<.17&&t>.16&&t<.34)col=dk;if(t>.36&&p.z>.02)col=wh;if(abs(t-.352)<.007)gGlow+=gl*1.4;if(t<.1)col=wh;if(t<.03)col=dk;if(t<.1&&p.z>.09)col=rd;}}}
 if(arm){col=rgb(239.,180.,138.);if(s<.155)col=rd;if(abs(s-.15)<.006)col=wh;if(s>.275&&s<.45){col=rd;if(abs(s-.285)<.006||abs(s-.44)<.006)col=wh;if(abs(s-.363)<.006)gGlow+=gl*1.4;}}`;
export const chair=new Fighter(DIM.chair,REST,hSpec,.0162,.017,toon({paint:hPaint,rest:true,rim:.5,clip:LN+'-p.y',clipC:CLIPC}),inkClip(LN+'-p.y'));
const hero=[chair.mesh,chair.ink],civ=[],cut=m=>{m.userData.clip=true;return m},put=(l,m)=>{l.push(m);return m};hero.forEach(cut);

/* ── the uniform: white short-sleeved blouse, silver buttons and pin, black pleated skirt, white trainers ── */
const cSpec=[...body({t:.012,s:.008}),{b:'sh*',a:[0,-.33,0],e:[0,-.41,0],r:.042,r2:.043,k:.01},{b:'ft*',a:[0,-.002,-.025],e:[0,-.034,.125],r:.049,r2:.039,k:.03},{b:'ft*',a:[0,-.04,-.045],r:.037,k:.03}];
const cPaint=`vec3 wh=rgb(246.,245.,242.),sh=rgb(206.,208.,218.),sk=rgb(239.,180.,138.),bk=rgb(30.,28.,36.),sv=rgb(176.,182.,196.);${ARM}col=sk;
 if(!arm){if(p.y>.96)col=wh;if(p.z>0.&&p.y>1.0&&p.y<1.44){if(abs(ax-.013)<.0022)col=sh;if(ax<.008&&abs(fract(p.y/.062)-.5)<.12)col=sv;}
  if(p.z>.03&&p.x>.045&&p.x<.1&&p.y>1.3&&p.y<1.375){if(p.y>1.362||abs(p.x-.045)<.004||abs(p.x-.1)<.004||p.y<1.305)col=sh;}
  if(p.z>.03&&p.x<-.045&&p.x>-.098&&abs(p.y-1.39)<.008)col=abs(p.y-1.39)<.0022&&p.x<-.052&&p.x>-.09?bk:sv;
  if(p.y>1.462&&ax<.075)col=sk;if(p.z>0.&&p.y>1.39&&p.y<1.47&&ax<(p.y-1.39)*.5)col=sk;
  if(p.y<.98)col=bk;if(p.y<.86)col=sk;
  if(p.y<.17)col=wh;if(abs(p.y-.155)<.004)col=sh;if(p.y<.1){col=rgb(240.,240.,240.);if(p.y>.055&&p.z>.0&&p.z<.09)col=sh;if(p.y<.026)col=rgb(206.,60.,54.);}}
 if(arm){if(s<.165)col=wh;if(abs(s-.152)<.003)col=sh;if(p.x<0.&&s>.45&&s<.475)col=bk;}`;
{const g=sdfGeo(both(cSpec),chair.bn,.0162,true,.018),m=put(civ,cut(chair.skin(toon({paint:cPaint,rest:true,rim:.35,clip:'p.y-'+LN,clipC:CLIPC}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(chair.skin(inkClip('p.y-'+LN),g)))}

/* ── pleated skirts, hung from the hips and carried by the thighs, so she can sit in them ── */
function skirt(list,y0,len,flare,paint,clip){const N=64,M=8,pos=[],si=[],sw=[],ix=[];for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const v=j/M,a=i/N*2*PI,pl=(i%4<2?1:-1)*.0065*v,s=Math.sin(a),c=Math.cos(a),w=Math.min(1,v*len/.075),h=sm(w)*.047,x=s*(.127+h+flare*v+pl),z=c*(.11+h*.8+flare*v+pl)-.008,k=sm(clamp(.5+x/.15)),t=sm(clamp(v*len/.3))*.94;pos.push(x,y0-v*len,z);si.push(B.hips,B.thL,B.thR,0);sw.push(1-t,t*k,t*(1-k),0);if(i<N&&j<M){const q=j*(N+1)+i;ix.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('rest',new THREE.Float32BufferAttribute(pos.slice(),3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(ix);g.computeVertexNormals();
 const m=put(list,cut(chair.skin(toon({rest:true,rim:.35,side:THREE.DoubleSide,clip,clipC:CLIPC,paint}),g)));m.castShadow=m.receiveShadow=true;put(list,cut(chair.skin(inkClip(clip),g)))}
const PL='float a=atan(p.x,p.z)/6.2832*16.;';
skirt(civ,1.0,.43,.05,`${PL}col=rgb(34.,32.,42.);if(abs(fract(a)-.5)<.05)col=rgb(16.,15.,22.);if(p.y>.968){col=rgb(20.,18.,22.);if(p.z>0.&&abs(p.x)<.026)col=rgb(190.,194.,206.);if(p.z>0.&&abs(p.x)<.014&&p.y>.976&&p.y<.992)col=rgb(120.,124.,140.);}if(!gl_FrontFacing)col=rgb(14.,13.,18.);`,'p.y-'+LN);
skirt(hero,1.02,.25,.062,`${PL}col=rgb(206.,26.,24.);if(abs(fract(a)-.5)<.06)col=rgb(122.,8.,14.);if(p.y<.795)col=rgb(244.,240.,232.);if(abs(p.y-.802)<.005)gGlow+=rgb(255.,66.,36.);if(p.y>.986){col=rgb(244.,240.,232.);if(p.z>0.&&abs(p.x)<.024)col=rgb(214.,30.,26.);}if(!gl_FrontFacing)col=rgb(70.,8.,14.);`,LN+'-p.y');

/* ── the face, painted. y .112 is the eye line ── */
const face=`float ax=abs(p.x);vec3 ink=rgb(26.,16.,20.),sh=rgb(218.,140.,104.);bool f=p.z>.03;float w=step(p.y*.95+1.512,${LN});
 if(p.y<-.0||p.z<-.02&&p.y<.05)col=sh;
 if(f){vec2 e=vec2(ax-.0375,p.y-.106)*.86;float top=.0128-e.x*e.x*15.+e.x*.06,bot=-.0135+e.x*e.x*18.+e.x*.05;
  if(abs(e.x)<.0245&&e.y<top&&e.y>bot){col=rgb(252.,250.,248.);vec2 i=vec2(e.x+(p.x>0.?.001:-.001),e.y);float r=length(i*vec2(1.12,.86));if(r<.0128){col=mix(rgb(84.,46.,34.),rgb(226.,44.,26.),w);if(i.y>.002)col*=.55;gGlow+=rgb(255.,60.,30.)*.35*w*step(i.y,.002);}if(r<.0056)col=ink;if(length(i-vec2(p.x>0.?.0045:-.0045,.0055))<.0033)col=vec3(1.);}
  if(abs(e.x)<.0275&&e.y>top-.0012&&e.y<top+.0046)col=ink;
  if(e.x>.02&&e.x<.0315&&abs(e.y-.0065-(e.x-.02)*.75)<.0024)col=ink;
  if(abs(e.x)<.018&&abs(e.y-bot+.0006)<.0009)col=sh*.7;
  if(abs(e.x)<.02&&abs(e.y-top-.0088)<.0009)col=sh;
  float b=p.y-(.1435+(ax-.02)*.1-(ax-.036)*(ax-.036)*5.);if(ax>.0155&&ax<.06&&abs(b)<.0027-.0014*smoothstep(.04,.06,ax))col=ink;
  if(p.y>.0645&&p.y<.0675&&ax<.0065)col=sh;
  if(length(vec2(ax-.052,(p.y-.076)*1.7))<.0125)col=mix(col,rgb(238.,140.,116.),.55);
  float m=p.y-(.0485+ax*ax*9.+p.x*.06*w);if(ax<.0165&&abs(m)<.0015)col=rgb(128.,40.,44.);if(ax<.009&&p.y<.0455&&p.y>.042)col=rgb(226.,122.,108.);}`;
const head=part(sdfGeo(both([{b:'head',a:[0,.125,-.008],r3:[.083,.104,.097]},{b:'head',a:[0,.062,.03],r3:[.057,.047,.056],k:.05},{b:'head',a:[0,.027,.05],r3:[.018,.016,.021],k:.04},{b:'head',m:1,a:[.046,.082,.05],r:.026,k:.03},
 {b:'head',a:[0,.098,.093],e:[0,.075,.103],r:.0055,r2:.009,k:.016},{b:'head',m:1,a:[.084,.1,-.006],r3:[.011,.025,.018],k:.01}]),null,.0074),toon({color:SK,paint:face,rim:.4}),chair.at('head'));
head.scale.setScalar(.95);hero.push(head);civ.push(head);

/* ── black hair with a fringe, tied up behind. The tie is a pivot, so the tail can lag her head ── */
const strand=(base,tail)=>`float w=step(p.y*.95+${base},${LN}),k=.5+.5*sin(atan(p.x,p.z+.02)*34.+p.y*20.);vec3 bk=mix(rgb(24.,18.,24.),rgb(48.,36.,42.),k*smoothstep(.1,.26,p.y+${tail?'.3':'0.'})),rd=mix(rgb(170.,14.,18.),rgb(236.,44.,30.),k);float t=${tail?'smoothstep(-.1,-.19,p.y+.02*sin(p.x*90.))':'smoothstep(.1,.06,p.y)*step(.07,abs(p.x))'};col=mix(bk,rd,t*w);gGlow+=rd*.18*t*w;${tail?'if(length(p.xz-vec2(0.,-.012))<.048&&p.z>-.034&&p.y>-.035)col=mix(rgb(30.,28.,36.),rgb(244.,240.,232.),w);':'if(p.y>.158&&p.y<.176&&p.z>-.04&&abs(p.x)>.0){}'}`;
const fringe=[[-.062,.02],[-.04,.012],[-.016,.004],[.01,.006],[.034,.012],[.058,.02]];
export const hair=part(sdfGeo(both([{b:'head',a:[0,.158,-.022],r3:[.1,.108,.106]},{b:'head',a:[0,.105,-.052],r3:[.086,.088,.066],k:.03},{b:'head',a:[0,.05,-.062],r3:[.058,.05,.038],k:.03},
 ...fringe.flatMap(([x,d],i)=>[{b:'head',a:[x*.55,.233-Math.abs(x)*.3,.012],e:[x*.9,.206-Math.abs(x)*.25,.081-Math.abs(x)*.35],r:.026,r2:.021,k:.012},{b:'head',a:[x*.9,.206-Math.abs(x)*.25,.081-Math.abs(x)*.35],e:[x*1.05,.15+d*.35-(i%2)*.006,.098-Math.abs(x)*.42],r:.021,r2:.0065,k:.007}]),
 {b:'head',m:1,a:[.076,.19,.036],e:[.0865,.1,.05],r:.021,r2:.0135,k:.01},{b:'head',m:1,a:[.0865,.1,.05],e:[.08,.022,.052],r:.0135,r2:.004,k:.008},{b:'head',a:[0,.2,-.1],r:.036,k:.03}]),null,.0072),toon({rim:.5,paint:strand('1.512',false)}),chair.at('head'));
hair.scale.setScalar(.95);hero.push(hair);civ.push(hair);
const tail=new THREE.Group();tail.position.set(0,.196,-.128);chair.at('head').add(tail);
const tailM=part(sdfGeo([{b:'x',a:[0,0,0],e:[0,.014,-.05],r:.027,r2:.036},{b:'x',a:[0,.014,-.05],e:[0,-.09,-.092],r:.037,r2:.046,k:.03},{b:'x',a:[0,-.09,-.092],e:[.006,-.25,-.088],r:.046,r2:.036,k:.03},{b:'x',a:[.006,-.25,-.088],e:[-.004,-.38,-.056],r:.036,r2:.005,k:.03},{b:'x',a:[.02,-.2,-.07],e:[.04,-.33,-.05],r:.02,r2:.004,k:.02}],null,.0085),toon({rim:.5,paint:strand('1.7',true)}),tail);hero.push(tailM);civ.push(tailM);

const fg=fistGeo(SK);for(const s of['L','R']){const m=part(fg,toon({vc:true,rim:.35}),chair.at('ha'+s));m.scale.set((s==='L'?-1:1)*.84,.9,.84);if(s==='R'){const r=ringMesh('#c9ccd6',GLOW,1);wear(m,r,.0102);r.scale.setScalar(1.35)}hero.push(m);civ.push(m)}
const wearing=wardrobe(hero,civ,U.fp);

/* ── THE chair. Feet at the origin, whoever sits on it looks along +z ── */
export const SEAT=.445;const GRIP=V(0,.845,-.25);
const seatG=(()=>{const g=[],add=(q,x=0,y=0,z=0,rx=0,rz=0)=>{q=q.index?q.toNonIndexed():q;q.rotateX(rx);q.rotateZ(rz);q.translate(x,y,z);for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);g.push(q)},tube=(pts,r,n=10,c=6)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,c));
 add(new RoundedBoxGeometry(.43,.03,.42,2,.014),0,SEAT-.015,0);add(new RoundedBoxGeometry(.405,.05,.395,2,.012),0,SEAT-.04,0);
 for(const x of[-1,1])for(const z of[-1,1])add(new THREE.CylinderGeometry(.034,.02,.43,7),x*.188,.212,z*.18,-z*.075,x*.075);
 tube([[-.192,SEAT-.02,-.185],[-.2,.62,-.215],[-.185,.77,-.24],[-.115,.862,-.255],[0,.882,-.258],[.115,.862,-.255],[.185,.77,-.24],[.2,.62,-.215],[.192,SEAT-.02,-.185]],.021,26,7);
 for(let i=-2;i<=2;i++){tube([[i*.017,.6,-.214],[i*.026,.7,-.23],[i*.047,.862-Math.abs(i)*.008,-.252]],.0082,5,5);tube([[i*.017,.575,-.211],[i*.02,SEAT,-.19]],.0082,2,5)}
 add(new RoundedBoxGeometry(.112,.036,.02,2,.008),0,.588,-.212);
 for(const x of[-1,1])tube([[x*.055,.588,-.212],[x*.08,.54,-.206],[x*.1,SEAT,-.19]],.011,5,5);
 return mergeGeometries(g)})();
const seatM=toon({rim:.8,paint:`col=rgb(222.,28.,24.);if(p.y>.462&&p.y<.47)col=rgb(222.,28.,24.);if(p.y>.4305&&abs(p.x)<.17&&abs(p.z)<.165&&p.y<.452&&max(abs(p.x)-.0,abs(p.z))>.0){float r=length(p.xz*vec2(1.,1.05));col=mix(rgb(240.,60.,48.),rgb(206.,22.,20.),smoothstep(.05,.2,r));if(abs(r-.13)<.0045)col=rgb(150.,10.,14.);}if(p.y<.012)col=rgb(120.,10.,14.);col*=mix(.8,1.,smoothstep(0.,.3,p.y));`});
const mkSeat=()=>{const m=part(seatG,seatM,scene);m.visible=false;return m};
export const seat=mkSeat();
/* where the chair is this frame. m: grip (backrest in the right hand, legs along the aim), at (standing at x,y,z,yaw with a tilt), fly (spinning at x,y,z) */
const _y=V(),_z=V(),_x=V(),_p=V(),_d=V(),_q=Qt(),_q2=Qt(),_m4=new THREE.Matrix4(),_e=new THREE.Euler();
export const mkPose=({apply,seat,tail})=>{const st={m:'',u:1,p:V(),q:Qt(),t:0,hy:0,hz:0,vx:0,vz:0,hp:null};return(o,aim,t,s)=>{apply(o);const dt=clamp(t-st.t,0,.05);st.t=t;
 // the tail swings against whatever her head just did
 const h=o.p[B.head];if(st.hp&&dt>0){_d.copy(h).sub(st.hp).divideScalar(dt);if(_d.length()<40){_d.applyQuaternion(_q2.copy(o.q[B.head]).invert());const k=1-Math.exp(-9*dt);st.vx=lerp(st.vx,clamp(_d.z*.13-_d.y*.1,-1.1,.5),k);st.vz=lerp(st.vz,clamp(-_d.x*.12,-.8,.8),k)}}(st.hp??=V()).copy(h);
 _e.setFromQuaternion(o.q[B.head],'YXZ');tail.rotation.set(clamp(-st.vx*-1+-_e.x*.55+.06*Math.sin(t*2.1),-1.2,1.0),0,st.vz-_e.z*.5+.04*Math.sin(t*1.7));
 if(!s)return;if(s.m==='grip'){_y.copy(aim).normalize().negate();_z.set(0,1,0);if(Math.abs(_y.y)>.93)_z.set(Math.sin(s.yaw),0,Math.cos(s.yaw));_z.addScaledVector(_y,-_z.dot(_y)).normalize();_x.crossVectors(_y,_z);_q.setFromRotationMatrix(_m4.makeBasis(_x,_y,_z));
   _d.copy(o.p[B.haR]).sub(o.p[B.faR]).normalize();_p.copy(o.p[B.haR]).addScaledVector(_d,.075).sub(_x.copy(GRIP).applyQuaternion(_q))}
 else{_q.setFromEuler(_e.set(s.pitch||0,s.yaw||0,s.roll||0,'YXZ'));_p.set(s.x,s.y||0,s.z);if(s.m==='fly')_p.sub(_x.set(0,.5,0).applyQuaternion(_q))}
 if(st.m!==s.m||s.cut){st.p0=(st.p0??=V()).copy(seat.position);st.q0=(st.q0??=Qt()).copy(seat.quaternion);st.u=st.m===''||s.cut?1:0;st.m=s.m;st.len=s.m==='fly'?.05:s.on?.07:st.p0.distanceTo(_p)>1.2?.24:.085;(st.h0??=V()).copy(o.p[B.hips])}
 // sitting down on it at a run: it comes along with her
 if(s.on&&st.u<1){st.p0.add(o.p[B.hips]).sub(st.h0);st.h0.copy(o.p[B.hips])}
 st.u=Math.min(1,st.u+dt/st.len);if(st.u<1){const u=sm(st.u);seat.position.lerpVectors(st.p0,_p,u);seat.position.y+=st.len>.2?1.1*u*(1-u):0;seat.quaternion.slerpQuaternions(st.q0,_q,u)}else{seat.position.copy(_p);seat.quaternion.copy(_q)}
 seat.updateMatrixWorld(true)}};
chair.pose=mkPose({apply:o=>chair.apply(o),seat,tail});chair.seat=seat;export {tail};
/* the far end of the chair, for the sheet it cuts through the air */
export const tip=(s,v)=>v.set(0,.12,.05).applyQuaternion(s.quaternion).add(s.position);

export const dress=(form,on,line)=>{wearing(form,on,line);seat.visible=on};
export const STAND={
 hero:P({hy:.955,hz:-.01,hp:.03,hw:-.28,hr:.04,cp:.02,cy:-.02,np:.02,ny:.24,nr:-.05,aL:[.42,-.56,.02],aR:[.5,-.5,.02],fL:[.13,0,.15],fR:[.17,0,-.16],rp:.15}),
 civ:P({hy:.98,hz:0,hp:0,cp:.03,cy:.03,np:.02,ny:.04,aL:[.14,-.9,.1],aR:[.34,-.8,.1],fL:[.11,0,.04],fR:[.13,0,-.05]})};

/* ── the finisher: six more of them, out of a clear sky, one nested in the next ── */
export const DROPS=[66,84,102,120,138];const more=Array.from({length:6},mkSeat);
export const pileTop=n=>.12+n*.17;
export function pile(c,base=.15){const on=c&&c.k==='chair';for(let i=0;i<more.length;i++){const m=more[i];m.visible=false;if(!on||i>=5)continue;const f=c.F,t=DROPS[i],y=base+i*.17;if(f<t-13)continue;const l=1.3,a=hash(i*7+3)*6.28,yaw=Math.atan2(c.ax,c.az)+i*.33-.6;m.visible=true;let x=0,z=0,h=y,rx=0,rz=0;
  if(f<t){const u=inv(t-13,t,f);h=lerp(11,y,u*u);rx=(1-u)*2.4;rz=(1-u)*1.2}else if(f<188){const k=Math.exp(-(f-t)/5);h=y+.1*k*Math.abs(Math.sin((f-t)*.7));for(const q of DROPS)if(q>t&&f>=q)h-=.035*Math.exp(-(f-q)/4);rx=.03*k}
  else{const u=(f-188)/60,v=3.2+3*hash(i+9);x=Math.cos(a)*v*u*1.5;z=Math.sin(a)*v*u*1.5;h=Math.max(.02,y+(4.2+2.4*hash(i+2))*u-9*u*u*1.3);const s=h>.03?1:0;rx=u*9*(hash(i)-.3)*s+(s?0:PI/2);rz=u*7*(hash(i+5)-.5)*s}
  m.position.set(c.x+c.ax*l+x,h,c.z+c.az*l+z);m.rotation.set(rx,yaw,rz,'YXZ')}}
dress('hero',false);
owner.id=null;
