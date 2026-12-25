// SPINDLE: an old tailor and the needle-bearer her ring makes of her. One skeleton, two outfits.
import * as THREE from 'three';
import {PI,R,V,lerp} from './math.js';
import {B,DIM,P,X} from './rig.js';
import {owner,scene,C,toon,part,BALL_,U,inkClip} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,flat,wardrobe} from './bodies.js';
owner.id='spindle';
const SK='#b98062',HAIR='#e9e6ee',LIME='#cdf03c';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
/* rest-pose landmarks: hip 1.20, waist 1.33, chest 1.54, shoulder (.175,1.77), wrist (.65,1.32) */
const sSpec=[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.088},{b:'hips',m:1,a:[.058,-.05,-.03],r:.08},
 {b:'spine',a:[0,-.05,0],e:[0,.15,.0],r:.074,r2:.084},
 {b:'chest',a:[0,.0,.0],e:[0,.14,0],r:.088,r2:.098},{b:'chest',m:1,a:[.075,.14,-.008],r:.088},{b:'chest',m:1,a:[.05,.085,.045],r:.058},{b:'chest',a:[0,.2,-.005],e:[0,.34,.02],r:.046,r2:.04,k:.06},
 {b:'ua*',a:[.012,-.03,0],r3:[.105,.12,.105],k:.03},{b:'ua*',a:[0,-.1,0],e:[0,-.34,0],r:.052,r2:.034,k:.03},
 {b:'fa*',a:[0,0,0],e:[0,-.31,0],r:.036,r2:.027},{b:'fa*',a:[0,-.24,0],e:[0,-.32,0],r:.034,r2:.05,k:.02},
 {b:'th*',a:[0,-.02,0],e:[0,-.56,0],r:.078,r2:.045},{b:'th*',a:[0,-.2,.02],r:.066},
 {b:'sh*',a:[0,0,.005],e:[0,-.53,0],r:.045,r2:.029},{b:'sh*',a:[0,-.16,-.02],r:.046},
 {b:'ft*',a:[0,.005,-.02],e:[0,-.05,.17],r:.038,r2:.018,k:.03},{b:'ft*',a:[0,-.01,-.035],e:[0,-.068,-.05],r:.026,r2:.012,k:.02}];
const STITCH=`float st(float d,float s,float w){return step(abs(d),w)*step(.38,fract(s));}`;
const sPaint=`vec3 ind=rgb(70.,58.,146.),dk=rgb(34.,29.,74.),li=rgb(205.,240.,60.),bo=rgb(238.,228.,206.);float ax=abs(p.x);col=ind;
 vec2 dr=vec2(.727,-.687),q=vec2(ax,p.y)-vec2(.175,1.77);float s=dot(q,dr);bool arm=ax>.2&&p.y>1.15;
 if(!arm){if(p.y<1.33)col=dk;float v=p.y-(1.37+ax*1.5);if(p.y>1.33&&v>0.&&p.z>-.02)col=ind*1.0;if(p.y>1.33&&v<=0.)col=dk;
  if(p.y>1.33&&p.z>-.02&&abs(v)<.011)gGlow+=li*1.25*step(.36,fract(p.y*17.));if(abs(p.y-1.33)<.014)col=bo;
  if(p.z<0.&&p.y>1.33&&p.y<1.8&&ax<.0065)gGlow+=li*1.1*step(.36,fract(p.y*17.));}
 if(p.y<1.12){if(p.y>.64&&ax>.105+.02*p.y&&abs(p.z+.004)<.0065)gGlow+=li*1.2*step(.4,fract(p.y*15.));if(p.y<.62){col=ind*.9;float h=.62-.10*smoothstep(.0,.09,p.z);if(p.y>h-.02)col=bo;}if(p.y<.025)col=bo;}
 if(arm){if(s<.13){col=ind;float r=fract(atan(p.z,dot(q,vec2(.687,.727)))*2.2);col*=mix(.72,1.,step(.16,r));}else if(s<.36)col=dk;else{col=bo;}if(abs(s-.135)<.008)col=bo;if(abs(s-.37)<.008)gGlow+=li*1.3;
  if(s>.15&&s<.36){float w=fract(s*15.+atan(p.z,dot(q,vec2(.687,.727)))*.159);if(w<.1)gGlow+=li*.9;}if(s>.655)col=dk;}`;
