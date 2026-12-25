// GONG: a boxing-gym trainer, and the nak muay her ring makes of her. One skeleton, two outfits, and a bronze gong for a shield.
import * as THREE from 'three';
import {PI,R,V,Qt,E,clamp,inv,lerp,step} from './math.js';
import {B,DIM,P,X} from './rig.js';
import {owner,scene,C,U,toon,inkClip,part,BALL_} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,flat,wardrobe} from './bodies.js';
owner.id='gong';
const SK='#a86a46',HAIR='#1c1620',GLOW='#38d0ff';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
/* rest-pose landmarks: hip 1.00, waist 1.14, chest 1.33, shoulder (.17,1.545), wrist (.56,1.17) */
const sSpec=[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.1},{b:'hips',m:1,a:[.06,-.05,-.04],r:.095},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.084,r2:.088},
 {b:'chest',a:[0,0,0],e:[0,.13,0],r:.094,r2:.104},{b:'chest',m:1,a:[.075,.13,-.012],r:.092},{b:'chest',m:1,a:[.052,.075,.05],r:.062},{b:'chest',a:[0,.19,-.005],e:[0,.32,.016],r:.052,r2:.045,k:.06},{b:'chest',m:1,a:[.06,.2,-.02],r:.046,k:.07},
 {b:'ua*',a:[.004,-.015,0],r:.064},{b:'ua*',a:[0,-.04,0],e:[0,-.28,0],r:.05,r2:.037},{b:'ua*',a:[0,-.13,.008],r:.048},
 {b:'fa*',a:[0,0,0],e:[0,-.25,0],r:.04,r2:.033},{b:'fa*',a:[0,-.08,0],r:.046},{b:'fa*',a:[0,-.17,0],e:[0,-.25,0],r:.039,r2:.041,k:.02},
 {b:'th*',a:[0,-.02,0],e:[0,-.47,0],r:.092,r2:.052},{b:'th*',a:[0,-.2,.02],r:.08},{b:'th*',a:[.012,-.03,0],e:[.03,-.17,0],r:.108,r2:.122,k:.012},
 {b:'sh*',a:[0,0,.006],e:[0,-.45,0],r:.051,r2:.036},{b:'sh*',a:[0,-.14,-.024],r:.055},{b:'sh*',a:[0,-.38,0],e:[0,-.44,0],r:.043,r2:.045,k:.015},
 {b:'ft*',a:[0,-.005,-.02],e:[0,-.042,.14],r:.043,r2:.033,k:.04},{b:'ft*',a:[0,-.043,-.043],r:.034,k:.04}];
const sPaint=`vec3 sk=rgb(168.,106.,70.),re=rgb(186.,26.,46.),go=rgb(232.,178.,62.),bo=rgb(240.,230.,208.),cy=rgb(56.,208.,255.);float ax=abs(p.x);col=sk;
 vec2 q=vec2(ax,p.y)-vec2(.17,1.545);float s=dot(q,vec2(.727,-.687)),w=dot(q,vec2(.687,.727));bool arm=ax>.2&&p.y>1.0&&s>0.;
 if(!arm){
  if(p.y>1.325&&p.y<1.5-ax*.12){col=re;if(p.y<1.35)col=go;if(p.y>1.44&&ax<.045)col=sk;}
  if(p.y>1.44&&p.y<1.62&&abs(ax-.088)<.022)col=re;
  if(p.z<-.02&&p.y>1.16&&p.y<1.32&&ax<.05){float r=length(vec2(p.x,p.y-1.24));if(abs(r-.045)<.004||abs(r-.024)<.0035||ax<.0025)gGlow+=cy*.9*uKg;}
  if(p.y<1.155&&p.y>.7){col=re;if(p.y>1.095){col=go;if(fract(atan(p.x,p.z)*5.)<.12)col=re*.6;}float sd=atan(p.z,ax-.02);if(p.y<=1.095&&ax>.15&&abs(p.z)<.03){col=go;if(abs(p.z)<.0065)gGlow+=cy*1.5*uKg;}}
  if(p.y<.24&&p.y>.075){col=re;if(p.y>.222||p.y<.092)col=go;}}
 if(arm){if(s>.115&&s<.165){col=re;if(abs(s-.14)<.007)gGlow+=cy*1.8*uKg;if(s<.123||s>.157)col=go;}
  if(s>.36){col=bo;if(fract(s*24.+atan(p.z,w)*.159)<.16)col=bo*.68;if(abs(s-.372)<.009)col=re;}}`;
