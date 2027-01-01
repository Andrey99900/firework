// ============================================================
//  17 Start und Hauptschleife
// ============================================================
const Menu = { // Titelbild: das Dorf feuert von allein, die Kamera kreist langsam
  t: 0, n: 0, tick(dt) { this.t -= dt; if (this.t > 0) return; const K = ['rot', 'gold', 'gruen', 'blau', 'violett', 'cyan', 'magenta', 'silber'], k = this.n++; this.t = k % 7 === 6 ? 1.9 : rnd(.55, 1.15); const x = rnd(-46, 46), c = pick(K), e = pick([{ p: 'peonie', c, c2: pick(K), r: 34, pist: 'weiss' }, { p: 'kamuro', c: 'gold', r: 42 }, { p: 'chrys', c, c2: 'silber', r: 36, tip: 'knister' }, { p: 'palme', c: 'gold', c2: c, r: 40 }, { p: 'tausend', c: 'bunt', r: 38 }, { p: 'weide', c: 'gold', r: 34 }, { p: 'saturn', c, c2: 'gold', r: 32 }, { p: 'crossette', c: 'silber', c2: c, r: 34 }, { p: 'geist', c, c2: pick(K), r: 40 }]); if (k === 4) { e.p = 'text'; e.text = 'JAHR'; e.c = 'gold'; e.r = 36; delete e.tip; } Shots.fire({ x: x * .3, y: WATER + 1.7, z: PZ, d: { x: x / 100, y: 1, z: 0 }, h: rnd(74, 104), eff: e, comet: { c: 'gold', el: .8, size: .45 } }); if (k % 4 === 1) { const f = pick(K); for (let i = 0; i < 7; i++) Shots.fire({ x: 0, y: WATER + 1.7, z: PZ, d: { x: (i - 3) * .17, y: 1, z: 0 }, h: 46, T: 1.7, eff: null, comet: { c: i & 1 ? f : 'gold', el: .9, size: .55, I: 6 } }); } },
  camera() {
    const T = calm ? 0 : G.real * .03, wide = camera.aspect > 1;
    if (SET.time === 'tag' || SET.time === 'abend') { // bei Tag: Wiese, Leute, See und Berge
      camera.position.set((wide ? 11 : 6) + Math.sin(T) * 1.8, 2 + Math.sin(T * 1.7) * .22, -15.7 + Math.cos(T) * .4); camera.fov = wide ? 56 : 80; camera.updateProjectionMatrix(); camera.rotation.z = 0; camera.lookAt((wide ? -6 : 16) + Math.sin(T) * -9, wide ? 13 : 22, PZ); camera.updateMatrixWorld(); return;
    }
    camera.position.set(Math.sin(T) * 9 + (wide ? 3 : 0), 3.1 + Math.sin(T * 1.7) * .8, 4 + Math.cos(T) * 4); camera.fov = wide ? 70 : 92; camera.updateProjectionMatrix(); camera.rotation.z = 0; camera.lookAt((wide ? -30 : 0) + Math.sin(T) * -8, wide ? 36 : 30, PZ); camera.updateMatrixWorld(); },
};
// Echter Countdown an Silvester: kurz vor Mitternacht startet die Show von selbst
const Silvester = { t: 0, done: false, tick(rdt) { this.t -= rdt; if (this.t > 0) return; this.t = .25; const d = new Date(), e = $('#echt'); if (!(d.getMonth() === 11 && d.getDate() === 31)) { if (e) e.remove(); return; } const s = Math.ceil((new Date(d.getFullYear() + 1, 0, 1) - d) / 1000), t = `Noch ${[s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':')} bis Mitternacht`; let q = e; if (!q) { q = el('p', { id: 'echt', style: 'text-align:center;margin:12px 0 0;font:700 21px/1.2 "Barlow Condensed",Arial,sans-serif;font-variant-numeric:tabular-nums' }); $('#titelmenue').after(q); } if (q.textContent !== t) q.textContent = t; if (s === 60 && !this.w) { this.w = true; ui.toast('Noch eine Minute. Die Show startet gleich von selbst.', 8); } if (s <= 10 && !this.done && !Show.on) { this.done = true; Show.start(); Show.t = -s; } } };