export const spindle=new Fighter(DIM.spindle,REST,sSpec,.0168,.018,toon({paint:sPaint,rest:true,rim:.55,clip:'uFs-p.y',clipC:'vec3(1.5,2.2,.3)'}),inkClip('uFs-p.y'));
const hero=[spindle.mesh,spindle.ink],civ=[],cut=m=>{m.userData.clip=true;return m};hero.forEach(cut);const put=(l,m)=>{l.push(m);return m};

/* ── head: bare jaw, dark mask, and a thimble for a helmet ── */
const face=[{b:'head',a:[0,.125,-.005],r3:[.08,.112,.1],c:SK},{b:'head',a:[0,.042,.036],r3:[.046,.05,.054],k:.05,c:SK},{b:'head',m:1,a:[.05,.092,.06],r:.022,k:.03,c:SK},{b:'head',a:[0,.128,.09],e:[0,.08,.121],r:.0085,r2:.0135,k:.018,c:SK},{b:'head',m:1,a:[.081,.1,-.005],r3:[.013,.03,.02],k:.012,c:SK}];
const bun=[{b:'head',a:[0,.12,-.06],r3:[.088,.1,.072],k:.02,c:HAIR},{b:'head',a:[0,.2,-.135],r3:[.066,.062,.06],k:.018,c:HAIR},{b:'head',a:[0,.205,-.19],r3:[.036,.034,.02],k:.012,c:HAIR}];
const hHead=put(hero,part(sdfGeo(both([...face,...bun,{b:'head',m:1,a:[.078,.12,.012],e:[.07,.03,.02],r:.02,r2:.006,k:.015,c:HAIR}]),null,.0078),toon({vc:true,rim:.5,paint:`float ax=abs(p.x);
 if(p.z>.02&&p.y>.098-ax*.12&&p.y<.2&&ax<.085){col=rgb(30.,26.,64.);float e=abs(p.y-(.124+ax*.22))-.011*smoothstep(.075,.03,ax);if(e<0.&&ax>.014)gGlow=rgb(205.,240.,60.)*2.2;}
 if(p.z>.05&&abs(p.y-.034)<.0032&&ax<.02)col=rgb(120.,58.,62.);if(p.z>.05&&abs(ax-.026-(.07-p.y)*.25)<.0016&&p.y>.03&&p.y<.072)col*=.7;`}),spindle.at('head')));
{const pf=[[.0,.306],[.05,.304],[.074,.294],[.084,.276],[.093,.18],[.103,.176],[.103,.156],[.094,.156]].reverse().map(([x,y])=>new THREE.Vector2(x,y));
 const cap=part(new THREE.LatheGeometry(pf,30),toon({side:THREE.DoubleSide,rim:.9,paint:`col=rgb(168.,164.,196.);float a=atan(p.z,p.x)/6.2832,rw=(p.y-.182)*62.;vec2 g=vec2(fract(a*24.+.5*mod(floor(rw),2.))-.5,fract(rw)-.5);if(p.y>.186&&p.y<.285&&length(g)<.31)col=rgb(66.,58.,120.);if(p.y<.177){col=rgb(70.,58.,146.);}if(p.y>.3){float r=length(p.xz);if(fract(r*46.)<.35)col=rgb(66.,58.,120.);}`}),hHead,[0,.0,.0],[-.16,0,0]);cap.position.set(0,.0,.022);cap.scale.set(1,1,1.1)}
const pins=(host,len,col,n)=>{for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.62,g=new THREE.Group();g.position.set(0,.205,-.14);g.rotation.set(-.35,0,a);part(new THREE.CylinderGeometry(.0035,.002,len,6),toon({color:'#c9ccd8',rim:.9}),g,[0,len*.28,0]);const b=new THREE.Mesh(BALL_,flat(col,1.25));b.scale.setScalar(.0115);b.position.y=len*.78;g.add(b);host.add(g)}};
pins(hHead,.3,LIME,5);

