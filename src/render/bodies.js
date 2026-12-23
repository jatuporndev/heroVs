// KITE and ANVIL: SDF -> surface nets -> auto-skinned meshes, their gear, clothes and rings (from the film).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {PI,V,Qt,R,clamp,lerp,inv,hash} from './math.js';
import {BN,B,DIM,P,_a,_b,_c,_q,solveRig,newOut} from './rig.js';
import {scene,C,NOISE,U,toon,inkClip,inkMat,BALL_,part} from './gfx.js';
/* ───────────────────────── 7. Bodies: SDF → surface nets → auto-skin ───────────────────────── */
function field(prims){return(x,y,z)=>{let d=1e9;for(const q of prims){let e;const dx=x-q.a.x,dy=y-q.a.y,dz=z-q.a.z;
  if(q.r3){_c.set(dx,dy,dz).applyQuaternion(q.qi);const a=_c.x/q.r3[0],b=_c.y/q.r3[1],c=_c.z/q.r3[2],k0=Math.sqrt(a*a+b*b+c*c),k1=Math.sqrt((a/q.r3[0])**2+(b/q.r3[1])**2+(c/q.r3[2])**2);e=k1<1e-6?-Math.min(...q.r3):k0*(k0-1)/k1}
  else{const h=q.l2?clamp((dx*q.n.x+dy*q.n.y+dz*q.n.z)/q.l2):0,ex=dx-q.n.x*h,ey=dy-q.n.y*h,ez=dz-q.n.z*h;e=Math.sqrt(ex*ex+ey*ey+ez*ez)-(q.ra+(q.rb-q.ra)*h)}
  q.d=e;const k=q.k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}return d}}
function sdfGeo(specs,bones,cell,skin,sigma){
 const prims=specs.map(s=>{const b=bones?bones[s.b]:{p:V(),q:Qt()},tr=v=>V().fromArray(v).applyQuaternion(b.q).add(b.p),q={a:tr(s.a),bone:B[s.b]??0,col:C(s.c||'#fff'),k:s.k||.05,ra:s.r,rb:s.r2??s.r};
  if(s.r3){q.r3=s.r3;q.qi=b.q.clone().invert();q.ra=Math.max(...s.r3)}const e=s.e?tr(s.e):q.a;q.n=e.clone().sub(q.a);q.l2=q.n.lengthSq();q.e=e;return q});
 const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);for(const q of prims){const r=Math.max(q.ra,q.rb||0)+cell*3;for(const p of[q.a,q.e]){lo.min(_a.copy(p).subScalar(r));hi.max(_a.copy(p).addScalar(r))}}
 const nx=Math.ceil((hi.x-lo.x)/cell)+1,ny=Math.ceil((hi.y-lo.y)/cell)+1,nz=Math.ceil((hi.z-lo.z)/cell)+1,F=new Float32Array(nx*ny*nz),f=field(prims),I=(x,y,z)=>x+nx*(y+ny*z),S=6,br=S*cell*.9+.05;
 for(let z=0;z<nz;z+=S)for(let y=0;y<ny;y+=S)for(let x=0;x<nx;x+=S){const c=f(lo.x+(x+S/2)*cell,lo.y+(y+S/2)*cell,lo.z+(z+S/2)*cell),far=Math.abs(c)>br;
  for(let k=z;k<Math.min(z+S,nz);k++)for(let j=y;j<Math.min(y+S,ny);j++)for(let i=x;i<Math.min(x+S,nx);i++)F[I(i,j,k)]=far?c:f(lo.x+i*cell,lo.y+j*cell,lo.z+k*cell)}
 const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[],cr=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],g=new Float32Array(8);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0;for(let c=0;c<8;c++){g[c]=F[I(x+(c&1),y+(c>>1&1),z+(c>>2))];if(g[c]<0)m|=1<<c}if(m===0||m===255)continue;
  let sx=0,sy=0,sz=0,n=0;for(const[a,b]of cr)if((g[a]<0)!==(g[b]<0)){const u=g[a]/(g[a]-g[b]);sx+=lerp(a&1,b&1,u);sy+=lerp(a>>1&1,b>>1&1,u);sz+=lerp(a>>2,b>>2,u);n++}
  vi[I(x,y,z)]=pos.length/3;pos.push(lo.x+(x+sx/n)*cell,lo.y+(y+sy/n)*cell,lo.z+(z+sz/n)*cell)}
 const D=[[1,0,0],[0,1,0],[0,0,1]];
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const a=F[I(x,y,z)]<0;for(let ax=0;ax<3;ax++){const e=D[ax],b=F[I(x+e[0],y+e[1],z+e[2])]<0;if(a===b)continue;const u=D[(ax+1)%3],v=D[(ax+2)%3];
   const q=[[1,1],[0,1],[0,0],[1,0]].map(([s,t])=>vi[I(x-u[0]*s-v[0]*t,y-u[1]*s-v[1]*t,z-u[2]*s-v[2]*t)]);if(!a)q.reverse();idx.push(q[0],q[1],q[2],q[0],q[2],q[3])}}
 const N=pos.length/3,nor=new Float32Array(N*3),col=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4),h=cell*.7;
 for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];_a.set(f(x+h,y,z)-f(x-h,y,z),f(x,y+h,z)-f(x,y-h,z),f(x,y,z+h)-f(x,y,z-h)).normalize().toArray(nor,i*3);
  f(x,y,z);let best=prims[0];const bd=new Array(16).fill(9);for(const q of prims){if(q.d<best.d)best=q;if(q.d<bd[q.bone])bd[q.bone]=q.d}best.col.toArray(col,i*3);
  if(skin){const mn=Math.min(...bd),w=bd.map((d,j)=>[Math.exp(-(d-mn)/sigma),j]).sort((a,b)=>b[0]-a[0]).slice(0,4),s=w.reduce((a,b)=>a+b[0],0);w.forEach(([q,j],c)=>{si[i*4+c]=j;sw[i*4+c]=q/s})}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('rest',new THREE.Float32BufferAttribute(pos.slice(),3));
 if(skin){geo.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4))}geo.setIndex(idx);return geo}
