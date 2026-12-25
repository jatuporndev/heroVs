// BULB: an inventor with one bright idea. Head in a clear glass bulb with the filament burning over it, a screw base at neck and waist, and a lamp round each fist.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {PI,V,clamp,lerp} from './math.js';
import {DIM,P} from './rig.js';
import {owner,scene,C,U,toon,inkClip,part} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,wardrobe} from './bodies.js';
owner.id='bulb';
const SK='#a5653f',SKG='rgb(165.,101.,63.)',CLIPC='vec3(3.2,2.5,1.)',LN='uFb',HDY=1.61;
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
const lathe=(l,n=40)=>new THREE.LatheGeometry(l.map(([x,y])=>new THREE.Vector2(x,y)),n);
/* rest-pose landmarks: hip 1.00, chest 1.31, shoulder (.17,1.525), elbow .28 and wrist .545 along the arm, head 1.61 */
const ARM=`float ax=abs(p.x);vec2 q=vec2(ax,p.y)-vec2(.17,1.525);float s=dot(q,vec2(.727,-.687));bool arm=ax>.21&&p.y>1.03&&s>0.;`;
const body=(t=0,s=0)=>[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.1+t*.5},{b:'hips',m:1,a:[.06,-.045,-.02],r:.092+t*.5},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.098+t,r2:.106+t},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.112+t,r2:.12+t},{b:'chest',m:1,a:[.082,.128,-.006],r:.1},{b:'chest',a:[0,.19,-.005],e:[0,.32,.014],r:.05,r2:.046,k:.05},
 {b:'ua*',a:[.002,-.014,0],r:.066+s},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.055+s,r2:.047+s},{b:'fa*',a:[0,0,0],e:[0,-.24,0],r:.045,r2:.034}];
const hSpec=[...body(),{b:'th*',a:[0,-.02,0],e:[0,-.46,0],r:.09,r2:.06},{b:'sh*',a:[0,0,.004],e:[0,-.42,0],r:.058,r2:.05},{b:'sh*',a:[0,-.21,0],e:[0,-.43,0],r:.066,r2:.06,k:.01},{b:'ft*',a:[0,-.004,-.02],e:[0,-.036,.14],r:.056,r2:.046,k:.03},{b:'ft*',a:[0,-.045,-.045],r:.04,k:.03}];
/* warm white all over, amber down the sides, and one glowing wire that runs from chest to heel */
const hPaint=`${ARM}vec3 wh=rgb(255.,244.,214.),am=rgb(255.,186.,24.),bk=rgb(46.,40.,52.),si=rgb(150.,158.,176.),lit=vec3(1.,.85,.4),wire=vec3(3.4,2.1,.6);col=am;float g=.12,l=9.;
 if(!arm){
  if(p.y>1.05){if(p.z>0.){if(ax<.1-abs(p.y-1.38)*.12&&p.y>1.24&&p.y<1.5)col=wh;float z=abs(fract(p.x*13.+.5)-.5)*2.,y=p.y-1.39-(z-.5)*.05;if(ax<.077)l=abs(y);if(p.y<1.4&&p.y>1.24)l=min(l,abs(ax-.079));}else if(ax<.05)l=abs(ax-.0);if(p.y>1.49)l=min(l,abs(p.y-1.5));}
  else if(p.y>.36){float w=ax-.142-(p.y-.4)*.085;l=abs(w);if(w<0.)col=wh;}
  else{col=wh;if(p.y>.318){col=si;g=0.;}else if(p.z>0.)l=abs(ax-.135);if(abs(p.y-.12)<.009){col=bk;g=0.;}if(p.y<.112)col=am;if(p.y<.036){col=bk;g=0.;}}
  if(p.y>1.56&&ax<.08){col=${SKG};g=0.;l=9.;}}
 if(arm){if(s>.1&&s<.262)col=wh;l=min(abs(s-.1),abs(s-.262));if(s>.4){col=bk;g=0.;}}
 if(l<.0155){col=bk;g=0.;}if(l<.0068){col=lit;gGlow+=wire;}
 gGlow+=col*g;gGlow*=uLm;col*=mix(.6,1.,min(1.,uLm*1.3));`;
