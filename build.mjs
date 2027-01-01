// node build.mjs         fügt Kopf und Quelldateien unverändert zu index.html zusammen (three.js und Schriften kommen aus dem Netz)
// node build.mjs seite   baut daraus den Ordner seite/: dieselbe Seite für eine eigene Webadresse, die nichts von fremden Servern lädt
import fs from 'fs';
const hier = p => new URL(p, import.meta.url), dir = hier('./src/'), files = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
const js = files.map(f => fs.readFileSync(new URL(f, dir), 'utf8').trimEnd()).join('\n\n');
if (js.includes('</script')) throw new Error('Skript enthält ein schließendes script-Tag');
const html = fs.readFileSync(new URL('head.html', dir), 'utf8') + '<script type="module">\n' + js + '\n</script>\n</body>\n</html>\n';
fs.writeFileSync(hier('./index.html'), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB,', files.length, 'Dateien');

if (process.argv[2] === 'seite') {
  const ziel = hier('./seite/'), nm = hier('./node_modules/'); fs.rmSync(ziel, { recursive: true, force: true }); fs.mkdirSync(new URL('schriften/', ziel), { recursive: true });
  const tausche = (s, a, b) => { const t = s.replace(a, () => b); if (t === s) throw new Error('Nicht gefunden: ' + a); return t; }, kopie = (a, b) => fs.copyFileSync(new URL(a, nm), new URL(b, ziel));
  const SCHRIFT = [['Barlow Condensed', 'barlow-condensed', [500, 600, 700, 800]], ['Barlow', 'barlow', [400, 500, 600]], ['Bungee', 'bungee', [400]]]; let css = '';
  for (const [name, paket, dicken] of SCHRIFT) { for (const d of dicken) { const f = `schriften/${paket}-${d}.woff2`; kopie(`@fontsource/${paket}/files/${paket}-latin-${d}-normal.woff2`, f); css += `@font-face{font-family:"${name}";font-weight:${d};font-display:swap;src:url(${f}) format("woff2")}\n`; } kopie(`@fontsource/${paket}/LICENSE`, `schriften/${paket}-LICENSE.txt`); }
  kopie('three/build/three.module.min.js', 'three.module.min.js'); kopie('three/LICENSE', 'three-LICENSE.txt'); fs.copyFileSync(hier('./LICENSE'), new URL('LICENSE.txt', ziel)); fs.writeFileSync(new URL('.nojekyll', ziel), '');
  let h = tausche(html, /<link rel="preconnect"[\s\S]*?<link rel="stylesheet"[^>]*>\n/, '<link rel="icon" href="data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#d3131f"/><path d="M16 4l2.6 7.2L26 8l-3.200 7.400L30 18l-7.600 1.800L25 27l-6.800-3.800L16 30l-2.200-6.800L7 27l2.600-7.200L2 18l7.200-2.600L6 8l7.400 3.200z" fill="#ffce1f"/></svg>') + '">\n<style>\n' + css + '</style>\n');
  h = tausche(h, '<meta name="claude:search"', '<meta name="description"'); h = tausche(h, /for \(const url of \[[\s\S]*?\]\) \{/, "for (const url of ['./three.module.min.js']) {");
  if (/https?:\/\/(?!www\.w3\.org)[a-z]/i.test(h.replace(/<!--[\s\S]*?-->/g, ''))) throw new Error('Die Seite verweist noch auf fremde Server');
  fs.writeFileSync(new URL('index.html', ziel), h); console.log('seite/', fs.readdirSync(ziel, { recursive: true }).length, 'Dateien');
}
