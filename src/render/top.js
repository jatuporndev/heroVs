// TOP: a street kid who never puts the toy down, and the armour that turns the whole body into one. One skeleton, two outfits.
import * as THREE from 'three';
import {PI,R,V,Qt,clamp,lerp} from './math.js';
import {DIM,P} from './rig.js';
import {owner,scene,U,NOISE,toon,inkClip,part,BALL_} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,flat,wardrobe} from './bodies.js';
owner.id='top';
const SK='#c98a5e',HAIR='#2a1712',RED='#c4202a',GOLD='#f0b43a',GLOW='#ffb52e';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
const v2=l=>l.map(([x,y])=>new THREE.Vector2(x,y));
/* rest-pose landmarks: hip .93, waist 1.05, chest 1.23, shoulder (.165,1.44), wrist (.54,1.09). Legs run down to a point: broad at the hip, a steel tip under the foot */
const sSpec=[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.105},{b:'hips',m:1,a:[.062,-.045,-.03],r:.1},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.088,r2:.094},
 {b:'chest',a:[0,0,0],e:[0,.13,0],r:.102,r2:.114},{b:'chest',m:1,a:[.078,.12,-.008],r:.1},{b:'chest',m:1,a:[.055,.09,.045],r:.07},{b:'chest',a:[0,.19,-.005],e:[0,.31,.014],r:.052,r2:.046,k:.06},
 {b:'ua*',a:[.004,-.015,0],r:.066},{b:'ua*',a:[0,-.04,0],e:[0,-.26,0],r:.05,r2:.038},
 {b:'fa*',a:[0,0,0],e:[0,-.23,0],r:.041,r2:.034},{b:'fa*',a:[0,-.055,0],e:[0,-.2,0],r:.057,r2:.046,k:.015},
 {b:'th*',a:[0,-.02,0],e:[0,-.42,0],r:.1,r2:.055},{b:'th*',a:[.012,-.06,0],e:[.01,-.2,0],r:.112,r2:.096,k:.02},
 {b:'sh*',a:[0,0,.006],e:[0,-.4,0],r:.05,r2:.034},
 {b:'ft*',a:[0,-.005,-.015],e:[0,-.044,.13],r:.044,r2:.03,k:.03},{b:'ft*',a:[0,-.045,-.04],r:.032,k:.03}];
const sPaint=`vec3 dk=rgb(44.,24.,32.),re=rgb(196.,32.,42.),go=rgb(240.,180.,58.),st=rgb(214.,214.,206.),gl=rgb(255.,181.,46.);float ax=abs(p.x);col=dk;
 vec2 q=vec2(ax,p.y)-vec2(.165,1.44);float s=dot(q,vec2(.727,-.687));bool arm=ax>.2&&p.y>.95&&s>0.;
 if(!arm){
  if(p.y>1.18+ax*.5&&p.y<1.52-ax*.1){col=re;float r=length(p.xy-vec2(0.,1.31));if(p.z>0.){if(abs(r-.062)<.007||abs(r-.115)<.006)col=go;if(r<.026){col=go;gGlow+=gl*1.3*uKg;}}if(p.y<1.196+ax*.5)col=go;}
  if(p.y>1.5&&ax<.07)col=dk;
  if(p.y<.93&&p.y>.62&&ax>.135+(.93-p.y)*.05){col=re;if(p.y<.645||ax<.147+(.93-p.y)*.05)col=go;}
  if(p.y<=.12){col=st;if(p.y>.082)col=go;if(p.y<.02)gGlow+=gl*.7*uKg;}}
 if(arm){if(s>.31&&s<.47){col=re;if(s<.33||s>.45)col=go;}if(s>.47)col=dk;if(abs(s-.476)<.006)gGlow+=gl*1.5*uKg;}`;
export const top=new Fighter(DIM.top,REST,sSpec,.0168,.018,toon({paint:sPaint,rest:true,rim:.55,clip:'uFt-p.y',clipC:'vec3(2.6,1.3,.2)'}),inkClip('uFt-p.y'));
const hero=[top.mesh,top.ink],civ=[],cut=m=>{m.userData.clip=true;return m},put=(l,m)=>{l.push(m);return m};hero.forEach(cut);

