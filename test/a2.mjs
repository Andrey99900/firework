import {game} from './shot.mjs';
const g=await game();
await g.ev("setTime('tag');clearBuilt();1");
for(const [c,n] of [['raketen','c1'],['batterien','c2'],['bomben','c3']]){
 await g.ev(`clearBuilt();{const L=[...DEFS.values()].filter(d=>d.cat==='${c}'&&!d.hidden);const N=L.length;let x=-N*.42;L.forEach((d,i)=>{spawn(d.id,x+i*.84,d.half[1]+.02,-27+(i%2)*1.1,Math.PI,{sleep:true})});}PL.x=0;PL.z=-20.2;PL.pitch=-.14;PL.yaw=0;SET.fov=62;setTool('greif',true);1`);
 await g.run(6);await g.shot(n);}
await g.end();
