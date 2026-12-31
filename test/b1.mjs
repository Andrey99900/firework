// jeden Artikel zünden, 14 s simulieren, Fehler und Endzustand prüfen
import {game} from './shot.mjs';
const g=await game({w:480,h:270}); const part=+process.argv[2]||0,of=+process.argv[3]||1;
const ids=(await g.ev("[...DEFS.values()].filter(d=>!['deko','szenen'].includes(d.cat)&&!d.hidden).map(d=>d.id)")).filter((_,i)=>i%of===part);
for(const id of ids){
 const r=await g.ev(`(()=>{clearBuilt();resetWorld(false);stats.dmg=0;PL.x=0;PL.z=-19;PL.y=0;const e=spawn('${id}',0,DEFS.get('${id}').half[1]+.02,-34,0);window.E_=e;const b0=stats.bursts,f0=stats.fired;__run(20);e.ignite(false,.2);const s=[];const t=performance.now();for(let i=0;i<14;i++){__run(60);s.push(e.state[0])}return ['${id}',s.join(''),'Schüsse',stats.fired-f0,'Bursts',stats.bursts-b0,'€',Math.round(stats.dmg),'ms/Schritt',((performance.now()-t)/840).toFixed(2)].join(' ')})()`);
 console.log(r);
}
await g.end();
