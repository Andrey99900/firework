import {createRequire} from 'module';import fs from 'fs';import http from 'http';import path from 'path';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
export async function open(file,{w=1280,h=720,query='',mobile=false,args=[],store=null}={}){
  const root=process.cwd();
  const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d)})});
  await new Promise(r=>srv.listen(0,r));
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',...args]});
  const ctx=await b.newContext(mobile?{viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:w,height:h},deviceScaleFactor:1});
  const lib=fs.readFileSync('node_modules/three/build/three.module.min.js');
  if(store)await ctx.addInitScript(o=>{for(const k in o)localStorage.setItem('krawumm.'+k,JSON.stringify(o[k]))},store); // gespeicherte Einstellungen vorgeben
  await ctx.route(/cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com/,r=>r.fulfill({status:200,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:lib}));
  const FD='node_modules/@fontsource/',face=(fam,pk,w)=>`@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(https://fonts.gstatic.com/${pk}/files/${pk}-latin-${w}-normal.woff2) format("woff2")}`;
  const css=[...[500,600,700,800].map(w=>face('Barlow Condensed','barlow-condensed',w)),...[400,500,600].map(w=>face('Barlow','barlow',w)),face('Bungee','bungee',400)].join('');
  await ctx.route(/fonts\.googleapis\.com/,r=>r.fulfill({status:200,contentType:'text/css',headers:{'access-control-allow-origin':'*'},body:css}));
  await ctx.route(/fonts\.gstatic\.com/,r=>r.fulfill({status:200,contentType:'font/woff2',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(FD+new URL(r.request().url()).pathname.slice(1))}));
  const p=await ctx.newPage();const errs=[];
  p.on('console',m=>{const t=m.text();if(m.type()==='error'||m.type()==='warning'){if(/ERR_FAILED|parallel_shader|GPU stall|swiftshader|fonts\./i.test(t))return;errs.push(m.type()+': '+t.slice(0,1800));}});
  p.on('pageerror',e=>errs.push('pageerror: '+e.message+'\n'+(e.stack||'').slice(0,600)));
  await p.goto(`http://localhost:${srv.address().port}/${file}${query}`);
  return {b,p,errs,close:async()=>{await b.close();srv.close()}};
}
// wartet auf Bereitschaft, bricht aber beim ersten Seitenfehler ab
export async function ready(p,errs,expr='()=>window.__ready',ms=60000){const t=Date.now();for(;;){if(errs.some(e=>e.startsWith('pageerror')))return false;if(await p.evaluate(`(${expr})()`).catch(()=>false))return true;if(Date.now()-t>ms){console.log('Zeitüberschreitung');return false;}await new Promise(r=>setTimeout(r,250));}}

// lädt das Spiel im Einzelschrittbetrieb und liefert Kurzbefehle; GROSS=1 nimmt die volle Himmelskarte
// Mit DAUER=<port> laufen die Prüfungen in einem schon offenen Spiel (dauer.mjs) statt in einem neuen
async function fern(port){
  const ruf=(k,t='')=>fetch(`http://127.0.0.1:${port}/${k}`,{method:'POST',body:t}).then(r=>r.text()),errs=[],ev=async c=>{const t=await ruf('js',c);let o;try{o=JSON.parse(t)}catch(e){console.log('FEHLER bei',c.slice(0,120),'\n',t.slice(0,900));return undefined}if(o.e)errs.push(o.e);return o.r};
  return {errs,ev,run:(n,dt=1/60)=>ruf('run',n+' '+dt),shot:async n=>{const t=await ruf('shot',n);if(/FEHLER/.test(t))errs.push(t)},end:async()=>console.log(errs.length?'FEHLER:\n'+errs.slice(0,8).join('\n---\n'):'keine Fehler')};
}
export async function game({w=1280,h=720,mobile=false,store=null,play=true,ms=150000}={}){
  if(process.env.DAUER)return fern(process.env.DAUER);
  store={...store,settings:{q:mobile?'low':'high',fassung:2,...(store&&store.settings)}}; // sonst nähme das Spiel ohne Grafikkarte von selbst die unterste Stufe
  const o=await open(process.env.GROSS?'test/game.html':'test/game-k.html',{w,h,mobile,store}),{p,errs}=o;await p.evaluate(()=>{window.__manual=true;const b=window.__boot,o=b.p;window.__zeit=[];b.p=(v,t)=>{window.__zeit.push([v,t,performance.now()|0]);return o.call(b,v,t)}});const ok=await ready(p,errs,'()=>window.__ready||window.__boot.dead',ms);
  if(!ok){console.log('START FEHLGESCHLAGEN',errs.join('\n'));await o.close();process.exit(1);}
  const ev=async c=>{try{return await p.evaluate(c=>{const r=window.__ev(c);return r===undefined?null:r},c)}catch(e){console.log('FEHLER bei',c.slice(0,120),'\n',e.message.slice(0,900));return undefined}};
  const run=(n,dt=1/60)=>p.evaluate(([n,dt])=>window.__run(n,dt),[n,dt]).catch(e=>console.log('FEHLER run',e.message.slice(0,900)));
  const shot=async(n,draw=true)=>{if(draw)await p.evaluate(()=>window.__draw());await p.screenshot({path:`test/${n}.png`})};
  if(play)await ev('startGame(); In.locked=true; 1');
  return {...o,ev,run,shot,end:async()=>{console.log(errs.length?'FEHLER:\n'+errs.slice(0,8).join('\n---\n'):'keine Fehler');await o.close()}};
}
