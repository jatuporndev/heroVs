// CHRISTMAS TREE: a gift-wrap clerk in a red jumper who turns into the tree. Fights with a string of lights and with the presents underneath.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PI,V,Qt,clamp,lerp,inv,sm,hash} from './math.js';
import {B,DIM,P} from './rig.js';
import {owner,scene,C,U,toon,inkClip,inkMat,part} from './gfx.js';
import {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,wardrobe} from './bodies.js';
owner.id='tree';
const SK='#eab48e',SKG='rgb(234.,180.,142.)',GLOW='#ffd24a',CLIPC='vec3(2.4,1.7,.4)',LN='uFe';
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.135,0,0],fR:[.135,0,0]});
/* rest-pose landmarks: hip 1.00, chest 1.31, shoulder (.17,1.525), elbow .28 and wrist .545 along the arm, head 1.61 */
const SHY=1.525,HDY=1.61,ARM=`float ax=abs(p.x);vec2 q=vec2(ax,p.y)-vec2(.17,${SHY});float s=dot(q,vec2(.727,-.687));bool arm=ax>.21&&p.y>1.03&&s>0.;`;
const body=(o={})=>{const t=o.t||0,s=o.s||0;return[
 {b:'hips',a:[-.05,0,0],e:[.05,0,0],r:.1},{b:'hips',m:1,a:[.06,-.045,-.03],r:.093},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.1+t,r2:.106+t},{b:'chest',a:[0,0,0],e:[0,.13,0],r:.112+t,r2:.118},{b:'chest',m:1,a:[.078,.125,-.006],r:.096},{b:'chest',a:[0,.19,-.005],e:[0,.32,.014],r:.05,r2:.046,k:.05},
 {b:'ua*',a:[-.004,-.02,0],r:.052+s*.6},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.05+s*.7,r2:.045+s},{b:'fa*',a:[0,0,0],e:[0,-.24,0],r:.043+s,r2:.032+s},
 {b:'th*',a:[0,-.02,0],e:[0,-.45,0],r:.09,r2:.058},{b:'sh*',a:[0,0,.004],e:[0,-.42,0],r:.056,r2:.044}]};
const boot=[{b:'sh*',a:[0,-.2,0],e:[0,-.43,0],r:.066,r2:.058,k:.01},{b:'ft*',a:[0,-.004,-.02],e:[0,-.036,.14],r:.052,r2:.042,k:.03},{b:'ft*',a:[0,-.045,-.045],r:.038,k:.03}];
const hSpec=[...body(),{b:'fa*',a:[0,-.13,0],e:[0,-.215,0],r:.052,r2:.056,k:.008},{b:'sh*',a:[0,-.175,0],r3:[.082,.03,.082],k:.012},...boot];
/* under the branches: bark legs, needle sleeves with gold cuffs, boots wrapped like a present */
const hPaint=`${ARM}vec3 gd=rgb(255.,190.,58.),pine=rgb(34.,104.,50.),pin2=rgb(24.,78.,42.),red=rgb(208.,34.,38.),cr=rgb(250.,240.,218.);
 float bk=sin(p.y*46.+sin(p.x*60.)*2.+p.z*30.)*.5+.5;col=mix(rgb(88.,50.,32.),rgb(122.,74.,46.),step(.55,bk));
 if(p.y>1.03&&!arm)col=pine;
 if(p.y>1.56&&ax<.08)col=${SKG};
 if(p.y<.36&&!arm){col=red;if(p.y>.3)col=cr;if(abs(ax-.135)<.017&&p.z>0.)col=gd;if(abs(p.y-.17)<.02)col=gd;if(p.y<.026)col=rgb(96.,20.,26.);}
 if(arm){float zz=abs(fract(atan(p.z,q.x-q.y)*2.6)-.5);col=fract(s*9.+zz*.8)<.45?pine:pin2;if(s>.405)col=gd;if(abs(s-.405)<.004||s>.49)col=rgb(206.,128.,30.);}`;
export const tree=new Fighter(DIM.tree,REST,hSpec,.0168,.018,toon({paint:hPaint,rest:true,rim:.45,clip:LN+'-p.y',clipC:CLIPC}),inkClip(LN+'-p.y'));
const hero=[tree.mesh,tree.ink],civ=[],cut=m=>{m.userData.clip=true;return m},put=(l,m)=>{l.push(m);return m};hero.forEach(cut);