/* ── head: one face for both, a helmet with a spindle on it, and a hood ── */
const head=part(sdfGeo(both([{b:'head',a:[0,.12,-.005],r3:[.083,.106,.098],c:SK},{b:'head',a:[0,.046,.034],r3:[.052,.047,.056],k:.05,c:SK},{b:'head',m:1,a:[.046,.082,.056],r:.027,k:.03,c:SK},{b:'head',a:[0,.118,.09],e:[0,.086,.108],r:.0085,r2:.013,k:.018,c:SK},{b:'head',m:1,a:[.084,.105,-.005],r3:[.013,.026,.02],k:.012,c:SK},
 {b:'head',a:[0,.168,-.03],r3:[.096,.08,.1],k:.012,c:HAIR},{b:'head',a:[0,.115,-.058],r3:[.088,.09,.064],k:.02,c:HAIR},{b:'head',m:1,a:[.02,.156,.09],e:[.054,.152,.073],r:.007,r2:.0045,k:.006,c:HAIR},
 {b:'head',a:[-.03,.2,.05],e:[.03,.155,.098],r:.026,r2:.008,k:.014,c:HAIR},{b:'head',a:[.02,.2,.05],e:[.068,.15,.075],r:.024,r2:.008,k:.014,c:HAIR},{b:'head',a:[-.05,.195,.03],e:[-.074,.135,.06],r:.024,r2:.007,k:.014,c:HAIR},{b:'head',m:1,a:[.05,.09,-.09],e:[.066,.03,-.1],r:.026,r2:.006,k:.012,c:HAIR},{b:'head',a:[0,.09,-.11],e:[0,.01,-.115],r:.03,r2:.007,k:.012,c:HAIR}]),null,.007),toon({vc:true,rim:.4}),top.at('head'));
for(const s of[-1,1]){const w=new THREE.Mesh(BALL_,flat('#f6f0e2',.85));w.scale.set(.0175,.0125,.014);w.position.set(s*.034,.123,.075);const i=new THREE.Mesh(BALL_,flat('#8a4a12'));i.scale.set(.0092,.0106,.006);i.position.set(s*.033,.123,.0872);head.add(w,i)}
part(new THREE.BoxGeometry(.036,.0045,.006),flat('#7a332f'),head,[.004,.047,.089],[0,0,.13],false);
part(new THREE.BoxGeometry(.03,.013,.004),flat('#f4ead6',.9),head,[-.062,.092,.069],[-.1,-.72,.1],false);// plaster on the cheek
/* rings painted by distance from the axis, the way a real one is turned on a lathe */
const lathe=(l,n=40)=>new THREE.LatheGeometry(v2(l),n),goldM=toon({color:GOLD,rim:.8});
const hat=new THREE.Group();hat.position.set(0,.17,-.012);hat.rotation.x=-.05;head.add(hat);put(hero,hat);
/* a biker's open helmet, turned like a top: rings round the crown, a stub of a spindle, and a lit visor across the eyes */
{const g=lathe([[.09,-.168],[.107,-.152],[.121,-.105],[.13,-.045],[.13,0],[.122,.042],[.1,.083],[.066,.111],[.03,.122],[.0005,.124]],44);g.setAttribute('rest',g.attributes.position);const cutE='max(max(abs(p.x)-.078,p.y+.004),.02-p.z)';
 const h=new THREE.Mesh(g,toon({rest:true,rim:.75,side:THREE.DoubleSide,paint:`float r=length(p.xz),e=${cutE};if(e<0.)discard;col=rgb(196.,32.,42.);if(p.y>.02&&(abs(r-.096)<.007||abs(r-.052)<.006))col=rgb(240.,180.,58.);if(p.y>.02&&r>.058&&r<.089)col=rgb(150.,24.,34.);if(e<.011||p.y<-.152)col=rgb(240.,180.,58.);`}));h.castShadow=h.receiveShadow=true;h.scale.set(.93,1,1.04);h.add(new THREE.Mesh(g,inkClip(cutE)));hat.add(h);
 part(lathe([[.034,.116],[.023,.13],[.018,.15],[.026,.162],[.022,.176],[.0005,.183]],18),goldM,hat);
 const v=new THREE.CylinderGeometry(.121,.112,.056,24,1,true,-.82,1.64);part(v,toon({color:'#2a1218',rim:.9,side:THREE.DoubleSide}),hat,[0,-.038,0],[0,0,0],false).scale.set(.93,1,1.04);
 const l=new THREE.Mesh(new THREE.CylinderGeometry(.123,.119,.017,24,1,true,-.68,1.36),new THREE.MeshBasicMaterial({color:new THREE.Color(GLOW).multiplyScalar(1.7),side:THREE.DoubleSide}));l.position.set(0,-.04,.001);l.scale.set(.93,1,1.04);hat.add(l)}