// Zusammenstöße: Klang, Splitter, Schaden
function contacts() {
  let n = 0; for (const c of PH.events) {
    if (c.splash) { splash(c.x, c.z, clamp(Math.max(c.a.hx, c.a.hz) * .7 + c.speed * .05, .3, 3)); continue; } const sp = c.speed; for (const b of [c.a, c.b]) { const e = b && b.ent; if (!e) continue; if (e.isNpc) { e.prall(c, b === c.a ? c.b : c.a); continue; } if (e.isTeil) { e.auf(c); continue; } if (sp > 5 && e.hurt && e.def.hp) e.hurt((sp - 4) * .11 + (c.a && c.b ? Math.min(2.5, (c.a === b ? c.b.mass : c.a.mass) * sp / (b.mass * 60)) * .3 : 0), c.x, c.y, c.z); if (sp > 4 && e.def.car) carAlarm(e); if (e.hitFuse && sp > 1.2 && e.state === 'idle') e.ignite(true, .4); }
    if (sp > 6 && c.b && c.a) for (const [p, q] of [[c.a, c.b], [c.b, c.a]]) if (p.house && !p.isRoof && q.mass > 300 && q.im) p.house.hit(q.mass * sp * .0011, c.x, c.y, c.z, 2); const N = c.b && c.b.ent && c.b.ent.isNpc || c.a && c.a.ent && c.a.ent.isNpc || c.a && c.a.ent && c.a.ent.isTeil || c.b && c.b.ent && c.b.ent.isTeil; if (n < 7 && sp > 1.6 && !N) { const m = Math.max(c.a && c.a.im ? c.a.mass : 0, c.b && c.b.im ? c.b.mass : 0), M = (c.a && c.a.ent && c.a.ent.def.metal) || (c.b && c.b.ent && c.b.ent.def.metal); n++; Snd.play(M ? 'metal' : m > 220 ? 'thud' : 'wood', { pos: c, gain: clamp(sp * .06, .06, .8) * clamp(.35 + m * .004, .35, 1.2), ref: 7 + Math.min(16, m * .02), rate: clamp(1.5 - Math.log10(m + 1) * .24, .55, 1.5) }); if (sp > 6 && m > 60) dust(c.x, c.y + .05, c.z, .5, 3, STAUB.hell, .35); } if (n < 7 && N && sp > 3) { n++; Snd.play('thud', { pos: c, gain: .3, ref: 8, rate: 1.4 }); }
  } PH.events.length = 0;
}