export const gong=new Fighter(DIM.gong,REST,sSpec,.0168,.018,toon({paint:sPaint,rest:true,rim:.5,clip:'uFg-p.y',clipC:'vec3(.2,1.6,2.6)'}),inkClip('uFg-p.y'));
const hero=[gong.mesh,gong.ink],civ=[],cut=m=>{m.userData.clip=true;return m};hero.forEach(cut);const put=(l,m)=>{l.push(m);return m};

/* ── head: the same face and braid for both, the mongkol only once the ring wakes ── */
const head=part(sdfGeo(both([{b:'head',a:[0,.122,-.005],r3:[.081,.108,.098],c:SK},{b:'head',a:[0,.046,.036],r3:[.05,.048,.056],k:.05,c:SK},{b:'head',m:1,a:[.046,.084,.058],r:.025,k:.03,c:SK},{b:'head',a:[0,.124,.087],e:[0,.084,.112],r:.0085,r2:.0135,k:.018,c:SK},{b:'head',m:1,a:[.082,.105,-.005],r3:[.013,.027,.02],k:.012,c:SK},
 {b:'head',a:[0,.166,-.032],r3:[.094,.08,.1],k:.012,c:HAIR},{b:'head',a:[0,.115,-.055],r3:[.086,.09,.066],k:.02,c:HAIR},{b:'head',a:[0,.25,-.07],r3:[.044,.04,.044],k:.012,c:HAIR},{b:'head',m:1,a:[.02,.158,.09],e:[.052,.155,.073],r:.0062,r2:.004,k:.006,c:HAIR},{b:'head',m:1,a:[.066,.17,.04],e:[.084,.1,.03],r:.013,r2:.004,k:.012,c:HAIR},
 {b:'head',a:[0,.245,-.115],r:.03,k:.014,c:HAIR},{b:'head',a:[0,.2,-.15],r:.029,k:.01,c:HAIR},{b:'head',a:[0,.15,-.168],r:.027,k:.01,c:HAIR},{b:'head',a:[0,.1,-.176],r:.025,k:.01,c:HAIR},{b:'head',a:[0,.053,-.18],r:.022,k:.01,c:HAIR},{b:'head',a:[0,.03,-.18],e:[0,-.03,-.186],r:.014,r2:.004,k:.01,c:HAIR}]),null,.007),toon({vc:true,rim:.4}),gong.at('head'));
for(const s of[-1,1]){const w=new THREE.Mesh(BALL_,flat('#f4efe2',.85));w.scale.set(.0165,.0105,.014);w.position.set(s*.033,.127,.075);const i=new THREE.Mesh(BALL_,flat('#2a1a18'));i.scale.set(.0082,.0092,.006);i.position.set(s*.032,.127,.0872);head.add(w,i)}
part(new THREE.BoxGeometry(.028,.0042,.006),flat('#7a332f'),head,[0,.046,.09],[0,0,0],false);
part(new THREE.TorusGeometry(.027,.007,6,14),toon({color:'#ba1a2e'}),head,[0,.022,-.182],[R,0,0],false);
{const g=new THREE.Group();g.position.set(0,.178,-.01);g.rotation.x=-.16;head.add(g);put(hero,g);const c=part(new THREE.TorusGeometry(.099,.0145,8,36),toon({rim:.6,paint:`col=rgb(186.,26.,46.);if(fract(atan(p.y,p.x)*3.5+p.z*30.)<.42)col=rgb(232.,178.,62.);`}),g,[0,0,0],[R,0,0]);c.scale.set(1,1.06,1);
 const j=new THREE.Mesh(new THREE.OctahedronGeometry(.017,0),flat(GLOW,1.7));j.scale.set(.8,1.2,.6);j.position.set(0,.004,.119);g.add(j);
 for(const s of[-1,1]){const r=part(sdfGeo([{b:'x',a:[s*.012,0,-.108],e:[s*.05,-.12,-.17],r:.011,r2:.013,k:.02},{b:'x',a:[s*.05,-.12,-.17],e:[s*.062,-.25,-.16],r:.013,r2:.01,k:.02}],null,.0085),toon({color:s<0?'#ba1a2e':'#e8b23e',rim:.4}),g);r.scale.set(1,1,1)}}

