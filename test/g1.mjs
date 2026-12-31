import {open,ready} from './shot.mjs';
const W=+process.argv[2]||1280,H=+process.argv[3]||720,out=process.argv[4]||'m1';
const t=Date.now(),{b,p,errs,close}=await open(process.env.GROSS?'test/game.html':'test/game-k.html',{w:W,h:H,mobile:process.argv[5]==='m'});
await p.evaluate(()=>{window.__manual=true;const L=window.__log=[],o=window.__boot.p,t0=performance.now();window.__boot.p=function(v,t){L.push([(performance.now()-t0|0),v.toFixed(2),t]);return o.call(this,v,t)}});
const ok=await ready(p,errs,'()=>window.__ready||window.__boot.dead',58000); console.log('bereit',ok,((Date.now()-t)/1000).toFixed(1)+'s');
const L=await p.evaluate(()=>window.__log);let lt='';console.log(L.filter(e=>{const k=e[2]!==lt;lt=e[2];return k}).map(e=>e.join(' ')).join('\n'));
if(ok&&!errs.length){const r=await p.evaluate(()=>{const t=performance.now();window.__run(30);const a=performance.now();window.__draw();return [a-t,performance.now()-a,__ev('[Ents.length,PH.all.length,Npcs.length,Houses.length,PH.active]')]});console.log(JSON.stringify(r));await p.screenshot({path:`test/${out}.png`});}
console.log(errs.slice(0,6).join('\n---\n')); await close();