const both=l=>l.flatMap(s=>{const f=v=>v&&[-v[0],v[1],v[2]];return s.b.endsWith('*')?[{...s,b:s.b.replace('*','L')},{...s,b:s.b.replace('*','R'),a:f(s.a),e:f(s.e)}]:s.m?[s,{...s,a:f(s.a),e:f(s.e)}]:[s]});
const REST=P({hy:1,aL:[.72,-.68,0],aR:[.72,-.68,0],fL:[.2,0,0],fR:[.2,0,0]}),ORG={x:0,y:0,z:0,yaw:0};
const RESTA=P({hy:1,aL:[.78,-.6,0],aR:[.78,-.6,0],fL:[.27,0,0],fR:[.27,0,0]});
class Fighter{constructor(d,rest,specs,cell,sigma,mat,ink=inkMat){this.out=newOut();this.bones=BN.map(n=>{const b=new THREE.Bone();b.name=n;b.matrixAutoUpdate=false;scene.add(b);return b});
  const r=solveRig(d,ORG,rest);this.rest=r;const bn=this.bn=Object.fromEntries(BN.map((n,i)=>[n,{p:r.p[i].clone(),q:r.q[i].clone()}]));this.geo=sdfGeo(both(specs),bn,cell,true,sigma);
  this.apply(r);this.bones.forEach(b=>b.updateMatrixWorld(true));this.skel=new THREE.Skeleton(this.bones);this.mesh=this.skin(mat);this.mesh.castShadow=this.mesh.receiveShadow=true;this.ink=this.skin(ink)}
 skin(mat,geo=this.geo){const m=new THREE.SkinnedMesh(geo,mat);m.frustumCulled=false;m.bind(this.skel,new THREE.Matrix4());scene.add(m);(this.skins??=[]).push(m);return m}
 apply(o){this.bones.forEach((b,i)=>b.matrix.compose(o.p[i],o.q[i],_one));this.bones.forEach(b=>b.matrixWorldNeedsUpdate=true)}
 at(n){return this.bones[B[n]]}}
const _one=V(1,1,1);
/* Two outfits on one body. A change climbs from the floor: cloth is cut at the line in its shader (userData.clip), solid pieces swap as it passes them.
   u: the uniform holding the line, at: heights for pieces that do not hang from a bone */
export const wardrobe=(hero,civ,u,at=[])=>{const y=new Map(at),all=new Set([...hero,...civ]);for(const x of all)if(!y.has(x)){x.updateWorldMatrix(true,false);y.set(x,x.getWorldPosition(V()).y)}
 return(form,on,line=0)=>{const mix=form==='mix';u.value=mix?line:form==='civ'?-9:99;for(const x of all){const h=hero.includes(x),c=civ.includes(x),k=x.userData.clip;x.visible=on&&(h&&c||h&&(form==='hero'||mix&&(k||line>y.get(x)))||c&&(form==='civ'||mix&&(k||line<=y.get(x))))}}};

