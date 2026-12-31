import {game} from './shot.mjs';
const k=process.argv[2],S={pc:[1280,720,false],tab:[700,900,false],handy:[390,844,true],quer:[844,390,true]}[k];
const g=await game({w:S[0],h:S[1],mobile:S[2],play:false}),{ev,run,shot,p}=g; await run(60);await shot('u-'+k+'-0');
await ev("startGame();In.locked=true;$('#meldungen').replaceChildren();1");await run(30);await shot('u-'+k+'-1');
for(const id of ['kiste','labor','optionen','steuerung','preise','speicher','pause']){await ev(`stack=[];G.mode='play';base='play';open_('${id}');1`);await p.waitForTimeout(250);await shot('u-'+k+'-'+id,false);
 const o=await p.evaluate(id=>{const e=document.getElementById(id),W=innerWidth,bad=[];for(const n of e.querySelectorAll('button,input,h2,p,b,span,textarea')){const r=n.getBoundingClientRect();if(r.width&&(r.left<-1||r.right>W+1))bad.push(n.tagName+':'+(n.textContent||n.id).slice(0,20)+' '+Math.round(r.left)+'–'+Math.round(r.right));}const small=[...e.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.height<43||r.width<43)}).map(b=>(b.textContent||b.title).slice(0,14)+' '+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height));return {bad:bad.slice(0,6),small:small.slice(0,5),sw:document.documentElement.scrollWidth}},id);if(o.bad.length||o.small.length||o.sw>S[0])console.log(k,id,JSON.stringify(o));}
await g.end();
