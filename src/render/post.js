// SSAO + light shafts + drawn edges, bloom, and the final comic grade (from the film).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {V,step} from './math.js';
import {_a} from './rig.js';
import {renderer,scene,camera,NOISE,SKYSUN} from './gfx.js';
const _v=V();
/* ambient occlusion, light shafts and drawn edges, all read from the depth buffer */
class LitPass extends Pass{constructor(){super();const vs=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;this.half=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});this.u={tD:{value:null},uIP:{value:new THREE.Matrix4()},uP:{value:new THREE.Matrix4()},uS:{value:new THREE.Vector3()},uR:{value:new THREE.Vector2()}};
  const Z=`uniform sampler2D tD;const float N=${camera.near.toFixed(3)},F=${camera.far.toFixed(1)};float iz(float d){return (F-(F-N)*d)/(F*N);}`;
  this.a=new FullScreenQuad(new THREE.ShaderMaterial({defines:{AO_N:8,SH_N:12},uniforms:this.u,vertexShader:vs,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 v;uniform mat4 uIP,uP;uniform vec3 uS;uniform vec2 uR;${Z}
   vec3 vp(vec2 q){vec4 a=uIP*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return a.xyz/a.w;}
   void main(){float d0=texture2D(tD,v).r;float ao=1.;float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(d0<.99999){vec3 p=vp(v),px=vec3(1./uR.x,1./uR.y,0.);vec3 l=p-vp(v-px.xz),r=vp(v+px.xz)-p,dn=p-vp(v-px.zy),up=vp(v+px.zy)-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(dn.z)<abs(up.z)?dn:up));
    float R=.75+.02*-p.z,sr=min(.16,R*uP[1][1]*.5/-p.z);float oc=0.;for(int i=0;i<AO_N;i++){float f=(float(i)+ig)/float(AO_N),a=float(i)*2.39996+ig*6.283;vec2 o=vec2(cos(a)*uR.y/uR.x,sin(a))*sr*f;vec3 s=vp(v+o)-p;float dd=dot(s,s),b=max(0.,R*R-dd);oc+=b*b*b/(R*R*R*R*R*R)*max(0.,(dot(s,n)-.012*-p.z*.12-.015)/(sqrt(dd)+.02));}ao=clamp(1.-oc*2.6/float(AO_N),0.,1.);ao=mix(ao,1.,smoothstep(70.,150.,-p.z));}
   float sh=0.;if(uS.z>0.){vec2 st=(uS.xy-v)/float(SH_N),q=v+st*ig;float w=1.;for(int i=0;i<SH_N;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)sh+=step(.99999,texture2D(tD,q).r)*w;w*=pow(.95,22./float(SH_N));q+=st;}sh=sh/14.*22./float(SH_N)*exp(-length((uS.xy-v)*vec2(uR.x/uR.y,1.))*2.1)*uS.z;}
   gl_FragColor=vec4(ao,sh,0.,1.);}`}));
  this.c={tC:{value:null},tA:{value:this.half.texture},tD:this.u.tD,uR:{value:new THREE.Vector2()},uK:{value:new THREE.Color()},uSh:{value:new THREE.Color()}};
  this.b=new FullScreenQuad(new THREE.ShaderMaterial({defines:{UP:3},uniforms:this.c,vertexShader:vs,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 v;uniform sampler2D tC,tA;uniform vec2 uR;uniform vec3 uK,uSh;${Z}
   void main(){vec4 c=texture2D(tC,v);vec2 px=1./uR;float d=texture2D(tD,v).r,z=iz(d);vec2 a=vec2(0.);float w=0.;for(int y=0;y<UP;y++)for(int x=0;x<UP;x++){vec2 q=v+(vec2(x,y)-.5*float(UP-1))*px*2.;float k=1./(.02+abs(iz(texture2D(tD,q).r)/z-1.)*8.);a+=texture2D(tA,q).rg*k;w+=k;}a/=w;
   c.rgb*=mix(uSh,vec3(1.),smoothstep(.0,.95,a.r));
   if(d<.99999){float l=iz(texture2D(tD,v-vec2(px.x,0.)).r)+iz(texture2D(tD,v+vec2(px.x,0.)).r)-2.*z,u=iz(texture2D(tD,v-vec2(0.,px.y)).r)+iz(texture2D(tD,v+vec2(0.,px.y)).r)-2.*z;float e=smoothstep(.012,.05,max(-l,-u)/z);c.rgb*=1.-.5*e*smoothstep(150.,50.,1./z)*smoothstep(3.,9.,1./z);}
   c.rgb+=uK*a.g;gl_FragColor=c;}`}))}
 quality(hi){const a=this.a.material,b=this.b.material;a.defines.AO_N=hi?14:8;a.defines.SH_N=hi?22:12;b.defines.UP=hi?4:3;a.needsUpdate=b.needsUpdate=true}
 setSize(w,h){this.half.setSize(w>>1,h>>1);this.u.uR.value.set(w>>1,h>>1);this.c.uR.value.set(w,h)}
 render(r,wr,rd){this.u.tD.value=msrt.depthTexture;this.u.uIP.value.copy(camera.projectionMatrixInverse);this.u.uP.value.copy(camera.projectionMatrix);const s=_v.copy(SKYSUN).multiplyScalar(500).add(camera.position),f=camera.getWorldDirection(_a).dot(SKYSUN);s.project(camera);this.u.uS.value.set(s.x*.5+.5,s.y*.5+.5,step(.1,.5,f));r.setRenderTarget(this.half);this.a.render(r);this.c.tC.value=msrt.texture;r.setRenderTarget(this.renderToScreen?null:wr);this.b.render(r)}}