const KD_=`(p.x<-.2&&p.y>.75?length(p.xy-vec2(-.543,1.118)):.52+length(p.xy-vec2(-.165,1.475)))`;
const kSpec=[
 {b:'hips',a:[-.05,-.01,0],e:[.05,-.01,0],r:.098},{b:'hips',m:1,a:[.062,-.045,-.035],r:.086},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.094,r2:.098},
 {b:'chest',a:[0,.0,.0],e:[0,.13,0],r:.102,r2:.11},{b:'chest',m:1,a:[.075,.12,-.005],r:.098},{b:'chest',m:1,a:[.058,.115,.05],r:.066},{b:'chest',a:[0,.2,-.005],e:[0,.33,.015],r:.052,r2:.046,k:.07},{b:'chest',m:1,a:[.06,.21,-.02],r:.05,k:.08},
 {b:'ua*',a:[0,-.015,0],r:.066},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.05,r2:.038},{b:'ua*',a:[0,-.13,.01],r:.047},
 {b:'fa*',a:[0,0,0],e:[0,-.24,0],r:.039,r2:.029},{b:'fa*',a:[0,-.07,0],r:.044},
 {b:'ha*',a:[0,-.025,0],e:[0,-.06,.005],r:.034,r2:.042,k:.02},{b:'ha*',a:[-.012,-.05,.03],e:[-.012,-.075,.022],r:.018,k:.02},
 {b:'th*',a:[0,-.02,0],e:[0,-.44,0],r:.086,r2:.05},{b:'th*',a:[0,-.17,.022],r:.076},{b:'th*',a:[0,-.2,-.02],r:.066},
 {b:'sh*',a:[0,0,.008],e:[0,-.42,0],r:.05,r2:.034},{b:'sh*',a:[0,-.13,-.022],r:.053},
 {b:'ft*',a:[0,-.005,-.02],e:[0,-.042,.13],r:.045,r2:.034,k:.04},{b:'ft*',a:[0,-.045,-.045],r:.034,k:.04}];
const kPaint=`vec3 navy=rgb(16.,66.,62.),wh=rgb(150.,232.,200.),pk=rgb(255.,46.,132.);float ax=abs(p.x);col=navy;
 float v=p.y-(1.20+ax*1.15);if(p.y>1.2&&v>0.&&ax<.26)col=wh;float ln=abs(v);if(p.y>1.19&&ln<.012&&ax<.2)gGlow=pk*1.6*uKg;
 if(p.y<.34)col=wh;if(abs(p.y-.345)<.009)gGlow=pk*1.6*uKg;if(p.y<.022){col=pk;gGlow=pk*1.8*uKg;}
 vec2 sh=vec2(.165,1.475);vec2 dr=normalize(vec2(.72,-.68));vec2 q=vec2(ax,p.y)-sh;float s=dot(q,dr);
 if(ax>.2&&p.y>.8){if(s>.36){col=wh;}if(abs(s-.36)<.008)gGlow=pk*1.6*uKg;if(s<.12)col=wh;}
 if(p.y<1.0&&p.y>.345&&abs(p.z+.01)<.009&&ax>.12)gGlow=pk*1.5*uKg;`;
const kite=new Fighter(DIM.kite,REST,kSpec,.0168,.016,toon({paint:kPaint,rest:true,rim:.5,clip:`uFk-${KD_}`}),inkClip(`uFk-${KD_}`));
const kHead=sdfGeo(both([{b:'head',a:[0,.125,-.005],r3:[.088,.112,.108]},{b:'head',a:[0,.05,.035],r3:[.058,.05,.062],k:.05},{b:'head',a:[0,.085,.1],e:[0,.07,.112],r:.01,r2:.012,k:.03},
 {b:'head',a:[0,.2,.0],e:[0,.29,-.2],r:.046,r2:.006,k:.05},{b:'head',m:1,a:[.052,.18,-.03],e:[.085,.225,-.235],r:.034,r2:.005,k:.04},{b:'head',m:1,a:[.082,.115,-.01],r:.026,k:.02}]),null,.0078);
const kHeadM=part(kHead,toon({rest:true,rim:.5,paint:`vec3 pk=rgb(255.,46.,132.);col=rgb(150.,232.,200.);float ax=abs(p.x);
 if(p.z>.012&&p.y<.092+ax*.1&&ax<.075)col=rgb(196.,132.,96.);float vy=abs(p.y-(.122+ax*.12));if(p.z>.0&&vy<.034){col=rgb(8.,34.,36.);float g=smoothstep(.02,.0,abs(p.y-(.135+ax*.12)));gGlow=pk*(.25+g*1.5)*uKg;}
 if(p.y>.2&&p.z<-.1)col=pk;if(ax>.088&&p.z<.02&&p.y<.15)gGlow=pk*1.4*uKg;if(p.z>.05&&abs(p.y-.036)<.0035&&ax<.022)col=rgb(110.,50.,48.);`}),kite.at('head'));

