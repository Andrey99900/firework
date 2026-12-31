// ============================================================
//  14 Spieler – Bewegung, Eingabe, Werkzeuge
// ============================================================
const PL = { x: 0, y: 0, z: -19, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: .06, ground: true, fly: false, bob: 0, roll: 0, stun: 0, step: 0, eye: 1.64, chute: false, ride: null, land: 0, air: 0, wet: false, fov: 0 };
const In = { keys: new Set(), mode: coarse ? 'touch' : 'lock', locked: false, jx: 0, jy: 0, down: false, alt: false, up: false, dn: false, sprint: false, dx: 0, dy: 0 };
const TOOLS = [
  { id: 'bauen', name: 'Bauen', key: '1–8', tip: 'Klick: aufstellen · Rechtsklick: in der Hand anzünden · R: drehen' }, { id: 'greif', name: 'Greifen', key: 'G', tip: 'Halten: tragen · Rechtsklick: werfen · Mausrad: Abstand' }, { id: 'zuend', name: 'Anzünden', key: 'E', tip: 'E funktioniert immer, auch auf 45 Meter' },
  { id: 'lunte', name: 'Verkabeln', key: 'V', tip: 'Nacheinander anklicken · Mausrad: Brenngeschwindigkeit' }, { id: 'weg', name: 'Löschen', key: 'X', tip: 'Klick: Gegenstand entfernen' }, { id: 'werfer', name: 'Pyro-Werfer', key: 'B', tip: 'Klick: schießen · Rechtsklick: Munition wechseln' }];
const GUNS = [{ n: 'Leuchtkugel', cd: .32 }, { n: 'Gatling', cd: .065 }, { n: 'TNT-Granate', cd: .75 }];
const T_ = { cur: 'bauen', item: 'racker', rot: 0, gun: 0, fuse: 0, last: null, wire: null, grab: null, gd: 3, cd: 0, undo: [], lastP: null, kick: 0, auto: store.get('auto', false) };
let hotbar = store.get('hotbar', null); if (!Array.isArray(hotbar) || hotbar.length !== 8) hotbar = ['racker', 'komet', 'jahr', 'kamuro', 'aetna', 'tnt', 'auto', 's_wald'];
hotbar = hotbar.map(id => DEFS.has(id) || SCENES.has(id) || /^c\d/.test(id) ? id : 'racker');
const Aim = { hit: null, ent: null, npc: null, dist: 99, d: V(0, 0, -1), o: V() };

const itemOf = id => DEFS.get(id) || SCENES.get(id);
function setTool(id, quiet) { if (T_.grab) letGo(); T_.wire = null; T_.cur = id; if (!quiet) Snd.ui('click', .16); ui.tool(); vmSwitch(); }
function setItem(id) { if (!itemOf(id)) return; T_.item = id; T_.cur = 'bauen'; T_.rot = 0; ghostFor(id); ui.tool(); vmSwitch(); }

// ---- Vorschau beim Bauen ----
const Ghost = { mesh: null, ring: null, ok: false, x: 0, y: 0, z: 0, ry: 0 };
function ghostFor(id) {
  if (Ghost.mesh) { scene.remove(Ghost.mesh); if (Ghost.mesh.material !== undefined) Ghost.mesh.material.dispose(); Ghost.mesh = null; } const d = DEFS.get(id); if (d) { const b = batchOf(d); const m = new THREE.MeshBasicMaterial({ vertexColors: true, map: b.mat.map || null, transparent: true, opacity: .62, depthWrite: false, color: new Color(.42, .46, .5) }); if (d.tint) m.color.setRGB(d.tint[0] * .7 + .1, d.tint[1] * .7 + .1, d.tint[2] * .7 + .1); Ghost.mesh = new THREE.Mesh(b.geo, m); Ghost.mesh.renderOrder = 4; scene.add(Ghost.mesh); }
  if (!Ghost.ring) { Ghost.ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false, color: new Color(.2, 1, .35) })); Ghost.ring.renderOrder = 5; scene.add(Ghost.ring); }
}
const yawOf = b => Math.atan2(b.r[2], b.r[8]);
function tickGhost() {
  const on = G.mode === 'play' && T_.cur === 'bauen' && !PL.ride && !HA.e && !ICH.tot && ICH.hand() && !(Aim.npc && Aim.npcD < 4 && handbar(DEFS.get(T_.item))); if (Ghost.mesh) Ghost.mesh.visible = on; if (Ghost.ring) Ghost.ring.visible = on; Ghost.ok = false; if (!on) return; const d = DEFS.get(T_.item), sc = SCENES.get(T_.item); if (!d && !sc) return; const half = d ? d.half : [sc.size / 2, 0, sc.size / 2], h = Aim.hit, max = sc ? 40 : 15; let x, y, z, ok = true, ry = PL.yaw + T_.rot;
  if (h && Aim.dist < max && h.ny > .45) { x = h.x; y = h.y; z = h.z; const b = h.body; if (d && b && b.ent && b.ent.def === d && b.r[4] > .97) { ry = yawOf(b) + Math.round(T_.rot / (Math.PI / 4)) * Math.PI / 4; if (Math.abs(x - b.x) < half[0] * .5 && Math.abs(z - b.z) < half[2] * .5 + .03) { x = b.x; z = b.z; } } }
  else { const t = h && Aim.dist < max ? Math.max(.6, Aim.dist - Math.max(half[0], half[2]) - .08) : Math.min(max, 9), px = Aim.o.x + Aim.d.x * t, pz = Aim.o.z + Aim.d.z * t, py = Aim.o.y + Aim.d.y * t, r = PH.ray(px, Math.max(py, groundH(px, pz) + .3), pz, 0, -1, 0, 60, null); x = px; z = pz; y = r ? r.y : groundH(px, pz); }
  if (y < WATER + .1 && groundH(x, z) < WATER) { y = WATER + .05; ok = !!(d && d.half); } if (Math.hypot(x - PL.x, z - PL.z) < half[0] + .25 && y < PL.y + 1.2 && y + half[1] * 2 > PL.y && !sc) ok = false;
  Object.assign(Ghost, { x, y, z, ry, ok }); if (Ghost.mesh && d) { Ghost.mesh.position.set(x, y + half[1] + .004, z); Ghost.mesh.rotation.set(0, ry, 0); Ghost.mesh.material.opacity = ok ? .62 : .22; } const r = Math.max(half[0], half[2]) * (sc ? 1 : 1.25) + .06; Ghost.ring.position.set(x, y + .03, z); Ghost.ring.scale.setScalar(r); Ghost.ring.material.color.setRGB(ok ? .2 : 1, ok ? 1 : .12, ok ? .35 : .08);
}
const MAXE = coarse ? 180 : 520, built = () => { let n = 0; for (const e of Ents) if (!e.world) n++; return n; }; // Obergrenze für selbst Aufgebautes
function place() {
  if (!Ghost.ok) return false; if (built() >= MAXE) { ui.toast('Mehr passt nicht aufs Feld. Lösch etwas oder zünd es an.'); return false; } const sc = SCENES.get(T_.item); let L; if (sc) { L = sc.fn(Ghost.x, Ghost.z, Ghost.ry).filter(Boolean); } else { const e = spawn(T_.item, Ghost.x, Ghost.y + .004, Ghost.z, Ghost.ry); if (!e) return false; L = [e]; if (T_.auto && e.def.kind && T_.last && !T_.last.gone && T_.last.state === 'idle' && Math.hypot(T_.last.body.x - e.body.x, T_.last.body.z - e.body.z) < 14) Ropes.add(T_.last, e, T_.fuse); if (e.def.kind) T_.last = e; }
  T_.undo.push(L); if (T_.undo.length > 60) T_.undo.shift(); T_.lastP = [Ghost.x, Ghost.y, Ghost.z]; Snd.play('thump', { pos: { x: Ghost.x, y: Ghost.y, z: Ghost.z }, gain: .35, rate: 1.5, ref: 6 }); dust(Ghost.x, Ghost.y + .05, Ghost.z, .4, 4, STAUB.hell, .3); T_.kick = 1; placed++; if (placed === 1) award('bau'); return true;
}
let placed = 0;
function undo() { const L = T_.undo.pop(); if (!L) return; for (const e of L) if (!e.gone && e.state !== 'fuse' && e.state !== 'fire') { poof(e); e.remove(); } Snd.ui('pop', .2); }
function poof(e) { const b = e.body; dust(b.x, b.y, b.z, Math.max(.3, e.half[0]), 7, [.7, .75, .85], .45); }