/* ── tailcoat: four pointed panels hung from the waist, skinned by hand so the legs push them ── */
const NU=7,NV=12,pos=[],rest=[],si=[],sw=[],ix=[];
const panel=(a0,a1,L,side,back)=>{const b=pos.length/3;for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=i/NU,v=j/NV,c=(a0+a1)/2+(a1-a0)*(u-.5)*(1-.55*v*v),tip=back?1-.42*Math.abs(2*u-1)**1.2:1-.5*(side>0?1-u:u),y=1.345-v*L*tip,r=.092+(back?.26:.2)*v**1.15;
  pos.push(Math.sin(c)*r*1.06,y,Math.cos(c)*r-(back?.05*v:0));rest.push(u,v,back?1:0);
  const th=side>0?B.thL:B.thR,w=back?.38*v:.72*Math.min(1,v*1.5);si.push(B.hips,th,B.spine,0);const s=Math.max(0,.5-v*4);sw.push((1-w)*(1-s),w*(1-s),s,0)}
 for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const q=b+j*(NU+1)+i;ix.push(q,q+NU+1,q+1,q+1,q+NU+1,q+NU+2)}};
panel(.32,1.62,.62,1,0);panel(-1.62,-.32,.62,-1,0);panel(1.5,PI-.02,1.12,1,1);panel(-PI+.02,-1.5,1.12,-1,1);
const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));cg.setAttribute('rest',new THREE.Float32BufferAttribute(rest,3));cg.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));cg.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));cg.setIndex(ix);cg.computeVertexNormals();
const coat=put(hero,spindle.skin(toon({rest:true,rim:.3,side:THREE.DoubleSide,vmain:`transformed+=normal*(sin(uTime*2.6+position.x*9.+rest.y*4.)*.05+.02)*rest.y*rest.y*(1.+2.*uGust);`,
 paint:`vec3 li=rgb(205.,240.,60.);float e=min(min(p.x,1.-p.x)*.3,(1.-p.y)*.9);col=gl_FrontFacing?rgb(70.,58.,146.):rgb(150.,170.,54.);if(e<.012)col=rgb(22.,19.,46.);else if(e>.026&&e<.036&&gl_FrontFacing)gGlow=li*1.1*step(.4,fract(p.y*16.));`}),cg));coat.castShadow=true;
/* stand-up collar */
{const g=new THREE.CylinderGeometry(.118,.064,.15,24,4,true,1.0,PI*2-2.0);{const a=g.attributes.position;for(let i=0;i<a.count;i++){const k=(a.getY(i)+.075)/.15,f=Math.max(0,a.getZ(i)/.09);a.setY(i,a.getY(i)-k*f*.1)}g.computeVertexNormals()} // falls away towards the throat
 put(hero,part(g,toon({side:THREE.DoubleSide,rim:.4,paint:`col=gl_FrontFacing?rgb(70.,58.,146.):rgb(150.,170.,54.);if(p.y>.062)col=rgb(238.,228.,206.);`}),spindle.at('chest'),[0,.285,-.012],[-.2,0,0],false))}

/* ── the needle: a free object, aimed by the pose rather than by the wrist ── */
export const NEEDLE=2.15,needle=new THREE.Group();scene.add(needle);
{const st=toon({color:'#d5d8e4',rim:1}),y0=-.72; // y=0 is the grip, +y the point
 part(new THREE.CylinderGeometry(.0035,.0155,1.2,10),st,needle,[0,y0+.95+.6,0]);part(new THREE.CylinderGeometry(.0155,.017,.95,10),st,needle,[0,y0+.475,0]);
 const e=part(new THREE.TorusGeometry(.03,.0125,8,18),st,needle,[0,y0-.055,0]);e.scale.set(.8,2.1,1);
 const w=part(new THREE.CylinderGeometry(.0205,.0205,.26,10),toon({rim:.4,paint:`col=rgb(150.,176.,40.);if(fract(p.y*42.+atan(p.z,p.x)*.159)<.3)col=rgb(84.,100.,24.);`}),needle,[0,0,0])}
