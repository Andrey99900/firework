import {game} from './shot.mjs';
const k=process.argv[2],g=await game({w:1120,h:630}),{ev,run,shot}=g; await ev(`clearBuilt();$('#meldungen').replaceChildren();SET.shake=false;setTime('${process.env.ZEIT||'nacht'}');1`);
const st=()=>ev("({s:ICH.s.join(''),f:ICH.f.join(''),v:ICH.v.join(''),p:ICH.p.join(''),blut:+ICH.blut.toFixed(3),q:+ICH.q.toFixed(4),sp:ICH.sp,tot:ICH.tot&&ICH.tot.grund,ha:!!HA.e,akt:ICH.akt(),dmg:stats.dmg|0,scale:+G.scale.toFixed(2)})").then(r=>console.log(JSON.stringify(r)));
if(k==='hand'){
  await ev("setItem('schlag');PL.pitch=-.05;1");await run(30);await shot('p-hand0');await ev("secondary();1");await run(14);await st();await shot('p-hand1');await run(60);await shot('p-hand2');await st();
  for(let i=0;i<240;i++){await run(1);if(await ev("ICH.s[0]<3")){console.log('Knall nach',i);break;}}
  await st();await run(2);await shot('p-hand3');await run(16);await shot('p-hand4');await st();await run(90);await shot('p-hand5');await st();await run(150);await shot('p-hand6');await st();
  await ev("PL.pitch=-.6;1");await run(20);await shot('p-hand7');await ev("PL.pitch=-.05;ICH.verbinde();1");await run(30);await shot('p-hand8');await run(60);await shot('p-hand9');await st();await ev("ICH.verbinde();1");await run(60);await st();
  await ev("ICH.verbinde();1");await run(40);await st();await shot('p-hand10');
}
if(k==='finger'){
  await ev("setItem('piep');PL.pitch=-.05;1");await run(30);await ev("secondary();1");await run(30);await shot('p-fing0');await run(20);await ev("primary(true);primary(false);1");await run(12);await shot('p-fing1');await st();await run(200);
  await ev("secondary();1");for(let i=0;i<260;i++){await run(1);if(await ev("ICH.f[0]<5||ICH.s[0]<3")){console.log('Knall nach',i);break;}}await run(3);await shot('p-fing2');await st();await run(80);await shot('p-fing3');
  await ev("setItem('kubik');1");await run(40);await ev("secondary();1");for(let i=0;i<260;i++){await run(1);if(await ev("ICH.s[0]<3||ICH.tot")){console.log('Knall nach',i);break;}}await run(4);await shot('p-fing4');await st();await run(100);await shot('p-fing5');await st();
  await ev("setItem('schlag');1");await run(30);await shot('p-fing6');await ev("secondary();1");for(let i=0;i<260;i++){await run(1);if(await ev("ICH.s[1]<3||ICH.tot")){console.log('Knall nach',i);break;}}await run(100);await shot('p-fing7');await st();
}
if(k==='tot'){
  await ev("setItem('tnt');PL.pitch=-.1;1");await run(20);await ev("boom(PL.x+.9,.4,PL.z-.9,6,{});1");await run(3);await st();await shot('p-tot0');await run(30);await shot('p-tot1');await run(120);await shot('p-tot2');await run(120);await shot('p-tot3');await st();console.log(await ev("$('#tsinhalt').textContent"));
  await ev("ICH.klick();1");await run(30);await shot('p-tot4');await st();
}
if(k==='bein'){
  await ev("PL.pitch=-.35;ICH.ab(2,1,PL.x+.4,.2,PL.z-.3,1);1");await run(20);await shot('p-bein0');await ev("In.keys.add('KeyW');1");await run(150);await shot('p-bein1');await st();await ev("In.keys.clear();PL.yaw=Math.PI;PL.pitch=-.4;1");await run(20);await shot('p-bein2');
  for(let i=0;i<80;i++){await run(60);if(await ev("!!ICH.tot"))break;if(i===12)await shot('p-bein3');}await st();await run(20);await shot('p-bein4');await run(170);await shot('p-bein5');console.log(await ev("$('#tsinhalt').textContent"));
}
await g.end();