/* ── the flywheel round the waist. It turns with the spin meter and is why the body can ── */
export const wheel=new THREE.Group();wheel.position.y=.07;top.at('hips').add(wheel);put(hero,wheel);
part(lathe([[.13,-.09],[.17,-.075],[.24,-.045],[.288,-.014],[.3,.006],[.29,.026],[.244,.044],[.19,.05],[.145,.072],[.128,.07],[.126,-.08],[.13,-.09]],48),toon({rim:.8,side:THREE.DoubleSide,paint:`float r=length(p.xz),a=atan(p.z,p.x);col=rgb(196.,32.,42.);if(r>.278)col=rgb(226.,220.,206.);if(abs(r-.269)<.009||r<.15)col=rgb(240.,180.,58.);float f=abs(fract(a*.4775)-.5);if(p.y>0.&&r>.165&&r<.25&&f<.19*(r-.1)/.17)col=rgb(52.,20.,30.);if(p.y>0.&&r>.165&&r<.25&&abs(f-.19*(r-.1)/.17)<.02)col=rgb(240.,180.,58.);`}),wheel);
for(let k=0;k<3;k++){const a=k*2*PI/3+R,j=new THREE.Mesh(BALL_,flat(GLOW,1.8));j.scale.set(.016,.01,.016);j.position.set(Math.cos(a)*.21,.05,-Math.sin(a)*.21);wheel.add(j)}
/* shoulders: broad caps that make the upper half of the cone */
const pad=lathe([[.0005,-.05],[.092,-.078],[.104,-.072],[.112,-.05],[.108,-.012],[.088,.03],[.05,.058],[.022,.07],[.0005,.074]],32),padM=toon({rim:.7,paint:`float r=length(p.xz);col=rgb(196.,32.,42.);if(p.y<-.05)col=rgb(240.,180.,58.);if(abs(r-.076)<.006&&p.y>0.)col=rgb(240.,180.,58.);if(r<.026)col=rgb(240.,180.,58.);`});
for(const s of['L','R']){const k=s==='L'?1:-1,g=put(hero,new THREE.Group());g.position.set(k*.016,.004,0);g.rotation.z=-k*.72;top.at('ua'+s).add(g);part(pad,padM,g).scale.set(1,1,.94)}
/* greaves: each shin is a cone of its own, down to a steel point */
const grv=lathe([[.0005,-.4],[.03,-.39],[.044,-.33],[.064,-.2],[.084,-.06],[.09,-.0],[.082,.03],[.06,.045],[.0005,.05]],24),grvM=toon({rim:.7,paint:`col=rgb(196.,32.,42.);if(p.y>-.012)col=rgb(240.,180.,58.);if(abs(p.y+.15)<.01)col=rgb(240.,180.,58.);if(p.y<-.16)col=rgb(150.,24.,34.);if(p.y<-.3)col=rgb(240.,180.,58.);`});
for(const s of['L','R']){const g=put(hero,new THREE.Group());top.at('sh'+s).add(g);part(grv,grvM,g,[0,0,.004]);part(new THREE.ConeGeometry(.03,.09,12),toon({color:'#dedad0',rim:.9}),g,[0,.02,.082],[1.1,0,0])}

