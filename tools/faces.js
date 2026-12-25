/* The portraits on the character screen, as files in public/faces. Take them again whenever a hero's looks change:
   run the dev server, open the game, wait for the menu, then in the console:  (await import('/tools/faces.js')).default() */
export default async function(save=true){const R=__game.R;await R.need(Object.keys(R.debug.A));const all=R.faces(),o={};for(const k in all){const i=new Image();i.src=all[k];await i.decode();const c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(i,0,0,512,512);o[k]=c.toDataURL('image/webp',.82);
 if(save){const a=document.createElement('a');a.href=o[k];a.download=k+'.webp';a.click();await new Promise(r=>setTimeout(r,250))}}return o}