// ---- Anzünden, auch aus der Ferne ----
function igniteAim() {
  if (ICH.tot) return; if (HA.e) { wirf(); return; } if (ICH.beimSani()) return; if (In.mode === 'touch' && ICH.pflegen()) return; if (Aim.npc && Aim.npc.hat && Aim.npc.hat.state === 'idle' && Aim.npcD < 45) { Aim.npc.hat.ignite(); Snd.play('hiss', { pos: Aim.npc, gain: .35, rate: 2 }); T_.kick = 1; return; } if (Aim.npc && Aim.npcD < 9 && !Aim.npc.g.tot && !Aim.npc.wund) { Aim.npc.say('ruhe', 1, 2.6); Aim.npc.look = { x: PL.x, y: 1.6, z: PL.z }; Aim.npc.lookT = 3; return; } let e = Aim.ent; if (!e || !e.def.kind || e.state !== 'idle') { // großzügig zielen: nächstes Feuerwerk nahe der Blickrichtung
    let best = null, bs = .965; for (const c of Ents) { if (!c.def.kind || c.state !== 'idle') continue; const dx = c.body.x - Aim.o.x, dy = c.body.y - Aim.o.y, dz = c.body.z - Aim.o.z, l = Math.hypot(dx, dy, dz); if (l > 45) continue; const k = (dx * Aim.d.x + dy * Aim.d.y + dz * Aim.d.z) / l - l * .0006; if (k > bs) { bs = k; best = c; } } if (best) e = best; }
  if (e && e.def.kind && e.state === 'idle') {
    const b = e.body, d = Math.hypot(b.x - PL.x, b.y - PL.y - 1, b.z - PL.z); T_.kick = 1; if (e.def.kind === 'klo' && d < 4.4 && !PL.fly) { PL.ride = e; ui.toast('Eingestiegen. Viel Glück!'); award('ritt'); } if (d < 4.2) { e.ignite(); Snd.play('hiss', { pos: b, gain: .3, rate: 2 }); } else { const T = d / 70, p = fusePoint(e, 1, {}), o = vmTip(); emitT(o.x, o.y, o.z, (p.x - o.x) / T, (p.y - o.y) / T, (p.z - o.z) / T, T, .25, 9, 4, .8, .06, 0, 0, .1, .4, .3); emitS(o.x, o.y, o.z, (p.x - o.x) / T, (p.y - o.y) / T, (p.z - o.z) / T, T, .16, 16, 9, 3, 0, 0, 0); Snd.play('hiss', { flat: true, gain: .12, rate: 2.4 }); later(T, () => e.ignite()); } if (!igniteAim.n) { igniteAim.n = 1; award('funke'); } return;
  }
  if (Aim.ent && Aim.dist < 6) { if (Aim.ent.def.car) { carAlarm(Aim.ent); } else if (Aim.ent.def.id === 'mklo') Aim.ent.def.onBlast(Aim.ent, 1); else if (Aim.ent.def.burn) { Aim.ent.heat(3); } else if (Aim.ent.state === 'done') ui.toast('Schon abgebrannt. N lädt alles nach.'); }
}
// ---- Greifen ----
function grab() {
  if (Aim.npc && Aim.npcD < 9) { const n = Aim.npc; n.fly(0, 0, .5); n.rollT = 0; if (n.body) { n.body.vx = n.body.vy = n.body.vz = 0; take(n.body, Aim.npcD); } return; } const b = Aim.hit && Aim.hit.body; if (!b || !b.mass || Aim.dist > 16) return; if (b.mass > 5000) { ui.toast('Zu schwer. Nimm mehr TNT.'); return; } if (b.fixed) { if (b.ent && b.ent.loose) b.ent.loose(.2); else return; } take(b, Aim.dist);
}
function take(b, d) { T_.grab = b; b.held = true; b.off = false; T_.gd = clamp(d, 1.6 + Math.max(b.hx, b.hz), 16); T_.gy = yawOf(b) - PL.yaw; T_.gr = 0; b.wake(); Snd.ui('click', .2); }
function letGo(thr) { const b = T_.grab; T_.grab = null; if (!b || b.dead) return; b.held = false; b.wake(); if (thr) { const v = clamp(24 / Math.pow(Math.max(1, b.mass / 40), .22), 9, 24); b.vx = Aim.d.x * v + PL.vx; b.vy = Aim.d.y * v + 2.5; b.vz = Aim.d.z * v + PL.vz; b.wx = rnd(-4, 4); b.wz = rnd(-4, 4); Snd.play('hiss', { flat: true, gain: .1, rate: 2 }); T_.kick = 1; } }
function tickGrab(dt) {
  const b = T_.grab; if (!b) return; if (b.dead || b.fixed) { T_.grab = null; return; } const x = Aim.o.x + Aim.d.x * T_.gd, y = Math.max(Aim.o.y + Aim.d.y * T_.gd, groundH(Aim.o.x + Aim.d.x * T_.gd, Aim.o.z + Aim.d.z * T_.gd) + b.hy * .9), z = Aim.o.z + Aim.d.z * T_.gd, k = 13; b.wake(); let vx = (x - b.x) * k, vy = (y - b.y) * k, vz = (z - b.z) * k; const v = Math.hypot(vx, vy, vz), m = 26; if (v > m) { vx *= m / v; vy *= m / v; vz *= m / v; } b.vx = vx; b.vy = vy; b.vz = vz;
  if (b.ent && b.ent.isNpc) { b.wx *= .9; b.wy *= .9; b.wz *= .9; return; } const a = wrapA(PL.yaw + T_.gy + T_.gr - yawOf(b)), ux = b.r[1], uz = b.r[7]; b.wx = -uz * -9 * -1; b.wz = ux * 9; b.wy = clamp(a * 10, -9, 9); b.wx = -uz * 9;
}
// ---- Verkabeln, Löschen, Werfer ----
function wire() { const e = Aim.ent; if (!e || !e.def.kind || e.state !== 'idle') { T_.wire = null; return; } if (T_.wire && !T_.wire.gone && T_.wire !== e) { if (Ropes.add(T_.wire, e, T_.fuse)) { Snd.ui('click', .25); wired++; if (wired >= 10) award('kabel'); } } T_.wire = e; T_.kick = 1; Snd.ui('ok', .1); }
let wired = 0;
function del() { const e = Aim.ent; if (!e || Aim.dist > 30) return; poof(e); e.remove(); Snd.play('pop', { pos: e.body, gain: .3, rate: .7 }); T_.kick = 1; }
function shoot() {
  const g = GUNS[T_.gun], o = vmTip(), d = { x: Aim.d.x, y: Aim.d.y, z: Aim.d.z }, far = Aim.hit ? Math.min(60, Aim.dist) : 60, tx = Aim.o.x + d.x * far - o.x, ty = Aim.o.y + d.y * far - o.y, tz = Aim.o.z + d.z * far - o.z, l = Math.hypot(tx, ty, tz) || 1; d.x = tx / l; d.y = ty / l; d.z = tz / l; T_.cd = g.cd; T_.kick = 1;
  if (T_.gun === 0) { const c = pick(VIVID); Shots.fire({ x: o.x, y: o.y, z: o.z, d, v: 62, g: .7, T: 1.25, eff: { p: pick(['peonie', 'peonie', 'chrys', 'crossette', 'palme']), c, c2: pick(['silber', 'gold']), r: 14, n: 60, tip: Math.random() < .3 ? 'knister' : null }, comet: { c, el: .4, size: .26, I: 6 } }); muzzle(o.x, o.y, o.z, d, .35); Snd.play('thump', { flat: true, gain: .5, rate: 1.4 }); shake(.1); }
  else if (T_.gun === 1) { const s = .035; d.x += rnd(-s, s); d.y += rnd(-s, s); d.z += rnd(-s, s); const c = VIVID[(gunN++ / 6 | 0) % VIVID.length]; Shots.fire({ x: o.x, y: o.y, z: o.z, d, v: 78, g: .35, T: rnd(.95, 1.15), eff: { p: 'peonie', c, r: 5, n: 26, life: .8, size: .34 }, comet: { c, el: .16, size: .16, I: 7, gl: .1 } }); LM.add(o.x, o.y, o.z, [1, .7, .35], 40, .12, 'flash', .4, .04); emitS(o.x, o.y, o.z, 0, 0, 0, .04, .2, 20, 13, 5, 1, 0, 6); Snd.play('thump', { flat: true, gain: .34, rate: 2.1 }); shake(.035); }
  else { Shots.fire({ x: o.x, y: o.y, z: o.z, d: { x: d.x, y: d.y + .1, z: d.z }, v: 40, g: 1.5, T: 3.4, pow: 5.5, comet: { c: 'orange', el: .5, size: .3, gl: 1 } }); muzzle(o.x, o.y, o.z, d, .8); Snd.play('thump', { flat: true, gain: .9, rate: .9 }); shake(.3); }
}
let gunN = 0;

