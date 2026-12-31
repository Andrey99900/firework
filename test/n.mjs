// Verletzungen im Zusammenspiel
import {game} from './shot.mjs';
const k=process.argv[2],g=await game({w:1120,h:630}),{ev,run,shot}=g; await ev("clearBuilt();$('#meldungen').replaceChildren();setTool('greif',true);SET.shake=false;setTime('daemmer');1");
const allein=n=>ev(`{Npcs.slice(${n}).forEach(n=>{n.x=60;n.z=60;n.home=[60,60];n.t=-90});window.N=Npcs.slice(0,${n});1}`);
const st=()=>ev("N.map(n=>[n.name,n.state,+n.g.blut.toFixed(2),n.g.s.join(''),n.g.v.join(''),n.g.tot?1:0])").then(r=>console.log(JSON.stringify(r)));
const cam=(x,y,z,yaw,pitch,fov=70)=>ev(`Object.assign(PL,{x:${x},y:${y},z:${z},yaw:${yaw},pitch:${pitch},vx:0,vy:0,vz:0,fly:true});SET.fov=${fov};document.body.classList.add('tot');1`);
if(k==='geschenk'){
  await allein(3);await ev("{N.forEach((n,i)=>{n.x=-1+i*1.4;n.z=-22;n.home=[n.x,n.z];n.yaw=0;n.state='watch';n.t=-50;n.spark=false});setItem('schlag');PL.x=-1;PL.z=-19.4;PL.pitch=-.12;1}");await run(12);await shot('n-ge0');await ev("primary(true);primary(false);1");await run(40);await st();console.log(await ev("[Aim.npc&&Aim.npc.name,N[0].hat&&N[0].hat.def.id,$('#hinweis').textContent]"));await shot('n-ge1');
  await ev("igniteAim();1");await run(60);await shot('n-ge2');for(let i=0;i<200;i++){await run(1);if(await ev("N[0].g.s[1]<3||N[0].g.tot")){console.log('Knall',i);break;}}await run(4);await shot('n-ge3');await run(60);await shot('n-ge4');await st();
  await ev("PL.x=N[0].x;PL.z=N[0].z+1.6;PL.pitch=-.3;1");await run(4);await ev("ICH.verbinde();1");await run(30);await st();await shot('n-ge5');
}
if(k==='lieg'){
  await allein(5);await ev("{N.forEach((n,i)=>{n.x=-2.6+i*1.3;n.z=-22.2-(i%2)*.8;n.home=[n.x,n.z];n.yaw=Math.PI*(i%2);n.state='watch';n.t=-50;n.spark=false});N[0].ab(2,1,N[0].x-1,.2,N[0].z,1);N[1].ab(3,0,N[1].x+1,.3,N[1].z,1);N[2].ab(2,1,N[2].x-1,.2,N[2].z,1);N[2].ab(3,1,N[2].x,.2,N[2].z+1,1);N[3].stirb('Test');N[4].ab(1,0,N[4].x+1,1,N[4].z,1);1}");
  await run(200);for(let i=0;i<5;i++){const [x,z]=await ev(`{const n=N[${i}],b=n.body||n;[b.x,b.z]}`);await cam(x+.9,.2,z+1.5,.55,-.75,58);await run(3);await shot('n-li'+i);await run(40);}await st();
}
if(k==='brand'){
  await allein(4);await ev("{N.forEach((n,i)=>{n.x=-2+i*1.4;n.z=-23;n.home=[n.x,n.z];n.yaw=0;n.state='watch';n.t=-50;n.spark=false});N[0].anzuenden(8);N[1].splitter(4,N[1].x,1.2,N[1].z+1);N[2].state='kotzt';N[2].t=0;1}");await cam(0,.1,-19.8,0,-.12,60);await run(50);await shot('n-br0');await run(100);await shot('n-br1');await run(220);await shot('n-br2');await st();await run(200);await st();
}
if(k==='sani'){
  await ev("{window.N=[Npcs[0],Npcs[5]];Npcs.forEach(n=>{if(!N.includes(n)){n.x=60;n.z=60;n.home=[60,60];n.t=-90}});N[0].x=0;N[0].z=-23;N[0].home=[0,-23];N[1].x=3.5;N[1].z=-23;N[1].home=[3.5,-23];N[0].ab(1,1,1,1,-23,1);N[0].ab(2,1,-1,.3,-23,1);1}");await cam(.6,.1,-20.6,.1,-.35,60);for(let i=0;i<4;i++){await run(110);await shot('n-sa'+i);}await st();
}
await g.end();
