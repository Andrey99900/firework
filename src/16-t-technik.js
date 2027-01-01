// ============================================================
//  16-t Technik – Übersetzen mit Fortschritt, Selbsttest des Bildes,
//  Grafikabsturz und Technikbericht
// ============================================================
// Wartet, bis die Grafikkarte alles bisher Verlangte erledigt hat. So stauen sich beim Laden keine Aufträge an:
// Rechnet eine schwache Karte zu lange am Stück, bricht der Browser das Bild sonst ganz ab
async function gpuRuhe(ms = 5000) {
  const g = renderer.getContext(); let f = null; try { f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); } catch (e) { /* dann ohne */ }
  const t = performance.now(); do await nextFrame(); while (f && !Technik.weg && performance.now() - t < ms && g.getSyncParameter(f, g.SYNC_STATUS) !== g.SIGNALED); if (f) g.deleteSync(f); return performance.now() - t;
}
const Technik = {
  weg: false, n: 0, k: 0, wann: 0, gut: 0, leer: 0, farbe: '', c: null, x: null, // n Bilder, k Prüfungen, gut und leer: Ergebnisse in Folge
  an() {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault(); if (this.weg) return; this.weg = true; BOOT.notiz('Grafik abgestürzt'); Wache.merk(0, 'Grafik abgestürzt'); Wache.zu = true; if (Snd.ctx) try { Snd.ctx.suspend(); } catch (x) { /* egal */ }
      BOOT.panne('Die Grafik ist abgestürzt', `Der Browser hat die 3D-Grafik abgebrochen, meist weil der Grafikspeicher voll ist oder ein Treiber hängt. ${startGame.done ? 'Dein Aufbau ist gesichert. ' : ''}Mit einfacher Grafik geht es weiter.`, 'einfach');
    });
    BOOT.vorher = () => { Wache.gut(); if (startGame.done || restored) sessionStorage.setItem('krawumm.rest', JSON.stringify(weltStand())); };
    BOOT.mehr = () => this.bericht();
  },
  // Alle Programme auf einmal in Auftrag geben und warten, bis sie fertig sind; der Ladebalken läuft dabei weiter
  async uebersetzen(fort, ms = 60000) {
    renderer.setRenderTarget(RT.main); for (const S of [scene, smokeScene, sparkScene]) renderer.compile(S, camera); const o = fsMesh.material; for (const m of [mBright, mDown, mUp, mStreak, mFinal, mAO, mAOB]) { fsMesh.material = m; renderer.compile(fsScene, fsCam); }
    renderer.setRenderTarget(null); fsMesh.material = mGlatt; renderer.compile(fsScene, fsCam); fsMesh.material = o; renderer.getContext().flush();
    const t = performance.now(); for (;;) { const P = renderer.info.programs, n = P.filter(p => p.isReady()).length; fort(n / P.length); if (n === P.length || this.weg || performance.now() - t > ms) { BOOT.notiz(`${n} von ${P.length} Programmen übersetzt`); return; } await nextFrame(); }
  },
  // Kann diese Grafikkarte ein Programm nicht übersetzen, würde es bei jedem Bild neu versucht und alles stünde still. Dann lieber ohne dieses Teil weiterspielen
  kaputte() {
    const schlecht = m => { const p = renderer.properties.get(m).currentProgram; return !!(p && p.diagnostics && !p.diagnostics.runnable); };
    for (const S of [scene, sparkScene, smokeScene]) S.traverse(o => { for (const m of [].concat(o.material || [])) if (m.visible && schlecht(m)) { m.visible = false; BOOT.notiz('Abgeschaltet: ' + (o.name || m.name || Object.keys(m.defines || {}).join(' ') || o.type)); } });
  },
  // Das fertige Bild stark verkleinert auslesen. Kleinster und größter Helligkeitswert, null wenn der Browser das Auslesen verfälscht
  probe() {
    if (!this.c) { this.c = el('canvas', { width: 32, height: 18 }); this.x = this.c.getContext('2d', { willReadFrequently: true }); } const x = this.x; if (!x) return null;
    x.fillStyle = 'rgb(200,100,50)'; x.fillRect(0, 0, 32, 18); let d = x.getImageData(0, 0, 2, 2).data; if (Math.abs(d[0] - 200) + Math.abs(d[1] - 100) + Math.abs(d[2] - 50) > 12) return null;
    x.drawImage(canvas, 0, 0, 32, 18); d = x.getImageData(0, 0, 32, 18).data; let a = 255, b = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < a) a = v; if (v > b) b = v; } return [a, b];
  },
  // Direkt nach dem Zeichnen, anfangs jede Sekunde: Ist wirklich etwas zu sehen? Bleibt das Titelbild einfarbig oder fast weiß, geht es mit einfacher Grafik weiter
  tick() {
    const t = performance.now(); if (++this.n < 3 || t < this.wann || document.hidden) return; const neu = ++this.k <= 20; this.wann = t + (neu ? 1000 : 15000); this.kaputte(); if (!neu) return;
    const e = renderer.getContext().getError(); if (e) BOOT.notiz('Grafikfehler ' + e); if (this.gut > 2 || G.mode !== 'menu') return;
    const p = this.probe(); if (!p) { this.gut = 9; this.farbe = 'nicht prüfbar'; return; } this.farbe = `${p[0] | 0} bis ${p[1] | 0}`; if (p[1] - p[0] > 8 && p[0] < 215) { this.leer = 0; this.gut++; return; }
    BOOT.notiz('Bild ist einfarbig oder überstrahlt: ' + this.farbe); this.gut = 0; if (++this.leer < 2) return; this.leer = 0; if (SET.q !== 'low') { setQuality('low'); return; }
    this.gut = 9; BOOT.panne('Das Bild bleibt leer', 'Dein Browser zeigt von der 3D-Grafik nichts an. Oft hilft es, den Browser oder den Grafiktreiber zu aktualisieren oder einen anderen Browser zu nehmen. Wenn nicht, schick den Technikbericht mit.', 'einfach');
  },
  bericht() {
    const g = renderer.getContext(), P = k => g.getParameter(g[k]), m = performance.memory, I = renderer.info, a = Wache.alt;
    return [`Grafik: ${GPU.name}`, `Grenzen: Textur ${P('MAX_TEXTURE_SIZE')}, Einheiten ${P('MAX_TEXTURE_IMAGE_UNITS')}/${P('MAX_COMBINED_TEXTURE_IMAGE_UNITS')}, Proben ${P('MAX_SAMPLES')}, Übergaben ${P('MAX_VARYING_VECTORS')}, Werte ${P('MAX_FRAGMENT_UNIFORM_VECTORS')}`, `Stufe: ${SET.q}, Bild ${viewW} x ${viewH}, Faktor ${resScale.toFixed(2)}, ${SET.time}, ${SET.jahr}`,
      `Bilder je Sekunde: ${perf.fps.toFixed(0)}, Rechenzeit ${perf.cpu.toFixed(1)} ms, Zeichenaufrufe ${I.render.calls}, Programme ${I.programs.length}, Texturen ${I.memory.textures}`, `Helligkeit im Bild: ${this.farbe || 'nicht geprüft'}`, ...(m ? [`Speicher: ${Math.round(m.usedJSHeapSize / 1048576)} von ${Math.round(m.jsHeapSizeLimit / 1048576)} MB`] : []), ...(a ? [`Vorheriger Start abgebrochen: ${a.q}, „${a.s}“, ${Wache.n}-mal`] : [])];
  },
};
// Aufbau und Standort für einen Neustart der Seite
const weltStand = () => ({ world: saveWorld(), pl: { x: PL.x, y: PL.y, z: PL.z, yaw: PL.yaw, pitch: PL.pitch } });