function primary(down) {
  if (G.mode !== 'play' || PL.ride) return; In.down = down; if (!down) { if (T_.cur === 'greif') letGo(); return; } if (ICH.tot) { ICH.klick(); return; } if (HA.e) { wirf(); return; } if (!ICH.hand() && T_.cur !== 'zuend') { ICH.ohne(); return; } switch (T_.cur) { case 'bauen': if (!schenken()) place(); break; case 'greif': grab(); break; case 'zuend': igniteAim(); break; case 'lunte': wire(); break; case 'weg': del(); break; case 'werfer': if (T_.cd <= 0) shoot(); break; }
}
function secondary() {
  if (G.mode !== 'play' || ICH.tot) return; if (HA.e) { wirf(); return; } if (T_.cur === 'bauen' && inDieHand()) return; if (T_.cur === 'greif') { if (T_.grab) letGo(true); else if (Aim.hit && Aim.hit.body && !Aim.hit.body.fixed) { const b = Aim.hit.body; b.push(Aim.d.x * b.mass * 14, (Aim.d.y + .3) * b.mass * 14, Aim.d.z * b.mass * 14); } } else if (T_.cur === 'werfer') { T_.gun = (T_.gun + 1) % GUNS.length; Snd.ui('click', .3); ui.tool(); } else if (T_.cur === 'bauen') { T_.rot += Math.PI / 4; Snd.ui('click', .12); } else if (T_.cur === 'lunte') T_.wire = null;
}
function wheel(s) {
  if (T_.cur === 'greif' && T_.grab) { T_.gd = clamp(T_.gd - s * .8, 1.6, 18); return; } if (T_.cur === 'lunte') { T_.fuse = (T_.fuse + s + FUSES.length) % FUSES.length; Snd.ui('click', .15); ui.tool(); return; } if (T_.cur === 'werfer') { T_.gun = (T_.gun + s + GUNS.length) % GUNS.length; Snd.ui('click', .15); ui.tool(); return; } pickSlot((slot + s + 8) % 8);
}

// ---- Tastatur und Maus ----
const isTyping = e => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
addEventListener('keydown', e => {
  if (isTyping(e)) { if (e.key === 'Escape') e.target.blur(); return; } const k = e.code; if (G.mode === 'play' || G.mode === 'show') { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(k)) e.preventDefault(); } if (e.repeat) return; In.keys.add(k); ui.key(k, e);
});
addEventListener('keyup', e => { In.keys.delete(e.code); }); addEventListener('blur', () => { In.keys.clear(); if (In.down) primary(false); });
function lock() {
  if (In.mode === 'touch') return; if (In.mode === 'drag') { return; } try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => noLock()); if (!canvas.requestPointerLock) noLock(); } catch (e) { noLock(); }
  clearTimeout(lock.t); lock.t = setTimeout(() => { if (!document.pointerLockElement && G.mode === 'play') noLock(); }, 900);
}
function noLock() { if (In.mode === 'drag' || document.pointerLockElement) return; In.mode = 'drag'; document.body.classList.add('drag'); ui.toast('Maus gedrückt halten und ziehen, um dich umzusehen. Kurzer Klick benutzt das Werkzeug.', 6); }
document.addEventListener('pointerlockerror', () => noLock());
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas; if (on) { In.locked = true; } else if (In.locked) { In.locked = false; In.keys.clear(); if (In.down) primary(false); if (G.mode === 'play') ui.pause(); } });
const turn = (dx, dy) => { const s = .0022 * SET.sens * (camera.fov / 75); PL.yaw -= dx * s; PL.pitch = clamp(PL.pitch - dy * s * (SET.invY ? -1 : 1), -1.55, 1.55); };
const drag = { id: null, x: 0, y: 0, m: 0, t: 0 }, joy = { id: null, x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => {
  Snd.start(); if (G.mode === 'show') return; if (G.mode !== 'play') return; if (e.pointerType === 'touch') { if (In.mode !== 'touch') ui.touch(true); if (joy.id === null && e.clientX < innerWidth * .42 && e.clientY > innerHeight * .3) { joy.id = e.pointerId; joy.x = e.clientX; joy.y = e.clientY; joy.m = 0; joy.t = performance.now(); ui.joy(e.clientX, e.clientY, 0, 0); } else if (drag.id === null) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: performance.now() }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* egal */ } return; }
  if (In.mode === 'lock') { if (!In.locked) { lock(); return; } if (e.button === 0) primary(true); else if (e.button === 2) secondary(); else if (e.button === 1) { e.preventDefault(); pickAim(); } return; }
  if (e.button === 2) { secondary(); return; } Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: performance.now(), hold: false }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* egal */ } drag.timer = setTimeout(() => { if (drag.id !== null && drag.m < 6 && (T_.cur === 'greif' || T_.cur === 'werfer')) { drag.hold = true; primary(true); } }, 160);
});
addEventListener('pointermove', e => {
  if (In.locked) { if (G.mode === 'play') turn(clamp(e.movementX, -300, 300), clamp(e.movementY, -300, 300)); return; } if (e.pointerId === joy.id) { let x = (e.clientX - joy.x) / 52, y = (e.clientY - joy.y) / 52; const l = Math.hypot(x, y); joy.m = Math.max(joy.m, l * 52); if (l > 1) { x /= l; y /= l; } In.jx = x; In.jy = y; In.sprint = l > 1.5; ui.joy(joy.x, joy.y, x, y); return; }
  if (e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (G.mode === 'play') turn(dx * (e.pointerType === 'touch' ? 2.5 : 2), dy * (e.pointerType === 'touch' ? 2.5 : 2)); }
});
const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; In.jx = In.jy = 0; In.sprint = false; ui.joy(); if (joy.m < 8 && performance.now() - joy.t < 260 && G.mode === 'play') { tapAim(e.clientX, e.clientY); primary(true); if (T_.cur !== 'greif') primary(false); } return; } if (e.pointerId === drag.id) { clearTimeout(drag.timer); drag.id = null; if (drag.hold) { drag.hold = false; primary(false); } else if (drag.m < 9 && performance.now() - drag.t < 330 && G.mode === 'play') { if (e.pointerType === 'touch') { tapAim(e.clientX, e.clientY); } primary(true); if (T_.cur !== 'greif') primary(false); } return; } if (e.button === 0 && In.down) primary(false); };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (G.mode !== 'play') return; const s = Math.sign(e.deltaY); const n = performance.now(); if (!s || n - (wheel.t || 0) < 60) return; wheel.t = n; wheel(s); }, { passive: true });
function pickAim() { const e = Aim.ent; if (e && !e.def.hidden) { const i = hotbar.indexOf(T_.item); if (i >= 0 && !hotbar.includes(e.def.id)) { hotbar[i] = e.def.id; store.set('hotbar', hotbar); } setItem(e.def.id); ui.bar(); } }
function tapAim(x, y) { aimFrom(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); tickGhost(); }