hero.push(needle);
export const eyeP=new THREE.Object3D();eyeP.position.y=-.76;needle.add(eyeP);
const TN=44;
/* live thread: eye of the needle → slack loop → the other hand, plus a tail left on the wind */
export const mkThread=()=>{const p=new Float32Array((TN+1)*4*3),i=[];for(let k=0;k<TN;k++)for(let j=0;j<4;j++){const a=k*4+j,b=k*4+(j+1)%4;i.push(a,b,a+4,b,b+4,a+4)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(i);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:C(LIME).multiplyScalar(1.5)}));m.frustumCulled=false;scene.add(m);return m};
export const threads=[mkThread(),mkThread()];hero.push(...threads);
const _t=V(),_u=V(),_n=V();
function string(m,pts,r=.0055){const c=new THREE.CatmullRomCurve3(pts),a=m.geometry.attributes.position;for(let k=0;k<=TN;k++){c.getPoint(k/TN,_t);c.getTangent(k/TN,_u);_n.set(-_u.z,.001,_u.x).normalize();const q=_u.clone().cross(_n);[[1,0],[0,1],[-1,0],[0,-1]].forEach(([x,y],j)=>a.setXYZ(k*4+j,_t.x+(_n.x*x+q.x*y)*r,_t.y+(_n.y*x+q.y*y)*r,_t.z+(_n.z*x+q.z*y)*r))}a.needsUpdate=true}
/* aim: unit vector in world space along which the needle points */
const UP=V(0,1,0);
export const mkPose=({apply,needle,eye,threads})=>(o,aim,t)=>{apply(o);const h=o.p[B.haR],e=o.p[B.faR],hl=o.p[B.haL],el=o.p[B.faL];const g=_t.copy(h).sub(e).normalize();needle.position.copy(h).addScaledVector(g,.075);needle.quaternion.setFromUnitVectors(UP,aim.clone().normalize());needle.updateMatrixWorld(true);
 const a=eye.getWorldPosition(V()),b=hl.clone().addScaledVector(hl.clone().sub(el).normalize(),.08),w=(k,s)=>Math.sin(t*1.7+k)*s,back=aim.clone().negate();
 string(threads[0],[a,a.clone().addScaledVector(back,.22).add(V(0,.1+w(0,.03),.06)),a.clone().lerp(b,.3).add(V(w(1,.05),-.42,.1)),a.clone().lerp(b,.68).add(V(w(2,.04),-.34,0)),b.clone().add(V(0,-.09,0)),b]);
 string(threads[1],[a,a.clone().addScaledVector(back,.2).add(V(0,.16,0)),a.clone().addScaledVector(back,.34).add(V(0,.5+w(3,.06),.05)),a.clone().addScaledVector(back,.12).add(V(.05,.72+w(4,.07),0)),a.clone().addScaledVector(back,-.05).add(V(0,.5,w(5,.05))),a.clone().addScaledVector(back,.3).add(V(w(6,.05),.3,0)),a.clone().addScaledVector(back,.75).add(V(0,.5+w(7,.1),0))],.0045)};
export const pose=mkPose({apply:o=>spindle.apply(o),needle,eye:eyeP,threads});

/* ── before the ring wakes: cream blouse, plum waistcoat, long skirt, tape round the neck ── */
const cSpec=[
 {b:'hips',a:[-.04,0,0],e:[.04,0,0],r:.122},{b:'hips',m:1,a:[.05,-.09,-.01],r:.125,k:.08},
 {b:'spine',a:[0,-.05,0],e:[0,.15,0],r:.104,r2:.108},{b:'chest',a:[0,0,0],e:[0,.13,-.01],r:.11,r2:.112},{b:'chest',m:1,a:[.08,.14,-.012],r:.092},{b:'chest',m:1,a:[.05,.06,.045],r:.07,k:.06},{b:'chest',a:[0,.2,-.005],e:[0,.33,.02],r:.05,r2:.042,k:.05},{b:'chest',a:[0,.23,.004],r3:[.066,.03,.062],k:.015},
 {b:'ua*',a:[.005,-.02,0],r:.078},{b:'ua*',a:[0,-.05,0],e:[0,-.33,0],r:.064,r2:.056},{b:'fa*',a:[0,0,0],e:[0,-.27,0],r:.056,r2:.06},{b:'fa*',a:[0,-.285,0],e:[0,-.3,0],r:.04,k:.01},{b:'fa*',a:[0,-.29,0],e:[0,-.335,0],r:.028,k:.01},
 {b:'th*',a:[-.01,-.04,0],e:[-.012,-.56,0],r:.122,r2:.128,k:.13},{b:'sh*',a:[-.012,0,0],e:[-.012,-.38,0],r:.128,r2:.14,k:.13},
 {b:'sh*',a:[0,-.38,0],e:[0,-.54,0],r:.036,r2:.032,k:.02},{b:'ft*',a:[0,-.005,-.03],e:[0,-.045,.13],r:.044,r2:.032,k:.03},{b:'ft*',a:[0,-.045,-.045],r:.032,k:.03}];