const skin='#fff';
const aSpec=[
 {b:'hips',m:1,a:[.13,-.0,0],r:.215,k:.12},{b:'hips',m:1,a:[.13,-.09,-.06],r:.17,k:.1},
 {b:'spine',a:[0,-.1,.02],e:[0,.22,.03],r:.27,r2:.29,k:.12},
 {b:'chest',m:1,a:[.19,.13,-.0],r:.27,k:.12},{b:'chest',m:1,a:[.18,.17,.15],r3:[.2,.15,.12],k:.05},{b:'chest',m:1,a:[.33,.02,-.05],r:.17,k:.1},{b:'chest',m:1,a:[.22,.36,-.06],r:.13,k:.12},{b:'chest',a:[0,.3,.0],e:[0,.52,.1],r:.17,r2:.14,k:.08},
 {b:'spine',m:1,a:[.075,.17,.27],r:.075,k:.03},{b:'spine',m:1,a:[.075,.03,.27],r:.075,k:.03},
 {b:'ua*',a:[.02,-.01,0],r3:[.21,.22,.21],k:.05},{b:'ua*',a:[0,-.05,0],e:[0,-.52,0],r:.15,r2:.115,k:.05},{b:'ua*',a:[0,-.28,.05],r3:[.13,.17,.12],k:.035},{b:'ua*',a:[0,-.25,-.06],r3:[.125,.18,.11],k:.04},
 {b:'fa*',a:[0,0,0],e:[0,-.46,0],r:.12,r2:.1},{b:'fa*',a:[0,-.14,0],r3:[.155,.18,.15],k:.05},
 {b:'th*',a:[0,-.02,0],e:[0,-.56,0],r:.2,r2:.125},{b:'th*',a:[.02,-.22,.05],r:.17},{b:'th*',a:[0,-.25,-.05],r:.155},
 {b:'sh*',a:[0,0,.02],e:[0,-.5,0],r:.125,r2:.1},{b:'sh*',a:[0,-.17,-.04],r:.14},
 {b:'ft*',a:[0,.0,-.05],e:[0,-.03,.2],r:.125,r2:.1,k:.06},{b:'ft*',a:[.03,-.05,.25],r:.08,k:.05}];
const aPaint=`vec3 sk=rgb(156.,88.,62.),tr=rgb(44.,42.,50.),le=rgb(92.,54.,38.),lava=rgb(255.,120.,24.);float ax=abs(p.x);col=sk;bool body=ax<.62;
 float g=n3(p*vec3(7.,5.,7.));bool isSkin=true;
 if(p.y<1.2){col=tr;isSkin=false;if(p.y>.5&&fract(p.y*5.+g*.4)<.07)col=tr*.6;}if(p.y<.52){col=rgb(70.,66.,72.);if(abs(p.y-.5)<.03)col=le;}
 if(body&&p.y>=1.2&&p.y<1.34){col=le;isSkin=false;if(abs(p.y-1.27)>.052)col=le*.6;}
 float b=(p.y-1.72)*.72-p.x*.69;if(body&&p.y>=1.3&&p.y<2.12&&abs(b)<.065){col=le;isSkin=false;if(abs(b)>.052)col=le*.6;}
 float cr=abs(n3(p*4.6+3.1)-.5)+.35*abs(n3(p*10.)-.5);float vein=smoothstep(.055,.02,cr);
 if(isSkin&&uRage>0.){float a=clamp(uRage,0.,1.)*vein;col=mix(col,rgb(70.,26.,20.),clamp(uRage,0.,1.)*smoothstep(.13,.05,cr)*.8);gGlow=lava*a*(1.7+.5*sin(uTime*9.+p.y*6.));}
 // the street cook: cream tee, indigo apron, bare forearms. The ember line is where the forge has reached
 float dA=(p.x>.62&&p.y>1.1?length(p.xy-vec2(1.31,1.45)):1.02+length(p.xy-vec2(.5,2.07)))+.12*(n3(p*9.)-.5);if(dA>uFa){gGlow=vec3(0.);vec3 te=rgb(226.,212.,184.),ap=rgb(44.,62.,92.);col=sk;if(p.y>1.2&&ax<.95&&p.y<2.3)col=te*(.94+.12*n3(p*5.));if(abs(ax-.93)<.02&&p.y>1.2)col=te*.7;if(p.y<1.24){col=rgb(92.,84.,72.);if(p.y<.3)col=rgb(52.,44.,42.);}
  float aw=p.y>1.5?.24+(2.05-p.y)*.16:.36;if(p.z>.0&&ax<aw&&p.y>.72&&p.y<2.02){col=ap;if(aw-ax<.022||p.y<.745||p.y>1.995)col=ap*1.5;if(p.y>1.02&&p.y<1.26&&ax<.21&&(p.y>1.235||ax>.19||ax<.01))col=ap*1.6;if(n3(p*6.+2.)>.74)col=mix(col,te,.35);}if(p.z>.0&&abs(ax-.2)<.022&&p.y>=2.0&&p.y<2.3)col=ap;if(p.z<=0.&&abs(p.y-1.36)<.03&&ax<.6)col=ap;
  gGlow=vec3(2.6,.8,.12)*smoothstep(.09,.0,dA-uFa);if(dA-uFa<.16)col*=.25;}`;