// ---- Zielen ----
function aimFrom(nx = 0, ny = 0) {
  const a = Aim, o = a.o.setFromMatrixPosition(camera.matrixWorld), d = a.d.set(nx, ny, .5).unproject(camera).sub(o).normalize(), h = PH.ray(o.x, o.y, o.z, d.x, d.y, d.z, 90, T_.grab); a.hit = h; a.dist = h ? h.t : 999; a.ent = h && h.body && h.body.ent && !h.body.ent.isNpc ? h.body.ent : null; a.npc = h && h.body && h.body.ent && h.body.ent.isNpc ? h.body.ent : null; a.npcD = a.dist;
  if (T_.cur === 'greif' && !a.ent && !a.npc) { let q0 = .15; for (const t of Teile.L) { const b = t.body, dx = b.x - o.x, dy = b.y - o.y, dz = b.z - o.z, w = dx * d.x + dy * d.y + dz * d.z; if (b.off || w < .3 || w > Math.min(a.dist + .4, 4.5)) continue; const q = Math.hypot(dx - d.x * w, dy - d.y * w, dz - d.z * w); if (q < q0) { q0 = q; a.ent = t; a.dist = w; a.hit = { ...h, body: b, t: w }; } } } // Kleinteile liegen flach: knapp daneben gezielt zählt auch
  for (const n of Npcs) { if (n.body || n.state === 'gone') continue; if (n.liegt) { if (d.y > -.02) continue; const t = (n.y + .2 - o.y) / d.y, q = Math.hypot(o.x + d.x * t - n.x, o.z + d.z * t - n.z); if (t > 0 && t < a.dist + .6 && t < 30 && q < .62 && (!a.npc || t < a.npcD)) { a.npc = n; a.npcD = t; a.ent = null; } continue; } const dx = n.x - o.x, dz = n.z - o.z, t = (dx * d.x + dz * d.z) / (d.x * d.x + d.z * d.z + 1e-6); if (t < .3 || t > a.dist || t > 40) continue; const px = o.x + d.x * t - n.x, pz = o.z + d.z * t - n.z, py = o.y + d.y * t; if (px * px + pz * pz < .12 && py > n.y && py < n.y + 1.9 && (!a.npc || t < a.npcD)) { a.npc = n; a.npcD = t; a.ent = null; } }
}

