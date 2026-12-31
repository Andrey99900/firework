// Dauerläufer: hält ein Spiel offen und nimmt Befehle über HTTP an (spart den Neustart bei jedem Bild)
import http from 'http'; import {game} from './shot.mjs';
const port=+process.argv[2]||7301, w=+process.argv[3]||1280, h=+process.argv[4]||720, store=process.argv[5]?JSON.parse(process.argv[5]):null; let g=null, busy=Promise.resolve();
const start=async()=>{if(g)await g.close().catch(()=>{});const t=Date.now();g=await game({w,h,store,ms:120000});await g.ev("clearBuilt();$('#meldungen').replaceChildren();SET.shake=false;SET.autoRes=false;1");return 'bereit '+(Date.now()-t)+' ms '+g.errs.join('\n').slice(0,3000);};
const tu={start,ev:async c=>{const r=await g.ev(c);const e=g.errs.splice(0).join('\n---\n').slice(0,4000);return (typeof r==='string'?r:JSON.stringify(r))+(e?'\nFEHLER '+e:'');},
 run:async c=>{const [n,d]=c.split(' ');await g.run(+n,d?+d:1/60);return 'ok';},
 shot:async c=>{const i=c.indexOf('|'),n=(i<0?c:c.slice(0,i)).trim(),e=i<0?'':c.slice(i+1);const t=Date.now();if(e)await g.ev(e+';1');await g.run(3);await g.shot(n);const q=g.errs.splice(0).join('\n---\n').slice(0,4000);return n+' '+(Date.now()-t)+' ms'+(q?'\nFEHLER '+q:'');},
 js:async c=>{const r=await g.ev(c);return JSON.stringify({r:r===undefined?null:r,e:g.errs.splice(0).join('\n---\n').slice(0,4000)});},
 ende:async()=>{await g.close();setTimeout(()=>process.exit(0),100);return 'aus';}};
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{const k=q.url.slice(1);busy=busy.then(async()=>{let o;try{o=await tu[k](b);}catch(e){o='FEHLER '+(e.stack||e).toString().slice(0,1500);}r.end(o+'\n');});});}).listen(port,()=>console.log('lauscht',port));
