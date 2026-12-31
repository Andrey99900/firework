import {game} from './shot.mjs';
const bars=process.argv[2].split(',').map(Number),g=await game({w:960,h:540,play:false}),{ev,run,shot}=g;
await ev("Snd.start=()=>{};Show.start();1");const spb=60/128;
for(const b of bars){const T=b*4*spb;await ev(`(()=>{const t=${T}-4.2;if(t>Show.t){Show.t=t;Show.t0=null;Show.said=99;Show.real=20;while(Show.pi<Show.plan.length&&Show.plan[Show.pi].t<t)Show.pi++;}for(const k in POOLS)POOLS[k].d.fill(0);return 1})()`);
 const t0=Date.now();const c=await ev(`(()=>{let n=0,m=0;while(Show.t<${T}&&n<4000){const a=performance.now();step(1/40);m=Math.max(m,performance.now()-a);n++}return [n,Show.t.toFixed(2),m.toFixed(1),LM.list.length,Shots.list.length,POOLS.S.used,POOLS.T.used,POOLS.M.used]})()`);console.log('Takt',b,JSON.stringify(c),((Date.now()-t0)/c[0]).toFixed(1)+' ms/Bild');await shot('show-'+b);}
await g.end();