/* ── the shop jumper: red wool, a band of snowflakes, a green scarf ── */
const cSpec=[...body({t:.012,s:.012}),{b:'hips',a:[-.05,.04,0],e:[.05,.04,0],r:.116,k:.02},...boot];
const cPaint=`${ARM}vec3 rd=mix(rgb(176.,34.,40.),rgb(202.,46.,48.),step(.5,fract((p.y+abs(fract(p.x*36.)-.5)*.02)*60.))),wh=rgb(248.,242.,230.),jn=rgb(52.,58.,82.),tn=rgb(128.,80.,46.);col=jn;
 if(!arm&&p.y>1.0){col=rd;float b=p.y-1.36;if(abs(b)<.058){vec2 g=vec2(fract(atan(p.x,p.z)*2.55+.5)-.5,b/.09);float r=length(g),a=abs(sin(atan(g.y,g.x)*3.));if(abs(b)>.047)col=wh;else if(r<.4&&a<.3+.12/max(r,.1)*.3||r<.1)col=wh;}
  if(p.y<1.035)col=rgb(140.,24.,32.);}
 if(p.y>1.56&&ax<.08)col=${SKG};
 if(p.y<.27&&!arm){col=tn;if(p.y>.235)col=wh;if(p.y<.03)col=rgb(66.,40.,28.);if(p.z>.04&&p.y>.09&&abs(ax-.135)<.014&&abs(fract(p.y/.03)-.5)<.17)col=wh;}
 if(arm){col=rd;if(abs(s-.2)<.012)col=wh;if(s>.43)col=rgb(140.,24.,32.);if(s>.475)col=${SKG};}`;
{const g=sdfGeo(both(cSpec),tree.bn,.0168,true,.018),m=put(civ,cut(tree.skin(toon({paint:cPaint,rest:true,rim:.35,clip:'p.y-'+LN,clipC:CLIPC}),g)));m.castShadow=m.receiveShadow=true;put(civ,cut(tree.skin(inkClip('p.y-'+LN),g)))}

/* ── the face: rosy cheeks, freckles, a grin. y .112 is the eye line ── */
const face=`float ax=abs(p.x);vec3 ink=rgb(30.,20.,22.),sh=rgb(206.,140.,104.),hr=rgb(116.,46.,26.);bool f=p.z>.03;float w=step(p.y+${HDY},${LN});
 if(p.y<-.0||p.z<-.02&&p.y<.05)col=sh;
 if(f){vec2 ck=vec2(ax-.05,p.y-.075);col=mix(col,rgb(238.,120.,98.),.55*smoothstep(.022,.012,length(ck*vec2(1.,1.25))));if(length(ck-vec2(-.006,.006))<.0016||length(ck-vec2(.006,.003))<.0016||length(ck-vec2(-.001,-.005))<.0016)col=hr;
  vec2 e=vec2(ax-.036,p.y-.11);float top=.0092-e.x*e.x*13.,bot=-.0092+e.x*e.x*15.;
  if(abs(e.x)<.0225&&e.y<top&&e.y>bot){col=rgb(252.,250.,246.);vec2 i=vec2(e.x+(p.x>0.?.0015:-.0015),e.y);float r=length(i);if(r<.0108){col=mix(rgb(84.,60.,40.),rgb(28.,150.,70.),w);gGlow+=vec3(.05,.35,.1)*w;}if(r<.005){col=ink;gGlow=vec3(0.);}if(length(i-vec2(.003,.0038))<.0025)col=vec3(1.);}
  if(abs(e.x)<.0255&&e.y>top-.001&&e.y<top+.0042)col=ink;
  if(abs(e.x)<.019&&abs(e.y-bot+.0008)<.001)col=sh*.75;
  float b=p.y-(.1405+(ax-.02)*.1-(ax-.036)*(ax-.036)*8.);if(ax>.014&&ax<.058&&abs(b)<.0038-.0016*smoothstep(.04,.058,ax))col=hr;
  if(p.y>.0635&&p.y<.068&&ax<.011)col=sh;
  float lo=.0365+ax*ax*22.,up=.0475+ax*ax*4.;if(ax<.0245&&p.y>lo&&p.y<up){col=rgb(128.,34.,40.);if(p.y>up-.0045)col=vec3(.95);}else if(ax<.0275&&(abs(p.y-lo)<.0012||abs(p.y-up)<.0012)&&lo<up+.002)col=rgb(120.,46.,40.);}`;
