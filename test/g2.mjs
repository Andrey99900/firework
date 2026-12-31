import {open,ready} from './shot.mjs';
const {b,p,errs,close}=await open(process.env.GROSS?'test/game.html':'test/game-k.html',{w:640,h:360});
await p.evaluate(()=>{window.__manual=true});
const c=await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval',{interval:2000}); await c.send('Profiler.start');
const ok=await ready(p,errs,'()=>window.__ready||window.__boot.dead',58000);
const {profile:P}=await c.send('Profiler.stop'); const self=new Map(),dt=P.timeDeltas,by=new Map(P.nodes.map(n=>[n.id,n]));P.samples.forEach((s,i)=>{const n=by.get(s),k=n.callFrame.functionName+':'+n.callFrame.lineNumber;self.set(k,(self.get(k)||0)+dt[i]/1000)});
console.log([...self].sort((a,b)=>b[1]-a[1]).slice(0,14).map(e=>e[1].toFixed(0)+' ms '+e[0]).join('\n')); console.log(errs.join('\n')); await close();