const hideHand = () => { VM.visible = false; if (Ghost.mesh) Ghost.mesh.visible = false; if (Ghost.ring) Ghost.ring.visible = false; };
let last = 0, fpsT = 0, fpsN = 0, clockT = 5; const perf = { fps: 60, cpu: 0 };
function step(rdt) { // ein Bild Spielzeit
  const live = G.mode !== 'pause'; G.real += rdt; G.scale = damp(G.scale, G.scaleGoal, 9, rdt); if (Math.abs(G.scale - G.scaleGoal) < .004) G.scale = G.scaleGoal; const dt = live ? Math.min(rdt, G.mode === 'show' || G.mode === 'menu' ? .1 : 1 / 30) * G.scale : 0; G.dt = dt; const wa = G.real * .05; G.wind.set((1.2 + Math.sin(wa) * 1.4) * SET.wind * 3, 0, Math.cos(wa * .7) * 1.6 * SET.wind);
  if (G.mode === 'show') Show.tick(rdt); if (dt > 0) {
    G.t += dt; runTimers(); if (G.mode === 'menu') Menu.tick(dt); Shots.tick(); if (T_.grab) tickGrab(dt); const n = Math.max(1, Math.ceil(dt / (1 / 60) - .01)); for (let i = 0; i < n; i++) { PH.step(dt / n); contacts(); } tickItems(dt); for (const w of Waves) waveHit(w); Debris.tick(dt); for (const h of Houses) h.tick(dt); church.tick(dt); Trees.tick(dt); tickNpcs(dt);
  }
  shakeV = Math.max(0, shakeV - rdt * (1.1 + shakeV * 1.2)); if (G.mode === 'show') { hideHand(); Show.camera(rdt); } else if (base === 'menu') { hideHand(); Menu.camera(); } else tickPlayer(dt, rdt); const e = camera.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1; camR.x = e[0] / l; camR.z = e[2] / l;
  LM.tick(Math.max(dt, .0001)); tickFx(dt, rdt); tickPools(); LampMap.tick(); Scorch.tick(); Krater.tick(); Gras.tick(); WU.uLampK.value = ENV.lamp; clockT -= rdt; if (clockT < 0) { clockT = 5; church.clock(); } Snd.listen(camera); Snd.tick(); Bubbles.tick(rdt); Linse.tick(rdt); if (G.hud) tickHud(rdt); Silvester.tick(rdt);
}
// Leistung nachregeln: erst weniger Bildpunkte, reicht das nicht, eine Grafikstufe tiefer. Eine von Hand gewählte Stufe bleibt
const Takt = {
  s: 0, n: 0, ruhe: 2, gut: 0, nix: 0, vor: 0, alt: 1, lahm: 0, probe: null, aus: false,
  neu() { this.s = this.n = this.gut = this.nix = this.vor = this.lahm = 0; this.ruhe = 2; this.aus = false; this.probe = null; },
  tick(rdt) {
    this.s += rdt; if (this.aus || ++this.n < 8 || this.s < 1.1) return; const m = this.s / this.n, p = this.probe; this.s = this.n = 0; if (this.ruhe > 0) { this.ruhe--; return; }
    const fest = m > .031 && m < .036; // genau 30 Bilder je Sekunde gibt oft das Gerät vor, dann hilft Senken nicht
    if (p) { this.probe = null; if (fest && m > p.m * .95) { setQuality(p.q); this.aus = true; return; } saveSet(); ui.toast(`Grafik auf „${G.q.name}“ gestellt, damit es flüssig läuft. Ändern kannst du das in den Einstellungen.`, 6); }
    if (m < 1 / 42) { this.vor = this.nix = this.lahm = 0; if (m < 1 / 56 && resScale < 1 && ++this.gut > 6) { this.gut = 0; resScale = Math.min(1, resScale * 1.1); resize(); } return; }
    this.gut = -8; this.nix = this.vor && m > this.vor * .95 ? this.nix + 1 : 0; this.lahm = m > .06 ? this.lahm + 1 : 0; const L = Object.keys(QUALITY), i = L.indexOf(SET.q);
    if (i > 0 && !SET.qFest && (this.lahm > 1 || resScale < .66)) { const q = SET.q; setQuality(L[i - 1]); this.neu(); this.probe = { q, m }; return; }
    if (fest && this.nix > 2) { this.aus = true; resScale = this.alt; resize(); return; }
    if (resScale > .46) { if (!this.vor) this.alt = resScale; this.vor = m; resScale = Math.max(.45, resScale * .86); resize(); }
  },
};
function frame(now) {
  if (Technik.weg) return; requestAnimationFrame(frame); const rdt = clamp((now - last) / 1000, .001, .25); last = now; const a = performance.now(); Himmel.tick(); step(rdt); renderFrame(); Technik.tick(); if (Photo.shot) snap(); perf.cpu = lerp(perf.cpu, performance.now() - a, .05); fpsT += rdt; fpsN++; if (fpsT > .5) { perf.fps = fpsN / fpsT; fpsT = fpsN = 0; }
  if (SET.autoRes && !document.hidden) Takt.tick(rdt);
}

