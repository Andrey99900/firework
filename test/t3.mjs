import {open,ready} from './shot.mjs';
const which=process.argv[2];
const {p,errs,close}=await open('test/world.html');
if(await ready(p,errs)){
 const S=async(n,f)=>{const t=Date.now();const r=await p.evaluate(f);await p.screenshot({path:'test/'+n+'.png'});console.log(n,Date.now()-t,'ms',r||'');};
 if(which==='a'){
 await S('g1',()=>{K.look(6,1.7,-55,.05,.30);K.draw();K.burst({p:'peonie',c:'rot',c2:'gold',r:38},-55,88,-150);K.step(16);K.burst({p:'kamuro',c:'gold',r:46},25,105,-170);K.step(22);K.burst({p:'chrys',c:'blau',r:34},80,70,-140);K.step(18);K.draw();});
 await S('g2',()=>{K.burst({p:'palme',c:'gold',c2:'rot',r:40},-70,80,-150);K.burst({p:'tausend',c:'bunt',r:40},20,110,-190);K.step(85);K.draw();});
 }else{
 await S('g3',()=>{K.look(0,2.2,-14,Math.PI,.05);K.draw();K.boom(-8,.4,6,5,{});K.step(9);K.draw();});
 await S('g4',()=>{K.step(16);K.draw();});
 await S('g5',()=>{K.look(-14,1.7,14,2.4,-.15);K.step(120);K.draw();});
 }
}
console.log(errs.slice(0,6).join('\n').slice(0,5000));
await close();
