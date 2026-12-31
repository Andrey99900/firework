import {open,ready} from './shot.mjs';
const {p,errs,close}=await open('test/world.html');
const t0=Date.now();const ok=await ready(p,errs);console.log('bereit',ok,Date.now()-t0,'ms');
if(ok){
 const S=async(n,f)=>{const t=Date.now();await p.evaluate(f);await p.screenshot({path:'test/'+n+'.png'});console.log(n,Date.now()-t,'ms');};
 await S('w1',()=>{K.look(0,1.7,-20,0,.12);K.step(3);K.draw();});
 await S('w2',()=>{K.look(0,1.7,-14,Math.PI,.12);K.step(3);K.draw();});
 await S('w3',()=>{K.look(-60,26,-52,-2.4,-.28);K.step(3);K.draw();});
 console.log(await p.evaluate(()=>JSON.stringify({calls:K.renderer.info.render,mem:K.renderer.info.memory,bodies:K.PH.all.length,houses:K.Houses.length,win:K.Win.list.length,trees:K.Trees.list.length})));
}
console.log(errs.slice(0,6).join('\n').slice(0,5000));
await close();