const head=part(sdfGeo(both([{b:'head',a:[0,.125,-.008],r3:[.084,.104,.097]},{b:'head',a:[0,.05,.03],r3:[.058,.052,.058],k:.05},{b:'head',a:[0,.015,.05],r3:[.026,.02,.026],k:.03},{b:'head',m:1,a:[.049,.042,.014],r:.027,k:.03},{b:'head',m:1,a:[.045,.083,.05],r:.028,k:.03},
 {b:'head',a:[0,.1,.092],e:[0,.077,.106],r:.006,r2:.0112,k:.016},{b:'head',m:1,a:[.086,.1,-.006],r3:[.012,.026,.018],k:.01}]),null,.0076),toon({color:SK,paint:face,rim:.4}),tree.at('head'));
hero.push(head);civ.push(head);

/* ── auburn curls that show under the hood and the shop hat ── */
const locks=[{b:'head',a:[0,.15,-.022],r3:[.098,.098,.104]},{b:'head',a:[0,.085,-.05],r3:[.088,.09,.064],k:.03}];
for(let i=0;i<15;i++){const a=lerp(.8,2*PI-.8,i/14),x=Math.sin(a),z=Math.cos(a),r=.023+.004*hash(i+1),d=.01-.028*hash(i+7);locks.push({b:'head',a:[x*.09,.15,z*.086-.018],e:[x*.106,.07,z*.098-.02],r,r2:r,k:.012},{b:'head',a:[x*.106,.07,z*.098-.02],e:[x*.1,d,z*.094-.02],r,r2:.017,k:.01},{b:'head',a:[x*.1,d,z*.094-.02],e:[x*.128,d-.004,z*.118-.02],r:.016,r2:.008,k:.008})}
for(const[x,k]of[[-.056,1],[-.03,.8],[-.002,1.05],[.028,.85],[.054,1]])locks.push({b:'head',a:[x*.9,.176,.07],e:[x*1.12,.158-.006*k,.087-Math.abs(x)*.2],r:.014,r2:.008,k:.008});
const hair=part(sdfGeo(locks,null,.0086),toon({rim:.5,paint:`float k=.5+.5*sin(atan(p.x,p.z+.02)*26.+sin(p.y*50.)*2.2);col=mix(rgb(112.,42.,24.),rgb(178.,78.,38.),k);`}),tree.at('head'));hero.push(hair);civ.push(hair);
/* shop hat and scarf */
{const g=new THREE.LatheGeometry([[.118,.0],[.121,.02],[.119,.045],[.112,.047],[.108,.08],[.09,.118],[.05,.142],[0,.15]].map(([x,y])=>new THREE.Vector2(x,y)),36);put(civ,part(g,toon({rim:.4,paint:`col=rgb(196.,40.,44.);if(p.y<.046)col=rgb(248.,242.,230.);else if(fract(atan(p.x,p.z)*7.)<.12)col=rgb(158.,28.,36.);`}),tree.at('head'),[0,.158,-.018],[-.14,0,.04]));
 put(civ,part(new THREE.IcosahedronGeometry(.036,2),toon({color:'#f8f2e6',rim:.4}),tree.at('head'),[.004,.325,-.042]))}
{const g=new THREE.TorusGeometry(.072,.03,10,26);const m=put(civ,part(g,toon({rim:.35,paint:`col=mix(rgb(38.,112.,58.),rgb(232.,226.,206.),step(.72,fract(atan(p.y,p.x)*2.2)));`}),tree.at('chest'),[0,.245,.004],[PI/2-.12,0,0]));put(civ,part(new RoundedBoxGeometry(.062,.24,.026,2,.01),toon({rim:.35,paint:`col=rgb(38.,112.,58.);if(abs(p.y+.07)<.014||abs(p.y+.03)<.008||p.y<-.1)col=rgb(232.,226.,206.);`}),tree.at('chest'),[.055,.105,.118],[-.07,0,.1]))}
const fg=fistGeo(SK);for(const s of['L','R']){const m=part(fg,toon({vc:true,rim:.35}),tree.at('ha'+s));m.scale.x=s==='L'?-1:1;if(s==='R'){const r=ringMesh('#e8c060','#ff3a3a',1);wear(m,r,.0102);r.scale.setScalar(1.35)}hero.push(m);civ.push(m)}