export const bulb=new Fighter(DIM.bulb,REST,hSpec,.0168,.018,toon({paint:hPaint,rest:true,rim:.6,clip:LN+'-p.y',clipC:CLIPC}),inkClip(LN+'-p.y'));
const hero=[bulb.mesh,bulb.ink],civ=[],cut=m=>{m.userData.clip=true;return m},put=(l,m)=>{l.push(m);return m};hero.forEach(cut);

/* ── the workshop clothes: rolled white sleeves, teal waistcoat, brown trousers ── */
const cSpec=[...body(.013,.012),{b:'fa*',a:[0,.0,0],e:[0,-.03,0],r:.066,k:.01},{b:'th*',a:[0,-.02,0],e:[0,-.46,0],r:.095,r2:.074},{b:'sh*',a:[0,0,.004],e:[0,-.38,0],r:.074,r2:.068},{b:'ft*',a:[0,-.004,-.02],e:[0,-.036,.14],r:.052,r2:.044,k:.03},{b:'ft*',a:[0,-.045,-.045],r:.038,k:.03}];
const cPaint=`${ARM}vec3 sh=rgb(248.,244.,232.),tl=rgb(26.,118.,122.),t2=rgb(18.,92.,98.),br=rgb(112.,74.,52.),bs=rgb(232.,176.,72.);col=br;
 if(!arm){if(p.y>1.02){col=tl;if(p.z>0.){float v=ax-(p.y-1.3)*.42;if(v<0.&&p.y>1.3)col=sh;else if(ax<.004)col=t2;if(abs(ax-.02)<.0075&&abs(fract(p.y*15.)-.5)<.12&&p.y<1.29)col=bs;if(ax>.06&&ax<.105&&abs(p.y-1.16)<.006)col=t2;}else if(abs(p.y-1.17)<.01&&ax<.06)col=bs;if(p.y>1.5&&ax>.06)col=tl;}
  if(p.y>1.0&&p.y<1.035)col=rgb(58.,40.,34.);
  if(p.y>1.56&&ax<.08)col=${SKG};if(p.y<.125){col=rgb(66.,42.,34.);if(p.y<.03)col=rgb(222.,196.,150.);}else if(p.y<.165)col=rgb(136.,94.,66.);}
 if(arm){col=s<.345?sh:${SKG};if(abs(s-.262)<.004||abs(s-.342)<.005)col=rgb(206.,200.,186.);}`;
{const g=sdfGeo(both(cSpec),bulb.bn,.0168,true,.018),m=put(civ,cut(bulb.skin(toon({paint:cPaint,rest:true,rim:.35,clip:'p.y-'+LN,clipC:CLIPC}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(bulb.skin(inkClip('p.y-'+LN),g)))}

/* ── the face: wide eyes, thick brows, a one-sided grin. y .11 is the eye line ── */
const face=`float ax=abs(p.x);vec3 ink=rgb(34.,20.,20.),sh=rgb(128.,72.,44.);bool f=p.z>.03;float w=step(p.y+${HDY},${LN});
 if(p.y<-.0||p.z<-.02&&p.y<.05)col=sh;
 if(f){vec2 e=vec2(ax-.037,p.y-.11);float top=.0122-e.x*e.x*15.,bot=-.0108+e.x*e.x*16.;
  if(abs(e.x)<.0235&&e.y<top&&e.y>bot){col=rgb(254.,252.,246.);vec2 i=vec2(e.x+(p.x>0.?.001:-.001),e.y);float r=length(i);if(r<.0112){col=mix(rgb(82.,48.,28.),rgb(255.,176.,20.),w);gGlow+=vec3(1.2,.62,.08)*w*uLm;}if(r<.0052){col=ink;gGlow=vec3(0.);}if(length(i-vec2(.0034,.0042))<.0028)col=vec3(1.);}
  if(abs(e.x)<.026&&e.y>top-.001&&e.y<top+.0042)col=ink;
  float lift=p.x>0.?.004:0.,b=p.y-(.147+lift+(ax-.02)*.1-(ax-.036)*(ax-.036)*9.);if(ax>.013&&ax<.06&&abs(b)<.005-.002*smoothstep(.04,.06,ax))col=mix(ink,rgb(255.,222.,120.),w);
  if(p.y>.0625&&p.y<.068&&ax<.012)col=sh;
  float mx=p.x-.004,lo=.0355+mx*mx*20.+mx*.05,up=.0455+mx*mx*6.+mx*.12;if(abs(mx)<.0245&&p.y>lo&&p.y<up){col=rgb(112.,30.,34.);if(p.y>up-.006)col=vec3(.97);}else if(abs(mx)<.027&&(abs(p.y-lo)<.0013||abs(p.y-up)<.0013)&&lo<up+.002)col=ink;}
 gGlow+=col*vec3(.24,.18,.07)*w*uLm;`;
const head=part(sdfGeo(both([{b:'head',a:[0,.125,-.008],r3:[.083,.104,.096]},{b:'head',a:[0,.05,.03],r3:[.058,.054,.058],k:.05},{b:'head',a:[0,.014,.05],r3:[.028,.02,.026],k:.03},{b:'head',m:1,a:[.049,.042,.014],r:.027,k:.03},{b:'head',m:1,a:[.045,.083,.05],r:.027,k:.03},
 {b:'head',a:[0,.104,.09],e:[0,.077,.106],r:.0065,r2:.0135,k:.016},{b:'head',m:1,a:[.086,.1,-.006],r3:[.013,.026,.018],k:.01}]),null,.0076),toon({color:SK,paint:face,rim:.4}),bulb.at('head'));
hero.push(head);civ.push(head);
/* round brass spectacles */
{const m=toon({color:'#e0a640',rim:.9}),ring=new THREE.TorusGeometry(.0315,.0034,8,28),g=new THREE.Group();bulb.at('head').add(g);for(const s of[-1,1]){part(ring,m,g,[s*.0375,.108,.097],[0,s*.2,0],false);const t=new THREE.CylinderGeometry(.0026,.0026,.1,6);part(t,m,g,[s*.0795,.114,.045],[PI/2,0,s*.17],false)}part(new THREE.CylinderGeometry(.0028,.0028,.018,6),m,g,[0,.114,.106],[0,0,PI/2],false);hero.push(g);civ.push(g)}

/* ── hair swept up like something just went off. Dark until the idea arrives, then it burns ── */
const locks=[{b:'head',a:[0,.16,-.026],r3:[.094,.09,.092]},{b:'head',a:[0,.09,-.05],r3:[.084,.07,.06],k:.03}];
for(const[x,z,h,l]of[[-.07,.04,.19,.05],[-.035,.066,.2,.066],[.005,.074,.2,.074],[.045,.06,.2,.06],[.076,.028,.185,.048],[-.088,-.02,.18,.05],[.09,-.03,.18,.05],[-.055,.0,.225,.056],[0,.01,.235,.062],[.052,-.004,.225,.056],[-.06,-.07,.2,.055],[0,-.08,.21,.058],[.06,-.07,.2,.055]])locks.push({b:'head',a:[x,h-.012,z],e:[x*1.28+.012,h+l*.72,z*1.06+.004],r:.029,r2:.007,k:.012});
locks.push({b:'head',m:1,a:[.083,.14,.02],e:[.079,.085,.022],r:.011,r2:.008,k:.006});
const hair=part(sdfGeo(both(locks),null,.0084),toon({rim:.5,paint:`float w=step(p.y+${HDY},${LN}),k=smoothstep(.12,.28,p.y);vec3 a=mix(rgb(34.,24.,26.),rgb(78.,52.,44.),k),b=mix(rgb(240.,120.,10.),rgb(255.,206.,70.),k);col=mix(a,b,w*clamp(uLm*2.2,0.,1.));gGlow+=col*w*uLm*(.12+.3*k);`}),bulb.at('head'));hero.push(hair);civ.push(hair);
/* bow tie and the pencil behind the ear */
{const k=toon({color:'#f0762c',rim:.4}),n=bulb.at('chest');for(const s of[-1,1])put(civ,part(new THREE.ConeGeometry(.031,.056,4),k,n,[s*.03,.232,.078],[-.15,0,s*PI/2]));put(civ,part(new RoundedBoxGeometry(.02,.026,.024,2,.006),k,n,[0,.232,.084]));
 put(civ,part(new THREE.CylinderGeometry(.0052,.0052,.13,6),toon({rim:.4,paint:`col=p.y>.045?rgb(238.,150.,150.):p.y>.034?rgb(196.,202.,212.):p.y<-.052?rgb(50.,40.,40.):rgb(250.,196.,50.);`}),bulb.at('head'),[.099,.138,.01],[PI/2+.25,0,.06]))}

/* ── bright metal parts and glass ── */
/* how hard the lamp burns: 0 off, 1 normal, more when it flares. A second body swaps in its own (userData.lamp, see twin.js) */
const lampU=U.lm,lamp=m=>{m.userData.lamp=true;return m};
const wireM=lamp(new THREE.ShaderMaterial({uniforms:{uL:lampU},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uL;void main(){gl_FragColor=vec4(mix(vec3(.05,.035,.03),vec3(2.1,.68,.03)*max(uL,.6),smoothstep(.03,.4,uL)),1.);}'}));
/* glass: nearly nothing head on, white towards the edge, a drawn line at the very rim, two window reflections */
const glassM=(glow,k)=>lamp(new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uL:lampU,uC:{value:C(glow)},uK:{value:k}},vertexShader:'varying vec3 vN,vP,vO;void main(){vO=normal;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec3 vN,vP,vO;uniform float uL,uK;uniform vec3 uC;void main(){vec3 n=normalize(vN),v=normalize(-vP);float d=clamp(dot(n,v),0.,1.),f=1.-d;
 float rim=smoothstep(.45,.95,f);vec3 c=mix(uC,vec3(1.,.98,.92),rim*.7)*(1.+.5*uL);float a=uK*(.45+.55*uL)+.5*rim;float off=1.-smoothstep(.02,.3,uL);c=mix(c,vec3(.2,.19,.22),off*.75);a=mix(a,max(a,.38),off);
 vec2 h=n.xy;float r=length(h),t=atan(h.y,h.x);float w=step(.62,r)*step(r,.76)*step(1.95,t)*step(t,2.85)+step(.64,r)*step(r,.73)*step(1.62,t)*step(t,1.8)+step(.74,r)*step(r,.8)*step(-1.0,t)*step(t,-.35);if(w>.5){c=vec3(1.5,1.46,1.35);a=.88;}
 if(d<.2){c=vec3(.2,.12,.05);a=.92;}gl_FragColor=vec4(c,a);}`}));
/* a soft halo that always faces the camera and sits just behind what it belongs to */
const haloG=new THREE.PlaneGeometry(2,2),haloM=(r,k)=>lamp(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uL:lampU,uR:{value:r},uK:{value:k},uT:U.time},vertexShader:'uniform float uR,uL;varying vec2 v;void main(){v=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xyz+=normalize(m.xyz)*.3;m.xy+=position.xy*uR*(.72+.3*uL);gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec2 v;uniform float uL,uK,uT;void main(){float r=length(v),a=atan(v.y,v.x);if(r>1.)discard;float s=smoothstep(.2,.9,.5+.5*sin(a*12.+uT*.5))*smoothstep(1.,.3,r)*.35;gl_FragColor=vec4(vec3(1.,.74,.28)*((pow(1.-r,2.)*1.1+s*(1.-r))*smoothstep(.0,.42,r+.12))*uK*uL,1.);}`}));
const clear=(g,m,n,p,o)=>{const q=new THREE.Mesh(g,m);q.position.set(...p);q.renderOrder=o;q.frustumCulled=false;n.add(q);return put(hero,q)};

const nHead=bulb.at('head'),nChest=bulb.at('chest'),nSpine=bulb.at('spine');
/* the big one: the outline of a real household bulb */
const pear=[[.1,-.055],[.103,-.02],[.114,.02],[.14,.062],[.172,.108],[.197,.155],[.209,.205],[.206,.256],[.188,.306],[.157,.349],[.114,.382],[.062,.402],[.0005,.409]],smooth=(l,n=36)=>new THREE.SplineCurve(l.map(([x,y])=>new THREE.Vector2(x,y))).getPoints(n).map(p=>[Math.max(.0005,p.x),p.y]);
clear(lathe(smooth(pear.map(([x,y],i)=>i<3?[x,y]:[x*1.14,y*1.13-.004])),48),glassM('#ffe2a0',.07),nHead,[0,0,-.004],8);
clear(haloG,haloM(1.05,.62),nHead,[0,.24,0],7);
/* filament: two posts up behind the ears and a coil strung between them over the hair */
{const post=toon({color:'#4c4a58',rim:.8});for(const s of[-1,1]){const a=V(s*.092,-.02,-.055),b=V(s*.118,.335,-.012),d=b.clone().sub(a),m=part(new THREE.CylinderGeometry(.0055,.0055,d.length(),6),post,nHead,a.clone().add(b).multiplyScalar(.5).toArray(),[0,0,0],false);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());put(hero,m)}
 const pts=[];for(let i=0;i<=150;i++){const u=i/150,a=u*2*PI*9,r=.024*Math.min(1,u*12,(1-u)*12);pts.push(V(lerp(-.118,.118,u),.335+.045*Math.sin(PI*u)+Math.cos(a)*r,-.012+.02*Math.sin(PI*u)+Math.sin(a)*r))}
 const f=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),300,.0078,6),wireM);nHead.add(f);put(hero,f)}