/* ── the gong: worn on the left forearm, but it turns its face to whatever is coming ── */
const bronze=`float r=length(p.xy);col=rgb(196.,138.,58.);col*=.9+.14*n3(vec3(p.xy*26.,1.));if(r<.075)col=rgb(238.,186.,86.);if(abs(r-.079)<.005||abs(r-.196)<.005)col=rgb(110.,66.,30.);if(r>.205)col=rgb(228.,170.,70.);float a=atan(p.y,p.x);if(r>.1&&r<.18&&abs(fract(a*1.9099)-.5)<.07*(1.-abs(r-.14)*18.))col=rgb(120.,74.,34.);`;
const disc=(()=>{const g=new THREE.LatheGeometry([[.0005,-.012],[.225,-.012],[.238,-.05],[.252,-.048],[.25,.008],[.236,.02],[.205,.012],[.19,.02],[.085,.03],[.072,.062],[.045,.078],[.0005,.082]].map(([x,y])=>new THREE.Vector2(x,y)),40);g.rotateX(R);return g})();
export const shield=new THREE.Group();scene.add(shield);hero.push(shield);part(disc,toon({rim:.8,side:THREE.DoubleSide,paint:bronze}),shield);
const gems=[0,1,2].map(i=>{const m=new THREE.Mesh(BALL_,flat(GLOW,2.1)),a=R+(i-1)*.62;m.scale.set(.023,.023,.014);m.position.set(Math.cos(a)*.142,Math.sin(a)*.142,.03);shield.add(m);return m});
const Z=V(0,0,1),_v=V(),_n=V();
/* aim: unit vector in world space the gong faces */
export const mkPose=({apply,shield})=>(o,aim)=>{apply(o);_n.copy(aim).normalize();_v.copy(o.p[B.haL]).sub(o.p[B.faL]);shield.position.copy(o.p[B.faL]).addScaledVector(_v,.8).addScaledVector(_n,.085);shield.quaternion.setFromUnitVectors(Z,_n);shield.updateMatrixWorld(true)};
gong.pose=mkPose({apply:o=>gong.apply(o),shield});

/* ── before the ring wakes: cream hoodie, track bottoms, trainers, a whistle ── */
const cSpec=[
 {b:'hips',a:[-.05,.01,0],e:[.05,.01,0],r:.122},{b:'hips',m:1,a:[.055,-.07,-.01],r:.112,k:.06},
 {b:'spine',a:[0,-.07,0],e:[0,.13,.005],r:.125,r2:.122},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.12,r2:.124},{b:'chest',m:1,a:[.085,.14,-.008],r:.1},{b:'chest',m:1,a:[.05,.07,.045],r:.075,k:.06},{b:'chest',a:[0,.2,-.005],e:[0,.32,.016],r:.05,r2:.044,k:.04},
 {b:'chest',a:[0,.225,-.085],r3:[.115,.062,.07],k:.03},{b:'chest',m:1,a:[.075,.22,-.02],e:[.035,.19,.075],r:.035,r2:.026,k:.03},
 {b:'ua*',a:[.004,-.01,0],r:.08},{b:'ua*',a:[0,-.03,0],e:[0,-.28,0],r:.07,r2:.062},{b:'fa*',a:[0,0,0],e:[0,-.19,0],r:.061,r2:.06},{b:'fa*',a:[0,-.2,0],e:[0,-.215,0],r:.048,k:.01},{b:'fa*',a:[0,-.2,0],e:[0,-.265,0],r:.033,r2:.031,k:.01},
 {b:'th*',a:[0,-.02,0],e:[0,-.47,0],r:.105,r2:.077},{b:'sh*',a:[0,0,0],e:[0,-.37,0],r:.076,r2:.064},{b:'sh*',a:[0,-.39,0],e:[0,-.41,0],r:.05,k:.012},
 {b:'ft*',a:[0,-.0,-.03],e:[0,-.036,.15],r:.052,r2:.04,k:.03},{b:'ft*',a:[0,-.042,-.05],r:.04,k:.03}];
