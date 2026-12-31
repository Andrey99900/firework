// Musik abschnittsweise offline rendern: Pegel, Übersteuern, NaN
import {game} from './shot.mjs';
const [a,b]=process.argv.slice(2).map(Number),L=9,g=await game({w:200,h:120,play:false});
for(let s=a;s<b;s+=L){const r=await g.p.evaluate(([s,L])=>window.__ev(`(async()=>{const S=22050,c=new OfflineAudioContext(2,S*(${L}+1),S),m=mkMusic(c,c.destination);m.sched(-${s}+1,(${s}+${L})/SPB);const t=performance.now(),b=await c.startRendering();let pk=0,nan=0,clip=0,q=0;for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=S;i<d.length;i++){const v=d[i];if(v!==v)nan++;const x=Math.abs(v);if(x>pk)pk=x;if(x>1)clip++;q+=v*v;}}return ['ab '+${s}+' s','Spitze',pk.toFixed(2),'RMS',Math.sqrt(q/(2*S*${L})).toFixed(3),'NaN',nan,'über 1',clip,Math.round(performance.now()-t)+' ms'].join(' ')})()`),[s,L]).catch(e=>'Fehler '+e.message.slice(0,300));console.log(r);}
await g.end();