/* ── before the ring wakes: red hoodie, hood up, baggy shorts, high-tops and a toy ── */
const cSpec=[
 {b:'hips',a:[-.05,.01,0],e:[.05,.01,0],r:.124},{b:'hips',m:1,a:[.056,-.07,-.01],r:.114,k:.06},
 {b:'spine',a:[0,-.07,0],e:[0,.13,.005],r:.132,r2:.126},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.122,r2:.124},{b:'chest',m:1,a:[.082,.135,-.008],r:.1},{b:'chest',a:[0,.2,-.005],e:[0,.31,.014],r:.05,r2:.044,k:.04},{b:'chest',m:1,a:[.07,.215,-.02],e:[.035,.19,.075],r:.036,r2:.028,k:.03},{b:'chest',a:[0,.21,-.07],r3:[.11,.06,.06],k:.03},
 {b:'ua*',a:[.004,-.01,0],r:.082},{b:'ua*',a:[0,-.03,0],e:[0,-.26,0],r:.072,r2:.064},{b:'fa*',a:[0,0,0],e:[0,-.17,0],r:.064,r2:.062},{b:'fa*',a:[0,-.185,0],e:[0,-.2,0],r:.048,k:.01},{b:'fa*',a:[0,-.19,0],e:[0,-.25,0],r:.033,r2:.031,k:.01},
 {b:'th*',a:[0,-.02,0],e:[0,-.44,.004],r:.108,r2:.106},{b:'sh*',a:[0,-.01,0],e:[0,-.07,0],r:.1,r2:.098,k:.02},{b:'sh*',a:[0,-.05,0],e:[0,-.4,0],r:.05,r2:.036,k:.006},{b:'sh*',a:[0,-.32,0],e:[0,-.41,0],r:.05,r2:.05,k:.01},
 {b:'ft*',a:[0,-.0,-.03],e:[0,-.034,.14],r:.053,r2:.042,k:.03},{b:'ft*',a:[0,-.042,-.05],r:.04,k:.03}];
