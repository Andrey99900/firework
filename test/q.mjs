import {game} from './shot.mjs';
const g=await game({w:800,h:500}),{ev,run,shot}=g;await ev("clearBuilt();SET.shake=false;setTime('tag');Npcs.forEach(n=>{n.x=70;n.z=70;n.home=[70,70];n.t=-900});1");
await ev("ICH.ab(3,0,PL.x-.4,.2,PL.z-.3,1);G.scale=G.scaleGoal=1;ICH.lupe=0;ICH.blut=.46;1");for(let i=0;i<60;i++){await run(10);if(await ev("!!ICH.tot"))break;}
const inf=()=>ev("(()=>{const n=ICH.tot.n;return n?[n.state,!!n.body,n.g.char,n.g.blut,n.g.tot,n.g.s.join(''),JSON.stringify(n.col),n.y,n.fall]:0})()").then(r=>console.log(JSON.stringify(r)));
await run(6);await inf();for(const i of [0,1,2,3]){await run(50);await shot('q'+i);}await inf();await g.end();
