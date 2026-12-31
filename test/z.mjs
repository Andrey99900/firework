// Nahaufnahmen der Ich-Hand ohne Anzeigen
import {game} from './shot.mjs';
const k=process.argv[2]||'arm',g=await game({w:1200,h:800}),{ev,run,shot}=g; await ev("clearBuilt();$('#meldungen').replaceChildren();SET.shake=false;setTime('daemmer');G.hud=true;document.body.classList.add('tot');PL.pitch=-.12;1");
if(k==='arm'){
  await ev("setItem('schlag');1");await run(20);await ev("ICH.ab(0,2,PL.x+.2,1.4,PL.z-.5,1);G.scale=G.scaleGoal=1;ICH.lupe=0;1");await run(75);await shot('z1');await ev("Linse.clear();1");await run(50);await shot('z2');
  await ev("ICH.verbinde();1");await run(80);await ev("VS[0].schau=3;1");await run(60);await shot('z3');await ev("ICH.verbinde();setTool('greif',true);1");await run(60);await shot('z4');
}
if(k==='hand'){
  for(const [t,n] of [['greif','z5'],['zuend','z6']]){await ev(`setTool('${t}',true);1`);await run(40);await shot(n);}await ev("setItem('schlag');1");await run(40);await shot('z7');
  await ev("ICH.finger(0,2,PL.x+.2,1.4,PL.z-.5);setTool('greif',true);1");await run(40);await ev("Linse.clear();1");await run(4);await shot('z8');
}
if(k==='bein'){
  await ev("setTool('greif',true);ICH.ab(2,1,PL.x+.4,.2,PL.z-.3,1);G.scale=G.scaleGoal=1;ICH.lupe=0;1");await run(95);await shot('zb1');await ev("Linse.clear();PL.pitch=-.8;1");await run(120);await shot('zb2');await ev("ICH.verbinde();1");await run(100);await shot('zb3');await ev("ICH.ab(3,0,PL.x-.4,.2,PL.z-.3,1);G.scale=G.scaleGoal=1;ICH.lupe=0;1");await run(110);await shot('zb4');
}
await g.end();
