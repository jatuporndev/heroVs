import {build} from './sdf.js';
onmessage=e=>{const{id,job}=e.data,r=build(job);postMessage({id,r},Object.values(r).filter(Boolean).map(a=>a.buffer))};
