// Renderer, sky, lights, toon + ink materials (from the film).
import * as THREE from 'three';
import {PI,V,Qt,clamp,lerp,inv} from './math.js';
/* ───────────────────────── 5. Renderer, sky, light ───────────────────────── */
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.debug.checkShaderErrors=!!import.meta.env?.DEV;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.05,900);
/* whose turn it is to add things: a hero's file sets this while it runs, so the loader can get that hero ready on their own (view.js) */
const owner={id:null};{const add=scene.add;scene.add=function(...o){for(const x of o)x.userData.own=owner.id;return add.apply(this,o)}}
const C=h=>new THREE.Color(h),HZ=C('#f1d48c');
scene.fog=new THREE.Fog(HZ.clone(),30,300);
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.55+n3(p*2.1)*.28+n3(p*4.3)*.17;}`;
const skyU={uT:{value:0},uStorm:{value:0},uN:{value:0},uB:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(700,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 d;uniform float uT,uStorm,uN,uB;${NOISE}
 vec3 c(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);
 vec3 col=mix(c(241.,212.,140.),c(150.,190.,160.),smoothstep(.0,.16,y));col=mix(col,c(52.,124.,122.),smoothstep(.1,.38,y));col=mix(col,c(14.,52.,64.),smoothstep(.3,.95,y));
 vec3 nc=mix(c(236.,132.,66.),c(128.,86.,88.),smoothstep(0.,.13,y));nc=mix(nc,c(38.,66.,84.),smoothstep(.07,.34,y));nc=mix(nc,c(10.,28.,42.),smoothstep(.3,.9,y));col=mix(col,nc,uN);
 vec3 s=normalize(vec3(-.42,.17-.06*uN,-1.));float a=acos(clamp(dot(n,s),-1.,1.));
 col=mix(col,mix(c(255.,246.,214.)*1.12,c(255.,142.,66.)*1.25,uN),smoothstep(.108,.105,a));col+=mix(c(255.,220.,140.)*.32,c(255.,110.,50.)*.4,uN)*exp(-a*3.2);
 float f=fbm(vec3(n.x*2.6+uT*.01,n.y*9.+n.x*.8,n.z*2.6));float band=smoothstep(.02,.12,y);
 float k=smoothstep(.53-.1*uStorm,.545-.1*uStorm,f)*band;float k2=smoothstep(.6-.1*uStorm,.612-.1*uStorm,f)*band;
 vec3 cl=mix(c(250.,226.,170.),c(120.,170.,158.),smoothstep(.05,.6,y));cl=mix(cl,mix(c(190.,112.,78.),c(34.,52.,66.),smoothstep(.04,.4,y)),uN);col=mix(col,cl,k*.55);col=mix(col,mix(cl,mix(c(40.,90.,96.),c(18.,22.,42.),uN),.35),k2*.6);
 gl_FragColor=vec4(col*(1.-uB)+vec3(.012,.004,.03)*uB,1.);}`}));
sky.frustumCulled=false;scene.add(sky);
const hemi=new THREE.HemisphereLight(C('#a9d6cf'),C('#b08a5c'),1.75),sun=new THREE.DirectionalLight(C('#fff0cc'),2.7);
sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(hemi,sun,sun.target);
const SUN=V(-.62,.72,.42).normalize(),SKYSUN=V(-.42,.17,-1).normalize();


const DAY={hz:C('#f1d48c'),sun:C('#fff0cc'),sky:C('#a9d6cf'),gr:C('#b08a5c'),tint:C('#ffffff')},DUSK={hz:C('#a8694e'),sun:C('#ffd3a4'),sky:C('#8fb0c8'),gr:C('#6a5a5c'),tint:C('#c4aaa0')};
const kLight=new THREE.PointLight('#ff3d92',0,9,1.6),aLight=new THREE.PointLight('#ff7a22',0,10,1.6),hitLight=new THREE.PointLight('#ffd9a0',0,16,1.4);scene.add(kLight,aLight,hitLight);

/* Joints that keep their volume. The stock shader averages bone matrices, which pinches elbows, hips and shoulders flat when they bend or twist.
   With USE_DQ the bones around a vertex are blended as dual quaternions, each measured from the vertex's main bone, so a stretched body (F.smear) still works. */