// ---- Bewegung ----
const RAD = .32;
function collide() { // drei Kugeln gegen alle nahen Körper
  PL.ground = false; for (let it = 0; it < 2; it++) for (const b of PH.all) {
    if (b.off || b === T_.grab || b.x0 > PL.x + RAD || b.x1 < PL.x - RAD || b.z0 > PL.z + RAD || b.z1 < PL.z - RAD || b.y0 > PL.y + 1.76 || b.y1 < PL.y - .05) continue; if (PL.ride && b === PL.ride.body) continue;
    for (const h of [RAD, .9, 1.45]) {
      const dx = PL.x - b.x, dy = PL.y + h - b.y, dz = PL.z - b.z, r = b.r, lx = r[0] * dx + r[3] * dy + r[6] * dz, ly = r[1] * dx + r[4] * dy + r[7] * dz, lz = r[2] * dx + r[5] * dy + r[8] * dz, cx = clamp(lx, -b.bx, b.bx), cy = clamp(ly, -b.hy, b.hy), cz = clamp(lz, -b.bz, b.bz); let ex = lx - cx, ey = ly - cy, ez = lz - cz, d = Math.hypot(ex, ey, ez), pen; if (d > RAD) continue;
      if (d < 1e-5) { const px = b.bx - Math.abs(lx), py = b.hy - Math.abs(ly), pz = b.bz - Math.abs(lz), m = Math.min(px, py, pz); ex = ey = ez = 0; if (m === py) ey = Math.sign(ly) || 1; else if (m === px) ex = Math.sign(lx) || 1; else ez = Math.sign(lz) || 1; pen = m + RAD; } else { ex /= d; ey /= d; ez /= d; pen = RAD - d; }
      if (!b.fixed && b.mass > 25 && !b.sleep) ICH.getroffen(b); const nx = r[0] * ex + r[1] * ey + r[2] * ez, ny = r[3] * ex + r[4] * ey + r[5] * ez, nz = r[6] * ex + r[7] * ey + r[8] * ez, dyn = !b.fixed && b.mass, vn = PL.vx * nx + PL.vy * ny + PL.vz * nz; if (dyn && b.mass < 1500 && ny < .5) { const j = Math.min(80, 240 * pen + Math.max(0, -vn) * 18); b.push(-nx * j, Math.max(0, -ny * j * .3), -nz * j, PL.x, PL.y + h, PL.z); pen *= b.mass > 120 ? 1 : .55; }
      PL.x += nx * pen; PL.y += ny * pen; PL.z += nz * pen; if (vn < 0) { PL.vx -= nx * vn; PL.vy -= ny * vn; PL.vz -= nz * vn; } if (ny > .55) { PL.ground = true; PL.gv = dyn ? b : null; }
    }
  }
}
function movePlayer(dt) {
  if (PL.ride || ICH.tot) return; const K = In.keys, free = G.mode === 'play', lahm = PL.fly ? 1 : ICH.tempo(); let fx = 0, fz = 0; if (free) { fx = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) + In.jx; fz = (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) - (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) + In.jy; } const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; } const run = free && lahm > .5 && (K.has('ShiftLeft') || K.has('ShiftRight') || In.sprint), c = Math.cos(PL.yaw), s = Math.sin(PL.yaw), up = free && (K.has('Space') || In.up), dn = free && (K.has('ControlLeft') || K.has('KeyC') || In.dn); PL.stun = Math.max(0, PL.stun - dt);
  if (PL.fly) { const v = run ? 42 : 15, cp = Math.cos(PL.pitch), sp = Math.sin(PL.pitch), tx = (fx * c + fz * s * cp) * v, tz = (-fx * s + fz * c * cp) * v, ty = (-fz * sp + (up ? 1 : 0) - (dn ? 1 : 0)) * v; PL.vx = damp(PL.vx, tx, 7, dt); PL.vy = damp(PL.vy, ty, 7, dt); PL.vz = damp(PL.vz, tz, 7, dt); }
  else {
    const gh = groundH(PL.x, PL.z); PL.wet = gh < WATER - .2 && PL.y < WATER - .55; const v = (PL.wet ? 2.4 : run ? 8.6 : 4.9) * lahm * (PL.stun > 0 ? .2 : 1), a = PL.ground || PL.wet ? (PL.stun > 0 ? 1.4 : 12) : 2.2; if (l > .01 || PL.ground || PL.wet) { PL.vx = damp(PL.vx, (fx * c + fz * s) * v, a, dt); PL.vz = damp(PL.vz, (-fx * s + fz * c) * v, a, dt); }
    if (PL.wet) { PL.vy = damp(PL.vy, (WATER - 1.32 - PL.y) * 5 + (up ? 2.6 : 0), 5, dt); if (!PL.cold) { PL.cold = true; splash(PL.x, PL.z, 1.6); ui.toast(winter() ? 'Zwei Grad. Erfrischend.' : 'Siebzehn Grad. Erfrischend.'); } } else { PL.vy -= GRAV * dt; if (PL.chute && PL.vy < -5) PL.vy = damp(PL.vy, -5, 6, dt); if (gh > WATER) PL.cold = false; if (up && PL.ground && PL.stun <= 0 && lahm > .4) { PL.vy = 5.4; PL.ground = false; Snd.play('step', { flat: true, gain: .25, rate: 1.3 }); } }
  }
  const sp0 = Math.hypot(PL.vx, PL.vy, PL.vz); if (sp0 > 60) { const k = 60 / sp0; PL.vx *= k; PL.vy *= k; PL.vz *= k; } const n = Math.max(1, Math.ceil(sp0 * dt / .25)), vy0 = PL.vy; const was = PL.ground; for (let i = 0; i < n; i++) { PL.x += PL.vx * dt / n; PL.y += PL.vy * dt / n; PL.z += PL.vz * dt / n; collide(); const g = groundH(PL.x, PL.z); if (PL.y <= g + .001) { PL.y = g; if (PL.vy < 0) PL.vy = 0; PL.ground = true; PL.gv = null; } else if (was && !PL.fly && PL.vy <= .1 && PL.y - g < .35 && !PL.ground) { PL.y = g; PL.ground = true; } }
  if (PL.ground && PL.gv && l < .05) { PL.vx = damp(PL.vx, PL.gv.vx, 10, dt); PL.vz = damp(PL.vz, PL.gv.vz, 10, dt); } PL.x = clamp(PL.x, -340, 340); PL.z = clamp(PL.z, -420, 360); if (PL.y > 330) PL.y = 330;
  if (PL.ground) { if (vy0 < -5) { PL.land = Math.min(.5, -vy0 * .03); Snd.play('step', { flat: true, gain: .5, rate: .7 }); if (vy0 < -11 && !PL.chute) { PL.stun = .6; shake(.35); ICH.sturz(-vy0); } } if (PL.air > 1.4 && PL.top > 25) award('flug'); PL.air = 0; PL.top = 0; PL.chute = false; const v = Math.hypot(PL.vx, PL.vz); PL.step += v * dt; if (PL.step > (lahm < .4 ? .42 : run ? 2.3 : 1.65)) { PL.step = 0; ICH.schritt(lahm < .4); Snd.play('step', { flat: true, gain: .16 + v * .012, rate: rnd(.85, 1.15) }); } PL.bob += v * dt * 1.9; } else if (!PL.fly) { PL.air += dt; PL.top = Math.max(PL.top || 0, PL.y); }
}
pullPlayer = (h, dt, e) => { if (PL.fly || PL.ride || ICH.tot || G.mode !== 'play') return; const dx = h.x - PL.x, dy = h.y - PL.y - 1, dz = h.z - PL.z, d = Math.hypot(dx, dy, dz); if (d > 38) return; const f = Math.min(34, 420 / (d * d + 20) + 4 * (1 - d / 38)) * e * dt; PL.vx += dx / d * f * 1.6; PL.vy += dy / d * f + (d < 14 ? GRAV * dt * .9 : 0); PL.vz += dz / d * f * 1.6; if (d < 14) PL.ground = false; shake(.02 * (1 - d / 38)); if (d < 2.3) { FXV.flash = 1; Object.assign(PL, { x: rnd(-30, 30), y: 95, z: rnd(-100, -40), vx: 0, vy: 0, vz: 0, chute: true }); ui.toast('Du warst kurz weg. Willkommen zurück.'); award('innen'); } };

