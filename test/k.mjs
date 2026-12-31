// Eigener Körper: alle Wege, sich zu verletzen
import {game} from './shot.mjs';
const k=process.argv[2],mob=k==='handy'||k==='quer',g=await game(mob?{w:k==='quer'?844:390,h:k==='quer'?390:844,mobile:true}:{w:960,h:600}),{ev,run,shot}=g;let ok=0,bad=0;const T=(n,c)=>{if(c)ok++;else{bad++;console.log('NICHT OK:',n);}};
await ev("clearBuilt();$('#meldungen').replaceChildren();SET.shake=false;setTime('nacht');1");
const st=()=>ev("({s:ICH.s.join(''),f:ICH.f.join(''),v:ICH.v.join(''),p:ICH.p.join(''),blut:+ICH.blut.toFixed(3),q:+ICH.q.toFixed(4),sp:ICH.sp,bruch:+ICH.bruch.toFixed(1),feuer:+ICH.feuer.toFixed(1),tot:ICH.tot&&ICH.tot.grund,akt:ICH.akt()})").then(r=>console.log(JSON.stringify(r)));
const weg="Npcs.forEach(n=>{n.x=70;n.z=70;n.home=[70,70];n.state='watch';n.t=-900});1";
if(k==='bluten'){
  await ev(weg);await ev("ICH.ab(3,0,PL.x-.4,.2,PL.z-.3,1);1");let s=0;for(;s<60;s++){await run(60);await ev(weg);if(await ev("!!ICH.tot"))break;if(s===18){await st();await shot('k-bl0');}}await st();console.log('tot nach',s,'s');T('verblutet',await ev("!!ICH.tot"));await run(150);await shot('k-bl1');console.log(await ev("$('#tsinhalt').textContent"));
  await ev("onKey('Escape');1");await run(5);T('Pause im Tod',await ev("G.mode")==='pause');await shot('k-bl2');await ev("closeAll();1");await run(5);T('weiter tot',await ev("!!ICH.tot"));await ev("onKey('Enter');1");await run(20);T('neues Leben',await ev("!ICH.tot&&ICH.s.join('')==='3322'&&ICH.blut===1"));
}
if(k==='feuer'){
  await ev(weg);await ev("setTool('greif',true);ICH.brenne(7);1");await run(60);await shot('k-fe0');await run(120);await shot('k-fe1');await st();await run(280);await st();await ev("ICH.tot&&ICH.neuLeben();ICH.heil();1");
  for(const h of [6,16,26,60]){await ev(`ICH.tot&&ICH.neuLeben();ICH.heil();Object.assign(PL,{x:0,z:-22,y:${h},vy:0,fly:false,chute:false});1`);for(let i=0;i<40;i++){await run(10);if(await ev("PL.y<.02"))break;}await run(10);console.log('Sturz aus',h,'m');await st();if(h===60)await shot('k-st0');}
  await run(120);await shot('k-st1');await ev("ICH.neuLeben();ICH.brenne(9);ICH.blut=.6;1");for(let i=0;i<60;i++){await run(10);if(await ev('!!ICH.tot'))break;}await run(100);await shot('k-fe2');
}
if(k==='hand1'||k==='hand2'){
  const L=(await ev("[...DEFS.values()].filter(d=>handbar(d)&&!d.hidden).map(d=>d.id)")).filter((_,i)=>i%2===(k==='hand2'?1:0));
  for(const id of L){await ev(weg);await ev(`ICH.tot&&ICH.neuLeben();ICH.heil();clearBuilt();Object.assign(PL,{x:0,z:-19,y:0,yaw:0,pitch:-.05,vx:0,vz:0,fly:false,stun:0});setItem('${id}');G.scale=G.scaleGoal=1;1`);await run(26);await ev("secondary();1");await run(20);const h=await ev("!!HA.e");if(L.indexOf(id)%3===0)await shot('k-'+id);let t=20;for(;t<900;t+=30){await run(30);if(await ev("!HA.e"))break;}console.log(id.padEnd(10),'gehalten',h,'leer nach',(t/60).toFixed(1)+' s',JSON.stringify(await ev("[ICH.s.join(''),ICH.f.join(''),ICH.sp,+ICH.feuer.toFixed(1),+ICH.blut.toFixed(2),ICH.tot?ICH.tot.grund:'lebt']")));T(id,h);}
}
if(k==='wurf'){
  await ev(weg);for(const id of ['schlag','piep','funkel','heuler']){await ev(`ICH.heil();clearBuilt();Object.assign(PL,{x:0,z:-19,y:0,yaw:0,pitch:.18,vx:0,vz:0});if(DEFS.get('${id}'))setItem('${id}');1`);await run(26);await ev("secondary();1");await run(45);if(id==='schlag')await shot('k-wu0');await ev("primary(true);primary(false);1");await run(8);if(id==='schlag')await shot('k-wu1');await run(40);console.log(id,'weg:',JSON.stringify(await ev("Ents.filter(e=>!e.world).map(e=>[+(e.body.x-PL.x).toFixed(1),+(e.body.z-PL.z).toFixed(1),e.state,+(e.hs||1).toFixed(2)])")));await run(260);T(id+' heil',await ev("ICH.s.join('')+ICH.f.join('')")==='332255');}
  // annähen
  await ev("clearBuilt();ICH.ab(0,2,PL.x+.3,1.3,PL.z-1,1);G.scale=G.scaleGoal=1;ICH.lupe=0;1");await run(120);T('Hand liegt da',await ev("!!Teile.L.find(t=>t.glied)"));
  await ev("{const t=Teile.L.find(t=>t.glied),s=Npcs.find(n=>n.sani);setTool('greif',true);Object.assign(PL,{x:t.body.x,z:t.body.z+1.7,y:0,yaw:0,pitch:-Math.atan2(1.5,1.7)});Object.assign(s,{x:t.body.x+1.4,z:t.body.z+.4,state:'watch',t:-20,home:[t.body.x+1.4,t.body.z+.4]})}1");await run(4);console.log('Hinweis:',await ev("$('#hinweis').textContent"));await ev("primary(true);1");await run(20);T('Hand gegriffen',await ev("!!(T_.grab&&T_.grab.ent.isTeil)"));await ev("PL.pitch=-.1;1");await run(20);await shot('k-na0');console.log('Hinweis:',await ev("$('#hinweis').textContent"));await ev("onKey('KeyE');1");await run(20);T('angenäht',await ev("ICH.s[0]")===3);await shot('k-na1');await st();await ev("primary(false);1");
}
if(k==='beide'){
  await ev(weg);await ev("PL.pitch=-.05;ICH.ab(0,2,PL.x+.3,1.3,PL.z-1,1);ICH.ab(1,1,PL.x-.3,1.3,PL.z-1,1);G.scale=G.scaleGoal=1;ICH.lupe=0;1");await run(160);await st();await shot('k-be0');await ev("setTool('zuend',true);1");await run(60);await shot('k-be1');await ev("ICH.verbinde();1");await run(110);await shot('k-be2');await st();await ev("spawn('racker',PL.x,.3,PL.z-2.4,0);PL.pitch=-.5;1");await run(20);console.log('Hinweis:',await ev("$('#hinweis').textContent"));await ev("igniteAim();1");await run(20);T('Mund zündet',await ev("Ents.some(e=>!e.world&&e.state!=='idle')"));
  await ev("ICH.verbinde();1");await run(120);await st();await shot('k-be3');await ev("ICH.verbinde();1");await run(120);await st();
}
if(mob){
  await ev(weg);await ev("PL.pitch=-.1;ICH.ab(0,2,PL.x+.3,1.3,PL.z-1,1);G.scale=G.scaleGoal=1;ICH.lupe=0;1");await run(70);await shot('k-'+k+'0');T('Knopf da',await ev("!$('#t-wund').hidden&&getComputedStyle($('#t-wund')).display!=='none'"));await g.p.tap('#t-wund');await run(80);T('verbunden',await ev("ICH.v[0]")===1);await shot('k-'+k+'1');await ev("$('#meldungen').replaceChildren();boom(PL.x+.7,.4,PL.z-.7,7,{});1");await run(420);await shot('k-'+k+'2');console.log(JSON.stringify(await ev("(()=>{const r=$('#totenschein').getBoundingClientRect();return [innerWidth,innerHeight,r.left|0,r.top|0,r.right|0,r.bottom|0]})()")));await ev("$('#ts-weiter').click();1");await run(20);T('weiter',await ev("!ICH.tot"));
}
console.log(k,'ok',ok,'schlecht',bad);await g.end();
