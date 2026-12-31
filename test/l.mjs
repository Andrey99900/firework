import {game} from './shot.mjs';
const g=await game({w:900,h:640}),{ev,run,shot}=g;await ev("clearBuilt();$('#meldungen').replaceChildren();setTool('greif',true);SET.shake=false;setTime('tag');Npcs.slice(1).forEach(n=>{n.x=60;n.z=60;n.home=[60,60];n.t=-90});window.N=Npcs[0];Object.assign(N,{x:0,z:-23,home:[0,-23],yaw:0,state:'watch',t:-50,spark:false});document.body.classList.add('tot');1");
await run(3);await ev("N.ab(2,1,-1,.2,-23,1);1");
const cam=(yaw,d,h)=>ev(`{const b=N.body||N,y=${yaw};Object.assign(PL,{x:b.x+Math.sin(y)*${d},y:${h},z:b.z+Math.cos(y)*${d},yaw:y,pitch:-Math.atan2(${h}+1.6-.3,${d}),vx:0,vy:0,vz:0,fly:true});SET.fov=55;VM.visible=false}1`);
for(const n of [60,200,420]){await run(n===60?60:n===200?140:220);for(const [i,y] of [[0,0],[1,2.1],[2,4.2]]){await cam(y,2.2,.2);await run(1);await shot(`l-${n}-${i}`);}console.log(JSON.stringify(await ev("[N.state,N.g.s.join(''),N.g.blut,N.body?[N.body.x,N.body.y,N.body.z,...N.body.r].map(v=>+v.toFixed(2)):[N.x,N.y,N.z,N.yaw]]")));}
await g.end();