async function boot() {
  const p = (v, t) => BOOT.p(v, t), W = async (v, t) => { p(v, t); await nextFrame(); }; await W(.12, 'Etiketten werden gedruckt …'); try { await Promise.race([Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('600 20px Barlow')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* Ersatzschrift */ }
  Technik.an(); if (calm) SET.shake = false; resize(true); Stoffe.init(); await Stoffe.backen(v => p(.12 + v * .08, 'Putz, Holz und Rasen werden gemischt …')); LampMap.init(); Scorch.init(); await W(.2, 'Berge werden aufgeschüttet …'); buildMask(); buildPools(); buildSnow(); buildTerrain(); await W(.32, SET.jahr === 'winter' ? 'See friert fast zu …' : 'See wird eingelassen …'); Water.init(); Win.init(); Trees.build(); Debris.init(); await W(.42, 'Dorf wird eingerichtet …'); buildVillage(); Maske.fertig(); await W(.56, SET.jahr === 'winter' ? 'Bewohner ziehen Jacken an …' : 'Rasen wird gemäht …'); LM.build(); Gras.build(); Water.quality(); Ropes.init(); placeProps(); Linse.init(); npcInit(); Bubbles.init(); jahrBild(); setTime(SET.time);
  await buildSounds(v => p(.58 + v * .28, 'Schwarzpulver wird gemischt …')); await W(.88, 'Kiste wird einsortiert …'); vmInit(); buildHud(); ghostFor(T_.item); vmSwitch(); ui.touch(coarse); if (!coarse) In.mode = 'lock'; for (let i = 0; i < 3; i++) step(1 / 60); await W(.9, 'Lunte wird gelegt …'); await Technik.uebersetzen(v => p(.9 + v * .08, 'Lunte wird gelegt …')); camera.updateMatrixWorld(); renderFrame(); await gpuRuhe(); if (Technik.weg) return; await W(1, 'Fertig.');
  addEventListener('resize', () => { resize(); ui.joy(); }); $('#laden').hidden = true; $('#titelmenue').hidden = false; window.__ready = true; G.mode = 'menu'; base = 'menu'; initDownloads(); last = performance.now(); requestAnimationFrame(frame); setTimeout(() => Wache.gut(), 60000);
  if (Wache.n) ui.toast(`Der letzte Start ist abgebrochen. Deshalb läuft das Spiel jetzt mit der Grafik „${G.q.name}“. Ändern kannst du das in den Einstellungen.`, 9); else if (GPU.ohne) ui.toast('Dein Browser malt gerade ohne Grafikkarte, das ruckelt. Schalte in seinen Einstellungen die Hardwarebeschleunigung ein.', 9);
}
// Nach einer Aktualisierung der Seite oder einem Neustart wegen der Grafik geht es mit demselben Aufbau weiter
function start(data) {
  let rest = null; try { rest = JSON.parse(sessionStorage.getItem('krawumm.rest')); sessionStorage.removeItem('krawumm.rest'); } catch (e) { /* nichts gesichert */ } const d = data && data.world ? data : rest;
  boot().then(() => { if (d && d.world && d.world.ents) try { if (loadWorld(d.world)) { restored = true; startGame.done = true; const q = d.pl; if (q && [q.x, q.y, q.z, q.yaw, q.pitch].every(Number.isFinite)) Object.assign(PL, q); ui.toast(d === rest ? 'Dein Aufbau ist noch da.' : 'Neue Version geladen, dein Aufbau ist noch da.'); } } catch (e) { /* frisch starten */ } }).catch(e => { console.error(e); BOOT.fail('Dein Browser konnte die 3D-Welt nicht aufbauen: ' + (e && e.message || 'unbekannter Fehler') + '.'); });
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => startGame.done || restored ? weltStand() : {});
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