/* ── the tree itself: rings of branches cut in points, beads swagged round them, ornaments hanging from the points. One skinned mesh, so the branches move with arms and legs ── */
const bi=n=>B[n],bake={p:[],n:[],c:[],i:[],k:[],s:[],w:[]},_c=new THREE.Color();
const push=(g,col,wt,rigid,ink=true)=>{const a=g.attributes.position,n=g.attributes.normal,o=bake.p.length/3;for(let k=0;k<a.count;k++){const x=a.getX(k),y=a.getY(k),z=a.getZ(k);bake.p.push(x,y,z);bake.n.push(n.getX(k),n.getY(k),n.getZ(k));_c.set(typeof col==='function'?col(x,y,z,k):col);bake.c.push(_c.r,_c.g,_c.b);const l=wt(...(rigid||[x,y,z]));for(let q=0;q<4;q++){bake.s.push(l[q]?.[0]??0);bake.w.push(l[q]?.[1]??0)}}
 if(g.index)for(const k of g.index.array){bake.i.push(k+o);if(ink)bake.k.push(k+o)}else for(let k=0;k<a.count;k++)bake.i.push(k+o)};
const wHead=()=>[[bi('head'),1]],
 wCape=x=>{const u=sm(inv(.11,.3,Math.abs(x)));return[[bi(x>0?'uaL':'uaR'),u*.92],[bi('chest'),1-u*.92]]},
 wWaist=(x,y)=>{const u=sm(inv(1.06,1.3,y));return[[bi('chest'),u*.7],[bi('spine'),1-u*.7]]},
 wSkirt=(x,y)=>{const u=sm(inv(1.0,.62,y))*.72,l=sm(inv(-.16,.16,x));return[[bi('hips'),1-u],[bi('thL'),u*l],[bi('thR'),u*(1-l)]]};
/* y0,r0 → y1,r1 (hem) · n points · zs front-to-back squash · a0,a1 the arc it covers, 0 is the front */
const TIERS=[
 {y0:HDY+.425,r0:.012,y1:HDY+.168,r1:.158,n:11,zs:1,cz:-.026,w:wHead,d:.05,sw:3,or:0,b:40},
 {y0:HDY+.19,r0:.112,y1:HDY-.06,r1:.2,n:9,zs:1,cz:-.03,w:wHead,d:.05,a0:.98,a1:2*PI-.98,sw:3,or:0,b:0},
 {y0:1.6,r0:.085,y1:1.345,r1:.405,n:17,zs:.66,cz:0,w:wCape,d:.075,sw:5,or:5,b:78},
 {y0:1.41,r0:.15,y1:1.09,r1:.345,n:15,zs:.86,cz:0,w:wWaist,d:.075,sw:5,or:5,b:66},
 {y0:1.16,r0:.17,y1:.83,r1:.42,n:17,zs:.9,cz:0,w:wSkirt,d:.08,sw:5,or:6,b:78},
 {y0:.95,r0:.26,y1:.6,r1:.485,n:19,zs:.92,cz:0,w:wSkirt,d:.09,sw:6,or:6,b:92}];
const ball=(r,a=8,b=6)=>new THREE.SphereGeometry(r,a,b),cone=(r,h)=>new THREE.ConeGeometry(r,h,8,1,true);
const ORN=[(x,y,z)=>'#d8262c',()=>'#f08a24',(x,y)=>y>.012?'#e25a86':y>-.004?'#f6d24a':y>-.02?'#e25a86':'#d8406e',()=>'#f2c022',(x,y,z)=>Math.sin(Math.atan2(z,x)*2+y*90)>0?'#5b4f9c':'#f2d046',()=>'#c8202a'];
let on_=0;const ornament=(p,w,k,s=1)=>{const g=ball(.036*s,12,9);if(k===4||k===3)g.scale(.86,1.35,.86);if(k===5)g.scale(1,1.1,1);const f=ORN[k];
 const cs=(()=>{const a=g.attributes.position,l=[];for(let i=0;i<a.count;i++)l.push(f(a.getX(i),a.getY(i),a.getZ(i)));return l})();const h=(k===4||k===3?.046:.036)*s;g.translate(p.x,p.y-h-.012,p.z);push(g,(x,y,z,i)=>cs[i],w,[p.x,p.y,p.z]);
 const cap=new THREE.CylinderGeometry(.011*s,.013*s,.016,8);cap.translate(p.x,p.y-.008,p.z);push(cap,'#e8a52a',w,[p.x,p.y,p.z]);on_++};
