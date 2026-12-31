import {game} from './shot.mjs';
const k=process.argv[2],g=await game({w:960,h:600}),{ev,run,shot}=g;await ev("clearBuilt();$('#meldungen').replaceChildren();SET.shake=false;setTime('nacht');document.body.classList.add('tot');1");
if(k==='ich'){await ev("setTool('greif',true);PL.pitch=-.1;ICH.brenne(9);1");for(const i of [0,1,2,3]){await run(i?50:40);await shot('f-ich'+i);}}
if(k==='kette'){await ev("Npcs.forEach(n=>{n.x=70;n.z=70;n.home=[70,70];n.t=-900});setItem('kette');PL.pitch=-.05;1");await run(26);await ev("secondary();1");for(const [n,i] of [[60,0],[110,1],[60,2],[120,3]]){await run(n);await shot('f-kette'+i);}}
if(k==='wand'){ // Blut an Wand und Auto, TNT zwischen Leuten
  await ev("Npcs.forEach((n,i)=>{if(i>5){n.x=70;n.z=70;n.home=[70,70]}else{n.x=-38+(i%3)*1.3;n.z=4+(i/3|0)*1.4;n.home=[n.x,n.z];n.yaw=Math.PI/2}n.state='watch';n.t=-60;n.spark=false});Object.assign(PL,{x:-34,y:1.2,z:13,yaw:.3,pitch:-.12,fly:true});SET.fov=72;VM.visible=false;1");await run(12);await shot('f-wand0');await ev("boom(-37,.4,4.4,5,{});1");await run(8);await shot('f-wand1');await run(40);await shot('f-wand2');await run(150);await shot('f-wand3');}
await g.end();
