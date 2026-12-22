// One player's input for one tick is a single integer: 9 button bits + a direction (0 = none, 1..32 = world angle sector).
// That is all an online match has to send.
export const BTN={L:1,H:2,S:4,U:8,G:16,J:32,D:64,C:128,T:256};
export const pack=(b,d)=>b|(d<<9),btns=i=>i&511,dirOf=i=>i>>9;
// Sector -> unit vector, rounded so every machine gets the same numbers.
const r6=x=>Math.round(x*1e6)/1e6;
export const DIRS=[[0,0]];
for(let i=0;i<32;i++){const a=i*Math.PI/16;DIRS.push([r6(Math.cos(a)),r6(Math.sin(a))])}
export const vecToDir=(x,z)=>{if(x*x+z*z<1e-6)return 0;return 1+((Math.round(Math.atan2(z,x)/(Math.PI/16))+32)%32)};
