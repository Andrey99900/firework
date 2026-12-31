// schneller Syntax- und Namenstest ohne Browser
import fs from 'fs';import {execSync} from 'child_process';
const L=fs.readdirSync('src').filter(f=>/^\d\d-.*\.js$/.test(f)).sort();let line=1;const map=[];let out='';for(const f of L){const t=fs.readFileSync('src/'+f,'utf8');map.push([line,f]);out+=t+'\n';line+=t.split('\n').length;}
fs.writeFileSync('test/all.mjs',out);try{execSync('node --check test/all.mjs',{stdio:'pipe'});console.log('Syntax ok',out.length);}catch(e){const m=e.stderr.toString(),n=+(/all\.mjs:(\d+)/.exec(m)||[])[1];const q=[...map].reverse().find(x=>x[0]<=n);console.log(q&&q[1]+':'+(n-q[0]+1),m.split('\n').slice(1,6).map(x=>x.slice(0,220)).join('\n'));process.exit(1);}