const anvil=new Fighter(DIM.anvil,RESTA,aSpec,.029,.04,toon({paint:aPaint,rest:true,rim:.5}));
const HAIR='#241a1c',SK='#9c583e';
const aHead=sdfGeo(both([{b:'head',a:[0,.17,-.01],r3:[.145,.165,.17],c:SK},{b:'head',a:[0,.05,.06],r3:[.13,.1,.12],c:SK},{b:'head',m:1,a:[.02,.178,.155],e:[.1,.19,.12],r:.034,r2:.026,k:.03,c:HAIR},{b:'head',a:[0,.15,.165],e:[0,.09,.195],r:.02,r2:.036,k:.03,c:SK},{b:'head',m:1,a:[.09,.11,.115],r:.04,k:.05,c:SK},
 {b:'head',a:[0,-.03,.12],r3:[.135,.13,.09],k:.03,c:HAIR},{b:'head',a:[0,-.12,.15],e:[0,-.27,.17],r:.07,r2:.03,k:.03,c:HAIR},{b:'head',m:1,a:[.11,.04,.06],e:[.14,.16,.0],r:.045,r2:.03,k:.03,c:HAIR},{b:'head',m:1,a:[.02,.055,.19],e:[.11,.015,.14],r:.03,r2:.02,k:.012,c:HAIR},
 {b:'head',m:1,a:[.15,.14,-.02],r3:[.03,.05,.035],k:.02,c:SK},{b:'head',a:[0,.3,-.06],r3:[.09,.06,.1],k:.03,c:HAIR},{b:'head',a:[0,.37,-.11],r:.055,k:.02,c:HAIR},{b:'head',a:[0,.36,-.15],e:[0,.22,-.24],r:.045,r2:.015,k:.02,c:HAIR}]),null,.013);
const headM=part(aHead,toon({vc:true,rim:.5}),anvil.at('head'));
const eyeMat=new THREE.MeshBasicMaterial({color:C('#ff9a3c').multiplyScalar(1.6)});for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.021,12,8),eyeMat);e.scale.set(1.35,.62,.7);e.position.set(s*.058,.136,.153);e.rotation.z=s*.2;headM.add(e)}
part(new THREE.TorusGeometry(.042,.016,8,14),toon({color:'#c99a4a'}),headM,[0,-.2,.16],[R,0,0]);
// gauntlets, pauldron, buckle
const GEAR=[],gear=(t,m)=>{GEAR.push({t,m});return m},HOTP='gGlow=vec3(2.6,.62,.08)*uHot*(.35+.65*n3(p*14.));';
const iron=toon({color:'#5b6470',rim:.8,paint:HOTP}),ironD=toon({color:'#343a45',rim:.7,paint:HOTP}),brass=toon({color:'#c99a4a',rim:.6}),lavaM=new THREE.MeshBasicMaterial({color:C('#ff7a1e')});
for(const s of['L','R']){const sg=s==='L'?1:-1,f=anvil.at('fa'+s),h=anvil.at('ha'+s),g0=s==='L'?-.16:.6;
 gear(g0,part(new THREE.CylinderGeometry(.165,.2,.3,10),iron,f,[0,-.33,0]));gear(g0+.2,part(new THREE.CylinderGeometry(.21,.19,.07,10),brass,f,[0,-.17,0]));
 const seam=new THREE.Mesh(new THREE.TorusGeometry(.188,.014,6,20),lavaM);seam.rotation.x=R;seam.position.y=-.27;f.add(seam);gear(g0+.12,seam);const s2=seam.clone();s2.position.y=-.39;s2.scale.setScalar(1.04);f.add(s2);gear(g0+.12,s2);
 gear(g0+.04,part(new RoundedBoxGeometry(.29,.2,.3,3,.05),iron,h,[0,-.09,.0]));
 for(let i=0;i<4;i++){gear(g0+.1+i*.05,part(new RoundedBoxGeometry(.066,.16,.1,3,.026),ironD,h,[(i-1.5)*.071,-.23,.055],[-.12,0,0]));gear(g0+.1+i*.05,part(new RoundedBoxGeometry(.066,.1,.13,3,.026),iron,h,[(i-1.5)*.071,-.2,-.05]))}
 gear(g0+.3,part(new RoundedBoxGeometry(.075,.17,.09,3,.03),ironD,h,[-sg*.15,-.15,.11],[.35,0,sg*.35]));
 gear(g0+.34,part(new RoundedBoxGeometry(.2,.03,.16,2,.012),brass,h,[0,-.1,-.16],[R,0,0]));
 gear(.5,part(new RoundedBoxGeometry(.19,.13,.12,3,.04),iron,anvil.at('ft'+s),[0,-.03,.24]));gear(.4,part(new RoundedBoxGeometry(.2,.2,.07,3,.03),iron,anvil.at('sh'+s),[0,-.02,.13]));}
{const g=new THREE.SphereGeometry(.27,18,10,0,PI*2,0,PI*.46);const p=part(g,toon({color:'#5b6470',side:THREE.DoubleSide,rim:.8}),anvil.at('uaL'),[.045,-.05,0],[0,0,-.55]);p.scale.set(1,.92,1.05);gear(.25,p);const g2=part(new THREE.TorusGeometry(.266,.022,8,28),brass,anvil.at('uaL'),[.035,-.02,0],[R,.55,0]);gear(.36,g2);for(let i=0;i<3;i++)part(new THREE.ConeGeometry(.035,.09,7),brass,p,[Math.sin((i-1)*.75)*.2,.2,Math.cos((i-1)*.75)*.0+(i-1)*.12],[(i-1)*.5,0,-.1])}
gear(.85,part(new RoundedBoxGeometry(.2,.15,.05,3,.02),brass,anvil.at('spine'),[0,-.13,.315]));

