import {game} from './shot.mjs';
const k=process.argv[2],g=await game({w:1120,h:630}),{ev,run,shot}=g; await ev("clearBuilt();$('#meldungen').replaceChildren();setTool('greif',true);SET.shake=false;1");
const at=(x,y,z,yaw,pitch,fov=75)=>ev(`Object.assign(PL,{x:${x},y:${y},z:${z},yaw:${yaw},pitch:${pitch},vx:0,vy:0,vz:0,fly:${y>0}});SET.fov=${fov};1`);
if(k==='teile'){ // alle Körperteile nebeneinander, im Flug eingefroren
  await ev("setTime('tag');Npcs.forEach(n=>{n.home=[60,60];n.x=60;n.z=60});1");
  await ev("window.TT=[];Object.keys(TEILE).forEach((k,i)=>{const c=[.35,.08,.1],s=[.8,.55,.42],t=Teile.neu(k,-1.75+(i%6)*.7,1.0+(i<6?1.05:i<12?.42:-.15),-22.6,0,0,0,{c:k==='kopf'||k==='finger'?s:c,c2:k==='kopf'?[.2,.1,.05]:[.05,.05,.06],q:new Quaternion().setFromEuler(new THREE.Euler(-.35,.5,.12)),blut:.4,trail:0});t.body.wx=t.body.wy=t.body.wz=0;t.body.off=true;t.body.held=true;TT.push(t)});1");
  await at(0,.0,-20.6,0,-.09,62);await run(4);await ev("TT.forEach(t=>{t.b.put(t.slot,t.body)});1");await shot('w-teile1');
  await ev("TT.forEach(t=>{t.body.setQ(new Quaternion().setFromEuler(new THREE.Euler(.95,.5,.12)));t.b.put(t.slot,t.body)});1");await run(1);await shot('w-teile2');
}
if(k==='npc'){ // Verletzte nebeneinander
  await ev("setTime('daemmer');1");await run(10);
  await ev("{const L=Npcs.slice(0,7);L.forEach((n,i)=>{n.x=-2.7+i*.9;n.z=-22.4;n.home=[n.x,n.z];n.yaw=0;n.state='watch';n.t=-50;n.spark=false;n.g.q=0});window.L_=L;Npcs.slice(7).forEach(n=>{n.x=60;n.z=60;n.home=[60,60];n.t=-90});}1");
  await at(0,0,-19.4,0,-.06,66);await run(30);await shot('w-npc0');
  await ev("{const L=L_;L[0].ab(0,2,L[0].x-1,1,L[0].z,1);L[1].ab(1,1,L[1].x+1,1,L[1].z,1);L[2].ab(0,0,L[2].x-1,1,L[2].z,1);L[3].splitter(3,L[3].x,1,L[3].z+1);L[3].g.char=.5;L[3].flecken();L[4].ab(1,2,L[4].x+1,1,L[4].z,1);L[4].ab(0,1,L[4].x+1,1,L[4].z,1);L[5].ab(4,0,L[5].x,1.6,L[5].z+1,1);L[6].anzuenden(9);L.forEach(n=>{if(!n.g.tot&&n!==L[6]){n.state='watch';n.t=-50}});}1");
  await run(12);await shot('w-npc1');await run(45);await shot('w-npc2');await run(120);await shot('w-npc3');
}
if(k==='lieg'){
  await ev("setTime('daemmer');1");await run(10);
  await ev("{const L=Npcs.slice(0,5);L.forEach((n,i)=>{n.x=-2.6+i*1.3;n.z=-22.2-(i%2)*.8;n.home=[n.x,n.z];n.yaw=Math.PI*(i%2);n.state='watch';n.t=-50;n.spark=false});window.L_=L;Npcs.slice(5).forEach(n=>{n.x=60;n.z=60;n.home=[60,60];n.t=-90});L[0].ab(2,1,L[0].x-1,.2,L[0].z,1);L[1].ab(3,0,L[1].x+1,.3,L[1].z,1);L[2].ab(2,1,L[2].x-1,.2,L[2].z,1);L[2].ab(3,1,L[2].x,.2,L[2].z+1,1);L[3].stirb('Test');L[4].ab(1,0,L[4].x+1,1,L[4].z,1);L[4].fly(0,1,3)}1");
  await at(0,.9,-18.9,0,-.36,66);await run(60);await shot('w-lieg1');await run(150);await shot('w-lieg2');await run(260);await shot('w-lieg3');console.log(JSON.stringify(await ev("L_.map(n=>[n.name,n.state,+n.g.blut.toFixed(2),n.g.tot])")));
}
if(k==='tnt'){
  await ev("setTime('daemmer');1");await run(10);await ev("{const L=Npcs.slice(0,10);L.forEach((n,i)=>{const a=i*.63,r=1.2+(i%5)*.75;n.x=Math.sin(a)*r;n.z=-27+Math.cos(a)*r*.8;n.home=[n.x,n.z];n.state='watch';n.t=-50});window.L_=L}1");
  await at(0,1.1,-19,0,-.16,72);await run(20);await shot('w-tnt0');await ev("boom(0,.4,-27,6,{});1");await run(7);await shot('w-tnt1');await run(16);await shot('w-tnt2');await run(60);await shot('w-tnt3');await run(260);await shot('w-tnt4');console.log(JSON.stringify(await ev("[L_.map(n=>[n.name,n.state,+n.g.blut.toFixed(2),n.g.tot,n.g.s.join('')]),Teile.L.length,stats.wund,stats.tot]")));
}
await g.end();
