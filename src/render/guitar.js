// GUITAR: a street musician with a hat, a denim jacket and an acoustic. The jacket turns into spruce, rosewood and abalone; the guitar stays the guitar.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PI,V,Qt,clamp,lerp,inv,sm,hash} from './math.js';
import {B,DIM,P} from './rig.js';
import {owner,scene,U,toon,inkClip,part} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,wardrobe} from './bodies.js';
owner.id='guitar';
const SK='#d99a68',SKG='rgb(217.,154.,104.)',GLOW='#45f0b8',GL='rgb(60.,240.,176.)',CLIPC='vec3(.3,2.5,1.5)',LN='uFr';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
/* rest-pose landmarks: hip 1.02, chest 1.33, shoulder (.17,1.545), elbow .28 and wrist .54 along the arm, head 1.63 */
const ARM=`float ax=abs(p.x);vec2 q=vec2(ax,p.y)-vec2(.17,1.545);float s=dot(q,vec2(.727,-.687));bool arm=ax>.21&&p.y>1.05&&s>0.;`;
/* the strap runs from the left shoulder, over the chest, to the right hip */
const STRAP='float sp_=(p.y-1.36)-(p.x*1.55);bool strap=!arm&&abs(sp_)<.036&&p.y>1.09&&p.y<1.57;';
const body=(o={})=>{const t=o.t||0,s=o.s||0;return[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.1},{b:'hips',m:1,a:[.06,-.045,-.03],r:.093},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.098+t,r2:.104+t},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.11+t,r2:.118},{b:'chest',m:1,a:[.08,.125,-.006],r:.098},{b:'chest',a:[0,.19,-.005],e:[0,.32,.014],r:.05,r2:.046,k:.05},
 {b:'ua*',a:[.004,-.012,0],r:.068+s},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.054+s,r2:.045+s},{b:'fa*',a:[0,0,0],e:[0,-.24,0],r:.042+s,r2:.031+s},
 {b:'th*',a:[0,-.02,0],e:[0,-.46,0],r:.09,r2:.058},{b:'sh*',a:[0,0,.004],e:[0,-.43,0],r:.056,r2:.044}]};
const boot=[{b:'sh*',a:[0,-.24,0],e:[0,-.44,0],r:.062,r2:.056,k:.01},{b:'ft*',a:[0,-.004,-.02],e:[0,-.04,.14],r:.05,r2:.037,k:.03},{b:'ft*',a:[0,-.045,-.045],r:.037,k:.03}];
const hSpec=[...body(),{b:'ua*',a:[.012,.012,0],r3:[.082,.062,.08],k:.014},{b:'fa*',a:[0,-.03,0],e:[0,-.2,0],r:.054,r2:.044,k:.008},{b:'sh*',a:[0,.012,.03],r3:[.052,.064,.042],k:.012},...boot];
/* the armour is a guitar: spruce top, ivory binding, rosewood sides, an abalone rosette on the chest and six strings down to the belt */
const WOOD=`float gr=sin(p.x*190.+sin(p.y*9.)*2.)*.5+.5;vec3 sprc=mix(rgb(226.,158.,74.),rgb(240.,182.,98.),gr),rose=mix(rgb(70.,30.,20.),rgb(98.,46.,28.),sin(p.y*70.+sin(p.x*40.)*2.)*.5+.5),iv=rgb(250.,238.,212.),bk=rgb(34.,24.,24.),gl=${GL};`;
const hPaint=`${WOOD}${ARM}${STRAP}col=bk;
 if(!arm){if(p.y>1.075){col=rose;float w=.112+.05*smoothstep(1.24,1.12,p.y)+.03*smoothstep(1.3,1.42,p.y);if(p.z>0.){if(ax<w)col=sprc;if(abs(ax-w)<.0065)col=iv;
   vec2 h=vec2(p.x,p.y-1.33);float r=length(h);bool st=ax<.036&&abs(fract(p.x/.0125)-.5)<.13&&p.y<1.5;if(r<.05)col=bk;if(abs(r-.058)<.008){col=mix(rgb(40.,150.,130.),rgb(120.,230.,200.),sin(atan(h.y,h.x)*14.)*.5+.5);gGlow+=gl*.8;}if(abs(r-.07)<.003)col=iv;
   if(st&&p.y>1.12){col=iv;gGlow+=gl*1.1;}if(p.y<1.135&&p.y>1.112&&ax<.05)col=bk;}
   else{if(ax<.012)col=iv;if(ax<.006)gGlow+=gl*1.3;}}
  if(strap)col=rgb(60.,28.,22.);if(strap&&abs(abs(sp_)-.028)<.004)col=iv;
  if(abs(p.y-1.05)<.026){col=bk;if(p.z>0.&&ax<.03)col=rgb(214.,176.,92.);}
  if(p.y>1.575&&ax<.08)col=${SKG};
  if(p.y<.57&&p.y>.43&&p.z>.035){col=sprc;if(length(vec2(ax-.135,p.y-.5))<.017)col=bk;else if(length(vec2(ax-.135,p.y-.5))<.024)gGlow+=gl;}
  if(p.y<.31){col=rose;if(p.y>.29)col=iv;if(p.y<.03)col=bk;if(p.y<.1&&p.z>.09)col=sprc;if(p.z>.02&&p.y>.12&&abs(ax-.135)<.004)gGlow+=gl*1.2;}}
 if(arm){col=bk;if(s<.085){col=sprc;if(s>.074)col=iv;}if(s>.3&&s<.5){col=sprc;if(s<.312||s>.488)col=iv;if(abs(fract(s/.034)-.5)<.07)col=rose;if(abs(s-.4)<.006)gGlow+=gl*1.4;}}`;
