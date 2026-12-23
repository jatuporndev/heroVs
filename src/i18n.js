// Thai is written in the source; English is looked up here. t() is for text made on the fly, translate() for static markup.
import {EN} from './en.js';
let lang='th';
export const t=s=>lang==='en'?EN[s]??s:s;
const orig=new WeakMap(),TH=/[\u0E00-\u0E7F]/,ATTR=['aria-label','placeholder'];
export function translate(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){if(n.parentNode.closest?.('kbd,#touch'))continue;const o=orig.get(n);if(o==null&&!TH.test(n.data))continue;const s=o&&(TH.test(n.data)?n.data:o)||n.data;orig.set(n,s);const k=s.trim();n.data=s.replace(k,t(k))}
 for(const a of ATTR)for(const e of root.querySelectorAll(`[${a}]`)){const m=e['_'+a]??=e.getAttribute(a);e.setAttribute(a,t(m))}}
export const setLang=l=>{lang=l==='en'?'en':'th';document.documentElement.lang=lang};
export const guess=()=>/^th/i.test(navigator.language||'')?'th':'en';