TIERS.forEach((T,ti)=>{const a0=T.a0??0,a1=T.a1??2*PI,full=!T.a0,cols=T.n*4,rows=6,tooth=i=>{const u=i/4,k=Math.floor(u)%T.n,f=u-Math.floor(u);return(1-Math.abs(f*2-1))*(.75+.5*hash(k*7+ti*31))-.35};
 const at=(a,v,drop=0,lift=0)=>{const r=lerp(T.r0,T.r1,v**.86)+lift;return V(Math.sin(a)*r,lerp(T.y0,T.y1,v)-drop,Math.cos(a)*r*T.zs+T.cz)};
 const pos=[],ix=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const v=j/rows,a=lerp(a0,a1,i/cols),t=tooth(i%cols),p=at(a,v,t*T.d*v**3,t*.022*v**2);pos.push(p.x,p.y,p.z);if(j<rows&&i<cols){const q=j*(cols+1)+i;ix.push(q,q+cols+1,q+1,q+1,q+cols+1,q+cols+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();push(g,'#2f8a44',T.w);
 // the garland dips between the places it is pinned
 for(let i=0;i<T.b;i++){const a=lerp(a0,a1,i/T.b)+.2*ti,s=Math.abs(Math.sin(a*T.sw/2)),v=.34+.4*(1-s)*(1.25-.25*s),p=at(a,v,0,.012),b=ball(i%6?.0092:.0145,6,4);b.translate(p.x,p.y,p.z);push(b,'#ff9a1c',T.w,[p.x,p.y,p.z],false)}
 for(let i=0;i<T.or;i++){const a=(i+.5*(ti&1)+.18)/T.or*2*PI,p=at(a,.84,0,.03);ornament(p,T.w,(i*2+ti)%6,1.12)}});
for(const[x,k]of[[-.1,0],[.105,4]])ornament(V(x,HDY+.185,.075),wHead,k,.72);
const branchG=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(bake.p,3));g.setAttribute('rest',new THREE.Float32BufferAttribute(bake.p.slice(),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(bake.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(bake.c,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bake.s,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(bake.w,4));g.setIndex(bake.i);return g})(),branchK=(()=>{const g=new THREE.BufferGeometry();for(const k in branchG.attributes)g.setAttribute(k,branchG.attributes[k]);g.setIndex(bake.k);return g})();/* beads are too small to be worth an outline */
const NEEDLE=`if(col.g>col.r*1.8&&col.g>col.b*1.8){float a=atan(p.x,p.z)*4.6,r=length(p.xz);float z1=abs(fract(a+floor(p.y*9.)*.37)-.5),z2=abs(fract(a*1.7+.3)-.5);float b=fract(p.y*9.+z1*.95);col=b<.36?rgb(28.,92.,46.):b<.62?rgb(40.,120.,56.):rgb(62.,146.,66.);if(fract(p.y*23.+z2*1.3)<.13)col*=.72;if(!gl_FrontFacing)col=rgb(18.,58.,34.);}
 else if(col.r>.95&&col.b<.05)gGlow+=vec3(1.1,.42,.05)*(.45+.4*sin(uTime*3.+p.x*30.+p.y*24.));`;
const branches=put(hero,cut(tree.skin(toon({vc:true,rest:true,rim:.45,side:THREE.DoubleSide,paint:NEEDLE,clip:LN+'-p.y',clipC:CLIPC}),branchG)));branches.castShadow=branches.receiveShadow=true;put(hero,cut(tree.skin(inkClip(LN+'-p.y'),branchK)));
/* the star, faceted, on the tip of the hood */
const starG=(()=>{const p=[],c=[],R=.118,r=.055,D=.036,A=C('#ffc23a'),K=C('#f0861c'),v=i=>{const a=i*PI/5,q=i&1?r:R;return[Math.sin(a)*q,Math.cos(a)*q,0]};for(const z of[1,-1])for(let i=0;i<10;i++){const a=v(i),b=v((i+1)%10),t=[0,0,D*z];p.push(...(z>0?[...t,...b,...a]:[...t,...a,...b]));for(let k=0;k<3;k++)c.push(...((i&1)===(z>0?0:1)?A:K).toArray())}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g})();
export const star=put(hero,part(starG,toon({vc:true,rim:.6,paint:'gGlow+=col*.55;'}),tree.at('head'),[0,.5,-.034]));
put(hero,part(cone(.03,.05),toon({color:'#f0861c',rim:.5}),star,[0,-.085,0]));
const wearing=wardrobe(hero,civ,U.fe,[[star,2.02]]);
/* drop: how far above its place the star still is */
export const dress=(form,on,line,drop=0)=>{wearing(form,on,line);star.position.y=.5+drop};
export const STAND={
 hero:P({hy:.955,hp:.03,hw:-.34,cp:.03,cy:-.12,np:.02,ny:.36,nr:-.05,aL:[.5,-.6,.06],aR:[.42,-.46,.42],fL:[.15,0,.17],fR:[.18,0,-.15],rp:.12}),
 civ:P({hy:.985,cp:.02,np:.05,ny:.04,aL:[.12,-.88,.14],aR:[.12,-.88,.14],fL:[.12,0,.04],fR:[.13,0,-.04]})};

/* ── the string of lights. In a strike every point is placed along the swing; between strikes it falls and drags like a rope ── */
export const LEN=2.55,NS=30;const SEG_=LEN/NS,BULB=['#ff3b30','#ffc02e','#3fe05a','#4a9bff','#ff8a1e'].map(c=>C(c));
const cordG=new THREE.CylinderGeometry(.014,.014,1,6,1,true),bulbG=(()=>{const g=ball(.046,9,7);g.scale(.8,1.15,.8);return g})(),capG=new THREE.CylinderGeometry(.018,.021,.036,7);
const _o=new THREE.Object3D(),_y=V(0,1,0),_d=V(),_p=V(),_k=C('#fff');
export class Lights{constructor(){const mk=(g,m,n)=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.visible=false;scene.add(q);return q};
  this.cord=mk(cordG,toon({color:'#1f5a30',rim:.4}),NS);this.cap=mk(capG,toon({color:'#1c4a2a',rim:.3}),NS/2);this.bulb=mk(bulbG,new THREE.MeshBasicMaterial({color:'#fff'}),NS/2);this.cord.castShadow=true;for(let i=0;i<NS/2;i++)this.bulb.setColorAt(i,BULB[i%5]);this.p=Array.from({length:NS+1},()=>V());this.o=Array.from({length:NS+1},()=>V());this.fresh=true;this.g=0}
 set on(v){for(const m of[this.cord,this.cap,this.bulb])m.visible=v;if(!v)this.fresh=true}
 /* hand: where it is held · dir: which way it leaves the hand · place(u,i,out): where a point belongs during a strike, k how firmly · hot: how brightly it burns */
 step(hand,dir,dt,t,place=null,k=1,hot=0){const{p,o}=this;if(this.fresh||p[0].distanceTo(hand)>2.5){this.fresh=false;for(let i=0;i<=NS;i++){const u=i*SEG_;p[i].copy(hand).addScaledVector(dir,Math.min(u,.2));p[i].y=Math.max(.025,hand.y-u*.95);p[i].x+=Math.max(0,u-hand.y)*.5;o[i].copy(p[i])}}
  if(dt>0){const n=clamp(Math.ceil(dt/.0085),1,4),h=dt/n;for(let q=0;q<n;q++){for(let i=1;i<=NS;i++){_d.copy(p[i]).sub(o[i]).multiplyScalar(p[i].y<.035?.8:.965);if(_d.length()>.4)_d.setLength(.4);o[i].copy(p[i]);p[i].add(_d);p[i].y-=16*h*h}
    for(let r=0;r<14;r++){p[0].copy(hand);for(let i=0;i<NS;i++){const a=p[i],b=p[i+1];_d.copy(b).sub(a);const l=_d.length()||1e-4,e=(l-SEG_)/l;if(i){a.addScaledVector(_d,e*.5);b.addScaledVector(_d,-e*.5)}else b.addScaledVector(_d,-e)}for(let i=1;i<=NS;i++)if(p[i].y<.025)p[i].y=.025}}
   if(place&&k>0)for(let i=0;i<=NS;i++){if(place(i/NS,i,_p)===false)continue;_d.copy(p[i]);p[i].lerp(_p,k);o[i].copy(p[i]).lerp(_d,.35)}}
  for(let i=0;i<NS;i++){const a=p[i],b=p[i+1];_d.copy(b).sub(a);const l=_d.length();_o.position.copy(a).add(b).multiplyScalar(.5);_o.quaternion.setFromUnitVectors(_y,_d.divideScalar(l||1));_o.scale.set(1,l*1.04,1);_o.updateMatrix();this.cord.setMatrixAt(i,_o.matrix);
   if(i&1){const j=i>>1,q=_o.quaternion;_o.scale.set(1,1,1);const s=j&1?1:-1;_p.set(s*.018,0,.004).applyQuaternion(q);_o.position.add(_p);_o.quaternion.multiply(_q0.setFromAxisAngle(_z,-s*1.25));_o.updateMatrix();this.cap.setMatrixAt(j,_o.matrix);_p.set(0,.054,0).applyQuaternion(_o.quaternion);_o.position.add(_p);_o.updateMatrix();this.bulb.setMatrixAt(j,_o.matrix);
    const b_=hot>0?1.5+2.2*hot:.95+.75*(Math.sin(t*5+j*2.1)>-.2?1:0);this.bulb.setColorAt(j,_k.copy(BULB[j%5]).multiplyScalar(b_))}}
  this.cord.instanceMatrix.needsUpdate=this.cap.instanceMatrix.needsUpdate=this.bulb.instanceMatrix.needsUpdate=this.bulb.instanceColor.needsUpdate=true}}
/* between strikes the first half is gathered in loops in the hand, the rest hangs */
export const gathered=(hand,yaw)=>{const s=Math.sin(yaw),c=Math.cos(yaw);return(u,i,out)=>{if(i>17)return false;const a=i/17*4*PI,r=.13+.02*Math.sin(i*.9),w=(i/17-.5)*.07;out.set(hand.x+Math.sin(a)*r*s+w*c,hand.y-.13+Math.cos(a)*r*1.05,hand.z+Math.sin(a)*r*c-w*s)}};
const _q0=Qt(),_z=V(0,0,1);
export const lights=[new Lights(),new Lights()];
/* What the string does this frame. s.m: 'hold' gathered in the hand · 'drag' left to fall · 'lash' a strike whose bend runs out to the tip (v: overhead, a: from and to angle, p: how far) · 'wrap' from the hand round c · 'coil' all of it round c · 'spin' a rising hoop */
const _f=V(),_s=V(),_h=V(),_w=V();
export const mkPose=({apply,whip})=>{const st={t:0,g:1};return(o,aim,t,s)=>{apply(o);const dt=clamp(t-st.t,0,.05);st.t=t;if(!s)return;
 _d2.set(0,-1,0).applyQuaternion(o.q[B.haR]);_h.copy(o.p[B.haR]).addScaledVector(_d2,.075);_f.set(Math.sin(s.yaw),0,Math.cos(s.yaw));_s.set(_f.z,0,-_f.x);let fn=null,k=s.k??1;
 if(s.m==='hold'){st.g=Math.min(1,st.g+dt*2.6);k=st.g<1?.05+.4*st.g*st.g:1;fn=gathered(_h,s.yaw)}else{st.g=0;
  if(s.m==='lash')fn=(u,i,out)=>{if(!i){_w.copy(_h);out.copy(_w);return}const a=lerp(s.a[0],s.a[1],sm(clamp(s.p*1.75-u*.75))),c=Math.cos(a),n=Math.sin(a);_w.addScaledVector(_f,c*SEG_);if(s.v)_w.y+=n*SEG_;else{_w.addScaledVector(_s,n*SEG_);_w.y+=((s.el||0)+.1*Math.sin(u*9+s.p*5)*(1-s.p))*SEG_}_w.y=Math.max(.03,_w.y);out.copy(_w)};
  else if(s.m==='wrap'||s.m==='coil'){const c=s.c,r=s.r||.4,x=_h.x-c.x,z=_h.z-c.z,a0=Math.atan2(z,x),d0=s.m==='coil'?0:Math.max(.05,Math.hypot(x,z)-r),top=c.y+(s.top??.22);fn=(u,i,out)=>{const l=u*LEN*(s.m==='coil'?1.35:1);if(l<d0){const q=l/d0;out.set(lerp(_h.x,c.x+Math.cos(a0)*r,q),lerp(_h.y,top,q)-.12*Math.sin(PI*q),lerp(_h.z,c.z+Math.sin(a0)*r,q));return}const e=(l-d0)/r;out.set(c.x+Math.cos(a0+e)*r,Math.max(.03,top-(l-d0)*(s.m==='coil'?.24:.3)),c.z+Math.sin(a0+e)*r)}}
  else if(s.m==='spin')fn=(u,i,out)=>{const a=s.w-u*2.6,r=.25+2.0*u**.75*s.p;out.set(s.x+Math.cos(a)*r,lerp(_h.y,.75+.25*Math.sin(a),Math.min(1,u*3)),s.z+Math.sin(a)*r)}}
 whip.step(_h,_d2,dt,t,fn,k,s.hot||0)}};
const _d2=V();tree.whip=lights[0];tree.pose=mkPose({apply:o=>tree.apply(o),whip:lights[0]});
/* near the end of the string, for the sheet it cuts through the air */
export const tip=(b,v)=>v.copy(b.whip.p[NS-3]);

/* ── presents: three wrappings, one instanced mesh each, asked for afresh every frame ── */
const bow=(()=>{const l=[];for(const s of[-1,1]){const g=new THREE.TorusGeometry(.105,.036,7,14);g.scale(1.25,.8,.8);g.rotateZ(s*.42);g.translate(s*.13,.355,0);l.push(g);const t=new RoundedBoxGeometry(.055,.17,.018,1,.005);t.rotateZ(s*.95);t.rotateX(.25);t.translate(s*.1,.285,.1);l.push(t)}const k=ball(.05,8,6);k.translate(0,.32,0);l.push(k);return l})();
const nx=g=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');return g};
/* the box is .5 wide and stands on y=0 at scale 1, bow on top; colour marks which part is which */
const giftG=(()=>{const mark=(g,r,gg,b)=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set([r,gg,b],i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};const b=new RoundedBoxGeometry(.48,.4,.48,2,.012),l=new RoundedBoxGeometry(.53,.1,.53,2,.014);b.translate(0,-.05,0);l.translate(0,.2,0);return mergeGeometries([mark(nx(b),1,0,0),mark(nx(l),0,1,0),...bow.map(g=>mark(nx(g),0,0,1))])})();
const WRAP=[['rgb(112.,178.,48.)','rgb(248.,238.,214.)','float r=length(fract(uv_*7.)-.5);if(r<.2)c=rgb(196.,226.,120.);'],['rgb(250.,244.,232.)','rgb(214.,36.,40.)','if(fract((uv_.x+uv_.y)*6.)<.46)c=rgb(214.,36.,40.);'],['rgb(206.,34.,36.)','rgb(250.,164.,40.)','if(fract(uv_.x*7.)<.34)c=rgb(246.,170.,52.);']];
const MAXG=16,packs=WRAP.map(([a,b,f])=>{const m=toon({vc:true,rim:.5,paint:`vec3 k=col,rb=${b},c=${a};vec3 an=abs(vRn);vec2 uv_=an.y>.7?p.xz:an.x>.7?p.zy:p.xy;${f}col=c;if(k.g>.5)col=mix(c,rgb(255.,250.,236.),.12);if((an.y>.7?min(abs(p.x),abs(p.z)):abs(uv_.x))<.042)col=rb;if(k.b>.5)col=rb*(.86+.14*sin(p.x*70.));`}),q=new THREE.InstancedMesh(giftG,m,MAXG),k=new THREE.InstancedMesh(giftG,inkMat,MAXG);for(const x of[q,k]){x.frustumCulled=false;x.count=0;scene.add(x)}q.castShadow=q.receiveShadow=true;return{q,k,n:0}});
export const gifts={begin(){for(const p of packs)p.n=0},add(kind,pos,quat,s){const p=packs[kind%3];if(p.n>=MAXG)return;_o.position.copy(pos);_o.quaternion.copy(quat);typeof s==='number'?_o.scale.setScalar(s):_o.scale.copy(s);_o.updateMatrix();p.q.setMatrixAt(p.n,_o.matrix);p.k.setMatrixAt(p.n,_o.matrix);p.n++},end(){for(const p of packs){p.q.count=p.k.count=p.n;p.q.visible=p.k.visible=p.n>0;p.q.instanceMatrix.needsUpdate=p.k.instanceMatrix.needsUpdate=true}}};
dress('hero',false);
owner.id=null;