const cPaint=`vec3 ho=rgb(232.,222.,198.),re=rgb(178.,34.,48.),tr=rgb(38.,42.,56.);float ax=abs(p.x);col=ho;vec2 q=vec2(ax,p.y)-vec2(.17,1.545);float s=dot(q,vec2(.727,-.687));bool arm=ax>.22&&p.y>1.0;
 if(!arm){if(p.y<1.02){col=tr;if(ax>.15&&abs(p.z)<.022&&abs(abs(p.z)-.012)<.007)col=ho;}if(p.y<.115){col=ho;if(p.y>.06&&p.z>.02)col=re;if(p.y<.022)col=rgb(120.,40.,44.);}
  if(p.y>1.02&&p.y<1.06)col=re;if(p.z>.03&&p.y>1.09&&p.y<1.21){float e=ax-.095+(p.y-1.09)*.28;if(abs(e)<.004||abs(p.y-1.207)<.003&&e<0.)col=ho*.62;}
  if(p.z>.06&&abs(ax-.028)<.0042&&p.y>1.36&&p.y<1.5)col=re;if(p.z>.05&&length(vec2(p.x,p.y-1.33))<.052&&length(vec2(p.x,p.y-1.33))>.04)col=re;if(p.z>.05&&length(vec2(p.x,p.y-1.33))<.014)col=re;
  if(p.y>1.585&&ax<.06)col=rgb(168.,106.,70.);}
 if(arm){if(s>.46)col=re;if(s>.495){col=rgb(240.,234.,220.);if(fract(s*40.)<.2)col*=.75;}}`;
{const g=sdfGeo(both(cSpec),gong.bn,.0168,true,.02),m=put(civ,cut(gong.skin(toon({paint:cPaint,rest:true,rim:.3,clip:'p.y-uFg',clipC:'vec3(.2,1.6,2.6)'}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(gong.skin(inkClip('p.y-uFg'),g)))}
put(civ,part(new THREE.CylinderGeometry(.011,.011,.024,10),toon({color:'#e8b23e',rim:.8}),gong.at('chest'),[0,.115,.128],[0,0,R]));
/* wrapped fists for both; the right one carries the ring */
const fg=fistGeo('#efe6d0');for(const s of['L','R']){const m=part(fg,toon({vc:true,rim:.35}),gong.at('ha'+s));m.scale.set((s==='L'?-1:1)*.98,1.02,.98);if(s==='R'){const r=ringMesh('#c48a3a',GLOW,1);wear(m,r,.0102);r.scale.setScalar(1.3)}put(hero,m);civ.push(m)}
hero.push(head);civ.push(head);
/* n: beats banked, shown as lights on the gong */
const wearing=wardrobe(hero,civ,U.fg,[[shield,1.25]]);export const dress=(form,on,n=0,line)=>{wearing(form,on,line);gems.forEach((g,i)=>{g.visible=i<n})};

export const STAND={
 hero:P({hy:.93,hp:.03,hw:-.32,cp:.1,cy:-.34,np:.02,ny:.5,aL:[-.08,.0,.64],aR:[-.24,.1,.36],fL:[.13,0,.22],fR:[.2,0,-.27],rp:.4}),
 civ:P({hy:.98,hz:-.01,hp:.02,cp:.03,cy:.08,ny:.1,np:.02,aL:[.2,-.78,.3],aR:[.2,-.76,.32],fL:[.13,0,.05],fR:[.15,0,-.05]})};

/* ── sound made visible: rings that open away from a strike ── */
const rG=new THREE.RingGeometry(.86,1,56),rM=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0}},vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vP;uniform float uA;void main(){float r=(length(vP)-.86)/.14;gl_FragColor=vec4(mix(vec3(.08,.7,1.5),vec3(1.5,1.7,1.6),smoothstep(.55,1.,r))*r*uA,1.);}`});
const mkRing=()=>{const m=new THREE.Mesh(rG,rM());m.visible=false;m.frustumCulled=false;m.renderOrder=6;scene.add(m);return m};
const waves=Array.from({length:10},()=>({m:mkRing(),w:-9,d:1,r:1,v:V()})),shots=Array.from({length:9},mkRing);let wi=0;
export const wave=(p,dir,r,w,d=.45,delay=0)=>{const o=waves[wi=(wi+1)%waves.length];o.w=w+delay;o.d=d;o.r=r;o.p=p.clone();o.v.copy(dir);o.m.quaternion.setFromUnitVectors(Z,_n.copy(dir).normalize())};
export function sound(pj,w){for(const o of waves){const u=(w-o.w)/o.d;o.m.visible=u>=0&&u<1;if(!o.m.visible)continue;const e=E.o(u);o.m.position.copy(o.p).addScaledVector(o.v,e);o.m.scale.setScalar(.15+o.r*e);o.m.material.uniforms.uA.value=(1-u)*1.1}
 let n=0;for(const p of pj)if(p.k==='tone')for(let k=0;k<3;k++){const m=shots[n++];if(!m)break;m.visible=true;m.position.set(p.x-p.fx*k*.28,1.15+(p.y||0),p.z-p.fz*k*.28);m.quaternion.setFromUnitVectors(Z,_n.set(p.fx,0,p.fz));m.scale.setScalar((.78-k*.17)*(1+.09*Math.sin(w*46-k*1.6)));m.material.uniforms.uA.value=1.15-k*.25}
 for(;n<shots.length;n++)shots[n].visible=false}

/* ── the great gong of the finisher, hung in a red frame ── */
const bell=new THREE.Group(),face=new THREE.Group();scene.add(bell);bell.add(face);bell.visible=false;export const BELL=2.9;
{const m=part(disc,toon({rim:.7,side:THREE.DoubleSide,paint:bronze}),face);m.scale.setScalar(6.6);face.position.y=2.0;const wood=toon({color:'#6e2f22',rim:.45}),gold=toon({color:'#e8b23e',rim:.6});
 // a Thai gong stand: carved posts on a plinth, one beam, and gilded flame finials
 part(new THREE.BoxGeometry(5,.16,.8),wood,bell,[0,.08,-.1]);part(new THREE.BoxGeometry(5.1,.06,.86),gold,bell,[0,.19,-.1]);
 for(const s of[-1,1]){part(new THREE.CylinderGeometry(.11,.15,3.9,12),wood,bell,[s*2.05,2.1,-.1]);for(const y of[.4,1.3,2.7,3.6])part(new THREE.SphereGeometry(.18,14,8),y===.4||y===3.6?gold:wood,bell,[s*2.05,y,-.1]).scale.y=.55;
  const f=part(new THREE.LatheGeometry([[.001,0],[.13,.02],[.17,.16],[.1,.34],[.045,.52],[.001,.85]].map(([x,y])=>new THREE.Vector2(x,y)),12),gold,bell,[s*2.05,4.12,-.1]);f.scale.z=.6;
  for(const k of[0,1])part(new THREE.ConeGeometry(.1,.42-.1*k,8),gold,bell,[s*(2.5+.02*k),3.98+.02*k,-.1],[0,0,-s*(1.0+k*.7)]);
  part(new THREE.CylinderGeometry(.022,.022,.62,6),gold,bell,[s*.7,3.72,0])}
 part(new THREE.BoxGeometry(4.7,.2,.24),wood,bell,[0,4.02,-.1]);part(new THREE.BoxGeometry(4.72,.05,.27),gold,bell,[0,3.93,-.1]);
 const c=part(new THREE.LatheGeometry([[.001,0],[.3,0],[.26,.16],[.12,.32],[.05,.5],[.001,.8]].map(([x,y])=>new THREE.Vector2(x,y)),14),gold,bell,[0,4.1,-.1]);c.scale.z=.4}
const HITS=[54,74,94,114,188];
export function great(c){const on=c&&c.k==='gong'&&c.F>20&&c.F<236;bell.visible=!!on;if(!on)return;const f=c.F,k=E.b(clamp(inv(20,42,f)))*(1-step(218,236,f));bell.position.set(c.x+c.ax*BELL,-.02,c.z+c.az*BELL);bell.rotation.y=Math.atan2(-c.ax,-c.az);bell.scale.set(lerp(.7,1,k),Math.max(.001,k),lerp(.7,1,k));let q=0;for(const h of HITS)if(f>=h)q+=Math.exp(-(f-h)/(h===188?26:9))*Math.sin((f-h)*.62)*(h===188?.2:.07);face.rotation.x=-q}
dress('hero',false);
owner.id=null;
