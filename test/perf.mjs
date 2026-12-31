// Rechenzeit pro Bild ohne Grafikkarte: Dorf voll Verletzter, viele Teile
import {game} from './shot.mjs';
const g=await game({w:480,h:270}),{ev,run,shot}=g;await ev("clearBuilt();SET.shake=false;1");
const mess=n=>ev(`(()=>{const T=[];for(let i=0;i<${n};i++){const a=performance.now();step(1/60);T.push(performance.now()-a)}T.sort((a,b)=>a-b);return 'Mittel '+(T.reduce((a,b)=>a+b)/T.length).toFixed(2)+' ms, 95 % '+T[T.length*.95|0].toFixed(2)+', längstes '+T[T.length-1].toFixed(1)+', Teile '+Teile.L.length+', Tropfen '+POOLS.B.used+', Flecken '+POOLS.D.used+', Körper '+PH.all.length})()`);
console.log('ruhig      ',await mess(200));
await ev("Npcs.slice(0,24).forEach((n,i)=>{n.x=-6+(i%8)*1.7;n.z=-30+(i/8|0)*1.7;n.home=[n.x,n.z];n.state='watch';n.t=-60});1");await run(5);
await ev("Npcs.slice(0,24).forEach((n,i)=>{const k=i%6;if(k<4)n.ab(k,1,n.x+.3,1,n.z+.3,1.2);else if(k===4)n.anzuenden(9);else n.splitter(5,n.x+1,1,n.z)});1");console.log('24 Verletzte',await mess(240));
await ev("for(let i=0;i<4;i++)boom(-5+i*3.4,.4,-28.5,5,{});1");console.log('4 x TNT     ',await mess(240));console.log('danach      ',await mess(240));
await ev("clearBuilt();resetWorld(false);for(let i=0;i<14;i++)spawn('welt',-9+(i%7)*3,.4,-40+(i/7|0)*3,0);1");await run(5);await ev("Ents.filter(e=>!e.world).forEach((e,i)=>e.ignite(false,.1+i*.05));1");console.log('14 Verbünde ',await mess(300));
await g.end();
