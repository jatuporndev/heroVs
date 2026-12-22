// Player names: what other people see online. Pure, so the same rules run in tests.
const WORDS=['Comet','Ember','Vandal','Bolt','Mango','Falcon','Rogue','Nova','Tiger','Cobra','Turbo','Blitz','Panda','Onyx','Rocket','Viper','Ronin','Havoc','Jolt','Mochi'];
export const MAX=12;
export const clean=s=>[...String(s??'').normalize('NFC').replace(/[\p{C}<>]/gu,'').replace(/(\p{M}{2})\p{M}+/gu,'$1').replace(/\s+/g,' ').trim()].slice(0,MAX).join('').trim();
export const randomName=(r=Math.random)=>WORDS[r()*WORDS.length|0]+(10+(r()*90|0));