// Only the scene itself is multisampled: it draws into `msrt`, resolves once, and every later pass works on plain targets.
const msrt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:2,depthTexture:new THREE.DepthTexture(4,4)}),comp=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}));
const lit=new LitPass(),base=new RenderPass(scene,camera),draw=base.render.bind(base);base.render=(r,wr,rd,...a)=>draw(r,wr,lit.enabled?msrt:rd,...a);base.setSize=(w,h)=>msrt.setSize(w,h);comp.addPass(base);comp.addPass(lit);const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.42,.5,1.0);{const s=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>s(w>>1,h>>1)}comp.addPass(bloom);comp.addPass(new OutputPass());
const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},uC:{value:new THREE.Vector2(.5,.5)},uAb:{value:0},uB:{value:0},uL:{value:0},uF:{value:0},uI:{value:0},uV:{value:0},uT:{value:0},uAs:{value:1.7},uD:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 uC;uniform float uAb,uB,uL,uF,uI,uV,uT,uAs,uD;${NOISE}
 void main(){vec2 d=v-uC;vec3 c=vec3(0.);if(uB+uAb>.003){for(int i=0;i<7;i++){float k=float(i)/6.;float s=1.-uB*.16*k;vec2 o=d*uAb*.022*(k+.3);c+=vec3(texture2D(tDiffuse,uC+d*s+o).r,texture2D(tDiffuse,uC+d*s).g,texture2D(tDiffuse,uC+d*s-o).b);}c/=7.;}else c=texture2D(tDiffuse,v).rgb;
 vec2 q=d*vec2(uAs,1.);float r=length(q),a=atan(q.y,q.x);if(uL>.01){float n=n3(vec3(cos(a)*26.,sin(a)*26.,floor(uT*18.)*3.));float l=smoothstep(.7,.86,n)*smoothstep(.36,.95,r+.12*n);c=mix(c,vec3(1.,.96,.86),l*uL*.75);}
 float g=dot(c,vec3(.3,.6,.1));if(uI>.01){float sc=a/6.28318*22.,id=floor(sc),h=h3(vec3(id+11.,uV*5.+2.,3.)),lc=abs(fract(sc)-.5)*2.;
  vec3 lo=vec3(.03,.17,.19),md=uV>.5?vec3(.93,.40,.13):vec3(.16,.56,.50),hi=uV>.5?vec3(1.,.74,.36):vec3(.60,.91,.78),cr=vec3(1.,.95,.84);
  vec3 pp=g<.24?lo:g<.5?md:g<.74?hi:cr;float len=.16+.62*h*h,sh=len*(1.-lc);float kt=r<.5*len?r*1.1:len-r;if(kt>0.&&lc<kt/len*1.5&&r<len)pp=mod(id,3.)<.5?vec3(1.,.18,.5):mod(id,3.)<1.5?cr:uV>.5?vec3(.16,.56,.50):vec3(.96,.48,.16);if(r<.055)pp=cr;c=mix(c,pp,uI);}
 c=mix(vec3(g),c,1.08);c*=1.-.34*smoothstep(.55,1.15,length((v-.5)*vec2(uAs*.75,1.1)*1.35));c+=(h3(vec3(v*vec2(1920.,1080.),fract(uT)*91.))-.5)*.025;c=mix(c,vec3(1.,.96,.86),uF);c*=1.-uD;gl_FragColor=vec4(c,1.);}`});
comp.addPass(fin);

export {comp,msrt,lit,fin,bloom};