export const guitar=new Fighter(DIM.guitar,REST,hSpec,.0168,.018,toon({paint:hPaint,rest:true,rim:.5,clip:LN+'-p.y',clipC:CLIPC}),inkClip(LN+'-p.y'));
const hero=[guitar.mesh,guitar.ink],civ=[],cut=m=>{m.userData.clip=true;return m},put=(l,m)=>{l.push(m);return m};hero.forEach(cut);

/* ── street clothes: denim jacket open over a white tee, black jeans, tan boots ── */
const cSpec=[...body({t:.01,s:.009}),{b:'hips',a:[-.05,.05,0],e:[.05,.05,0],r:.112,k:.02},...boot];
const cPaint=`vec3 dn=mix(rgb(62.,104.,158.),rgb(78.,122.,176.),sin((p.x+p.y)*260.)*.5+.5),dk=rgb(38.,66.,112.),st=rgb(222.,170.,96.),wh=rgb(244.,240.,230.),bk=rgb(38.,38.,48.),tn=rgb(164.,104.,56.);${ARM}${STRAP}col=bk;
 if(!arm){if(p.y>1.035){col=dn;float w=.034+max(p.y-1.3,0.)*.3;if(p.z>0.){if(ax<w)col=wh;if(abs(ax-w-.004)<.005)col=dk;if(abs(ax-w-.014)<.002)col=st;if(ax>w+.03&&ax<w+.085&&abs(p.y-1.425)<.0025)col=st;if(ax>w+.03&&ax<w+.085&&p.y>1.39&&p.y<1.425)col=dk;if(ax<w&&p.y>1.5&&ax<.07-(1.575-p.y)*.4)col=${SKG};}
   else{if(abs(p.y-1.44)<.003||abs(ax-.075)<.002&&p.y<1.44)col=st;}if(p.y<1.068){col=dk;if(ax<w&&p.z>0.)col=wh;}}
  if(strap)col=rgb(104.,54.,30.);if(strap&&abs(abs(sp_)-.029)<.003)col=st;
  if(p.y>1.575&&ax<.08)col=${SKG};
  if(p.y<.62&&p.y>.5&&p.z>.03&&abs(p.x-.135)<.03&&abs(fract(p.y/.017)-.5)<.2)col=rgb(190.,190.,196.);
  if(p.y<.3){col=tn;if(p.y>.284)col=rgb(116.,68.,36.);if(p.y<.032)col=rgb(70.,42.,28.);if(p.z>.04&&p.y>.1&&abs(ax-.135)<.014&&abs(fract(p.y/.03)-.5)<.16)col=wh;}}
 if(arm){col=dn;if(abs(s-.036)<.003)col=st;if(s>.385)col=dk;if(abs(s-.392)<.002)col=st;if(s>.43)col=${SKG};if(p.x>0.&&s>.49&&s<.515)col=rgb(190.,60.,50.);}`;
{const g=sdfGeo(both(cSpec),guitar.bn,.0168,true,.018),m=put(civ,cut(guitar.skin(toon({paint:cPaint,rest:true,rim:.35,clip:'p.y-'+LN,clipC:CLIPC}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(guitar.skin(inkClip('p.y-'+LN),g)))}

/* ── the face, painted. y .112 is the eye line ── */
const face=`float ax=abs(p.x);vec3 ink=rgb(26.,18.,20.),sh=rgb(186.,118.,74.),hr=rgb(48.,32.,30.);bool f=p.z>.03;float w=step(p.y+1.63,${LN});
 if(p.y<-.0||p.z<-.02&&p.y<.05)col=sh;
 if(f){vec2 e=vec2(ax-.036,p.y-.11);float top=.0068-e.x*e.x*11.,bot=-.0088+e.x*e.x*17.;
  if(abs(e.x)<.0225&&e.y<top&&e.y>bot){col=rgb(250.,248.,244.);vec2 i=vec2(e.x+(p.x>0.?.0015:-.0015),e.y+.0005);float r=length(i);if(r<.0098){col=mix(rgb(92.,56.,34.),rgb(34.,190.,140.),w);gGlow+=${GL}*.7*w;}if(r<.0044){col=ink;gGlow=vec3(0.);}if(length(i-vec2(.003,.0035))<.0022)col=vec3(1.);}
  if(abs(e.x)<.0255&&e.y>top-.001&&e.y<top+.004)col=ink;
  if(abs(e.x)<.02&&abs(e.y-bot+.0008)<.001)col=sh*.7;
  if(abs(e.x)<.02&&abs(e.y-top-.009)<.001)col=sh;
  float b=p.y-(.137+(ax-.02)*.12-(ax-.036)*(ax-.036)*6.);if(ax>.013&&ax<.061&&abs(b)<.0042-.002*smoothstep(.04,.061,ax))col=hr;
  if(p.y>.0625&&p.y<.0675&&ax<.012)col=sh;
  float mu=p.y-(.0565-ax*ax*9.);if(ax<.03&&ax>.002&&abs(mu)<.0032*(1.-ax/.034))col=hr;
  float m=p.y-(.0455+ax*ax*11.+p.x*.09);if(ax<.022&&abs(m)<.0016)col=rgb(116.,46.,40.);
  if(p.y<.034&&p.y>.004&&ax<.0125*sqrt(max(0.,1.-pow((p.y-.022)/.019,2.)))+.001)col=hr;}`;
const head=part(sdfGeo(both([{b:'head',a:[0,.125,-.008],r3:[.083,.105,.097]},{b:'head',a:[0,.05,.03],r3:[.058,.054,.058],k:.05},{b:'head',a:[0,.013,.052],r3:[.028,.021,.026],k:.03},{b:'head',m:1,a:[.049,.04,.014],r:.026,k:.03},{b:'head',m:1,a:[.045,.085,.05],r:.026,k:.03},
 {b:'head',a:[0,.108,.09],e:[0,.074,.107],r:.007,r2:.0118,k:.016},{b:'head',m:1,a:[.086,.1,-.006],r3:[.012,.027,.019],k:.01}]),null,.0076),toon({color:SK,paint:face,rim:.4}),guitar.at('head'));
hero.push(head);civ.push(head);

/* ── long waves to the shoulders, under a hat ── */
const locks=[{b:'head',a:[0,.155,-.022],r3:[.099,.1,.106]},{b:'head',a:[0,.09,-.05],r3:[.09,.09,.066],k:.03}];
for(let i=0;i<13;i++){const a=lerp(.72,2*PI-.72,i/12),x=Math.sin(a),z=Math.cos(a),r=.024+.004*hash(i+1),d=-.055-.03*hash(i+7)-(z<0?.02:0),w=(i%2?1:-1)*.01;
 locks.push({b:'head',a:[x*.087,.17,z*.085-.018],e:[x*.098,.085,z*.092-.02],r,r2:r+.003,k:.012},{b:'head',a:[x*.098,.085,z*.092-.02],e:[x*.094+w,.01,z*.088-.026],r:r+.003,r2:r,k:.012},{b:'head',a:[x*.094+w,.01,z*.088-.026],e:[x*.108-w*.5,d,z*.1-.03],r,r2:.005,k:.012})}
locks.push({b:'head',a:[.02,.205,.07],e:[.052,.172,.09],r:.02,r2:.013,k:.01},{b:'head',a:[.052,.172,.09],e:[.074,.115,.074],r:.013,r2:.004,k:.008},{b:'head',a:[-.01,.205,.072],e:[-.05,.168,.088],r:.019,r2:.012,k:.01},{b:'head',a:[-.05,.168,.088],e:[-.077,.1,.07],r:.012,r2:.004,k:.008});
export const hair=part(sdfGeo(locks,null,.0088),toon({rim:.5,paint:`float w=step(p.y+1.63,${LN}),k=.5+.5*sin(atan(p.x,p.z+.02)*30.+p.y*26.);vec3 c=mix(rgb(32.,22.,22.),rgb(72.,48.,38.),k);float t=smoothstep(.05,-.05,p.y)*w;col=mix(c,mix(rgb(22.,140.,104.),rgb(80.,236.,180.),k),t);gGlow+=${GL}*.2*t;`}),guitar.at('head'));
hero.push(hair);civ.push(hair);
{const g=new THREE.LatheGeometry([[.0,.128],[.05,.127],[.082,.116],[.094,.094],[.102,.03],[.108,.004],[.15,-.004],[.186,.003],[.189,.009],[.184,.012],[.15,.007],[.112,.014],[.108,.02]].map(([x,y])=>new THREE.Vector2(x,y)),48);
 // creased along the top, the brim dipping before and behind
 const a=g.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i),r=Math.hypot(x,z);if(y>.08)y-=.03*Math.exp(-((x/.026)**2))*(1-.3*z/.1);if(r>.115)y+=(Math.abs(x)/.186)**2*.03-(Math.abs(z)/.186)**2*.022*(r/.186);a.setXYZ(i,x*.97,y,z*1.07)}g.computeVertexNormals();
 const hat=part(g,toon({side:THREE.DoubleSide,rim:.5,paint:`float w=step(p.y+1.81,${LN}),r=length(p.xz);${WOOD}vec3 fe=rgb(150.,98.,58.);col=mix(fe,rose,w);if(r>.183)col=mix(rgb(100.,60.,34.),iv,w);if(p.y>.022&&p.y<.05&&r<.112&&r>.09){col=mix(rgb(46.,30.,26.),bk,w);if(abs(p.y-.036)<.004)gGlow+=gl*1.5*w;}if(p.x>.085&&p.y>.024&&p.y<.06&&abs(p.z)<.016&&w>.5)col=iv;`}),guitar.at('head'),[0,.198,-.014],[-.1,0,.05]);hero.push(hat);civ.push(hat)}

/* ── collar ── */
{const g=new THREE.LatheGeometry([[.072,.2],[.084,.225],[.1,.245],[.106,.225],[.112,.2]].map(([x,y])=>new THREE.Vector2(x,y)),30,.42,2*PI-.84),c=part(g,toon({side:THREE.DoubleSide,rim:.45,paint:`float w=step(p.y+1.33,${LN});${WOOD}col=mix(rgb(70.,112.,166.),rose,w);if(p.y>.238)col=mix(rgb(38.,66.,112.),iv,w);`}),guitar.at('chest'),[0,0,-.004]);hero.push(c);civ.push(c)}
const fg=fistGeo(SK);for(const s of['L','R']){const m=part(fg,toon({vc:true,rim:.35}),guitar.at('ha'+s));m.scale.x=s==='L'?-1:1;if(s==='R'){const r=ringMesh('#d8b860',GLOW,1);wear(m,r,.0102);r.scale.setScalar(1.35)}hero.push(m);civ.push(m)}
const wearing=wardrobe(hero,civ,U.fr);

/* ── the guitar. +y runs up the neck, +z is the side with the strings, the sound hole is the origin ── */
export const FOOT=-.335,NUT=.475;
const outline=(()=>{const h=[[.0,.155],[.085,.15],[.138,.105],[.142,.045],[.118,-.03],[.132,-.105],[.186,-.185],[.19,-.255],[.13,-.318],[0,-.335]],c=new THREE.CatmullRomCurve3([...h.map(([x,y])=>V(x,y,0)),...h.slice(1,-1).reverse().map(([x,y])=>V(-x,y,0))],true,'centripetal');return new THREE.Shape(c.getPoints(56).map(p=>new THREE.Vector2(p.x,p.y)))})();
const raw=(q,x=0,y=0,z=0,rx=0)=>{q=q.index?q.toNonIndexed():q;q.rotateX(rx);q.translate(x,y,z);for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q};
const DEP=.05,boxG=raw(new THREE.ExtrudeGeometry(outline,{depth:DEP*2-.016,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:2,curveSegments:1}),0,0,-DEP+.008);
const neckG=mergeGeometries([raw(new RoundedBoxGeometry(.05,.43,.03,2,.01),0,.29,DEP-.004),raw(new RoundedBoxGeometry(.056,.46,.012,1,.003),0,.262,DEP+.009),raw(new RoundedBoxGeometry(.078,.15,.02,2,.008),0,.552,DEP-.012,-.16),
 raw(new RoundedBoxGeometry(.15,.034,.014,2,.005),0,-.2,DEP+.005),...[-1,1].flatMap(x=>[0,1,2].map(i=>raw(new RoundedBoxGeometry(.03,.014,.014,1,.005),x*.05,.507+i*.043,DEP-.008-i*.007)))]);
const boxM=toon({rim:.6,paint:`${WOOD}vec3 front=sprc;float r=length(p.xy);col=rose;if(abs(p.z)>${(DEP-.0085).toFixed(4)})col=iv;if(p.z>${(DEP-.0008).toFixed(4)}){col=front;
  vec2 g=p.xy-vec2(.062,-.055);if(length(g*vec2(1.,.72))<.05&&r>.074)col=rgb(92.,34.,22.);
  if(r<.05)col=rgb(26.,16.,14.);if(abs(r-.0575)<.0055)col=mix(rgb(34.,140.,122.),rgb(140.,236.,210.),sin(atan(p.y,p.x)*16.)*.5+.5);if(abs(r-.0675)<.0025||abs(r-.0505)<.0018)col=bk;}
  if(p.z<${(-DEP+.0008).toFixed(4)}){col=rose;if(abs(p.x)<.004)col=iv;}`});
const neckM=toon({rim:.5,paint:`${WOOD}col=rgb(112.,58.,34.);if(p.z>${(DEP+.004).toFixed(4)}&&p.y>.03&&p.y<.5){col=rgb(48.,28.,24.);if(abs(fract(p.y/.034)-.5)<.055)col=rgb(206.,200.,186.);if(abs(p.x)<.006&&abs(fract(p.y/.102+.33)-.5)<.05)col=iv;if(p.y>.482)col=iv;}
 if(p.y>.5){col=abs(p.x)>.04?rgb(226.,214.,184.):p.z>.02?rgb(40.,22.,18.):rgb(112.,58.,34.);if(abs(p.x)<.012&&abs(p.y-.585)<.012)col=iv;}if(p.y<-.15){col=rgb(48.,26.,20.);if(abs(p.y+.196)<.003)col=iv;}`});
const strG=mergeGeometries([0,1,2,3,4,5].map(i=>raw(new THREE.BoxGeometry(.0022,.69,.0022),(i-2.5)*.0085,.143,DEP+.0185)));
const strM=toon({rim:.2,paint:`col=rgb(250.,244.,226.);gGlow+=${GL}*.5;`});
const flashM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 vU;void main(){float x=min(1.,abs(vU.x-.5)*2.4),l=pow(1.-x,2.5),s=exp(-pow((fract(vU.x*24.)-.5)*3.2,2.))*step(x,.26);float e=smoothstep(0.,.14,vU.y)*smoothstep(1.,.86,vU.y);gl_FragColor=vec4((vec3(.25,2.3,1.35)*l*.75+vec3(2.6)*s*l)*e,1.);}'});
const mkBox=()=>{const g=new THREE.Group();g.visible=false;scene.add(g);part(boxG,boxM,g);part(neckG,neckM,g);const s=part(strG,strM,g);const f=new THREE.Mesh(new THREE.PlaneGeometry(.26,.86),flashM);f.position.set(0,.13,DEP+.024);f.visible=false;f.renderOrder=6;g.add(f);g.userData.fl=f;return g};
export const axe=mkBox(),flash=axe.userData.fl;
/* where the guitar is this frame. m: play (body against the chest at a, neck through the left hand; the right is free to strum), grip (by the neck in the right hand, body along the aim), back (slung), at (x,y,z with yaw, pitch, roll). beat 0-1: how bright the strings flash */
const _y=V(),_z=V(),_x=V(),_p=V(),_d=V(),_q=Qt(),_m4=new THREE.Matrix4(),_e=new THREE.Euler(),NECK=V(0,NUT-.03,DEP),SLING=Qt().setFromEuler(new THREE.Euler(0,PI,.52,'YXZ'));
const REST_A=[-.07,-.25,.24];
export const mkPose=({apply,axe,flash})=>{const st={m:'',u:1,t:0,b:0};return(o,aim,t,s)=>{apply(o);const dt=clamp(t-st.t,0,.05);st.t=t;if(!s)return;
 st.b=s.beat?1:Math.max(0,st.b-dt*7);flash.visible=st.b>.02;flash.scale.set(.5+.8*st.b,1,1);
 if(s.m==='grip'){_y.copy(aim).normalize().negate();_z.set(0,1,0);if(Math.abs(_y.y)>.9)_z.set(Math.sin(s.yaw),0,Math.cos(s.yaw));if(s.face)_z.set(Math.sin(s.yaw),.1,Math.cos(s.yaw));_z.addScaledVector(_y,-_z.dot(_y)).normalize();_x.crossVectors(_y,_z);_q.setFromRotationMatrix(_m4.makeBasis(_x,_y,_z));
  _d.copy(o.p[B.haR]).sub(o.p[B.faR]).normalize();_p.copy(o.p[B.haR]).addScaledVector(_d,.075).sub(_x.copy(NECK).applyQuaternion(_q))}
 else if(s.m==='play'){const a=st.a??=V(-.07,-.25,.24);_d.fromArray(s.a||REST_A);st.m==='play'?a.lerp(_d,1-Math.exp(-40*dt)):a.copy(_d);_p.copy(a).applyQuaternion(o.q[B.chest]).add(o.p[B.chest]);
  _d.copy(o.p[B.haL]).sub(o.p[B.faL]).normalize();_y.copy(o.p[B.haL]).addScaledVector(_d,.07).sub(_p).normalize();_z.set(...(s.z||[0,.12,1])).applyQuaternion(o.q[B.chest]);_z.addScaledVector(_y,-_z.dot(_y)).normalize();_x.crossVectors(_y,_z);_q.setFromRotationMatrix(_m4.makeBasis(_x,_y,_z))}
 else if(s.m==='back'){_q.copy(o.q[B.chest]).multiply(SLING);_p.set(.03,-.03,-.2).applyQuaternion(o.q[B.chest]).add(o.p[B.chest])}
 else{_q.setFromEuler(_e.set(s.pitch||0,s.yaw||0,s.roll||0,'YXZ'));_p.set(s.x,s.y||0,s.z)}
 if(st.m!==s.m){st.p0=(st.p0??=V()).copy(axe.position);st.q0=(st.q0??=Qt()).copy(axe.quaternion);st.u=st.m===''||s.cut?1:0;st.m=s.m;st.len=s.len||(st.p0.distanceTo(_p)>1.6?.02:.085);(st.h0??=V()).copy(o.p[B.hips])}
 if(st.u<1){st.p0.add(o.p[B.hips]).sub(st.h0);st.h0.copy(o.p[B.hips]);st.u=Math.min(1,st.u+dt/st.len);const u=sm(st.u);axe.position.lerpVectors(st.p0,_p,u);axe.quaternion.slerpQuaternions(st.q0,_q,u)}else{axe.position.copy(_p);axe.quaternion.copy(_q)}
 axe.updateMatrixWorld(true)}};
guitar.pose=mkPose({apply:o=>guitar.apply(o),axe,flash});guitar.seat=axe;
/* the heavy end, for the sheet it cuts through the air */
export const tip=(s,v)=>v.set(0,-.25,0).applyQuaternion(s.quaternion).add(s.position);
/* broken: only the neck is left in the hand */
export const dress=(form,on,line,broken=false)=>{wearing(form,on,line);axe.visible=on;axe.children[0].visible=axe.children[2].visible=!broken};
/* both hands on it: aL frets, aR picks */
export const PLAY={aL:[.42,-.42,.44],aR:[-.1,-.7,.46]};
export const STAND={
 hero:P({hy:.955,hp:.03,hw:-.42,hr:.02,cp:.05,cy:-.28,np:.03,ny:.58,nr:-.04,...PLAY,fL:[.14,0,.17],fR:[.17,0,-.15],rp:.12}),
 civ:P({hy:.985,cp:.02,np:.06,ny:.04,aL:[.1,-.84,.16],aR:[.1,-.84,.16],fL:[.12,0,.04],fR:[.13,0,-.04]})};

/* ── music made visible: rings, and notes that float off ── */
const add=f=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0}},vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vP;uniform float uA;void main(){'+f+'}'});
const rG=new THREE.RingGeometry(.8,1,48),mk=(g,f)=>{const m=new THREE.Mesh(g,add(f));m.visible=false;m.frustumCulled=false;m.renderOrder=6;scene.add(m);return m};
const RF_='float r=clamp((length(vP)-.8)/.2,0.,1.);gl_FragColor=vec4(vec3(.25,2.2,1.3)*(1.-abs(r*2.-1.))*uA*1.5,1.);';
const nG=(()=>{const s=[],e=(x,y)=>raw(new THREE.CircleGeometry(.1,14).scale(1.25,.85,1).rotateZ(.4),x,y,0),b=(x,y,w,h,r=0)=>raw(new THREE.PlaneGeometry(w,h).rotateZ(r),x,y,0);return[mergeGeometries([e(-.1,-.2),b(.012,.03,.03,.46),b(.075,.2,.16,.055,-.55)]),mergeGeometries([e(-.24,-.2),e(.12,-.15),b(-.128,.02,.03,.42),b(.232,.07,.03,.42),b(.052,.255,.39,.075,.14)])]})();
const rings=Array.from({length:12},()=>({m:mk(rG,RF_),w:-9,d:1,r:1,v:V(),p:V()})),notes=Array.from({length:16},(_,i)=>({m:mk(nG[i&1],'gl_FragColor=vec4(vec3(.5,2.5,1.6)*uA,1.);'),w:-9,d:1,s:1,v:V(),p:V()})),shots=Array.from({length:6},(_,i)=>mk(i%3?rG:nG[1],i%3?RF_:'gl_FragColor=vec4(vec3(1.,2.7,1.9)*uA,1.);'));let ri=0,ni=0;
const _Z=V(0,0,1),_n=V();
/* a ring that opens from p and travels along dir */
export const ring=(p,dir,r,w,d=.45,delay=0)=>{const o=rings[ri=(ri+1)%rings.length];Object.assign(o,{w:w+delay,d,r});o.p.copy(p);o.v.copy(dir);o.m.quaternion.setFromUnitVectors(_Z,_n.copy(dir).normalize())};
export const note=(p,n,w,k=1)=>{for(let i=0;i<n;i++){const o=notes[ni=(ni+1)%notes.length],a=Math.random()*6.28;Object.assign(o,{w:w+i*.03,d:.7+.4*Math.random(),s:(.55+.35*Math.random())*k});o.p.copy(p);o.v.set(Math.cos(a)*.9,1+Math.random()*.9,Math.sin(a)*.9)}};
export function music(pj,w,cam){for(const o of rings){const u=(w-o.w)/o.d,m=o.m;m.visible=u>=0&&u<1;if(!m.visible)continue;const e=1-(1-u)**2;m.position.copy(o.p).addScaledVector(o.v,e);m.scale.setScalar(.12+o.r*e);m.material.uniforms.uA.value=1-u}
 for(const o of notes){const u=(w-o.w)/o.d,m=o.m;m.visible=u>=0&&u<1;if(!m.visible)continue;m.position.copy(o.p).addScaledVector(o.v,1-(1-u)**2);m.position.x+=.08*Math.sin(u*9+o.w*7);m.quaternion.copy(cam.quaternion);m.rotateZ(.35*Math.sin(u*8+o.w*5));m.scale.setScalar(o.s*Math.min(1,u*8));m.material.uniforms.uA.value=1-u*u}
 let n=0;for(const p of pj)if(p.k==='chord'&&n+3<=shots.length){for(let i=0;i<3;i++){const m=shots[n+i];m.visible=true;m.position.set(p.x-p.fx*i*.22,1.15,p.z-p.fz*i*.22);m.material.uniforms.uA.value=i?.9/i:1;if(i){m.rotation.set(0,Math.atan2(p.fx,p.fz),0);m.scale.setScalar((i===1?.62:.44)*(1+.1*Math.sin(w*26+i)))}else{m.quaternion.copy(cam.quaternion);m.rotateZ(.3*Math.sin(w*14));m.scale.setScalar(1.25)}}n+=3}
 for(;n<shots.length;n++)shots[n].visible=false}

/* ── the finisher ends the guitar: pieces of it, thrown up and left lying ── */
const bits=Array.from({length:12},(_,i)=>{const m=part(raw(new RoundedBoxGeometry(.1+.12*hash(i+1),.012,.07+.08*hash(i+4),1,.004)),toon({color:i%3?'#eab062':'#5e2a1c',rim:.6}),scene);m.visible=false;return m});
export const BREAK=190;
export function splinters(c){const on=c&&c.k==='guitar'&&c.F>=BREAK;bits.forEach((m,i)=>{m.visible=!!on;if(!on)return;const u=(c.F-BREAK)/60,a=hash(i*5+2)*6.28,v=1.4+2.6*hash(i+8),up=3.6+3.4*hash(i+3),t=Math.min(u,(up+Math.sqrt(up*up+4*9*.4))/18),h=Math.max(.02,.4+up*t-9*t*t),s=t<u?0:1;m.position.set(c.x+c.ax*1.3+Math.cos(a)*v*t*1.4,h,c.z+c.az*1.3+Math.sin(a)*v*t*1.4);m.rotation.set(s?t*13*(hash(i)-.4):0,a+t*6,s?t*11*(hash(i+6)-.5):0)})}
dress('hero',false);
owner.id=null;
