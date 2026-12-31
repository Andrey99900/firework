const fs=require('fs');
const h="const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x;const G={t:0};";
const src=fs.readFileSync(__dirname+'/../src/03-physics.js','utf8');
const {Body,PH}=new Function(h+src+';return {Body,PH}')();
function run(s,cb){for(let i=0;i<s*60;i++){PH.step(1/60);PH.events.length=0;cb&&cb(i)}}
const add=o=>PH.add(new Body(o));
const reset=()=>{PH.all.length=0;PH.map.clear()};
// 1 Turm aus 8 Kisten
let t=[];for(let i=0;i<8;i++)t.push(add({x:0,y:.5+i*1.001,z:0,hx:.5,hy:.5,hz:.5,mass:20}));
run(6);console.log('Turm 8:',t.map(b=>b.y.toFixed(3)).join(' '),'x-Drift',Math.max(...t.map(b=>Math.abs(b.x))).toFixed(4),'schläft',t.filter(b=>b.sleep).length);
// 2 unterste wegnehmen
PH.remove(t[0]);run(3);console.log('ohne unterste:',t.slice(1).map(b=>b.y.toFixed(2)).join(' '),'schläft',t.slice(1).filter(b=>b.sleep).length);
reset();
// 3 Pyramide 10
t=[];for(let r=0;r<10;r++)for(let c=0;c<10-r;c++)t.push(add({x:(c-(10-r)/2)*1.05,y:.5+r*1.002,z:0,hx:.5,hy:.5,hz:.5,mass:20}));
let t0=performance.now();run(5);console.log('Pyramide 55:',((performance.now()-t0)/300).toFixed(2)+'ms/Schritt','max y',Math.max(...t.map(b=>b.y)).toFixed(2),'schläft',t.filter(b=>b.sleep).length);
// 4 Explosion hinein
for(const b of t){const dx=b.x,dy=b.y+.5,dz=b.z+1,d=Math.hypot(dx,dy,dz);const j=20*14/(1+d*d*.1);b.push(dx/d*j,dy/d*j+40,dz/d*j,b.x+Math.random()*.3,b.y,b.z)}
let mx=0;t0=performance.now();run(8,()=>{for(const b of t)mx=Math.max(mx,b.y)});console.log('nach Explosion: höchster',mx.toFixed(1),((performance.now()-t0)/480).toFixed(2)+'ms/Schritt','min y',Math.min(...t.map(b=>b.y)).toFixed(2),'schläft',t.filter(b=>b.sleep).length,'NaN',t.filter(b=>!isFinite(b.x+b.y+b.qx)).length);
reset();
// 5 Bretterhaufen: 200 dünne Bretter
t=[];for(let i=0;i<200;i++)t.push(add({x:Math.random()*6-3,y:1+i*.12,z:Math.random()*6-3,hx:.9,hy:.03,hz:.12,mass:6,ry:Math.random()*6}));
t0=performance.now();let w=0;run(8,()=>{const a=performance.now();});console.log('200 Bretter:',((performance.now()-t0)/480).toFixed(2)+'ms/Schritt','max y',Math.max(...t.map(b=>b.y)).toFixed(2),'min y',Math.min(...t.map(b=>b.y)).toFixed(3),'schläft',t.filter(b=>b.sleep).length);
reset();
// 6 Zylinder stehend und liegend rollend
const c1=add({x:0,y:.6,z:0,hx:.35,hy:.5,shape:1,mass:30}),s=Math.SQRT1_2,c2=add({x:4,y:.5,z:0,hx:.35,hy:.5,shape:1,mass:30,q:{x:s,y:0,z:0,w:s}});c2.vx=5;
run(2);console.log('Zylinder stehend y',c1.y.toFixed(3),'kippt',(1-c1.r[4]).toFixed(4),'| rollend x',c2.x.toFixed(2),'y',c2.y.toFixed(3),'wz',c2.wz.toFixed(2),'vx',c2.vx.toFixed(2));
// 7 Dominoreihe
reset();t=[];for(let i=0;i<20;i++)t.push(add({x:i*.6,y:.6,z:0,hx:.08,hy:.6,hz:.3,mass:8}));run(1.5);t[0].push(14,0,0,t[0].x,1.1,0);run(6);console.log('Dominos gefallen:',t.filter(b=>b.r[4]<.7).length+'/20');
// 8 Haus (fest) und Auto dagegen
reset();add({x:0,y:3,z:0,hx:4,hy:3,hz:4});const car=add({x:-9,y:.7,z:0,hx:2.1,hy:.7,hz:.9,mass:900});car.vx=18;run(3);console.log('Auto prallt ab: x',car.x.toFixed(2),'(Wand bei -4 → max -6.1)');
// 9 Strahl
const r=PH.ray(-20,1,0,1,0,0,100);console.log('Strahl:',r.t.toFixed(2),r.nx,r.body===car?'Auto':'Haus');
const r2=PH.ray(20,5,20,0,-1,0,100);console.log('Bodenstrahl:',r2.t.toFixed(3),r2.ny);
