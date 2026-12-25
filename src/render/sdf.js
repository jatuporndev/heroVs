// Smooth-union shapes -> surface nets -> skin weights. Plain numbers in, plain arrays out: runs in sdfworker.js, or here if workers are not to be had.
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
/* a part: a,e ends; n,l2 the way between them; ra,rb radii; r3 half-axes with qi the inverse turn; k how softly it joins; bone, col */
function field(prims){return(x,y,z)=>{let d=1e9;for(const q of prims){let e;const dx=x-q.a[0],dy=y-q.a[1],dz=z-q.a[2];
  if(q.r3){const[i,j,k,w]=q.qi,tx=2*(j*dz-k*dy),ty=2*(k*dx-i*dz),tz=2*(i*dy-j*dx),a=(dx+w*tx+j*tz-k*ty)/q.r3[0],b=(dy+w*ty+k*tx-i*tz)/q.r3[1],c=(dz+w*tz+i*ty-j*tx)/q.r3[2],k0=Math.sqrt(a*a+b*b+c*c),A=a/q.r3[0],B=b/q.r3[1],C=c/q.r3[2],k1=Math.sqrt(A*A+B*B+C*C);e=k1<1e-6?-Math.min(...q.r3):k0*(k0-1)/k1}
  else{const h=q.l2?clamp((dx*q.n[0]+dy*q.n[1]+dz*q.n[2])/q.l2):0,ex=dx-q.n[0]*h,ey=dy-q.n[1]*h,ez=dz-q.n[2]*h;e=Math.sqrt(ex*ex+ey*ey+ez*ez)-(q.ra+(q.rb-q.ra)*h)}
  q.d=e;const k=q.k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}return d}}
/* fit: slide every vertex on to the true surface, which takes the grid's wobble out of the outline */
export function build({prims,cell,skin,sigma,fit}){
 const L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9];for(const q of prims){const r=Math.max(q.ra,q.rb||0)+cell*3;for(const p of[q.a,q.e])for(let c=0;c<3;c++){L[c]=Math.min(L[c],p[c]-r);H[c]=Math.max(H[c],p[c]+r)}}const lo={x:L[0],y:L[1],z:L[2]},hi={x:H[0],y:H[1],z:H[2]};
 const nx=Math.ceil((hi.x-lo.x)/cell)+1,ny=Math.ceil((hi.y-lo.y)/cell)+1,nz=Math.ceil((hi.z-lo.z)/cell)+1,F=new Float32Array(nx*ny*nz),f=field(prims),I=(x,y,z)=>x+nx*(y+ny*z),S=6,br=S*cell*.9+.05;
 // a part that is nowhere near a block of the grid cannot touch the surface there, so each block only asks its neighbours
 const near=new Map(),bx=Math.ceil(nx/S),by=Math.ceil(ny/S),reach=br+S*cell+Math.max(...prims.map(q=>q.k)),at=(x,y,z)=>near.get(((x-lo.x)/cell/S|0)+bx*(((y-lo.y)/cell/S|0)+by*((z-lo.z)/cell/S|0)))||f;
 for(let z=0;z<nz;z+=S)for(let y=0;y<ny;y+=S)for(let x=0;x<nx;x+=S){const c=f(lo.x+(x+S/2)*cell,lo.y+(y+S/2)*cell,lo.z+(z+S/2)*cell),far=Math.abs(c)>br;let g=f;if(!far){const l=prims.filter(q=>q.d<reach);g=field(l);near.set(x/S+bx*(y/S+by*(z/S)),g)}
  for(let k=z;k<Math.min(z+S,nz);k++)for(let j=y;j<Math.min(y+S,ny);j++)for(let i=x;i<Math.min(x+S,nx);i++)F[I(i,j,k)]=far?c:g(lo.x+i*cell,lo.y+j*cell,lo.z+k*cell)}
 const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[],cr=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],g=new Float32Array(8);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0;for(let c=0;c<8;c++){g[c]=F[I(x+(c&1),y+(c>>1&1),z+(c>>2))];if(g[c]<0)m|=1<<c}if(m===0||m===255)continue;
  let sx=0,sy=0,sz=0,n=0;for(const[a,b]of cr)if((g[a]<0)!==(g[b]<0)){const u=g[a]/(g[a]-g[b]);sx+=lerp(a&1,b&1,u);sy+=lerp(a>>1&1,b>>1&1,u);sz+=lerp(a>>2,b>>2,u);n++}
  vi[I(x,y,z)]=pos.length/3;pos.push(lo.x+(x+sx/n)*cell,lo.y+(y+sy/n)*cell,lo.z+(z+sz/n)*cell)}
 const D=[[1,0,0],[0,1,0],[0,0,1]];
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const a=F[I(x,y,z)]<0;for(let ax=0;ax<3;ax++){const e=D[ax],b=F[I(x+e[0],y+e[1],z+e[2])]<0;if(a===b)continue;const u=D[(ax+1)%3],v=D[(ax+2)%3];
   const q=[[1,1],[0,1],[0,0],[1,0]].map(([s,t])=>vi[I(x-u[0]*s-v[0]*t,y-u[1]*s-v[1]*t,z-u[2]*s-v[2]*t)]);if(!a)q.reverse();idx.push(q[0],q[1],q[2],q[0],q[2],q[3])}}
 for(let k=0;k<fit;k++)for(let i=0,h=cell*.5;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2],f=at(x,y,z),d=f(x,y,z),gx=f(x+h,y,z)-f(x-h,y,z),gy=f(x,y+h,z)-f(x,y-h,z),gz=f(x,y,z+h)-f(x,y,z-h),l=Math.hypot(gx,gy,gz)||1,m=clamp(d,-cell,cell)/l;pos[i]-=gx*m;pos[i+1]-=gy*m;pos[i+2]-=gz*m}
 const N=pos.length/3,nor=new Float32Array(N*3),col=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4),h=cell*.7;
 for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],n=at(x,y,z);const gx=n(x+h,y,z)-n(x-h,y,z),gy=n(x,y+h,z)-n(x,y-h,z),gz=n(x,y,z+h)-n(x,y,z-h),l=Math.hypot(gx,gy,gz)||1;nor[i*3]=gx/l;nor[i*3+1]=gy/l;nor[i*3+2]=gz/l;
  f(x,y,z);let best=prims[0];const bd=new Array(16).fill(9);for(const q of prims){if(q.d<best.d)best=q;if(q.d<bd[q.bone])bd[q.bone]=q.d}col.set(best.col,i*3);
  if(skin){const mn=Math.min(...bd),o=i*4;let s=0;for(let c=0;c<4;c++){let j=0;for(let k=1;k<16;k++)if(bd[k]<bd[j])j=k;si[o+c]=j;s+=sw[o+c]=Math.exp(-(bd[j]-mn)/sigma);bd[j]=1e9}for(let c=0;c<4;c++)sw[o+c]/=s}}
 return{pos:new Float32Array(pos),nor,col,si:skin?si:null,sw:skin?sw:null,idx:new Uint32Array(idx)}}
