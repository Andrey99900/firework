import {game} from './shot.mjs';
const g=await game();
await g.ev("setTime('tag');clearBuilt();1");
for(const [c,n] of [['fontaenen|boeller|verboten','c4'],['deko','c5']]){
 await g.ev(`clearBuilt();{const C='${c}'.split('|');let r=0;const deko=${n==='c5'};let x=-7,z=-27;for(const d of [...DEFS.values()].filter(d=>C.includes(d.cat)&&!d.hidden)){const w=Math.max(d.half[0],.25)*2+.35;if(x+w>7){x=-7;z-=deko?4.6:2.2;}spawn(d.id,x+w/2,d.half[1]+.02,z,Math.PI,{sleep:true});x+=w;}}PL.x=0;PL.z=deko=${n==='c5'}?-16:-20;PL.pitch=-.12;PL.yaw=0;SET.fov=68;setTool('greif',true);1`.replace('PL.z=deko=','PL.z='));
 await g.run(6);await g.shot(n);}
await g.end();