const cPaint=`vec3 ho=rgb(196.,40.,46.),bk=rgb(36.,34.,44.),wh=rgb(240.,232.,214.),go=rgb(240.,180.,58.),sk=rgb(201.,138.,94.);float ax=abs(p.x);col=ho;vec2 q=vec2(ax,p.y)-vec2(.165,1.44);float s=dot(q,vec2(.727,-.687));bool arm=ax>.22&&p.y>.95;
 if(!arm){if(p.y<.955){col=bk;if(ax>.17&&abs(p.z)<.035)col=go;}if(p.y<.425)col=sk;if(p.y<.26){col=wh;if(p.y>.215&&p.y<.235)col=ho;}if(p.y<.185){col=ho;if(p.z>.05&&p.y>.06)col=wh;if(p.y<.04)col=wh;if(p.y<.016)col=bk;if(abs(p.y-.13)<.008&&p.z>0.)col=wh;}
  if(p.y>.955&&p.y<1.0)col=rgb(150.,26.,34.);if(p.z>.03&&p.y>1.03&&p.y<1.14){float e=ax-.092+(p.y-1.03)*.28;if(abs(e)<.004||abs(p.y-1.137)<.003&&e<0.)col=rgb(130.,20.,30.);}
  if(p.z>.05){vec2 c=p.xy-vec2(0.,1.26);float w=c.y>0.?.062-c.y*.35:.062+c.y*.8;if(abs(c.x)<w&&c.y<.045&&c.y>-.075)col=fract(c.y*30.)<.5?go:wh;if(abs(c.x)<.007&&c.y>=.045&&c.y<.07)col=go;}
  if(p.z>.05&&abs(ax-.03)<.0045&&p.y>1.32&&p.y<1.44)col=wh;if(p.y>1.49&&ax<.06)col=sk;}
 if(arm){if(s>.42)col=rgb(150.,26.,34.);if(s>.463)col=sk;}`;
{const g=sdfGeo(both(cSpec),top.bn,.0168,true,.02),m=put(civ,cut(top.skin(toon({paint:cPaint,rest:true,rim:.3,clip:'p.y-uFt',clipC:'vec3(2.6,1.3,.2)'}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(top.skin(inkClip('p.y-uFt'),g)))}
{// the hood: a shell open at the face
 const g=new THREE.SphereGeometry(.137,28,18,.62,2*PI-1.24,0,PI*.8);g.rotateY(R);const h=put(civ,part(g,toon({color:'#c4282e',rim:.35,side:THREE.DoubleSide}),head,[0,.12,-.012],[-.06,0,0],false));h.scale.set(.96,1.1,1.1);
 const e=new THREE.TorusGeometry(.0905,.0125,8,36);part(e,toon({color:'#a01c26',rim:.4}),h,[0,.012,.095],[.06,0,0],false).scale.set(.93,1.2,1)}
/* wrapped fists for both; the right one carries the ring */
const fg=fistGeo('#e9d9bb');for(const s of['L','R']){const m=part(fg,toon({vc:true,rim:.35}),top.at('ha'+s));m.scale.set((s==='L'?-1:1)*.95,1,.95);if(s==='R'){const r=ringMesh('#d8952c',GLOW,1);wear(m,r,.0102);r.scale.setScalar(1.3)}put(hero,m);civ.push(m)}
hero.push(head);civ.push(head);

/* ── the toy: in a palm on the way in, thrown along the floor in a fight ── */
const toyG=new THREE.LatheGeometry(v2([[.0005,-.075],[.007,-.066],[.012,-.05],[.05,-.012],[.066,.012],[.064,.028],[.03,.046],[.012,.052],[.0085,.085],[.0005,.088]]),24),toyM=toon({rim:.7,paint:`col=p.y>.05?rgb(240.,180.,58.):p.y<-.05?rgb(222.,218.,206.):fract(p.y*42.+.2)<.6?rgb(214.,40.,46.):rgb(240.,180.,58.);if(p.y>.01&&p.y<.05&&fract(atan(p.z,p.x)*.4775)<.16)col=rgb(250.,240.,214.);`});
export const toy=new THREE.Group();toy.position.set(-.01,-.15,.0);toy.rotation.x=PI;top.at('haR').add(toy);put(civ,toy);const toyS=new THREE.Group();toy.add(toyS);part(toyG,toyM,toyS);

const wearing=wardrobe(hero,civ,U.ft);
/* ang: how far the flywheel has turned */
export const dress=(form,on,ang=0,line)=>{wearing(form,on,line);wheel.rotation.y=ang;toyS.rotation.y=-ang*3};

export const STAND={
 hero:P({hy:.88,hp:.2,hw:-.25,cp:.14,cy:-.3,np:-.2,ny:.42,aL:[.12,-.2,.62],aR:[.42,-.26,-.02],fL:[.15,0,.3],fR:[.22,0,-.3],rp:.4}),
 civ:P({hy:.98,hp:-.02,cp:.1,cy:.06,ny:.08,np:.04,aL:[.2,-.62,.26],aR:[.1,-.42,.56],fL:[.14,0,.07],fR:[.16,0,-.07]})};

/* ── the whirl: while a body spins, streaks close round it in the shape of a top ── */
const wG=new THREE.LatheGeometry(v2([[.04,-.92],[.13,-.72],[.3,-.36],[.5,-.06],[.6,.12],[.56,.3],[.36,.52],[.2,.68]]),40),mkWhirl=()=>{const m=new THREE.Mesh(wG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uA:{value:0},uT:{value:0}},vertexShader:`varying vec2 vU;varying float vF;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec2 vU;varying float vF;uniform float uA,uT;${NOISE}void main(){float a=vU.x*6.2832-uT*11.,y=vU.y;float n=n3(vec3(cos(a)*1.3,sin(a)*1.3,y*26.))*.65+n3(vec3(cos(a*2.)*1.1,sin(a*2.)*1.1,y*9.+4.))*.35;float k=step(1.02-uA*.52,n+.12*(1.-vF));if(k<.5)discard;float b=fract(y*7.);vec3 c=b<.5?vec3(1.05,.05,.04):b<.8?vec3(1.3,.66,.09):vec3(1.0,.88,.66);gl_FragColor=vec4(c,(.35+.45*(1.-vF))*smoothstep(0.,.1,y)*smoothstep(1.,.86,y));}`}));m.visible=false;m.frustumCulled=false;m.renderOrder=5;scene.add(m);return m};
const whirls=[mkWhirl(),mkWhirl()],_q=Qt(),_e=new THREE.Euler(),toys=[0,1,2,3].map(()=>{const g=new THREE.Group();part(toyG,toyM,g);g.scale.setScalar(4.6);g.visible=false;scene.add(g);return g});
/* k: how solid, scale stretches it upward for the finisher */
export function whirl(i,o,k,w,s=1){const m=whirls[i];m.visible=k>.04;if(!m.visible)return;const r=o.root;m.position.set(r.x,r.y+o.H,r.z);m.quaternion.setFromEuler(_e.set(r.pitch,r.yaw,r.roll,'YXZ'));m.scale.set(s,1,s);m.material.uniforms.uA.value=k;m.material.uniforms.uT.value=w}
export function shots(pj,w){let n=0;for(const p of pj)if(p.k==='toy'){const g=toys[n++];if(!g)break;g.visible=true;const a=w*7+p.id;g.position.set(p.x,.36+(p.y||0),p.z);g.quaternion.setFromEuler(_e.set(.2*Math.sin(a),0,.2*Math.cos(a))).multiply(_q.setFromAxisAngle(V(0,1,0),w*38))}
 for(;n<toys.length;n++)toys[n].visible=false}
dress('hero',false);
owner.id=null;
