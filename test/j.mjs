// Startweg: Countdown, heiße Aktualisierung, Hand im Tageslicht
import {game,open,ready} from './shot.mjs';
const k=process.argv[2];
if(k==='mitternacht'){ // Uhr erst nach dem Laden auf 23:59:47 stellen und normal laufen lassen
  const o=await open(process.env.GROSS?'test/game.html':'test/game-k.html',{w:640,h:360});await o.p.addInitScript(()=>{const R=Date;let off=0;window.__uhr=s=>{off=new R(new R().getFullYear(),11,31,23,59,s).getTime()-R.now()};class D extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}window.Date=D;window.__manual=true});await o.p.reload();
  const ok=await ready(o.p,o.errs,'()=>window.__ready||window.__boot.dead',45000);const ev=c=>o.p.evaluate(c=>{const r=window.__ev(c);return r===undefined?null:r},c),run=(n,d=1/60)=>o.p.evaluate(([n,d])=>window.__run(n,d),[n,d]);
  console.log('bereit',ok);await o.p.evaluate(()=>window.__uhr(47));for(let i=0;i<26;i++){await run(6,1/20);await o.p.waitForTimeout(700);const r=await ev("[$('#echt')&&$('#echt').textContent,Show.on,+(Show.t||0).toFixed(1)]");if(i%5===0||r[1])console.log(JSON.stringify(r));if(r[1])break;}
  console.log('Show gestartet',await ev('Show.on'));for(let i=0;i<14&&await ev('Show.t<1.5');i++)await run(10,1/20);console.log('Null erreicht',JSON.stringify(await ev("[Show.on,+Show.t.toFixed(1),$('#echt')&&$('#echt').textContent]")));
  await run(30);await o.p.evaluate(()=>window.__draw());await o.p.screenshot({path:'test/j-mitt.png'});console.log(o.errs.length?o.errs.join('\n'):'keine Fehler');await o.close();
}
if(k==='heiss'){
  const g=await game({w:640,h:400});await g.ev("clearBuilt();spawn('racker',2,.3,-24,0);spawn('tnt',3,.4,-24,0);PL.x=5;window.D_={world:JSON.parse(JSON.stringify(saveWorld())),pl:{x:5,y:0,z:-15,yaw:.4,pitch:0}};clearBuilt();1");
  console.log(JSON.stringify(await g.ev("(()=>{const ok=loadWorld(D_.world);Object.assign(PL,D_.pl);return [ok,Ents.filter(e=>!e.world).map(e=>e.def.id),PL.x]})()")));await g.end();
}
