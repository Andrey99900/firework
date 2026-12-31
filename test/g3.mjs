import {open,ready} from './shot.mjs';import fs from 'fs';
let h=fs.readFileSync('test/game.html','utf8');const i=h.indexOf('async function boot()'),j=h.indexOf('function start(data)');let bt=h.slice(i,j);
bt=bt.replace(/((?:[A-Z]\w+\.init|[A-Z]\w+\.build|build\w+|resize|Water\.quality|placeProps|npcInit|vmInit|setTime|ghostFor|vmSwitch|step|renderFrame)\((?:true|SET\.time|T_\.item|1 \/ 60)?\));(?! \})/g,(m,a)=>`${a};await __t(${JSON.stringify(a)});`);
h=h.slice(0,i)+bt+h.slice(j);h=h.replace("const BOOT = window.__boot;","const BOOT = window.__boot;const __L=window.__log=[];let __z=performance.now();const __t=async n=>{const a=performance.now();for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));const t=performance.now();__L.push([n,Math.round(a-__z),Math.round(t-a)]);__z=t;};");
fs.writeFileSync('test/game3.html',h);
const {b,p,errs,close}=await open('test/game3.html',{w:640,h:360});await p.evaluate(()=>{window.__manual=true});
const ok=await ready(p,errs,'()=>window.__ready||window.__boot.dead',58000);console.log(ok,JSON.stringify((await p.evaluate(()=>window.__log)).filter(e=>e[1]+e[2]>100)));console.log(errs.join('\n'));await close();
