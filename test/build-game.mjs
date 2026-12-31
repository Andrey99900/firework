// Testfassung des Spiels: gleicher Code, zusätzlich Zugriff auf den Modulbereich und Einzelschritte
import fs from 'fs'; import {execSync} from 'child_process'; execSync('node build.mjs',{stdio:'inherit'});
let h=fs.readFileSync('index.html','utf8'); const a='requestAnimationFrame(frame); const rdt'; if(!h.includes(a)) throw new Error('Schleife nicht gefunden');
h=h.replace(a,'if(window.__manual){requestAnimationFrame(frame);last=now;return;} requestAnimationFrame(frame); const rdt');
h=h.replace('\n</script>\n</body>',"\nwindow.__ev=s=>eval(s);\nwindow.__run=(n,dt=1/60)=>{for(let i=0;i<n;i++)step(dt)};\nwindow.__draw=()=>{renderFrame()};\n</script>\n</body>"); fs.writeFileSync('test/game.html',h);