/* ───────────────────────── 7b. The rings: everyday clothes, and what comes out ─────────────────────────
   uFk / uFa say how far each suit has travelled from the ring hand, along the arm and over the body (rest-pose metres). */
const DK=KD_,WEAVE=`+.05*(mod(floor(p.y*52.)+floor((p.x+p.z)*52.),2.)-.5)`;

const SKK='#c4845f',HK_='#2b2230',cSpec=[
 {b:'hips',a:[-.05,.02,0],e:[.05,.02,0],r:.122},{b:'hips',m:1,a:[.055,-.085,0],r3:[.095,.075,.115],k:.06},
 {b:'spine',a:[0,-.05,0],e:[0,.13,.005],r:.118,r2:.126},
 {b:'chest',a:[0,.0,.0],e:[0,.13,0],r:.128,r2:.132},{b:'chest',m:1,a:[.085,.13,-.005],r:.108},{b:'chest',m:1,a:[.13,.2,-.005],r:.062,k:.06},{b:'chest',a:[0,.2,-.005],e:[0,.31,.012],r:.056,r2:.05,k:.05},
 {b:'ua*',a:[0,-.01,0],r:.078},{b:'ua*',a:[0,-.03,0],e:[0,-.27,0],r:.066,r2:.054},{b:'fa*',a:[0,0,0],e:[0,-.215,0],r:.053,r2:.046},{b:'fa*',a:[0,-.2,0],e:[0,-.245,0],r:.034,r2:.031,k:.01},
 {b:'th*',a:[0,-.02,0],e:[0,-.44,0],r:.094,r2:.069},{b:'sh*',a:[0,0,.0],e:[0,-.4,.0],r:.068,r2:.06},
 {b:'ft*',a:[0,-.0,-.03],e:[0,-.038,.15],r:.046,r2:.034,k:.03},{b:'ft*',a:[0,-.045,-.05],r:.034,k:.03}];
const cPaint=`vec3 su=rgb(66.,76.,98.),sh=rgb(236.,232.,220.),tr=rgb(56.,64.,84.);float ax=abs(p.x);col=su;gGlow=vec3(0.);
 if(p.y<.93)col=tr;if(p.y<.93&&p.z>.0&&abs(ax-.115)<.004)col=tr*.7;if(p.y<.085){col=rgb(74.,44.,34.);if(p.y<.02)col=rgb(30.,24.,24.);}
 float v=(p.y-1.17)*.34;if(p.z>.03&&p.y>1.17&&p.y<1.52&&ax<.2){if(ax<v)col=sh;else if(ax<v+.032+.02*step(1.36,p.y))col=su*1.28;if(abs(ax-v)<.0035||abs(ax-v-.032-.02*step(1.36,p.y))<.003)col=su*.5;
  float tw=.014+(1.5-p.y)*.045;if(ax<min(tw,.027)&&ax<v+.002){col=rgb(214.,48.,112.);if(fract((p.y+p.x*.8)*16.)<.28)col=rgb(250.,150.,186.);}if(p.y>1.455&&ax<.02)col=rgb(190.,34.,94.);}
 if(p.y>1.5&&ax<.09){col=sh;if(p.y>1.535)col=rgb(196.,132.,96.);}
 if(p.z>.03&&p.y<1.17&&p.y>.9&&ax<.004)col=su*.5;if(p.z>.05&&length(vec2(p.x-.012,p.y-1.13))<.009||p.z>.05&&length(vec2(p.x-.012,p.y-1.04))<.009)col=rgb(30.,30.,38.);
 if(p.z>.03&&abs(p.y-1.0)<.005&&ax>.05&&ax<.13)col=su*.5;if(p.z>.05&&abs(p.y-1.33)<.007&&p.x>.075&&p.x<.13)col=sh;
 vec2 dr=vec2(.727,-.687);float s=dot(vec2(ax,p.y)-vec2(.165,1.475),dr);if(ax>.24&&p.y>.8&&s>.478)col=sh;`;
