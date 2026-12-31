import {game} from './shot.mjs';
const [,, tag, ...w]=process.argv; const g=await game({w:1280,h:720}),{ev,run,shot}=g;
await ev("clearBuilt();$('#meldungen').replaceChildren();SET.shake=false;1");
const V={
 tagmarkt:"setTime('tag');PL.x=-8;PL.z=6;PL.yaw=Math.PI;PL.pitch=.02",
 tagstr:"setTime('tag');PL.x=-20;PL.z=-9;PL.yaw=Math.PI/2+.25;PL.pitch=.0",
 taghaus:"setTime('tag');PL.x=-62;PL.z=-6;PL.yaw=Math.PI+.35;PL.pitch=.1",
 nachtmarkt:"setTime('nacht');PL.x=-8;PL.z=6;PL.yaw=Math.PI;PL.pitch=.02",
 daemwiese:"setTime('daemmerung');PL.x=0;PL.z=-14;PL.yaw=0;PL.pitch=.05",
 tagwiese:"setTime('tag');PL.x=0;PL.z=-14;PL.yaw=.5;PL.pitch=.05"};
for(const k of w){const t=Date.now();await ev(V[k]+";PL.y=0;1");await run(20);await shot('ist-'+k);console.log(k,Date.now()-t,'ms');}
await g.end();
