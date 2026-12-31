// Fügt Kopf und Quelldateien unverändert zu einer Seite zusammen
import fs from 'fs';
const dir = new URL('./src/', import.meta.url), files = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
const js = files.map(f => fs.readFileSync(new URL(f, dir), 'utf8').trimEnd()).join('\n\n');
if (js.includes('</script')) throw new Error('Skript enthält ein schließendes script-Tag');
const html = fs.readFileSync(new URL('head.html', dir), 'utf8') + '<script type="module">\n' + js + '\n</script>\n</body>\n</html>\n';
fs.writeFileSync(new URL('./index.html', import.meta.url), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB,', files.length, 'Dateien');
