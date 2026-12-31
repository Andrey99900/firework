import {open} from './shot.mjs';import fs from 'fs';
const v=process.argv[2];let h=fs.readFileSync('src/head.html','utf8')+'</body></html>';
if(v==='nogl')h=h.replace('</body>','');
if(v==='gl'||v==='glsmall')h=h.replace('</body>',`<script>const c=document.getElementById('view');${v==='gl'?'c.width=1280;c.height=720;':''}const g=c.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);</script></body>`);
if(v==='notitle')h=h.replace('</body>','<style>#titel{display:none!important}</style></body>');
fs.writeFileSync(`test/h-${v}.html`,h);
const {p,close}=await open(`test/h-${v}.html`,{});
const r=await p.evaluate(async()=>{const o=[];let t=performance.now();for(let i=0;i<8;i++){await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));const n=performance.now();o.push(Math.round(n-t));t=n}return o});console.log(v,JSON.stringify(r));await close();