THREE.ShaderChunk.skinbase_vertex+=`
#if defined(USE_SKINNING)&&defined(USE_DQ)
if(skinWeight.x<.995){mat4 dqI=inverse(boneMatX);vec4 dqR=vec4(0.),dqD=vec4(0.);
 for(int i=0;i<4;i++){float w=i==0?skinWeight.x:i==1?skinWeight.y:i==2?skinWeight.z:skinWeight.w;if(w<.002)continue;
  mat4 m=dqI*(i==0?boneMatX:i==1?boneMatY:i==2?boneMatZ:boneMatW);vec4 q=vec4(sqrt(max(0.,1.+m[0][0]-m[1][1]-m[2][2])),sqrt(max(0.,1.-m[0][0]+m[1][1]-m[2][2])),sqrt(max(0.,1.-m[0][0]-m[1][1]+m[2][2])),sqrt(max(0.,1.+m[0][0]+m[1][1]+m[2][2])))*.5;
  q.xyz*=vec3(m[1][2]<m[2][1]?-1.:1.,m[2][0]<m[0][2]?-1.:1.,m[0][1]<m[1][0]?-1.:1.);q=normalize(q);vec3 t=m[3].xyz;
  dqR+=q*w;dqD+=.5*vec4(t*q.w+cross(t,q.xyz),-dot(t,q.xyz))*w;}
 float n=length(dqR);dqR/=n;dqD/=n;vec3 t=2.*(dqD.xyz*dqR.w-dqR.xyz*dqD.w+cross(dqR.xyz,dqD.xyz));float x=dqR.x,y=dqR.y,z=dqR.z,s=dqR.w;
 boneMatX=boneMatX*mat4(1.-2.*(y*y+z*z),2.*(x*y+s*z),2.*(x*z-s*y),0.,2.*(x*y-s*z),1.-2.*(x*x+z*z),2.*(y*z+s*x),0.,2.*(x*z+s*y),2.*(y*z-s*x),1.-2.*(x*x+y*y),0.,t,1.);boneMatY=boneMatZ=boneMatW=boneMatX;}
#endif
`;
export const dq=m=>{(m.defines??={}).USE_DQ='';return m};
/* ───────────────────────── 6. Toon materials + ink outline ───────────────────────── */
const grad=new THREE.DataTexture(new Uint8Array([70,70,150,255]),4,1,THREE.RedFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const U={lq:{value:0},rage:{value:0},kglow:{value:1},ow:{value:.006},time:{value:0},ec:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,0,0))},fk:{value:-.1},fa:{value:-.1},fs:{value:99},fg:{value:99},ft:{value:99},fc:{value:99},fp:{value:99},fr:{value:99},fe:{value:99},fb:{value:99},lm:{value:1},hot:{value:0},nt:{value:0},gust:{value:0},lamp:{value:Array.from({length:8},()=>V())},st:{value:null},stM:{value:new THREE.Matrix4()}};
const FKG=`uniform float uLq,uFk,uFa,uFs,uFg,uFt,uFc,uFp,uFr,uFe,uFb,uLm,uHot,uNt,uGust;`,SUNL=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gSt;');
function toon(o={}){const m=new THREE.MeshToonMaterial({color:o.color??'#fff',gradientMap:grad,vertexColors:!!o.vc,side:o.side??THREE.FrontSide,emissive:o.emissive??0,emissiveIntensity:o.ei??1});
 const rim=o.rim??.55,paint=o.paint||'';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uRage:U.rage,uKg:U.kglow,uTime:U.time,uEc:U.ec,uRim:{value:rim},uFk:U.fk,uFa:U.fa,uFs:U.fs,uFg:U.fg,uFt:U.ft,uFc:U.fc,uFp:U.fp,uFr:U.fr,uFe:U.fe,uFb:U.fb,uLm:U.lm,uHot:U.hot,uLq:U.lq,uNt:U.nt,uGust:U.gust,uLamp:U.lamp,uSt:U.st,uStM:U.stM});
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${o.rest?'attribute vec3 rest;':''}${o.vdecl||''}uniform float uTime,uGust;\nvarying vec3 vRest,vRn,vW;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>\nvRn=normal;${o.rest?'vRest=rest;':'vRest=position;'}${o.vmain||''}${o.sway?`{vec3 ph=position;\n#ifdef USE_INSTANCING\nph=instanceMatrix[3].xyz;\n#endif\nfloat sw=${o.sway}*(1.+7.*uGust);transformed+=vec3(sin(uTime*2.1+ph.x*1.3+ph.y),cos(uTime*2.7+ph.z*1.7),sin(uTime*3.1+ph.x*2.+ph.z))*sw;}`:''}`)
   .replace('#include <project_vertex>',`#include <project_vertex>\nvec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;${o.world?'vRest=vW;':''}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vRest,vRn,vW;uniform float uRage,uKg,uTime,uRim;${FKG}uniform vec4 uEc[8];uniform vec3 uLamp[8];uniform sampler2D uSt;uniform mat4 uStM;vec3 gGlow=vec3(0.);${o.fdecl||''}
   /* a painted edge one pixel soft: 1 where d<0 */float aa(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
   vec3 rgb(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}\n${NOISE.replace('return n3(p)*.55','if(uLq>.5)return n3(p);return n3(p)*.55')}
   float stS(vec3 w){vec3 q=(uStM*vec4(w,1.)).xyz*.5+.5;if(q.x<.002||q.x>.998||q.y<.002||q.y>.998)return 1.;if(uLq>.5)return step(q.z-.0005,textureLod(uSt,q.xy,0.).r);float s=0.;for(int i=0;i<9;i++){vec2 o=(vec2(mod(float(i),3.),floor(float(i)/3.))-1.)*1.15/4096.;s+=step(q.z-.0005,textureLod(uSt,q.xy+o,0.).r);}return smoothstep(.15,.85,s/9.);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 p=vRest;vec3 col=diffuseColor.rgb;${paint}\n${o.clip?`float cl=${o.clip};if(cl<0.)discard;gGlow+=${o.clipC||'vec3(2.4,.3,1.)'}*smoothstep(.055,.0,cl);`:''}diffuseColor.rgb=col;}`)
   .replace('#include <lights_fragment_begin>',`vec3 wn=inverseTransformDirection(normalize(normal),viewMatrix);float gSt=stS(vW+wn*.09);${o.env?'if(uLq<.5)gSt*=mix(.72,1.,smoothstep(.36,.47,n3(vec3(vW.xz*.024+uTime*vec2(.03,.01),1.))));':''}\n${SUNL}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{vec3 nn=normalize(normal);float fr=1.-saturate(dot(nn,normalize(vViewPosition)));float rd=.35+1.0*max(dot(nn,normalize((viewMatrix*vec4(-.42,.3,-1.,0.)).xyz)),0.);totalEmissiveRadiance+=gGlow+smoothstep(.62,.7,fr)*uRim*rd*vec3(1.,.86,.58)*(.25+diffuseColor.rgb);
    if(uNt>.01){float lp=0.;for(int i=0;i<8;i++){vec3 d=uLamp[i]-vW;lp+=1./(1.+dot(d,d)*.14);}totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.22)*lp*uNt*1.5;}}`)
   .replace('#include <fog_fragment>',`{float ff=smoothstep(fogNear,fogFar,vFogDepth);float sg=pow(max(dot(normalize(vW-cameraPosition),vec3(-.382,.155,-.911)),0.),7.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.+.3*sg),ff);}`)};
 m.customProgramCacheKey=()=>paint+(o.rest?'r':'')+(o.world?'w':'')+(o.env?'e':'')+(o.sway||'')+(o.clip||'')+(o.vdecl||'');return m}
const inkClip=ex=>{const m=new THREE.MeshBasicMaterial({color:'#14181d',side:THREE.BackSide});m.onBeforeCompile=s=>{s.uniforms.uOw=U.ow;s.uniforms.uFk=U.fk;s.uniforms.uFs=U.fs;s.uniforms.uFg=U.fg;s.uniforms.uFt=U.ft;s.uniforms.uFc=U.fc;s.uniforms.uFp=U.fp;s.uniforms.uFr=U.fr;s.uniforms.uFe=U.fe;s.uniforms.uFb=U.fb;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;varying vec3 vRest;uniform float uOw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;transformed+=normal*uOw;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;uniform float uFk,uFs,uFg,uFt,uFc,uFp,uFr,uFe,uFb;').replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 p=vRest;if(${ex}<0.)discard;}`)};m.customProgramCacheKey=()=>'ink'+ex;return m};
const BALL_=new THREE.SphereGeometry(1,16,12);
const inkMat=new THREE.MeshBasicMaterial({color:'#14181d',side:THREE.BackSide});
inkMat.onBeforeCompile=s=>{s.uniforms.uOw=U.ow;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uOw;')
 .replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 mv0=modelViewMatrix*vec4(position,1.);\n#ifdef USE_INSTANCING\nmv0=modelViewMatrix*instanceMatrix*vec4(position,1.);\n#endif\ntransformed+=normal*uOw;}')};
function part(geo,mat,parent,p=[0,0,0],r=[0,0,0],ink=true){const m=new THREE.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);m.castShadow=true;m.receiveShadow=true;if(ink){const k=new THREE.Mesh(geo,inkMat);m.add(k)}parent.add(m);return m}

export {owner,renderer,scene,camera,C,NOISE,skyU,sky,hemi,sun,SUN,SKYSUN,DAY,DUSK,kLight,aLight,hitLight,U,toon,inkClip,inkMat,BALL_,part,HZ};