const cPaint=`vec3 bl=rgb(236.,228.,208.),pl=rgb(92.,58.,112.),sk=rgb(58.,54.,84.),li=rgb(190.,206.,70.);float ax=abs(p.x);vec2 q=vec2(ax,p.y)-vec2(.175,1.77);float s=dot(q,vec2(.727,-.687));bool arm=ax>.2&&p.y>1.27;col=bl;
 if(!arm){float v=(p.y-1.44)*.36;if(p.y<1.45)col=pl;if(p.y>1.24&&p.y<1.79){col=pl;if(p.z>.02&&p.y>1.44&&ax<v)col=bl;else if(p.z>.02&&p.y>1.44&&abs(ax-v)<.006)col=pl*.5;if(p.z>.03&&p.y<1.44&&ax<.0035)col=pl*.5;if(p.z>.05&&ax<.012&&fract(p.y*14.)<.2&&p.y<1.43)col=rgb(214.,180.,92.);if(ax>.165&&p.y>1.45)col=bl;
   if(p.z>.03&&ax>.05&&ax<.105&&p.y>1.3&&p.y<1.36){col=pl*1.25;if(p.y>1.352)col=li;}}
  if(p.y<=1.24){col=sk;float w=fract(atan(p.x,p.z)*2.55+n3(p*3.)*.12);if(w<.09)col=sk*.68;if(abs(p.y-.43)<.007)col=li*.8;if(p.y<.385){col=rgb(236.,226.,206.);if(fract(atan(p.x,p.z)*5.1)<.12)col*=.8;}if(p.y<.2)col=rgb(150.,128.,120.);if(p.y<.1)col=rgb(66.,42.,40.);}
  if(p.y>1.8&&ax<.075)col=rgb(185.,128.,98.);}
 if(arm){if(abs(s-.61)<.012)col=bl*.8;if(s>.635)col=rgb(185.,128.,98.);if(p.z>.02&&s>.42&&s<.5&&false)col=li;}`;
{const g=sdfGeo(both(cSpec),spindle.bn,.0168,true,.026),m=put(civ,cut(spindle.skin(toon({paint:cPaint,rest:true,rim:.3,clip:'p.y-uFs',clipC:'vec3(1.5,2.2,.3)'}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(spindle.skin(inkClip('p.y-uFs'),g)))}
const cHead=put(civ,part(sdfGeo(both([...face,...bun,{b:'head',m:1,a:[.062,.15,-.035],r3:[.042,.075,.07],k:.02,c:HAIR},{b:'head',a:[0,.182,-.03],r3:[.094,.076,.096],k:.014,c:HAIR},{b:'head',m:1,a:[.03,.21,.05],e:[.082,.13,-.02],r:.026,r2:.018,k:.02,c:HAIR},{b:'head',m:1,a:[.018,.153,.093],e:[.05,.149,.074],r:.005,r2:.0035,k:.006,c:HAIR}]),null,.007),toon({vc:true,rim:.35,paint:`float ax=abs(p.x);if(col.r<col.b+.2&&col.b>.3){float w=fract((p.y*1.2+ax*2.)*30.+p.z*18.);if(w<.16)col*=.8;}else{
 if(p.z>.05&&abs(ax-.027-(.075-p.y)*.3)<.0017&&p.y>.03&&p.y<.076)col*=.68;if(p.z>.05&&abs(p.y-.186-.004*cos(ax*70.))<.0013&&ax<.036)col*=.75;if(p.z>.045&&abs(p.y-.112+ax*.1)<.0014&&ax>.022&&ax<.05)col*=.7;if(ax>.058&&p.z>.03&&abs(fract(p.y*62.)-.5)<.1&&p.y>.115&&p.y<.15)col*=.78;}`}),spindle.at('head')));
for(const s of[-1,1]){const w=new THREE.Mesh(BALL_,flat('#f4efe2',.85));w.scale.set(.0155,.0085,.014);w.position.set(s*.033,.13,.076);const i=new THREE.Mesh(BALL_,flat('#3c3458'));i.scale.set(.0078,.0082,.006);i.position.set(s*.033,.129,.088);cHead.add(w,i)}
for(const s of[-1,0,1])part(new THREE.BoxGeometry(.0135,.0042,.006),flat('#8a3f45'),cHead,[s*.0118,.0385+Math.abs(s)*.0016,.0915-Math.abs(s)*.0016],[.1,0,s*.26],false);for(const s of[-1,1]){const e=new THREE.Mesh(BALL_,flat(LIME,.95));e.scale.setScalar(.0095);e.position.set(s*.09,.064,-.002);cHead.add(e)}
pins(cHead,.2,'#c94f6a',2);
{const ch=spindle.at('chest'),gold=toon({color:'#c9a24e',rim:.7});for(const s of[-1,1])put(civ,part(new THREE.TorusGeometry(.023,.003,6,18),gold,ch,[s*.027,.02,.132],[-.15,s*.12,0],false));put(civ,part(new THREE.BoxGeometry(.012,.003,.003),gold,ch,[0,.022,.134],[0,0,0],false));
 // tape measure: round the neck, both ends hanging down the front
 const W=.034,pts=[[.082,-.06,.118],[.088,.05,.122],[.084,.14,.1],[.076,.225,.03],[.05,.262,-.05],[0,.27,-.074],[-.05,.262,-.05],[-.076,.225,.03],[-.084,.14,.1],[-.09,.03,.122],[-.088,-.13,.124]].map(p=>V(...p)),c=new THREE.CatmullRomCurve3(pts),n=60,p=[],uv=[],id=[];for(let k=0;k<=n;k++){const q=c.getPoint(k/n),t=c.getTangent(k/n),o=V(q.x,0,q.z*.6).normalize(),s=t.clone().cross(o).normalize();for(const e of[-1,1]){const z=q.clone().addScaledVector(s,e*W/2).addScaledVector(o,.006);p.push(z.x,z.y,z.z);uv.push(e,k/n,0)}if(k<n){const b=k*2;id.push(b,b+1,b+2,b+1,b+3,b+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('rest',new THREE.Float32BufferAttribute(uv,3));g.setIndex(id);g.computeVertexNormals();put(civ,part(g,toon({rest:true,side:THREE.DoubleSide,rim:.2,paint:`col=rgb(222.,226.,84.);float f=fract(p.y*44.);if(f<.14&&p.x>-.1)col=rgb(52.,46.,60.);if(abs(fract(p.y*88.)-.5)<.1&&p.x>.45)col=rgb(52.,46.,60.);if(p.y<.02||p.y>.98)col=rgb(190.,150.,70.);`}),ch,[0,0,0],[0,0,0],false))}
/* hands for both; the thimble carries the ring */
const fg=fistGeo(SK);for(const s of['L','R']){const sg=s==='L'?-1:1,m=put(civ,part(fg,toon({vc:true,rim:.3}),spindle.at('ha'+s)));m.scale.set(sg*.9,1,.9);if(s==='R'){const r=ringMesh('#4a4378',LIME,1);wear(m,r,.0102);r.scale.setScalar(1.25);const t=part(new THREE.CylinderGeometry(.0125,.0145,.026,12),toon({color:'#b9bccb',rim:1}),m,[-.0102,-.092,.02],[1.2,0,0])}
 const h=put(hero,part(fg,toon({color:'#2a2458',rim:.4}),spindle.at('ha'+s)));h.scale.set(sg*.95,1.05,.95)}
export const small=new THREE.Group();scene.add(small);civ.push(small);part(new THREE.CylinderGeometry(.0016,.003,.17,6),toon({color:'#d5d8e4',rim:1}),small);

export const STAND={
 hero:P({hy:.94,hp:.04,hw:-.35,cp:.06,cy:-.5,np:-.06,ny:.62,aL:[.02,-.02,.78],aR:[.42,-.36,-.3],fL:[.12,0,.36],fR:[.2,0,-.36],rp:.3}),
 civ:P({hy:.965,hz:-.02,hp:.1,cp:.34,np:-.12,ny:.12,cy:.08,aL:[-.02,-.42,.42],aR:[-.1,-.26,.5],fL:[.1,0,.05],fR:[.11,0,-.03]})};
export const form=h=>dress(h?'hero':'civ',true);

/* ── in a fight: planted and flying needles, taut threads, the sweep of the needle ── */
export const dress=wardrobe(hero,civ,U.fs,[[coat,1.3],[needle,1.2],...threads.map(t=>[t,1.2]),[small,1.2]]);
spindle.pose=pose;
export const tip=new THREE.Object3D();tip.position.y=1.43;needle.add(tip);
const PL=1.32,pinG=new THREE.CylinderGeometry(.013,.003,PL,8).translate(0,PL/2,0),pinM=toon({color:'#d5d8e4',rim:1}),eyeG=new THREE.TorusGeometry(.028,.011,6,14);
const pool=Array.from({length:12},()=>{const o=new THREE.Group();part(pinG,pinM,o);const e=new THREE.Mesh(eyeG,flat(LIME,1.5));e.scale.set(.8,1.7,1);e.position.y=PL+.04;o.add(e);o.visible=false;scene.add(o);return o});
const lines=Array.from({length:14},()=>{const m=mkThread();m.visible=false;return m});let nl=0;
export const thread=(a,b,r=.012,sag=0)=>{const m=lines[nl++];if(!m)return;m.visible=true;string(m,[a,a.clone().lerp(b,.5).add(V(0,-sag,0)),b],r)};
export const coil=(pts,r)=>{const m=lines[nl++];if(m){m.visible=true;string(m,pts,r)}};
const born=new Map(),DOWN=V(0,-1,0);
/* outs: each side's solved skeleton */
export function needles(fs,pj,w,outs){let n=0;const seen=new Set();for(const f of fs)for(const q of f.nd||[]){const o=pool[n++];if(!o)break;seen.add(q.id);if(!born.has(q.id))born.set(q.id,w);const x=w-born.get(q.id),sh=Math.exp(-x*7)*Math.sin(x*70)*.16,a=q.id*2.4;o.visible=true;o.position.set(q.x,-.16,q.z);o.quaternion.setFromUnitVectors(UP,V(Math.cos(a)*.2+sh,1,Math.sin(a)*.2).normalize())}
 for(const p of pj)if(p.k==='pin'||p.k==='home'){const o=pool[n++];if(!o)break;const d=V(p.fx,0,p.fz);o.visible=true;o.position.set(p.x,1.15+(p.y||0),p.z).addScaledVector(d,.6);o.quaternion.setFromUnitVectors(DOWN,d);if(p.k==='home'){const h=outs[p.i].p[B.haL];thread(h.clone(),o.position.clone().addScaledVector(d,-PL),.008,.1)}}
 for(;n<pool.length;n++)pool[n].visible=false;for(const k of born.keys())if(!seen.has(k))born.delete(k)}
const AN=14,mkSweep=(tip,needle)=>{const aP=new Float32Array(AN*6),aA=new Float32Array(AN*2),aG=new THREE.BufferGeometry(),hist=[];{const ix=[];for(let i=0;i<AN-1;i++){const b=i*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}for(let i=0;i<AN;i++){aA[i*2]=1-i/(AN-1);aA[i*2+1]=(1-i/(AN-1))*.25}aG.setAttribute('position',new THREE.BufferAttribute(aP,3));aG.setAttribute('al',new THREE.BufferAttribute(aA,1));aG.setIndex(ix)}
const arc=new THREE.Mesh(aG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uA:{value:0}},vertexShader:`attribute float al;varying float v;void main(){v=al;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying float v;uniform float uA;void main(){float a=v*uA;if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.30,.22,.75),vec3(.95,1.35,.2),smoothstep(.35,.9,v)),a*.6);}`}));arc.frustumCulled=false;arc.renderOrder=4;scene.add(arc);let arcA=0;
 return(on,dt)=>{if(dt>0){const a=tip.getWorldPosition(V()),b=needle.position.clone().lerp(a,.6);if(hist[0]&&hist[0][0].distanceTo(a)>2.2)hist.length=0;hist.unshift([a,b]);if(hist.length>AN)hist.pop();arcA=on?Math.min(1,arcA+dt*14):Math.max(0,arcA-dt*9)}arc.visible=arcA>.02&&hist.length>2;if(!arc.visible)return;arc.material.uniforms.uA.value=arcA;let j=0;for(let i=0;i<AN;i++){const h=hist[Math.min(i,hist.length-1)];for(const p of h){aP[j++]=p.x;aP[j++]=p.y;aP[j++]=p.z}}aG.attributes.position.needsUpdate=true}};
export{mkSweep};export const sweep=mkSweep(tip,needle);
export const startFrame=()=>{nl=0};export const endFrame=()=>{for(let i=nl;i<lines.length;i++)lines[i].visible=false};
dress('hero',false);
owner.id=null;
