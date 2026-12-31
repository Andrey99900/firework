import {game} from './shot.mjs';
const g=await game({w:400,h:300}),{ev}=g;
console.log(JSON.stringify(await ev("[...DEFS.values()].filter(d=>d.kind&&d.mass<16).map(d=>[d.id,d.kind,d.mass,d.half.map(v=>+v.toFixed(3)).join('/'),d.pow||0,d.fuse||0])")));
await g.end();