const kiteC={mat:toon({paint:cPaint,rest:true,rim:.3,clip:`${DK}${WEAVE}-uFk`}),ink:inkClip(`${DK}-uFk`)};
kiteC.geo=sdfGeo(both(cSpec),kite.bn,.0168,true,.016);kiteC.mesh=kite.skin(kiteC.mat,kiteC.geo);kiteC.inkM=kite.skin(kiteC.ink,kiteC.geo);kiteC.mesh.castShadow=kiteC.mesh.receiveShadow=true;
/* a face for the office: same skin as under the visor, square glasses, hair already swept back */
const cHead=part(sdfGeo(both([{b:'head',a:[0,.125,-.005],r3:[.083,.108,.1],c:SKK},{b:'head',a:[0,.05,.035],r3:[.056,.05,.06],k:.05,c:SKK},{b:'head',a:[0,.128,.09],e:[0,.088,.116],r:.009,r2:.014,k:.02,c:SKK},{b:'head',m:1,a:[.084,.11,-.005],r3:[.014,.028,.02],k:.012,c:SKK},
 {b:'head',a:[0,.172,-.03],r3:[.096,.078,.1],k:.012,c:HK_},{b:'head',a:[0,.12,-.055],r3:[.09,.09,.07],k:.02,c:HK_},{b:'head',m:1,a:[.03,.222,.045],e:[.05,.25,-.12],r:.03,r2:.008,k:.03,c:HK_},{b:'head',a:[-.01,.235,.05],e:[0,.275,-.13],r:.03,r2:.007,k:.03,c:HK_},{b:'head',m:1,a:[.075,.17,-.03],e:[.09,.2,-.15],r:.026,r2:.006,k:.03,c:HK_},
 {b:'head',m:1,a:[.02,.163,.093],e:[.052,.166,.075],r:.0065,r2:.005,k:.006,c:HK_},{b:'head',a:[0,.264,-.115],e:[0,.285,-.155],r:.013,r2:.004,k:.01,c:'#ff2e84'}]),null,.007),toon({vc:true,rim:.35}),kite.at('head'));
const eyes=[],flat=(c,k=1)=>new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(k)});for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*.034,.131,.074);const w=new THREE.Mesh(BALL_,flat('#f4efe2',.85));w.scale.set(.018,.0125,.016);const i=new THREE.Mesh(BALL_,flat('#3a2430'));i.scale.set(.0085,.0098,.006);i.position.set(0,0,.0135);e.add(w,i);cHead.add(e);eyes.push({e,i});
 const gl=part(new THREE.TorusGeometry(.0275,.0032,6,4,PI*2).rotateZ(PI/4),toon({color:'#1d2430'}),cHead,[s*.035,.13,.1],[0,s*.18,0],false);gl.scale.set(1.18,.92,1);part(new THREE.BoxGeometry(.003,.004,.1),toon({color:'#1d2430'}),cHead,[s*.076,.135,.05],[0,-s*.2,0],false)}