// ---- Werkzeug in der Hand ----
const VM = new THREE.Group(); VM.visible = false; camera.add(VM); const vmParts = {}, vmHands = {}; let vmFlame = null, vmHand = null;
const UVG = { value: new THREE.Vector4(0, 0, .37, 0) }, UVS = { value: new THREE.Vector4(1, .5, .61, 0) }, matHand = worldMat({ hand: true, gore: true, vg: UVG }), matStumpf = worldMat({ hand: true, gore: true, stumpf: true, vg: UVS });
// Was du trägst: im Sommer T-Shirt und Jeans, im Winter Jacke und Stiefel. Haut wie an den Schnittflächen
const TRACHT = { sommer: { coat: '#566a70', trou: '#2f4460', schuh: '#c9c5b8', arm: 'K' }, winter: { coat: '#26334a', trou: '#1f2a44', schuh: '#17181b', arm: 'L' } }, ich_ = () => TRACHT[SET.jahr] || TRACHT.sommer;
// Griffe: W Handgelenk, f Richtung der Finger, n Richtung der Handfläche, w Beugung je Gelenk (Grund-, Mittel-, Endgelenk), s Spreizung,
// daumen: drei Punkte in Handmaßen [längs, zur Handfläche, zum Zeigefinger], arm: Richtung zum Ellbogen
const GRIFF = {
  griff: { W: [.007, .003, .062], f: [-.04, .03, -1], n: [-1, 0, .04], w: [[.72, 1.42, .82], [.76, 1.48, .86], [.80, 1.50, .88], [.84, 1.50, .90]], s: [.05, .01, -.03, -.08], daumen: [[.040, .013, .036], [.057, .039, .045], [.073, .061, .041]], arm: [.10, -.30, .95] },
  offen: { W: [.010, -.002, .066], f: [-.06, .10, -1], n: [-.22, -1, -.10], w: [[.20, .30, .22], [.14, .28, .20], [.20, .34, .24], [.30, .40, .26]], s: [.13, .03, -.07, -.18], daumen: [[.038, .012, .038], [.057, .020, .062], [.079, .023, .077]], arm: [.12, -.38, .92] },
  teller: { W: [.004, -.012, .062], f: [.02, -.02, -1], n: [-.06, 1, -.02], w: [[.10, .34, .30], [.06, .30, .28], [.10, .36, .30], [.20, .42, .32]], s: [.15, .03, -.08, -.22], daumen: [[.036, .010, .038], [.050, .022, .065], [.063, .041, .083]], arm: [.12, -.46, .88] },
};
const GLIED3 = [[.044, .026, .022], [.048, .030, .023], [.044, .028, .022], [.034, .021, .019]], KNOECHEL = [[.092, .0275], [.095, .0088], [.090, -.0105], [.082, -.0285]], WEG = [0, 4, 1, 2, 3]; // Reihenfolge, in der Finger verloren gehen
function griffP(G_) { // Gelenkpunkte aus Winkeln
  const W = V(...G_.W), f = V(...G_.f).normalize(), n = V(...G_.n); n.addScaledVector(f, -n.dot(f)).normalize(); const s = f.clone().cross(n), a3 = v => [v.x, v.y, v.z], P = (l, t, q) => a3(W.clone().addScaledVector(f, l).addScaledVector(n, t).addScaledVector(s, q));
  const fing = GLIED3.map((L, i) => { const q = W.clone().addScaledVector(f, KNOECHEL[i][0]).addScaledVector(s, KNOECHEL[i][1]), r = f.clone().multiplyScalar(Math.cos(G_.s[i])).addScaledVector(s, Math.sin(G_.s[i])), O = [a3(q)]; let a = 0; L.forEach((l, k) => { a += G_.w[i][k]; q.addScaledVector(r, Math.cos(a) * l).addScaledVector(n, Math.sin(a) * l); O.push(a3(q)); }); return O; });
  return { w: a3(W), n: a3(n), fing, thumb: G_.daumen.map(d => P(...d)), f, s, N: n };
}
function vmHandGeo(pose, n) { // n = Zahl der Finger, die noch dran sind
  const k = pose + n; if (vmHands[k]) return vmHands[k]; const B = figNetz(), G_ = GRIFF[pose], P = griffP(G_), weg = new Set(WEG.slice(0, 5 - n)), h = [.0040, .0030, .0025][G.q.detail], ton = handTon(P), hf = handF(P, weg), arm = V(...G_.arm).normalize(), w0 = V(...P.w), q = l => { const p = w0.clone().addScaledVector(arm, l); return [p.x, p.y, p.z]; };
  // Unterarm läuft hinter dem Handgelenk weiter: flach an der Hand, zum Ellbogen hin rund
  const ua = [kegelF(q(-.004), q(.070), .0185, .0230), kegelF(q(.055), q(.17), .0225, .0390), kegelF(q(.16), q(.34), .0385, .0440)], sN = P.s, na = [-.008, .008].map(d => kegelF([P.w[0] + sN.x * d, P.w[1] + sN.y * d, P.w[2] + sN.z * d], q(.075), .0175, .0215)), fa = (x, y, z) => sMin(sMin(sMin(ua[0](x, y, z), ua[1](x, y, z), .03), ua[2](x, y, z), .03), sMin(na[0](x, y, z), na[1](x, y, z), .01), .02), quer = (x, y, z) => (x - w0.x) * arm.x + (y - w0.y) * arm.y + (z - w0.z) * arm.z, kurz = ich_().arm === 'K';
  let lo = [9, 9, 9], hi = [-9, -9, -9]; for (const c of [...P.fing, P.thumb, [P.w]]) for (const p of c) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - .022); hi[i] = Math.max(hi[i], p[i] + .022); } const e = q(.082); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], e[i] - .036); hi[i] = Math.max(hi[i], e[i] + .036); }
  form(B, (x, y, z) => { const g = quer(x, y, z); return sMax(sMin(hf(x, y, z), fa(x, y, z), .016), g - .082, .001); }, lo, hi, h, { farbe: (x, y, z, B) => { if (quer(x, y, z) > .0800) return null; B.em = 0; B.st('haut', 0, { k: .8 }); return HAUTW; }, ton: (x, y, z, a, b, c) => { const g = quer(x, y, z); return g > .006 ? tonArm(x, y, z) : g > -.012 ? ton(x, y, z, a, b, c).map((v, i) => lerp(v, tonArm(x, y, z)[i], sstep(-.012, .006, g))) : ton(x, y, z, a, b, c); } });
  const L2 = [0, 1, 2].map(i => Math.min(q(.05)[i], q(.36)[i]) - .06), H2 = [0, 1, 2].map(i => Math.max(q(.05)[i], q(.36)[i]) + .06);
  if (kurz) form(B, (x, y, z) => sMax(fa(x, y, z) + .0005, .058 - quer(x, y, z), .0005), L2, H2, .0085, { farbe: (x, y, z, B) => { if (quer(x, y, z) < .0595) return null; B.em = 0; B.st('haut', 0, { k: .8 }); return HAUTW; }, ton: tonArm });
  else { const co = lin(ich_().coat).map((v, i) => v / lin(HAUTF)[i]), dun = co.map(v => v * .55); form(B, (x, y, z) => { const g = quer(x, y, z), b = sstep(.030, .044, g); return zwischen_(fa(x, y, z) - .004 - .013 * b - .007 * Math.pow(Math.abs(Math.sin((g - .040) * 46)), .6) * b + (g < .040 ? .0016 * Math.sin(ringW(x, y, z) * 26) : 0), .010 - g); }, L2.map((v, i) => Math.min(v, q(0)[i] - .06)), H2.map((v, i) => Math.max(v, q(0)[i] + .06)), .0058, { farbe: (x, y, z, B) => { if (quer(x, y, z) > .345) return null; const m = quer(x, y, z) < .040; B.em = 0; B.st(m ? 'strick' : 'stoff', m ? 0 : 1, { k: .8 }); return m ? dun : co; } }); }
  function ringW(x, y, z) { const g = quer(x, y, z), dx = x - w0.x - arm.x * g, dy = y - w0.y - arm.y * g, dz = z - w0.z - arm.z * g; return Math.atan2(dx * P.N.x + dy * P.N.y + dz * P.N.z, dx * sN.x + dy * sN.y + dz * sN.z); }
  B.st('haut', 0, { k: .8 }); const alle = [...P.fing, P.thumb]; alle.forEach((L, i) => { if (!weg.has(i)) { nagel(B, L, i < 4 ? FDICK[i][3] : DDICK[2], P.N); return; } const a = L[0], b = L[1], c = [0, 1, 2].map(j => lerp(a[j], b[j], .36)), u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), r = i < 4 ? FDICK[i][0] : DDICK[0], i0 = B.P.length; schnitt(B, r * .98, 0, 1, { len: .9, fz: 5, fein: G.q.detail > 0, bones: [[0, 0, .36]] }); versetz(B, i0, new Matrix4().compose(V(...c).addScaledVector(u, r * .55), new Quaternion().setFromUnitVectors(YAX, u), V(1, 1, 1))); });
  for (let i = 0; i < B.C.length; i += 3) if (B.E[i / 3] === 0) { const c = lin(HAUTF); B.C[i] *= c[0]; B.C[i + 1] *= c[1]; B.C[i + 2] *= c[2]; } return vmHands[k] = dicht(B);
}
const zwischen_ = (d, a) => sMax(d, a, .003), tonArm = (x, y, z) => { const k = .92 + .16 * noise2(x * 60 + 3, y * 50 + z * 70); return [k, k * .975, k * .965]; };
// Fingernagel: flache, glänzende Platte auf der Streckseite des letzten Glieds, mit hellem Rand vorn und feiner Haut am Bett
const nagel = (B, L, r) => { const n = L.length - 1, a = V(...L[n - 1]), b = V(...L[n]), d = b.clone().sub(a).normalize(), m = V(0, 0, 0); for (let i = 1; i < n; i++) m.add(V(...L[i])); m.multiplyScalar(1 / (n - 1)); m.sub(V(...L[0]).add(b).multiplyScalar(.5)); m.addScaledVector(d, -m.dot(d)).normalize(); const x = d.clone().cross(m), p = a.clone().lerp(b, .90).addScaledVector(m, r * .46), g = prim('sph18', () => new THREE.SphereGeometry(1, 18, 12)), T = (k, l, t, q) => new Matrix4().makeBasis(x.clone().multiplyScalar(r * k), m.clone().multiplyScalar(r * t), d.clone().multiplyScalar(r * l)).setPosition(q); B.st('glatt', 1).add(g, [1.10, .90, .90], T(.80, .98, .60, p), 0); B.add(g, [1.12, 1.16, 1.16], T(.66, .42, .45, p.clone().addScaledVector(d, r * .74).addScaledVector(m, r * .02)), 0); B.st('haut', 0, { k: .8 }); };
const versetz = (B, i0, m) => { _n3.getNormalMatrix(m); for (let i = i0; i < B.P.length; i += 3) { _va.set(B.P[i], B.P[i + 1], B.P[i + 2]).applyMatrix4(m); _vb.set(B.N[i], B.N[i + 1], B.N[i + 2]).applyMatrix3(_n3).normalize(); B.P[i] = _va.x; B.P[i + 1] = _va.y; B.P[i + 2] = _va.z; B.N[i] = _vb.x; B.N[i + 1] = _vb.y; B.N[i + 2] = _vb.z; } };
// Unterarm hinter dem Haken: Haut und dann Ärmel, im Winter die ganze Jacke
const vmArm = (B, w) => { const a = [w[0] + .010, w[1] - .026, w[2] + .078], b = [w[0] + .045, w[1] - .125, w[2] + .36], kurz = ich_().arm === 'K', c = kurz ? lin(HAUTF) : lin(ich_().coat), k = kurz ? 1 : 1.25; B.st(kurz ? 'haut' : 'stoff', kurz ? 0 : 1); kap(B, w, a, .031 * k, .036 * k, c, 0, 26, false); kap(B, a, b, .036 * k, .046 * k, c, 0, 26, false); };
function vmHakenGeo() { // Lederstulpe, Stahlkappe, Haken
  if (vmHands.haken) return vmHands.haken; const B = figNetz(), T = (r, t, x, y, z, c, rx, ry, rz, arc) => B.add(prim('hk' + (t / r).toFixed(3) + (arc || 0), () => new THREE.TorusGeometry(1, t / r, 10, 30, arc || TAU)), c, B.mat(x, y, z, rx, ry, rz, r, r, r), FEST); kap(B, [.034, -.022, .070], [.020, -.004, .012], .047, .037, '#5a3318', FEST, 18, false); for (const [y, r] of [[.018, .0385], [.040, .0420], [.062, .0460]]) T(r, .0022, .020 + (y - .012) * .24, -.004 - (y - .012) * .31, y, '#2c180b', .32, .24, 0); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; B.sph(.0036, .0235 + Math.cos(a) * .040, -.0085 + Math.sin(a) * .040, .026, '#d9b45a', [1, 1, 1], FEST, 7); }
  B.sph(.0375, .020, -.004, .012, '#aab0ba', [1, 1, .55], FEST, 18); B.cyl(.013, .017, .020, .016, .010, -.010, '#8b919c', [-.9, 0, .2], FEST, 14); kap(B, [.016, .010, -.008], [.006, .046, -.034], .0088, .0080, '#cfd5de', FEST, 12); T(.034, .0078, -.028, .050, -.036, '#d7dce4', 0, .12, 0, 4.15); const a = 4.15; kap(B, [-.028 + Math.cos(a) * .034, .050 + Math.sin(a) * .034, -.036], [-.028 + Math.cos(a + .42) * .037, .050 + Math.sin(a + .42) * .037, -.034], .0074, .0010, '#eef1f5', FEST, 10); vmArm(B, [.036, -.025, .076]); return vmHands.haken = B.geo();
}
// Andere Jahreszeit: Ärmel, Stümpfe und Beine neu
function ichJahr() { for (const k in vmHands) { vmHands[k].dispose(); delete vmHands[k]; } for (const k in VSG) { VSG[k].dispose(); delete VSG[k]; } for (const k in BG) { BG[k].dispose(); delete BG[k]; } vsNeu(); vmPose(); }
function vmInit() {
  const mk = f => { const B = figNetz(); f(B); const m = new THREE.Mesh(B.geo(), matHand); m.frustumCulled = false; const g = new THREE.Group(); g.add(m); g.visible = false; VM.add(g); return g; }; vmHand = new THREE.Mesh(vmHandGeo('griff', 5), matHand); vmHand.frustumCulled = false; VM.add(vmHand);
  vmParts.zuend = mk(B => { B.cyl(.011, .011, .26, -.026, .11, -.05, '#b9bec7', [-.2, 0, 0], 0, 8); B.box(.036, .10, .03, -.024, .015, -.034, '#e3122b', [-.2, 0, 0]); B.cyl(.016, .013, .03, -.026, .24, -.076, '#d9a21b', [-.2, 0, 0], 0, 8); }); vmFlame = new THREE.Mesh(new THREE.ConeGeometry(.02, .085, 8), new THREE.MeshBasicMaterial({ color: new Color(9, 4, .8) })); vmFlame.position.set(-.026, .29, -.086); vmParts.zuend.add(vmFlame);
  vmParts.greif = mk(() => { }); vmParts.lunte = mk(B => { B.cyl(.07, .07, .05, -.02, .085, -.04, '#1f8f43', [0, 0, 1.57], 0, 18); for (const e of [-1, 1]) B.cyl(.085, .085, .008, -.02 + e * .03, .085, -.04, WOODC, [0, 0, 1.57], 0, 18); B.box(.008, .008, .14, -.02, .155, -.11, '#1f8f43', [.4, 0, 0]); B.cyl(.012, .012, .12, -.022, .0, -.04, WOODC, N0, 0, 8); });
  vmParts.weg = mk(B => { B.cyl(.012, .012, .55, -.022, .10, -.16, WOODC, [-.9, 0, 0], 0, 8); B.box(.2, .06, .05, -.022, .275, -.375, '#24519a', [-.9, 0, 0]); for (let i = 0; i < 11; i++) B.box(.012, .11, .035, -.112 + i * .018, .325, -.44, '#dcb45a', [-.9, 0, (i - 5) * .03]); });
  vmParts.werfer = mk(B => { B.box(.075, .085, .26, 0, .06, -.09, '#b3131b'); B.box(.08, .02, .2, 0, .11, -.09, '#ffce1f'); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; B.cyl(.014, .014, .34, Math.cos(a) * .033, .062 + Math.sin(a) * .033, -.35, '#3b3f46', [Math.PI / 2, 0, 0], 0, 8); } for (const z of [-.25, -.48]) B.cyl(.056, .056, .022, 0, .062, z, '#23262c', [Math.PI / 2, 0, 0], 0, 14); B.cyl(.045, .045, .09, 0, -.005, -.14, '#d9a21b', [0, 0, 1.57], 0, 12); B.box(.03, .035, .03, 0, .138, .0, '#23262c'); B.box(.028, .10, .034, -.018, -.005, -.032, '#23262c', [.18, 0, 0]); });
  vmParts.bauen = new THREE.Group(); vmParts.bauen.visible = false; VM.add(vmParts.bauen); vsInit();
}
const schlank = d => Math.max(d.half[0], d.half[2]) < d.half[1] * .62;
function vmPose() { // Hand passend zum Werkzeug und zu den Fingern, die noch da sind
  if (!vmHand) return; const i = ICH.akt(), d = DEFS.get(T_.item), pose = T_.cur === 'greif' ? 'offen' : T_.cur === 'bauen' && !HA.e && d && !schlank(d) ? 'teller' : 'griff'; vmHand.geometry = i >= 0 && ICH.p[i] ? vmHakenGeo() : vmHandGeo(pose, i >= 0 ? ICH.f[i] : 5); const g = vmParts.bauen.item; if (g) { g.position.set(pose === 'teller' ? -.002 : -.024, (pose === 'teller' ? .022 : .012) + g.hy, pose === 'teller' ? -.022 : -.04); g.visible = !HA.e; }
}
function vmSwitch() {
  for (const k in vmParts) vmParts[k].visible = k === T_.cur; T_.sw = 1; const g = vmParts.bauen; if (g && T_.cur === 'bauen') { if (g.item) { g.remove(g.item); g.item = null; } const d = DEFS.get(T_.item) || DEFS.get((SCENES.get(T_.item) || {}).icon); if (d) { const b = batchOf(d), m = new THREE.Mesh(b.geo, vmTint(b.mat, d.tint)); m.frustumCulled = false; const s = .072 / Math.max(...d.half); m.scale.setScalar(s); m.hy = d.half[1] * s; m.rotation.y = -.7; g.add(m); g.item = m; } } vmPose();
}
const handMats = new Map(), vmTint = (m, t) => { const k = (m.map ? m.map.uuid : '') + (t || ''); let n = handMats.get(k); if (!n) handMats.set(k, n = worldMat({ map: m.map, hand: true, tint: t || null })); return n; };
const _tipv = V(); function vmTip() { const e = ICH.akt() === 1 ? -1 : 1, o = T_.cur === 'werfer' ? _tipv.set(.2 * e, -.09, -.98) : T_.cur === 'zuend' ? _tipv.set(.17 * e, -.03, -.6) : _tipv.set(.2 * e, -.2, -.6); o.applyMatrix4(camera.matrixWorld); return { x: o.x, y: o.y, z: o.z }; }
function tickVM(dt) {
  const sicht = G.mode === 'play' && G.hud && !PL.ride && !G.cine && !ICH.tot, akt = ICH.akt(), mund = akt < 0; VM.visible = sicht && (In.mode !== 'touch' || T_.cur === 'werfer' || !!HA.e) && (!mund || T_.cur === 'zuend'); T_.kick = damp(T_.kick, 0, 11, dt); T_.sw = damp(T_.sw || 0, 0, 9, dt); const v = Math.hypot(PL.vx, PL.vz), b = calm ? 0 : Math.min(1, v / 6) * (PL.ground ? 1 : .2); PL.swx = damp(PL.swx || 0, clamp(wrapA((PL.yaw - (PL.yaw0 || 0))) / Math.max(dt, .004) * .012, -.06, .06), 10, dt); PL.yaw0 = PL.yaw; const asp = clamp(camera.aspect, .5, 1.6), wx = Math.sin(PL.bob) * .011 * b, wy = Math.abs(Math.cos(PL.bob)) * .013 * b;
  vsTick(dt, sicht, asp, wx, wy); if (!VM.visible) return; const e = akt === 1 ? -1 : 1, zit = ICH.zittern(), T = G.real, zx = (noise2(T * 13, 3) - .5) * zit * .05, zy = (noise2(T * 14, 8) - .5) * zit * .05; vmHand.visible = !mund; T_.hoch = damp(T_.hoch || 0, HA.e ? 1 : 0, 9, dt); const H = T_.hoch;
  if (mund) { VM.scale.set(1, 1, 1); VM.position.set(.02 + wx + zx, -.215 + zy, -.33); VM.rotation.set(-.5, 0, .9); } else { VM.scale.set(e, 1, 1); VM.position.set(e * (.19 - .045 * H) * asp + wx + PL.swx + zx, -.235 - wy - T_.sw * .3 - (T_.weg || 0) * .22 + (T_.cur === 'zuend' ? -.03 : 0) + .075 * H + zy, -.52 + T_.kick * (T_.cur === 'werfer' ? .07 : -.07)); VM.rotation.set(T_.kick * (T_.cur === 'werfer' ? .22 : -.3) - T_.sw * .7, e * (.1 + .12 * H) + PL.swx * 2, 0); }
  const it = vmParts.bauen.item; if (it && it.scale.x * e < 0) it.scale.x *= -1; // Etikett bleibt auch in der linken Hand lesbar
  if (vmFlame && vmParts.zuend.visible) { const f = 1 + Math.sin(G.real * 37) * .16 + Math.sin(G.real * 23) * .12; vmFlame.scale.set(1, f, 1); vmFlame.position.y = .250 + .042 * f; vmFlame.rotation.z = PL.swx * 5; }
}
// ---- Kamera ----
function placeCamera(dt) {
  if (ICH.tot) { ICH.totenblick(dt); return; }
  if (PL.ride) { const b = PL.ride.body; if (PL.ride.gone || b.dead) { Object.assign(PL, { x: b.x, y: b.y + 1, z: b.z, vx: b.vx * .3, vy: 12, vz: b.vz * .3, ride: null, chute: true, stun: 0 }); } else { const k = PL.ride.state === 'fire' ? 1 : .45, a = PL.yaw, cp = Math.cos(PL.pitch); PL.rideD = damp(PL.rideD || 3, 3 + 6 * k, 1.5, dt); const D = PL.rideD; camera.position.set(b.x + Math.sin(a) * cp * D, Math.max(b.y + 1 - Math.sin(PL.pitch) * D, groundH(b.x, b.z) + .5), b.z + Math.cos(a) * cp * D); camera.rotation.set(PL.pitch, PL.yaw, 0); camera.updateMatrixWorld(); return; } }
  PL.land = damp(PL.land, 0, 9, dt); PL.roll = damp(PL.roll, PL.stun > 0 ? (PL.kickR || 0) : 0, PL.stun > 0 ? 7 : 3.5, dt); const v = Math.hypot(PL.vx, PL.vz), b = calm || !PL.ground ? 0 : Math.min(1, v / 6), s = SET.shake ? shakeV * shakeV : 0, T = G.real * 31; PL.ey = PL.ey === undefined || Math.abs(PL.y - PL.ey) > 1.2 ? PL.y : damp(PL.ey, PL.y, PL.ground ? 18 : 60, dt);
  camera.position.set(PL.x + Math.sin(PL.bob * .5) * .02 * b, PL.ey + PL.eye - PL.land - PL.stun * .22 + Math.sin(PL.bob) * .035 * b, PL.z); camera.rotation.set(lerp(PL.pitch, -.92, ICH.neig || 0) + (noise2(T, 1) - .5) * s * .16, PL.yaw + (noise2(T, 9) - .5) * s * .16, PL.roll + (noise2(T, 17) - .5) * s * .12); const f = SET.fov + (In.keys.has('ShiftLeft') && v > 6.5 ? 7 : 0); PL.fov = damp(PL.fov || f, f, 8, dt); if (Math.abs(camera.fov - PL.fov) > .02) { camera.fov = PL.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
}
function tickPlayer(dt, rdt) {
  T_.cd -= dt; movePlayer(PL.stun > 0 ? dt : Math.max(dt, Math.min(rdt, 1 / 30) * (Photo.on ? 1 : G.slow ? .45 : 0))); placeCamera(rdt); aimFrom(); tickGhost(); ICH.tick(dt, rdt); if (In.keys.has('KeyR') && G.mode === 'play') { In.rh = (In.rh || 0) + rdt; if (T_.grab) T_.gr += rdt * 2.6; else if (In.rh > .32) T_.rot += rdt * 2.4; } else In.rh = 0;
  if (In.down && G.mode === 'play') { if (T_.cur === 'werfer' && T_.cd <= 0) shoot(); else if (T_.cur === 'bauen' && Ghost.ok && !HA.e && T_.lastP && !SCENES.has(T_.item)) { const d = DEFS.get(T_.item), m = Math.max(d.half[0], d.half[2]) * 2 + .12, q = Math.hypot(Ghost.x - T_.lastP[0], Ghost.z - T_.lastP[2]); if (q > m && !(Aim.hit && Aim.hit.body && Aim.hit.body.ent && Aim.hit.body.ent.def === d)) place(); } } tickVM(rdt); tickHA(dt);
}