/* screw threads: a stack of rounded ridges between two radii */
const screw=(y0,y1,r0,r1,n,d,cap=[])=>{const l=[[r0-.012,y0]];for(let i=0;i<=n*8;i++){const u=i/(n*8);l.push([lerp(r0,r1,u)+d*Math.abs(Math.sin(u*PI*n))**.7-d*.5,lerp(y0,y1,u)])}l.push([r1-.012,y1],...cap);return lathe(l,36)};
const metal=(r0,r1,y0,y1,d)=>toon({side:THREE.DoubleSide,rim:1,paint:`float b=mix(${r0.toFixed(4)},${r1.toFixed(4)},clamp((p.y-(${y0.toFixed(4)}))/(${(y1-y0).toFixed(4)}),0.,1.)),h=(length(p.xz)-b)/${d.toFixed(4)};col=h>.34?rgb(226.,230.,238.):h>.0?rgb(138.,146.,166.):h>-.32?rgb(92.,98.,120.):rgb(48.,48.,64.);`});
/* neck base, waist base with its black glass and brass contact as the buckle */
put(hero,part(screw(.175,.29,.128,.108,3,.017),metal(.128,.108,.175,.29,.017),nChest,[0,0,.002],[.03,0,0]));
{const g=screw(-.055,.105,.119,.129,4,.019),m=put(hero,part(g,metal(.119,.129,-.055,.105,.019),nSpine,[0,0,.002]));m.scale.z=.98;
 put(hero,part(lathe([[.1,.0],[.129,.0],[.132,-.012],[.126,-.03],[.1,-.034]],36),toon({color:'#2b2a34',rim:.7}),nSpine,[0,-.05,.002]));
 put(hero,part(new THREE.CylinderGeometry(.036,.041,.02,20),toon({color:'#2b2a34',rim:.7}),nSpine,[0,-.062,.128],[PI/2,0,0]));put(hero,part(new THREE.CylinderGeometry(.019,.024,.022,16),toon({color:'#f0b040',rim:1,paint:'gGlow+=col*.5;'}),nSpine,[0,-.062,.137],[PI/2,0,0]))}
