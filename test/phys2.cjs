const fs=require('fs');
const h="const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x;const G={t:0};";
const src=fs.readFileSync(__dirname+'/../src/03-physics.js','utf8');
const {Body,PH}=new Function(h+src+';return {Body,PH}')();
const add=o=>PH.add(new Body(o));
for(const n of [1,2,3,4,6,8]){PH.all.length=0;PH.map.clear();
 const t=[];for(let i=0;i<n;i++)t.push(add({x:0,y:.5+i,z:0,hx:.5,hy:.5,hz:.5,mass:20}));
 const log=[];
 for(let i=0;i<360;i++){PH.step(1/60);PH.events.length=0;if(i%40===0){const b=t[n-1];log.push(b.x.toFixed(3)+'/'+b.r[4].toFixed(4)+'/'+Math.hypot(b.wx,b.wy,b.wz).toFixed(3))}}
 console.log(n,log.join('  '),'|',[...PH.map.values()].map(m=>m.n+':'+m.c.map(c=>c.jn.toFixed(1)).join(',')).join(' '));
}