part(new THREE.BoxGeometry(.016,.0035,.004),toon({color:'#1d2430'}),cHead,[0,.138,.105],[0,0,0],false);const mouthK=part(new THREE.BoxGeometry(.03,.0042,.006),flat('#7a3a34'),cHead,[0,.052,.0935],[0,0,0],false);
/* a real fist with fingers, so the ring has something to sit on */
const fistGeo=(sk)=>sdfGeo([{b:'x',a:[0,-.042,0],r3:[.041,.042,.021],c:sk,k:.02},...[-1.5,-.5,.5,1.5].flatMap(i=>[{b:'x',a:[i*.0205,-.082,-.012],e:[i*.0205,-.101,.016],r:.0118,r2:.0112,k:.006,c:sk},{b:'x',a:[i*.0205,-.101,.018],e:[i*.0205,-.07,.036],r:.011,r2:.01,k:.006,c:sk},{b:'x',a:[i*.0205,-.07,.034],e:[i*.0205,-.052,.02],r:.0098,k:.006,c:sk}]),{b:'x',a:[.036,-.02,.012],e:[.04,-.058,.036],r:.0135,r2:.0118,k:.012,c:sk},{b:'x',a:[.04,-.058,.036],e:[.008,-.074,.05],r:.0115,r2:.0098,k:.006,c:sk}],null,.0048);
const ringMesh=(col,gem,sc)=>{const g=new THREE.Group(),b=new THREE.Mesh(new THREE.TorusGeometry(.0148,.0036,10,28),toon({color:col,rim:1}));const st=new THREE.Mesh(sc>1.5?new RoundedBoxGeometry(.019,.008,.017,2,.003):new THREE.OctahedronGeometry(.0092,0),new THREE.MeshBasicMaterial({color:C(gem)}));const bz=new THREE.Mesh(new THREE.CylinderGeometry(.0105,.012,.005,8).rotateX(0),toon({color:col,rim:1}));st.position.y=.0205;bz.position.y=.0165;if(sc<1.5)st.scale.set(1,.7,1.25);g.add(b,st,bz);g.userData.gem=st.material;g.traverse(m=>{if(m.isMesh)m.castShadow=true});return g};
/* the ring sits on the first joint of the third finger, stone on the back of the hand */
const wear=(fist,ring,x)=>{ring.position.set(x,-.0915,.002);const d=V(0,-.019,.028).normalize();ring.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),V(0,-d.z,d.y),V(0,-d.y,-d.z)));fist.add(ring)};
const fists={};{const gk=fistGeo(SKK),ga=fistGeo(SK);for(const s of['L','R']){const sg=s==='L'?-1:1,m=part(gk,toon({vc:true,rim:.3}),kite.at('ha'+s),[0,0,0]);m.scale.set(sg*.98,.98,.98);fists['k'+s]=m;const n=part(ga,toon({vc:true,rim:.4}),anvil.at('ha'+s),[0,.02,0]);n.scale.set(sg*2.35,2.35,2.35);fists['a'+s]=n;}}
const ringK=ringMesh('#cfe9df','#ff2e84',1),ringA=ringMesh('#3a4048','#ff7a1e',2);wear(fists.kR,ringK,.0102);wear(fists.aL,ringA,.0102);
/* ANVIL's gear is forged in the air: every plate knows where it lands and when */
for(const g of GEAR){g.p0=g.m.position.clone();g.s0=g.m.scale.clone();g.dir=V(hash(g.t*91)-.5,.4+hash(g.t*37),hash(g.t*53)-.2).normalize()}
const towel=part(new THREE.TorusGeometry(.2,.055,8,22),toon({color:'#e9e2cf',rim:.2}),anvil.at('chest'),[0,.41,.02],[R-.32,0,0]);towel.scale.set(1.15,1.0,1);
const PN=54,plates=new THREE.InstancedMesh(new RoundedBoxGeometry(.13,.17,.03,2,.012),new THREE.MeshBasicMaterial({color:C('#ff8a2e').multiplyScalar(2)}),PN);plates.frustumCulled=false;scene.add(plates);
const PTO=['faL','faL','faL','shL','shR','uaL','faR','faR','faR','spine'];
/* KITE's suit leaves the ring as striped ribbon and is woven on */
const WN_=5,WS=60,wvP=new Float32Array(WN_*WS*6),wvG=new THREE.BufferGeometry();{const uv=[],ix=[];for(let r=0;r<WN_;r++)for(let i=0;i<WS;i++){uv.push(i/WS,0,i/WS,1);if(i<WS-1){const b=(r*WS+i)*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}wvG.setAttribute('position',new THREE.BufferAttribute(wvP,3));wvG.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));wvG.setIndex(ix)}
const weave=new THREE.Mesh(wvG,new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vU;void main(){float s=vU.y*3.;vec3 c=s<1.?vec3(1.5,.1,.5):s<2.?vec3(1.,.93,.8):vec3(.3,.95,.66);c*=.7+.3*step(.3,fract(vU.x*90.));if(fract(s)<.09)c*=.3;gl_FragColor=vec4(c,1.);}`}));weave.frustumCulled=false;scene.add(weave);
const ringPos=who=>{const r=who==='K'?ringK:ringA;r.updateWorldMatrix(true,false);return r.getWorldPosition(V())};

/* Kite after-images */
const ghostMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0}},
 vertexShader:`#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN,vP;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nvec4 mv=modelViewMatrix*vec4(transformed,1.);vN=normalize(normalMatrix*objectNormal);vP=mv.xyz;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec3 vN,vP;uniform float uA;void main(){float f=1.-abs(dot(normalize(vN),normalize(vP)));gl_FragColor=vec4(vec3(1.,.12,.42)*(.25+f*1.3)*uA,1.);}`});
const mkGhosts=()=>[1,2,3].map(k=>{const bones=BN.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;scene.add(b);return b}),sk=new THREE.Skeleton(bones,kite.skel.boneInverses.map(m=>m.clone())),m=new THREE.SkinnedMesh(kite.geo,ghostMat());m.frustumCulled=false;m.visible=false;m.bind(sk,new THREE.Matrix4());scene.add(m);return{bones,m,k,o:newOut()}}),ghosts=mkGhosts();

const SN=16,mkScarf=mat=>{const scG=new THREE.BufferGeometry(),scP=new Float32Array(2*SN*6);const ix=[];for(let r=0;r<2;r++)for(let i=0;i<SN-1;i++){const b=(r*SN+i)*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}scG.setAttribute('position',new THREE.BufferAttribute(scP,3));scG.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(2*SN*6),3));scG.setIndex(ix);const scarf=new THREE.Mesh(scG,mat);scarf.castShadow=true;scarf.frustumCulled=false;scene.add(scarf);return{scG,scP,scarf}};
const scarf0=mkScarf(toon({color:'#ff2e84',side:THREE.DoubleSide,rim:.2,emissive:'#ff2e84',ei:.16})),{scarf}=scarf0;
const collar=part(new THREE.TorusGeometry(.066,.026,10,20),toon({color:'#ff2e84',emissive:'#ff2e84',ei:.16}),kite.at('chest'),[0,.235,.0],[R-.15,0,0]);
export {Fighter,both,sdfGeo,fistGeo,ringMesh,wear,flat,kite,anvil,kHeadM,headM,eyeMat,lavaM,GEAR,kiteC,cHead,eyes,fists,ringK,ringA,towel,plates,PN,PTO,WN_,WS,wvP,wvG,weave,ringPos,ghosts,mkGhosts,SN,mkScarf,scarf0,scarf,collar,_one};
// updForm() drives visibility each frame; `show` is the master switch for vanishing.
kite.show=anvil.show=true;
