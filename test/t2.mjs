import {open,ready} from './shot.mjs';
const which=process.argv[2];
const {p,errs,close}=await open('test/world.html');
if(await ready(p,errs)){
 const S=async(n,f)=>{const t=Date.now();const r=await p.evaluate(f);await p.screenshot({path:'test/'+n+'.png'});console.log(n,Date.now()-t,'ms',r||'');};
 if(which==='a'){
 await S('f1',()=>{K.look(0,1.7,-20,0,.42);K.draw();K.burst({p:'peonie',c:'rot',c2:'gold',r:38},-55,88,-150);K.step(20);K.burst({p:'kamuro',c:'gold',r:46},25,105,-170);K.step(18);K.burst({p:'chrys',c:'blau',r:34},70,70,-140);K.step(26);K.draw();});
 await S('f2',()=>{K.step(45);K.draw();});
 }else{
 await S('f3',()=>{K.look(0,2.2,-14,Math.PI,.05);K.draw();K.boom(-8,.4,12,5,{});K.step(5);K.draw();return JSON.stringify([K.FXV.expo,K.FXV.load,K.FXV.flash])});
 await S('f4',()=>{K.step(14);K.draw();});
 await S('f5',()=>{K.step(60);K.draw();});
 }
}
console.log(errs.slice(0,6).join('\n').slice(0,5000));
await close();
