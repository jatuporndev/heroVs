import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {EN} from '../src/en.js';import {COMBOS} from '../src/sim/moves.js';import {LEVELS} from '../src/sim/bot.js';import {STEPS} from '../src/tutorial.js';
const TH=/[\u0E00-\u0E7F]/,KEEP=new Set(['ไทย','เลือกภาษา']);
test('every Thai string has an English one',()=>{const all=[...STEPS.flatMap(s=>[s.t,s.s]),...Object.values(LEVELS).map(l=>l.name),...Object.values(COMBOS).flatMap(c=>[c.style,...c.list.map(l=>l[1])])];
 for(const f of['main.js','ui/ui.js']){const src=readFileSync(new URL('../src/'+f,import.meta.url),'utf8');for(const[,s]of src.matchAll(/'([^'\n`]*[\u0E00-\u0E7F][^'\n`]*)'/g))all.push(s);for(const[,s]of src.matchAll(/(?:>|\})([^<>`{}$'"\n]*[\u0E00-\u0E7F][^<>`{}$'"\n]*)(?=<|`)/g))all.push(s.trim());for(const[,s]of src.matchAll(/(?:data-tip|aria-label|placeholder)="([^"]*)"/g))if(TH.test(s))all.push(s)}
 const miss=[...new Set(all)].filter(s=>!EN[s]&&!KEEP.has(s)&&!s.includes('${')&&!Object.keys(EN).some(k=>k.includes('<')&&k.includes(s)));assert.deepEqual(miss,[]);for(const v of Object.values(EN))assert.ok(!TH.test(v),v);assert.ok(all.length>150)});