/* the pull chain at the hip */
{const n=bulb.at('hips'),br=toon({color:'#f0b85a',rim:.9}),b=new THREE.SphereGeometry(.0085,7,5);for(let i=0;i<9;i++)put(hero,part(b,br,n,[-.128-.006*Math.sin(i*.4),.02-i*.0195,.045],[0,0,0],false));put(hero,part(new THREE.SphereGeometry(.021,12,9),br,n,[-.13,-.172,.045]))}

/* ── fists, each inside a small lamp screwed on to the forearm ── */
const fg=fistGeo(SK),small=lathe(smooth([[.05,.035],[.056,.012],[.078,-.016],[.101,-.056],[.108,-.092],[.1,-.13],[.076,-.162],[.04,-.182],[.0005,-.188]],24),32),smallM=glassM('#ffcf4a',.42),smallH=haloM(.42,.8),sc=1.22,cuff=screw(-.235,-.12,.058,.062,3,.013),cuffM=metal(.058,.062,-.235,-.12,.013);
for(const s of['L','R']){const n=bulb.at('ha'+s),m=part(fg,toon({vc:true,rim:.35,paint:`gGlow+=col*vec3(.75,.55,.2)*uLm*step(1.05,${LN});`}),n);m.scale.set((s==='L'?-1:1)*1.05,1.05,1.05);if(s==='R'){const r=ringMesh('#e8c060','#ffe27a',1);wear(m,r,.0102);r.scale.setScalar(1.35)}hero.push(m);civ.push(m);
 put(hero,part(cuff,cuffM,bulb.at('fa'+s)));clear(small,smallM,n,[0,.012,0],8).scale.setScalar(sc);clear(haloG,smallH,n,[0,-.08,0],7)}
