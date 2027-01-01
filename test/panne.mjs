// Pannen nachstellen: node test/panne.mjs grafik | absturz | leer | programm
import {open,ready} from './shot.mjs';import fs from 'fs';
const k=process.argv[2];let ok=0,bad=0;const T=(n,c)=>{if(c)ok++;else{bad++;console.log('NICHT OK:',n);}},warte=ms=>new Promise(r=>setTimeout(r,ms));
let datei='test/game-k.html';if(k==='programm'){const h=fs.readFileSync(datei,'utf8'),a='const GRAS_V = GLSL_NOISE';if(!h.includes(a))throw new Error('Rasenprogramm nicht gefunden');fs.writeFileSync('test/game-p.html',h.replace(a,"const GRAS_V = 'kaputt;' + GLSL_NOISE"));datei='test/game-p.html';}
const t0=Date.now(),o=await open(datei,k==='leer'?{w:420,h:260}:{w:900,h:560});let p=o.p;const {errs}=o,url=p.url(),horch=p=>{p.on('crash',()=>console.log('SEITE ABGESTÜRZT'));p.on('close',()=>console.log('Seite zu'))};horch(p);o.b.on('disconnected',()=>console.log('Browser weg'));const ev=c=>p.evaluate(c=>{const r=window.__ev(c);return r===undefined?null:r},c),da=(ms=90000)=>ready(p,errs,'()=>window.__ready||window.__boot.dead',ms),q=()=>ev('SET.q');
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('krawumm.settings')||'null');if(!s)localStorage.setItem('krawumm.settings',JSON.stringify({q:'medium',fassung:2,autoRes:false}))});await p.reload();T('startet',await da());T('Stufe mittel',await q()==='medium');console.log('bereit nach',Date.now()-t0,'ms');
if(k==='grafik'){
  await ev("startGame();clearBuilt();spawn('racker',1,.3,-22,0);spawn('tnt',-1,.3,-22,0);PL.x=3.5;1");await warte(600);await ev("renderer.getContext().getExtension('WEBGL_lose_context').loseContext();1");await warte(1500);
  T('Meldung da',await p.evaluate(()=>!document.querySelector('#panne').hidden));await p.screenshot({path:'test/panne-grafik.png'});errs.length=0;
  await p.click('#pa-bericht');await warte(300);console.log('Knopf:',await p.evaluate(()=>document.querySelector('#pa-bericht').textContent),'| Feld:',await p.evaluate(()=>document.querySelector('#pa-feld').value.slice(0,200).replace(/\n/g,' / ')));
  await Promise.all([p.waitForNavigation({timeout:30000}),p.click('#pa-neu')]);T('startet neu',await da());await warte(1500);T('jetzt niedrig',await q()==='low');T('Aufbau noch da',await ev("Ents.filter(e=>!e.world).length")===2);T('Ort noch da',Math.abs(await ev('PL.x')-3.5)<.2);console.log('Meldungen:',await p.evaluate(()=>document.querySelector('#meldungen').innerText.replace(/\s+/g,' ')));
}
if(k==='absturz'){ // der Tab stirbt ohne Abmeldung, danach wird das Spiel in einem neuen geöffnet
const tot=async()=>{const c=await p.context().newCDPSession(p);await Promise.race([c.send('Page.crash').catch(()=>{}),warte(800)]);p=await o.b.contexts()[0].newPage();p.on('pageerror',e=>errs.push('pageerror: '+e.message));await p.goto(url);};
  await tot();T('startet',await da());T('eine Stufe tiefer',await q()==='low');await warte(1200);const t=await p.evaluate(()=>document.querySelector('#meldungen').innerText);console.log('Meldung:',t.replace(/\s+/g,' '));T('sagt Bescheid',/abgebrochen/.test(t));T('Hinweis sichtbar',await p.evaluate(()=>{const m=document.querySelector('#meldungen .meldung');return !!m&&m.getBoundingClientRect().height>20}));await p.screenshot({path:'test/panne-absturz.png'});
  await tot();T('startet',await da());T('Sparfassung',await ev('QUALITY.low.shadow')===512&&await q()==='low');await warte(800);await p.screenshot({path:'test/panne-spar.png'});
  await p.reload();T('startet',await da());T('sauber beendet: keine Meldung',await ev('Wache.n')===0);T('Stufe bleibt niedrig',await q()==='low');T('wieder volle niedrige Stufe',await ev('QUALITY.low.shadow')===1024);
}
if(k==='leer'){
  T('Probe sieht ein Bild',await ev('(()=>{renderFrame();const p=Technik.probe();return p&&p[1]-p[0]>20})()'));await ev("Technik.probe=()=>SET.q==='low'?[255,255]:[228,252];Technik.k=Technik.gut=Technik.leer=0;1");for(let i=0;i<60&&await q()!=='low';i++)await warte(500);T('schaltet auf niedrig',await q()==='low');console.log('niedrig nach',Date.now()-t0,'ms, Bild',await ev('Technik.n'));
  for(let i=0;i<80&&await p.evaluate(()=>document.querySelector('#panne').hidden);i++)await warte(500);T('sagt Bescheid',await p.evaluate(()=>!document.querySelector('#panne').hidden));await p.screenshot({path:'test/panne-leer.png'});
}
if(k==='programm'){
  for(let i=0;i<60&&await ev('Technik.k')<1;i++)await warte(400);const n=errs.length;await warte(3000);console.log('Fehler bis dahin',n,'danach',errs.length-n);T('danach Ruhe',errs.length-n===0);console.log((await ev('BOOT.bericht()')).split('\n').filter(z=>/Abgeschaltet|Grafikfehler/.test(z)).join('\n')||'nichts abgeschaltet');T('Rasen abgeschaltet',/Abgeschaltet/.test(await ev('BOOT.bericht()')));await p.screenshot({path:'test/panne-programm.png'});errs.length=0;
}
console.log(k,'ok',ok,'schlecht',bad,Date.now()-t0,'ms');console.log(errs.length?'FEHLER:\n'+errs.slice(0,6).join('\n---\n'):'keine Fehler');await o.close();