export const dress=wardrobe(hero,civ,U.fb);
export const STAND={
 hero:P({hy:.95,hp:.03,hw:-.32,cp:.02,cy:-.12,np:.02,ny:.34,nr:-.05,aL:[.34,-.3,.52],aR:[.3,-.1,.52],fL:[.15,0,.2],fR:[.19,0,-.18],rp:.15}),
 civ:P({hy:.985,cp:.02,np:-.02,ny:.06,nr:.06,aL:[.42,-.62,.02],aR:[.1,.05,.42],fL:[.12,0,.04],fR:[.13,0,-.04]})};
/* ── the bulbs that get thrown, and the cord that is there when you need it ── */
const shotG=lathe(smooth(pear.map(([x,y])=>[x*.8,y*.8-.17]),24),24),shotL={value:1.25},own=m=>{m=m.clone();m.uniforms.uL=shotL;if(m.uniforms.uT)m.uniforms.uT=U.time;return m},sg=own(glassM('#ffd76a',.45)),sh=own(haloM(.62,.9)),sw=own(wireM),capG=screw(-.29,-.2,.05,.078,3,.014),capM=metal(.05,.078,-.29,-.2,.014),coilG=new THREE.TorusGeometry(.062,.012,6,16);
const thrown=Array.from({length:4},()=>{const g=new THREE.Group();const a=new THREE.Mesh(shotG,sg),b=new THREE.Mesh(coilG,sw),h=new THREE.Mesh(haloG,sh);a.renderOrder=8;h.renderOrder=7;h.frustumCulled=false;g.add(a,b,h);part(capG,capM,g);g.visible=false;scene.add(g);return g});
export const shots=(pj,w)=>{let n=0;for(const p of pj)if(p.k==='glim'&&n<4){const g=thrown[n++];g.visible=true;g.position.set(p.x,1.25+(p.y||0),p.z);g.rotation.set(w*17,Math.atan2(p.fx,p.fz),0,'YXZ')}for(;n<4;n++)thrown[n].visible=false};
const cordM=toon({color:'#f0b85a',rim:.9,ei:0}),cords=[0,1].map(()=>{const g=new THREE.Group();part(new THREE.CylinderGeometry(.006,.006,6,6),cordM,g,[0,3,0]);part(new THREE.SphereGeometry(.034,14,10),cordM,g);g.visible=false;scene.add(g);return g});
/* p: the hand it hangs in or next to, null to put it away */
export const cord=(i,p)=>{const g=cords[i];g.visible=!!p;if(p)g.position.copy(p)};
/* the finisher happens in the dark: 0 day, 1 night. Each blow is seen by its own light */
export const BLOWS=[84,102,118,132],LAST=186;
export const dark=c=>{if(!c||c.k!=='bulb')return 0;const f=c.F;if(f>=LAST)return 0;let l=0;for(const t of BLOWS)if(f>=t-2)l=Math.max(l,Math.exp(-Math.max(0,f-t)/5));return clamp((f-49)/4)*(1-.7*l)*(1-.45*clamp((f-150)/36))};
/* and how bright he is in it */
export const cineLamp=f=>f<49?1:f<BLOWS[0]-5?.75*clamp((f-56)/16)*(.8+.2*Math.sin(f*2.1)):f<146?BLOWS.reduce((a,t)=>f>=t-4&&f<t+9?Math.max(a,1.7*Math.exp(-Math.max(0,f-t)/6)):a,.0):f<LAST?lerp(.2,2.3,clamp((f-146)/36)):lerp(1,2.6,Math.exp(-(f-LAST)/14));
dress('hero',false);
owner.id=null;
