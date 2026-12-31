// ============================================================
//  10 Gegenstände – Objektsystem, Zündschnüre, Feuerwerkslogik
// ============================================================
class Batch { // alle Exemplare eines Gegenstands in einem Zeichenaufruf
  constructor(geo, mat, cap = 16) { this.geo = geo; this.mat = mat; this.n = 0; this.free = []; this.mk(cap); }
  mk(cap) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, cap), o = this.mesh; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, _col.setRGB(1, 1, 1)); m.instanceColor.array.fill(1);
    if (o) { m.instanceMatrix.array.set(o.instanceMatrix.array); m.instanceColor.array.set(o.instanceColor.array); scene.remove(o); o.dispose(); } m.count = this.n; m.visible = !this.S; scene.add(m); this.mesh = m; this.cap = cap;
  }
  alloc() { let i; if (this.free.length) i = this.free.pop(); else { if (this.n >= this.cap) this.mk(this.cap * 2); i = this.n++; this.mesh.count = this.n; } this.tint(i, 1, 1, 1); return i; }
  release(i) { this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); this.mesh.instanceMatrix.needsUpdate = true; this.free.push(i); }
  put(i, b, s) { this.mesh.setMatrixAt(i, _m.compose(_va.set(b.x, b.y, b.z), _qa.set(b.qx, b.qy, b.qz, b.qw), s || ONE)); this.mesh.instanceMatrix.needsUpdate = true; }
  tint(i, r, g, b) { this.mesh.setColorAt(i, _col.setRGB(r, g, b)); this.mesh.instanceColor.needsUpdate = true; }
}
// Schwere Stapel: gezeichnet wird nur, was im Bild ist, in der Ferne mit dem einfachen Netz.
// Schatten wirft immer das einfache, je Kachel nur das, was hineinreicht
const Stapel = {
  L: [], leute: [], fr: new THREE.Frustum(), M: new Matrix4(), E: new Float64Array(24), AB: 3000,
  netz(b, g, sch) { const m = new THREE.InstancedMesh(g, b.mat, b.cap); if (b.mesh) { m.setColorAt(0, _col.setRGB(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = sch; m.count = 0; m.ids = new Int32Array(b.cap); m.idN = -1; m.idV = -1; scene.add(m); return m; },
  an(b) { const f = b.S ? b.S.g : b.einfach ? b.einfach() : b.geo, k = b.geo.boundingSphere; this.aus(b); b.S = { g: f, r: k.radius + k.center.length(), cap: b.cap, nah: f === b.geo ? null : this.netz(b, b.geo, false), fern: this.netz(b, f, false), sch: b.flach ? null : this.netz(b, f, true), N: new Int32Array(b.cap), F: new Int32Array(b.cap), K: new Float32Array(b.cap * 4), kv: -1, nF: 0, nN: 0 }; b.mesh.visible = false; },
  aus(b) { if (b.S) for (const m of [b.S.nah, b.S.fern, b.S.sch]) if (m) { scene.remove(m); m.dispose(); } b.S = null; },
  weg(b) { const g = b.S && b.S.g; this.aus(b); if (g) g.dispose(); const i = this.L.indexOf(b); if (i >= 0) this.L.splice(i, 1); scene.remove(b.mesh); b.geo.dispose(); b.mesh.dispose(); },
  // Liste ins Netz schreiben; neu hochgeladen wird nur, wenn sich etwas geändert hat
  fuell(m, A, C, v, L, n) {
    m.count = n; let neu = m.idN !== n || m.idV !== v; for (let i = 0; i < n && !neu; i++) if (m.ids[i] !== L[i]) neu = true; if (!neu || !n) return; m.idN = n; m.idV = v;
    const a = m.instanceMatrix.array, c = m.instanceColor && m.instanceColor.array; for (let i = 0; i < n; i++) { const s = L[i]; m.ids[i] = s; for (let k = 0; k < 16; k++) a[i * 16 + k] = A[s * 16 + k]; if (c) for (let k = 0; k < 3; k++) c[i * 3 + k] = C[s * 3 + k]; }
    for (const x of [m.instanceMatrix, m.instanceColor]) if (x) { x.clearUpdateRanges(); x.addUpdateRange(0, n * x.itemSize); x.needsUpdate = true; }
  },
  kugeln(b) { // Mittelpunkt und Reichweite je Exemplar; Reichweite 0 = Platz ist leer
    const { K, r } = b.S, A = b.mesh.instanceMatrix.array; for (let i = 0; i < b.n; i++) { const o = i * 16, s = Math.max(Math.hypot(A[o], A[o + 1], A[o + 2]), Math.hypot(A[o + 4], A[o + 5], A[o + 6]), Math.hypot(A[o + 8], A[o + 9], A[o + 10])); K[i * 4] = A[o + 12]; K[i * 4 + 1] = A[o + 13]; K[i * 4 + 2] = A[o + 14]; K[i * 4 + 3] = s < 1e-4 ? 0 : s * r; } b.S.kv = b.mesh.instanceMatrix.version;
  },
  tick() {
    this.fr.setFromProjectionMatrix(this.M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const E = this.E, e = camera.matrixWorld.elements, f = [.5, .8, 1][G.q.detail] * .7 * camera.projectionMatrix.elements[5]; this.fr.planes.forEach((p, i) => { E[i * 4] = p.normal.x; E[i * 4 + 1] = p.normal.y; E[i * 4 + 2] = p.normal.z; E[i * 4 + 3] = p.constant; });
    for (const b of this.L) {
      if (!b.S) { if (b.tri === undefined) b.tri = (b.geo.index ? b.geo.index.count : b.geo.attributes.position.count) / 3; if (b.tri * b.n < this.AB) continue; this.an(b); } else if (b.S.cap < b.cap) this.an(b);
      const S = b.S, im = b.mesh.instanceMatrix, v = im.version + b.mesh.instanceColor.version, K = S.K, weit = b.weit * f; let nF = 0, nN = 0; if (S.kv !== im.version) this.kugeln(b);
      for (let i = 0; i < b.n; i++) { const o = i * 4, x = K[o], y = K[o + 1], z = K[o + 2], r = K[o + 3]; if (!r) continue; let p = 0; for (; p < 24; p += 4) if (E[p] * x + E[p + 1] * y + E[p + 2] * z + E[p + 3] < -r) break; if (p < 24) continue; if (S.nah && Math.hypot(x - e[12], y - e[13], z - e[14]) - r * .5 < weit) S.N[nN++] = i; else S.F[nF++] = i; }
      S.nF = nF; S.nN = nN; for (let i = 0; i < nN; i++) S.F[nF + i] = S.N[i]; if (S.sch) S.sch.visible = true; if (S.nah) this.fuell(S.nah, im.array, b.mesh.instanceColor.array, v, S.N, nN); this.fuell(S.fern, im.array, b.mesh.instanceColor.array, v, S.F, nF + nN); S.fern.count = nF;
    }
    for (const t of this.leute) for (const m of t.m) m.visible = true;
  },
  spiegel(an) { for (const { S } of this.L) if (S) { S.fern.count = S.nF + (an ? S.nN : 0); if (S.nah) S.nah.count = an ? 0 : S.nN; } }, // im See genügt das einfache Netz
  schatten(cam, kachel) { // nur was in diese Kachel hineinreicht; nah am Spieler haben Leute das feinere Schattennetz
    const v = cam.matrixWorldInverse.elements, w = cam.right, drin = (x, y, z, r) => Math.abs(v[0] * x + v[4] * y + v[8] * z + v[12]) < w + r && Math.abs(v[1] * x + v[5] * y + v[9] * z + v[13]) < w + r;
    for (const b of this.L) { const S = b.S; if (!S || !S.sch) continue; const K = S.K, L = S.N; let n = 0; for (let i = 0; i < b.n; i++) { const o = i * 4; if (K[o + 3] && drin(K[o], K[o + 1], K[o + 2], K[o + 3])) L[n++] = i; } this.fuell(S.sch, b.mesh.instanceMatrix.array, b.mesh.instanceColor.array, b.mesh.instanceMatrix.version, L, n); }
    for (const t of this.leute) { const A = t.A; let n = 0; for (let i = 0; i < t.n; i++) { const o = i * 16; if (drin(A[o + 12], A[o + 13], A[o + 14], .6)) t.L[n++] = i; } const j = kachel || !G.q.detail ? 1 : 0; t.m[1 - j].count = 0; this.fuell(t.m[j], A, null, t.v, t.L, n); }
  },
  ohne() { for (const { S } of this.L) if (S && S.sch) S.sch.visible = false; for (const t of this.leute) for (const m of t.m) m.visible = false; },
};
renderHooks.vorher = () => Stapel.tick();
const ONE = V(1, 1, 1);
const DEFS = new Map(), CATS = [
  { id: 'raketen', name: 'Raketen' }, { id: 'batterien', name: 'Batterien' }, { id: 'bomben', name: 'Kugelbomben' }, { id: 'fontaenen', name: 'Fontänen' }, { id: 'boeller', name: 'Böller' }, { id: 'verboten', name: 'Verboten' }, { id: 'eigene', name: 'Eigenbau' }, { id: 'deko', name: 'Ziele' }, { id: 'szenen', name: 'Aufbauten' }];
const batchOf = (d, k = 'geo') => { const c = d.batch || (d.batch = {}); if (!c[k]) { const g = d[k](); if (!d.mat) d.mat = d.label ? worldMat({ map: d.label() }) : matProp; const b = c[k] = new Batch(g, d.mat); b.weit = d.weit || clamp(Math.hypot(...d.half) * 16, 7, 26); if (k === 'geo') b.einfach = () => { mbGrob = true; try { return (d.fern || d.geo)(); } finally { mbGrob = false; } }; Stapel.L.push(b); } return c[k]; };

const Ents = [], Active = new Set(); let entId = 1;
class Ent {
  constructor(def, p, q, o = {}) {
    this.id = entId++; this.def = def; this.state = 'idle'; this.hp = def.hp || 1; this.t = 0; this.scale = o.scale || null; this.tintC = o.tint || def.tint || null; this.world = !!o.world; this.home = o.world ? { x: p.x, y: p.y, z: p.z, q: q ? q.clone() : null } : null; this.group = o.group || 0; this.text = o.text;
    const h = o.scale ? [o.scale.x / 2, o.scale.y / 2, o.scale.z / 2] : def.half; this.half = h; const mass = o.mass || def.mass || 5;
    this.body = PH.add(new Body({ x: p.x, y: p.y, z: p.z, hx: h[0], hy: h[1], hz: h[2], mass, q, shape: def.shape, fixed: o.anchor === undefined ? def.anchor : o.anchor, fr: def.fr, re: def.re, float: def.float, impT: def.hp ? mass * 3.2 : 1e9, sleep: !!o.sleep })); this.body.ent = this; if (o.group) { this.body.group = o.group; this.body.groupT = 1e9; }
    this.look('geo'); Ents.push(this);
  }
  setHalfY(h) { const b = this.body; b.local(0, h - b.hy, 0, _tp); b.hy = h; this.half = [this.half[0], h, this.half[2]]; b.inertia(); b.setPos(_tp.x, _tp.y, _tp.z); b.wake(); }
  look(k) { if (this.b) this.b.release(this.slot); this.b = batchOf(this.def, k); this.slot = this.b.alloc(); this.lookK = k; if (this.tintC) this.b.tint(this.slot, ...this.tintC); this.body.moved = true; }
  tint(r, g, b) { this.b.tint(this.slot, r, g, b); }
  get alive() { return !this.gone; }
  up(o = {}) { const r = this.body.r; o.x = r[1]; o.y = r[4]; o.z = r[7]; return o; }
  top(o = {}, x = 0, z = 0, y = this.half[1]) { const k = this.hs || 1; return this.body.local(x * k, y * k, z * k, o); }
  loop(n, o) { if (this.snd) this.snd.stop(); this.snd = Snd.play(n, { loop: true, pos: this.body, ...o }); }
  hush(t = .3) { if (this.snd) { this.snd.stop(t); this.snd = null; } }
  light(c, I, soft = 1, dy = .3) { this.lit = LM.add(this.body.x, this.body.y, this.body.z, c, I, 1, 'on', soft); this.lit.follow = l => { const p = this.top(_tp, 0, 0, this.half[1] + dy); l.x = p.x; l.y = p.y; l.z = p.z; }; return this.lit; }
  dark() { if (this.lit) { this.lit.on = false; this.lit = null; } }

  // Lunte zünden. chain = durch Kettenreaktion
  ignite(chain = false, quick = 0) {
    if (this.gone || this.state !== 'idle' || !this.def.kind) return false;
    this.state = 'fuse'; this.fuseT = quick || this.def.fuse || 2.4; this.fuse0 = this.fuseT; this.t = 0; Active.add(this); this.body.wake(); stats.fired++; if (chain) chainHit(); this.loop('fuse', { gain: .5, ref: 4 });
    for (const r of Ropes.list) if (r.a === this || r.b === this) Ropes.light(r, this); onIgnite(this); return true;
  }
  heat(k) { if (this.gone) return; if (this.def.kind && this.state === 'idle') { if (Math.random() < k) this.ignite(true, rnd(.12, .7)); } else if (this.def.burn && !this.burnT && Math.random() < k * this.def.burn) this.burn(); }
  burn() { if (this.burnT || this.gone) return; this.burnT = rnd(7, 13); Active.add(this); if (this.def.burnDmg) addDamage(this.def.burnDmg, this.body, this.def.name + ' brennt'); }
  blast(f, p, x, y, z) {
    if (this.gone) return; const k = f * p; const b = this.body;
    if (b.fixed && k > (this.def.tough || .22)) this.loose(k);
    if (this.def.kind && this.state === 'idle' && Math.random() < f * 1.5 && p > .09) later(rnd(.03, .32) + (1 - f) * .2, () => this.ignite(true, rnd(.05, .5)));
    if (this.def.burn && p > .8 && f > .45 && Math.random() < .55 * this.def.burn) later(.1, () => this.burn());
    if (this.def.hp) this.hurt(k * 1.6, x, y, z); if (this.def.onBlast) this.def.onBlast(this, k, x, y, z);
  }
  hurt(d, x, y, z) { if (this.gone || this.broken) return; this.hp -= d; if (this.hp <= 0) { this.broken = true; (this.def.smash || smashDefault)(this, x, y, z); } }
  loose(k = 1) { const b = this.body; if (!b.fixed) return; b.release(); b.groupT = G.t + .35; if (this.def.onLoose) this.def.onLoose(this); if (this.group) for (const e of Groups.get(this.group) || []) if (e !== this && !e.gone && e.body.fixed && (k > .5 || Math.random() < .7)) later(rnd(.02, .12), () => { if (!e.gone && e.body.fixed) { e.body.release(); e.body.groupT = G.t + .35; e.body.push(rnd(-1, 1) * e.body.mass, rnd(0, 1.5) * e.body.mass, rnd(-1, 1) * e.body.mass); if (e.def.onLoose) e.def.onLoose(e); } }); }
  remove(keepRopes) { if (this.gone) return; this.gone = true; this.hush(); this.dark(); if (this.fireS) this.fireS.stop(.6); if (!this.body.dead) PH.remove(this.body); this.b.release(this.slot); Active.delete(this); const i = Ents.indexOf(this); if (i >= 0) Ents.splice(i, 1); if (!keepRopes) Ropes.drop(this); if (this.x2) { this.x2.b.release(this.x2.i); this.x2 = null; } }
  done() { this.state = 'done'; this.hush(); this.dark(); if (!this.gone) { this.tint(.34, .31, .29); } }
  reload() { if (this.state !== 'done') return; this.state = 'idle'; this.t = 0; if (this.lookK !== 'geo') { this.look('geo'); if (this.def.halfE) this.setHalfY(this.def.half[1]); } this.tint(...(this.tintC || [1, 1, 1])); }
  tick(dt) {
    const d = this.def, b = this.body;
    if (this.state === 'fuse') {
      this.fuseT -= dt; const u = clamp(this.fuseT / this.fuse0, 0, 1), p = fusePoint(this, u, _tp); const c = camera.position, n = clamp(Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * .42, .13, 1), v = .3 + .7 * n; if (Math.random() < dt * (150 - 60 * n)) emitS(p.x, p.y, p.z, rnd(-1.4, 1.4) * v, rnd(.3, 2.6) * v, rnd(-1.4, 1.4) * v, rnd(.12, .4), .022 * n, 13, 7, 2, 1.5, .8, 5); emitS(p.x, p.y, p.z, 0, 0, 0, .05, .06 * n, 14, 7, 2, 1, 0, 6); if (Math.random() < dt * 9) emitM(p.x, p.y, p.z, 0, .5, 0, 1.4, .04, .3, .6, .6, .62, .3);
      if (this.fuseT <= 0) { this.state = 'fire'; this.t = 0; this.hush(.1); KINDS[d.kind].start(this, d); }
    } else if (this.state === 'fire') { this.t += dt; const k = KINDS[d.kind]; if (k.tick) k.tick(this, dt, d); }
    if (this.burnT > 0 && !this.gone) {
      this.burnT -= dt; const h = this.half, s = clamp(Math.max(h[0], h[2]) * 1.5, .5, 2.6); if (Math.random() < dt * (9 + s * 5)) { b.local(rnd(-h[0], h[0]), rnd(-.2, 1) * h[1], rnd(-h[2], h[2]), _tp); fireAt(_tp.x, _tp.y, _tp.z, s * rnd(.7, 1.1)); } if (!this.lit) this.light([1, .42, .1], 60 * s * s, 1.4, .4); if (!this.fireS) this.fireS = Snd.play('fire', { loop: true, pos: b, gain: .6, ref: 7 });
      this.hT = (this.hT || 0) - dt; if (this.hT <= 0) { this.hT = .5; PH.near(b.x, b.y, b.z, 1.5 + s * .5, o => { if (o.ent && o.ent !== this) o.ent.heat(.34); }); const q = 1 - .8 * sstep(6, 0, this.burnT); this.tint(q * (this.tintC ? this.tintC[0] : 1), q * (this.tintC ? this.tintC[1] : 1), q * (this.tintC ? this.tintC[2] : 1)); }
      if (this.burnT <= 0) { this.burnT = -1; this.dark(); if (this.fireS) { this.fireS.stop(1); this.fireS = null; } this.tint(.05, .045, .045); if (d.onBurnt) d.onBurnt(this); }
    }
    if (d.think) d.think(this, dt);
    if (!d.think && this.state !== 'fuse' && this.state !== 'fire' && !(this.burnT > 0)) Active.delete(this);
  }
}
const _tp = { x: 0, y: 0, z: 0 }, Groups = new Map();
let onIgnite = () => { };
// Kettenreaktionen zählen
let chainN = 0, chainT = -9;
function chainHit() { chainN = G.t - chainT < 2.2 ? chainN + 1 : 1; chainT = G.t; if (chainN > stats.chain) stats.chain = chainN; ui.chain(chainN); if (chainN >= 10) award('kette'); if (chainN >= 40) award('domino'); }
function fusePoint(e, u, o) { const f = e.def.fp || [0, e.half[1], e.half[2]], l = .22 + Math.min(.25, e.half[0] * .3), k = e.hs || 1; return e.body.local((f[0] + Math.sin(u * 5) * .04) * k, (f[1] + Math.sin(u * Math.PI) * l * .5 - (1 - u) * .02 + u * .05) * k, (f[2] + u * l) * k, o); }
function smashDefault(e, x, y, z) { // in Bretter zerlegen
  const b = e.body, h = e.half, n = e.def.bits || 9, c = e.def.bitC || [.32, .19, .09]; for (let i = 0; i < n; i++) { b.local(rnd(-h[0], h[0]), rnd(-h[1], h[1]), rnd(-h[2], h[2]), _tp); const dx = _tp.x - (x === undefined ? b.x : x), dz = _tp.z - (z === undefined ? b.z : z), l = Math.hypot(dx, dz) || 1, s = Math.max(h[0], h[1]); Debris.chunk(_tp.x, _tp.y, _tp.z, b.vx + dx / l * rnd(1, 7), b.vy + rnd(1, 7), b.vz + dz / l * rnd(1, 7), s * rnd(.16, .34), c.map(v => v * rnd(.7, 1.25)), rnd(.12, .5), rnd(1.5, 4.5)); }
  Snd.play(e.def.snd || 'wood', { pos: b, gain: 1, ref: 12 }); if (e.def.worth) addDamage(e.def.worth, b, e.def.name); e.remove();
}
function spawn(id, x, y, z, ry = 0, o = {}) { const d = DEFS.get(id); if (!d) return null; const q = o.q || new Quaternion().setFromAxisAngle(V(0, 1, 0), ry), e = new Ent(d, { x, y: y + (o.raw ? 0 : (o.scale ? o.scale.y / 2 : d.half[1])), z }, q, o); if (o.group) { if (!Groups.has(o.group)) Groups.set(o.group, []); Groups.get(o.group).push(e); } if (d.think) Active.add(e); return e; }

// ---- Zündschnüre zwischen Gegenständen ----
const FUSES = [{ n: 'Normal', v: 2.2, c: [.12, .55, .12] }, { n: 'Langsam', v: .7, c: [.75, .12, .35] }, { n: 'Schnell', v: 9, c: [.85, .72, .10] }, { n: 'Blitz', v: 90, c: [.75, .78, .82] }];
const Ropes = {
  list: [], seg: 12,
  init() { const g = new MB().cyl(.5, .5, 1, 0, 0, 0, [1, 1, 1], [0, 0, 0], 0, 5).geo(); this.b = new Batch(g, matProp, 256); },
  add(a, b, k = 0) { if (a === b || this.list.some(r => r.a === a && r.b === b || r.a === b && r.b === a)) return null; const r = { a, b, k, i: [], burn: -1, dir: 1, len: 1, dirty: true }; for (let i = 0; i < this.seg; i++) { const s = this.b.alloc(); r.i.push(s); this.b.tint(s, ...FUSES[k].c); } this.list.push(r); this.place(r); return r; },
  pt(r, t, o) { const A = fusePoint(r.a, 1, _r1), B = fusePoint(r.b, 1, _r2), L = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z); r.len = Math.max(.3, L); o.x = lerp(A.x, B.x, t); o.z = lerp(A.z, B.z, t); o.y = Math.max(groundH(o.x, o.z) + .03, lerp(A.y, B.y, t) - Math.sin(Math.PI * t) * Math.min(.9, .12 + L * .12)); return o; },
  place(r) { const p = {}, q = {}; this.pt(r, 0, p); for (let i = 0; i < this.seg; i++) { this.pt(r, (i + 1) / this.seg, q); const gone = r.burn >= 0 && (r.dir > 0 ? (i + 1) / this.seg <= r.burn : 1 - i / this.seg <= r.burn); const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) || .01; if (gone) this.b.mesh.setMatrixAt(r.i[i], _m.makeScale(0, 0, 0)); else { _qa.setFromUnitVectors(_vb.set(0, 1, 0), _vc.set((q.x - p.x) / l, (q.y - p.y) / l, (q.z - p.z) / l)); this.b.mesh.setMatrixAt(r.i[i], _m.compose(_va.set((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), _qa, _vc.set(.035, l * 1.03, .035))); } p.x = q.x; p.y = q.y; p.z = q.z; } this.b.mesh.instanceMatrix.needsUpdate = true; },
  light(r, from) { if (r.burn >= 0) return; r.burn = 0; r.dir = from === r.a ? 1 : -1; },
  kill(r) { for (const i of r.i) this.b.release(i); const k = this.list.indexOf(r); if (k >= 0) this.list.splice(k, 1); },
  drop(e) { for (const r of [...this.list]) if (r.a === e || r.b === e) { if (r.burn >= 0) { const o = r.a === e ? r.b : r.a, left = (1 - r.burn) * r.len / FUSES[r.k].v; later(left, () => o.ignite(true)); } this.kill(r); } },
  tick(dt) { for (const r of [...this.list]) { if (r.burn >= 0) { r.burn += FUSES[r.k].v * dt / r.len; this.pt(r, r.dir > 0 ? Math.min(1, r.burn) : Math.max(0, 1 - r.burn), _tp); for (let i = 0; i < 3; i++) emitS(_tp.x, _tp.y, _tp.z, rnd(-1.3, 1.3), rnd(.2, 2.4), rnd(-1.3, 1.3), rnd(.1, .4), .022, 13, 7, 2, 1.5, .8, 5); emitS(_tp.x, _tp.y, _tp.z, 0, 0, 0, .06, .08, 14, 7, 2, 1, 0, 6); if (Math.random() < dt * 8) Snd.play('pop', { pos: _tp, gain: .06, ref: 4, rate: 2 }); this.place(r); if (r.burn >= 1) { const o = r.dir > 0 ? r.b : r.a; o.ignite(true); this.kill(r); } } else if (r.a.body.moved || r.b.body.moved) this.place(r); } },
  clear() { for (const r of [...this.list]) this.kill(r); },
};
const _r1 = {}, _r2 = {};

// ============================================================
//  Verhalten der Feuerwerksarten
// ============================================================
const _d = { x: 0, y: 1, z: 0 };
function tilt(e, ax, az, o = _d) { const r = e.body.r, s = Math.sin(ax), t = Math.sin(az), c = Math.sqrt(Math.max(.05, 1 - s * s - t * t)); o.x = r[1] * c + r[0] * s + r[2] * t; o.y = r[4] * c + r[3] * s + r[5] * t; o.z = r[7] * c + r[6] * s + r[8] * t; return o; }
function shotFrom(e, s, ox, oz) { // ein Schuss aus einer Batterie oder einem Rohr
  if (e.gone) return; const p = e.top({}, ox, oz), d = { ...tilt(e, s.ax || 0, s.az || 0) }, z = s.z || .5; p.x += d.x * .1; p.y += d.y * .1; p.z += d.z * .1; muzzle(p.x, p.y, p.z, d, z, s.mc); Snd.play('thump', { pos: p, gain: .35 + z * .5, ref: 8 + z * 14, rate: 1.55 - z * .5 }); Shots.fire({ x: p.x, y: p.y, z: p.z, d, h: s.h * rnd(.94, 1.06), eff: s.eff, comet: s.comet, skip: e.body, T: s.T, pow: s.pow });
  const m = e.body.mass; e.body.push(-d.x * m * .16 * z, -d.y * m * .1 * z, -d.z * m * .16 * z, p.x, p.y, p.z);
}
const Rockets = { list: [], tick(dt) { this.list = this.list.filter(r => flyRocket(r, dt)); } };
function flyRocket(r, dt) {
  r.t += dt; const burn = r.t < r.burn, D = r.d; if (burn) { const w = r.wob * dt; D.x += rnd(-w, w); D.z += rnd(-w, w); D.y += rnd(-w, w) * .4; if (r.spiral) { const a = r.t * 13; D.x += Math.cos(a) * r.spiral * dt; D.z += Math.sin(a) * r.spiral * dt; } r.vx += D.x * r.a * dt; r.vy += D.y * r.a * dt; r.vz += D.z * r.a * dt; }
  r.vy -= GRAV * dt * (burn ? .5 : 1); const k = Math.exp(-(burn ? .32 : .5) * dt); r.vx *= k; r.vy *= k; r.vz *= k; const v = Math.hypot(r.vx, r.vy, r.vz) || 1, st = Math.min(1, dt * 2.2); D.x = lerp(D.x, r.vx / v, st); D.y = lerp(D.y, r.vy / v, st); D.z = lerp(D.z, r.vz / v, st); const dl = Math.hypot(D.x, D.y, D.z) || 1; D.x /= dl; D.y /= dl; D.z /= dl;
  const mv = v * dt, ux = r.vx / v, uy = r.vy / v, uz = r.vz / v; let hit = null; if (r.y < 44) hit = PH.ray(r.x, r.y, r.z, ux, uy, uz, mv + .25, r.t < .25 ? r.skip : null);
  if (hit && !(r.t < .12 && !hit.body)) { const n = ux * hit.nx + uy * hit.ny + uz * hit.nz; r.vx = (r.vx - 1.7 * n * v * hit.nx) * .55; r.vy = (r.vy - 1.7 * n * v * hit.ny) * .55; r.vz = (r.vz - 1.7 * n * v * hit.nz) * .55; D.x = r.vx / v + rnd(-.3, .3); D.y = Math.abs(r.vy) / v * .6 + rnd(-.1, .4); D.z = r.vz / v + rnd(-.3, .3); r.x = hit.x + hit.nx * .3; r.y = hit.y + hit.ny * .3; r.z = hit.z + hit.nz * .3; Snd.play('wood', { pos: r, gain: .5 }); if (hit.body && hit.body.ent) hit.body.ent.heat(.5); if (r.t > r.burn * .75) r.t = Math.max(r.t, r.burn + r.delay); }
  else { r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; }
  const nh = r.t > .15 && r.y < 6 && npcNear(r.x, r.y, r.z, .8); if (nh) r.t = r.burn + r.delay;
  if (burn) { const s = r.s, c = r.c, n = Math.ceil(dt * 150 * Math.min(1.6, s)); for (let i = 0; i < n; i++) { const f = i / n; emitS(r.x - ux * mv * f - D.x * s * .8, r.y - uy * mv * f - D.y * s * .8, r.z - uz * mv * f - D.z * s * .8, r.vx * .25 - D.x * rnd(5, 13) + rnd(-1.5, 1.5), r.vy * .25 - D.y * rnd(5, 13) + rnd(-1.5, 1.5), r.vz * .25 - D.z * rnd(5, 13) + rnd(-1.5, 1.5), rnd(.35, 1.15), .07 * s, 9 * c[0], 9 * c[1], 9 * c[2], 1.8, .5, 5); } if (Math.random() < dt * 34) emitM(r.x - D.x * s, r.y - D.y * s, r.z - D.z * s, rnd(-.5, .5), rnd(-.5, .3), rnd(-.5, .5), rnd(2, 4), .15 * s, .8 * s, .5, .5, .53, .2); }
  if (r.li) { r.li.x = r.x; r.li.y = r.y; r.li.z = r.z; if (!burn) r.li.on = false; }
  _qa.setFromUnitVectors(_vb.set(0, 1, 0), _vc.set(D.x, D.y, D.z)); r.b.mesh.setMatrixAt(r.i, _m.compose(_va.set(r.x, r.y, r.z), _qa, ONE)); r.b.mesh.instanceMatrix.needsUpdate = true;
  if (r.t > r.burn + r.delay || r.y < WATER - .5) { r.b.release(r.i); if (r.li) r.li.on = false; if (r.snd) r.snd.stop(.05); if (r.y < WATER) { splash(r.x, r.z, 1); r.y = WATER + .4; } const E = Array.isArray(r.eff) ? r.eff : [r.eff]; E.forEach((e, i) => i ? later(i * .42, () => burst(e, r.x + rnd(-6, 6), r.y + rnd(-5, 8), r.z + rnd(-6, 6))) : burst(e, r.x, r.y, r.z, r.vx * .3, r.vy * .3, r.vz * .3)); return false; } return true;
}

const KINDS = {
  batterie: { start(e, d) { const n = d.seq.length, nx = d.grid[0], nz = d.grid[1], sx = d.half[0] * 1.7 / nx, sz = d.half[2] * 1.7 / nz; d.seq.forEach((s, i) => later(s.t, () => { if (e.gone || e.state !== 'fire') return; shotFrom(e, s, ((i % nx) - (nx - 1) / 2) * sx, ((i / nx | 0) % nz - (nz - 1) / 2) * sz); if (i === n - 1) later(.4, () => e.done()); })); } },
  rohr: { start(e, d) { shotFrom(e, { ...d.shot, eff: d.eff }, 0, 0); shake(.25, e.body); later(.3, () => e.done()); } },
  rakete: { start(e, d) {
    const R = d.rocket, p = e.top({}, 0, 0, e.half[1] * .4), u = e.up({}), b = batchOf(d, 'fly'), r = { x: p.x, y: p.y, z: p.z, vx: u.x * 4, vy: u.y * 4, vz: u.z * 4, d: { ...u }, t: 0, burn: R.burn || 1.25, delay: R.delay === undefined ? .55 : R.delay, a: R.a || 52, wob: R.wob || .7, spiral: R.spiral || 0, eff: R.eff, s: R.s || 1, c: fcol(R.c || 'gold'), b, i: b.alloc(), skip: e.body };
    r.li = LM.add(p.x, p.y, p.z, [1, .66, .3], 130 * r.s, 1, 'on', .8); r.snd = Snd.play(R.whistle ? 'whistle' : 'hiss', { pos: r, gain: .7, ref: 14, rate: 1 / Math.sqrt(r.s) }); Rockets.list.push(r); muzzle(p.x, p.y - .6, p.z, { x: -u.x, y: -u.y, z: -u.z }, .5); e.look('empty'); e.setHalfY(d.halfE); e.state = 'done'; e.hush(); } },
  fontaene: {
    start(e, d) { const f = d.font; e.light(fcol(f.c), 90 * f.s * f.s, 1, .5 * f.s); e.loop('fountain', { gain: .55 + f.s * .2, ref: 8 * f.s, rate: 1.1 - f.s * .12 }); },
    tick(e, dt, d) {
      const f = d.font, env = Math.min(1, e.t * 1.6) * sstep(f.dur, f.dur - 2.2, e.t), p = e.top({}), u = e.up({}), n = Math.min(26, dt * 420 * f.s * env * (SET.q === 'low' ? .5 : 1)); const cs = f.cs ? f.cs[Math.floor(e.t / f.dur * f.cs.length * .999)] : f.c, c = fcol(cs); if (e.lit) { e.lit.c = c; e.lit.I = 90 * f.s * f.s * env; }
      for (let i = 0, m = Math.floor(n + Math.random()); i < m; i++) { const v = rnd(6, 11.5) * Math.sqrt(f.s) * (.5 + .5 * env), w = f.wide || .16, a = rnd(TAU), q = Math.abs(rnd(-w, w)), h = 9 * rnd(.6, 1.1); emitS(p.x, p.y, p.z, (u.x + Math.cos(a) * q) * v, (u.y + q * .1) * v, (u.z + Math.sin(a) * q) * v, rnd(.7, 1.6) * Math.sqrt(f.s), rnd(.035, .065) * f.s, c[0] * h, c[1] * h, c[2] * h, .55, .95, Math.random() < (f.gl || .15) ? 2 : 5); }
      if (f.knister && Math.random() < dt * 26 * env) { const a = rnd(TAU), t = rnd(1, 4) * f.s; emitS(p.x + Math.cos(a) * rnd(1.6) * f.s, p.y + t, p.z + Math.sin(a) * rnd(1.6) * f.s, 0, 0, 0, .12, .3 * f.s, 22, 18, 12, 1, 0, 6); if (Math.random() < .35) Snd.play('pop', { pos: p, gain: .12, rate: 1.8 }); }
      if (Math.random() < dt * 9 * f.s) emitM(p.x, p.y + .4, p.z, rnd(-.6, .6), rnd(1, 3), rnd(-.6, .6), rnd(3, 6), .3 * f.s, 1.9 * f.s, .5, .5, .53, .17, 0, .8, 1);
      e.hT = (e.hT || 0) - dt; if (e.hT < 0) { e.hT = .5; PH.near(p.x + u.x, p.y + u.y, p.z + u.z, 1.1 * f.s, b => { if (b.ent && b.ent !== e) b.ent.heat(.3); }); npcHeat(p.x + u.x * 1.5, p.y + u.y * 1.5, p.z + u.z * 1.5, 1.4 * f.s); } if (e.t >= f.dur) e.done();
    } },
  rad: {
    start(e, d) { e.w = 0; e.an = 0; e.light([1, .7, .3], 170, 1, -.4); e.loop('jet', { gain: .3, ref: 9, rate: 1.7 }); Snd.play('whistle', { pos: e.body, gain: .3 }); },
    tick(e, dt, d) { const env = Math.min(1, e.t) * sstep(d.dur, d.dur - 2, e.t); e.w = damp(e.w, 17 * env, 1.4, dt); e.an += e.w * dt; const cs = ['gold', 'rot', 'gruen', 'silber'], c = fcol(cs[Math.floor(e.t / d.dur * 3.99)]); if (e.lit) { e.lit.c = c; e.lit.I = 200 * env; } const b = e.body, r = b.r; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) if (Math.random() < env * (SET.q === 'low' ? .5 : 1)) { const a = e.an + j * TAU / 4 - i * .5 * e.w * dt, ca = Math.cos(a), sa = Math.sin(a), R = .62; b.local(ca * R, d.half[1] * .72 + sa * R, .16, _tp); const v = rnd(7, 12) * env, tx = sa * v, ty = -ca * v; emitS(_tp.x, _tp.y, _tp.z, r[0] * tx + r[1] * ty + rnd(-.6, .6), r[3] * tx + r[4] * ty + rnd(-.6, .6), r[6] * tx + r[7] * ty + rnd(-.6, .6), rnd(.4, 1), .06, c[0] * 9, c[1] * 9, c[2] * 9, 1.3, .7, 5); } wheelPose(e); if (e.t > d.dur) e.done(); } },
  bengalo: { start(e, d) { const c = fcol(d.c); e.light(c, 620, 1.2, .5); e.loop('fountain', { gain: .4, ref: 8, rate: .75 }); }, tick(e, dt, d) { const c = fcol(d.c), env = Math.min(1, e.t * 2) * sstep(d.dur, d.dur - 3, e.t), p = e.top({}); if (e.lit) e.lit.I = 620 * env; emitS(p.x, p.y + .12, p.z, 0, .4, 0, .07, .5 * env, c[0] * 24 + 5, c[1] * 24 + 5, c[2] * 24 + 5, 1, 0, 6); if (Math.random() < dt * 60) emitS(p.x, p.y + .1, p.z, rnd(-1.4, 1.4), rnd(1, 4.5), rnd(-1.4, 1.4), rnd(.3, .9), .035, c[0] * 14, c[1] * 14, c[2] * 14, 1, .9, 5); if (Math.random() < dt * 14) emitM(p.x, p.y + .3, p.z, rnd(-.3, .3), rnd(1.5, 3), rnd(-.3, .3), rnd(5, 9), .25, 2.6, .6, .58, .58, .3 * env, 0, .5, 1.1); if (e.t > d.dur) e.done(); } },
  rauch: { start(e, d) { e.loop('hiss', { gain: .22, ref: 6 }); e.hush(2.5); }, tick(e, dt, d) { const env = Math.min(1, e.t * 1.5) * sstep(d.dur, d.dur - 2, e.t), p = e.top({}), u = e.up({}); if (Math.random() < dt * 26 * env) { const c = d.cs[Math.floor(e.t * 1.1) % d.cs.length], v = rnd(2, 5); emitM(p.x, p.y, p.z, u.x * v + rnd(-.8, .8), u.y * v + rnd(-.3, .8), u.z * v + rnd(-.8, .8), rnd(8, 14), .35, rnd(3, 4.6), c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, .62, 0, .8, .35, .4); } if (e.t > d.dur) e.done(); } },
  boeller: { start(e, d) { const b = e.body, x = b.x, y = b.y, z = b.z; e.remove(); boom(x, y, z, d.pow, { paper: d.paper || [.62, .03, .03], fire: d.pow > .8 }); } },
  kette: { start(e, d) { const n = d.n; for (let i = 0; i < n; i++) later(i * d.dt + rnd(d.dt), () => { if (e.gone) return; const b = e.body, x = b.x + rnd(-.5, .5), z = b.z + rnd(-.5, .5), y = b.y + rnd(.35), last = i === n - 1; const p = last ? 1.4 : .13; if (last) { e.remove(); boom(x, y, z, p, { paper: [.62, .03, .03] }); return; } LM.add(x, y + .3, z, [1, .75, .4], 130, .2, 'flash', .4, .035); emitS(x, y, z, 0, 0, 0, .07, .5, 24, 18, 10, 1, 0, 6); for (let k = 0; k < 9; k++) emitS(x, y, z, rnd(-7, 7), rnd(1, 8), rnd(-7, 7), rnd(.15, .5), .035, 10, 6, 2, 1.5, 1, 5); for (let k = 0; k < 5; k++) emitC(x, y, z, rnd(-5, 5), rnd(2, 7), rnd(-5, 5), rnd(.02, .035), Math.random() < .8 ? [.62, .03, .03] : [.75, .66, .5], rnd(60, 150)); if (Math.random() < .4) emitM(x, y, z, rnd(-1, 1), rnd(1, 2), rnd(-1, 1), rnd(2, 4), .3, 1.6, .55, .55, .57, .3); Snd.play('pop', { pos: { x, y, z }, gain: .6, ref: 9, rate: rnd(.8, 1.4) }); b.push(rnd(-1, 1) * b.mass * 1.2, rnd(.4, 2) * b.mass, rnd(-1, 1) * b.mass * 1.2, x, y, z); if (i % 5 === 0) onBoom(x, y, z, 3, .15); }); } },
  frosch: { start(e, d) { for (let i = 0; i < 9; i++) later(i * .42, () => { if (e.gone) return; const b = e.body, p = { x: b.x, y: b.y + .1, z: b.z }; boom(p.x, p.y, p.z, .1, { paper: [.1, .4, .12], scorch: false, fire: false }); if (i === 8) { e.remove(); return; } const a = rnd(TAU), m = b.mass; b.push(Math.cos(a) * 3.4 * m, rnd(4, 6.4) * m, Math.sin(a) * 3.4 * m, b.x + rnd(-.1, .1), b.y, b.z + rnd(-.1, .1)); }); } },
  bombe: { start(e, d) { const b = e.body, x = b.x, y = b.y, z = b.z, col = d.stars; e.remove(); boom(x, y, z, d.pow, { paper: d.paper }); if (col) burst(col, x, y + 2, z, 0, 14, 0); if (d.name) addDamage(d.worth || 0, { x, y, z }, d.name); } },
  gas: { start(e, d) { e.loop('jet', { gain: 1, ref: 14, rate: 1.3 }); e.dur = rnd(1.8, 3.6); e.light([.5, .7, 1], 160, 1, .2); e.body.release(); }, tick(e, dt, d) { const b = e.body, u = e.up({}), p = e.top({}), m = b.mass; b.wake(); b.vx -= u.x * 46 * dt; b.vy -= u.y * 46 * dt; b.vz -= u.z * 46 * dt; b.wx += rnd(-22, 22) * dt; b.wy += rnd(-22, 22) * dt; b.wz += rnd(-22, 22) * dt; for (let i = 0; i < 5; i++) emitS(p.x, p.y, p.z, u.x * rnd(9, 17) + rnd(-1, 1), u.y * rnd(9, 17) + rnd(-1, 1), u.z * rnd(9, 17) + rnd(-1, 1), rnd(.15, .45), .09, 4, 6, 14, 2, 0, 5, 0, 12, 5, 1, .4); emitM(p.x, p.y, p.z, u.x * 6, u.y * 6, u.z * 6, rnd(.3, .6), .2, .8, .2, .2, .2, .5, 1.3, 1, 1); if (e.t > e.dur) { const q = { x: b.x, y: b.y, z: b.z }; e.remove(); boom(q.x, q.y, q.z, 4.5, {}); } } },
  klo: { start(e, d) { e.loop('jet', { gain: 1.3, ref: 26, rate: .7 }); e.light([1, .7, .35], 900, 1.5, -2.6); e.body.release(); e.body.grav = 0; bubble(e.body, pick(['BESETZT!!', 'Nicht jetzt!', 'HILFEEE!']), 2.6); shake(.6, e.body); }, tick(e, dt, d) {
    const b = e.body, u = e.up({}), T = e.t; b.wake(); const a = T < .5 ? 4 : 23; b.vx += u.x * a * dt; b.vy += u.y * a * dt - 3 * dt; b.vz += u.z * a * dt; b.wx = damp(b.wx, u.z * -2.4 + rnd(-2.4, 2.4), 4, dt); b.wz = damp(b.wz, u.x * 2.4 + rnd(-2.4, 2.4), 4, dt); b.wy = damp(b.wy, 2.5, 1, dt);
    for (const s of [-1, 1]) { b.local(s * .72, -1.05, 0, _tp); for (let i = 0; i < 5; i++) emitS(_tp.x, _tp.y, _tp.z, b.vx * .3 - u.x * rnd(8, 18) + rnd(-2, 2), b.vy * .3 - u.y * rnd(8, 18), b.vz * .3 - u.z * rnd(8, 18) + rnd(-2, 2), rnd(.3, 1), .13, 12, 7, 2.2, 1.2, .5, 5); emitM(_tp.x, _tp.y, _tp.z, -u.x * 7 + rnd(-2, 2), -u.y * 7, -u.z * 7 + rnd(-2, 2), rnd(.35, .7), .3, 1.1, .2, .2, .2, .8, 1.5, 1.5, 1); if (Math.random() < .5) emitM(_tp.x, _tp.y - .5, _tp.z, rnd(-3, 3), rnd(-3, 0), rnd(-3, 3), rnd(3, 6), .6, 3, .6, .6, .62, .4); }
    for (let i = 0; i < 2; i++) emitC(b.x, b.y + 1, b.z, b.vx * .4 + rnd(-4, 4), b.vy * .4 + rnd(-1, 3), b.vz * .4 + rnd(-4, 4), .055, [.9, .9, .88], 50); if (T > 4.3 || T > 1 && b.gn && T > 2) { const q = { x: b.x, y: b.y, z: b.z, vy: b.vy }; e.remove(); if (q.y > 60) award('klo'); burst({ p: 'chrys', c: 'cyan', c2: 'blau', r: 48, tip: 'knister' }, q.x, q.y, q.z, 0, q.vy * .3, 0); burst({ p: 'weide', c: [.5, .22, .06], r: 34 }, q.x, q.y, q.z); boom(q.x, q.y, q.z, 5, {}); for (let i = 0; i < 90; i++) emitC(q.x, q.y, q.z, rnd(-16, 16), rnd(-3, 18), rnd(-16, 16), .07, [.9, .9, .88], 60); for (let i = 0; i < 14; i++) Debris.chunk(q.x, q.y, q.z, rnd(-14, 14), rnd(0, 14), rnd(-14, 14), rnd(.3, .7), [.02, .38, .42], .1, rnd(1, 2)); } } },
  loch: { start(e, d) { blackHole(e.body.x, Math.max(3.4, e.body.y + 2.6), e.body.z); e.remove(); } },
  mega: { start(e, d) { const b = e.body, x = b.x, y = b.y, z = b.z; e.remove(); mega(x, y, z); } },
};
let npcHeat = () => { }, bubble = () => { };
const ui = { chain() { }, toast() { }, dmg() { } };

// ---- Schwarzes Loch: saugt alles an, verzerrt das Licht, endet in einer Nova ----
const Holes = [];
function blackHole(x, y, z) { const h = { x, y, z, t: 0, dur: 7.5, r: 0, n: 0, spin: 0 }; Holes.push(h); FXV.hole = h; h.snd = Snd.play('drone', { loop: true, pos: h, gain: 1.5, ref: 40 }); h.l = LM.add(x, y, z, [.55, .3, 1], 700, 9, 'on', 2); h.l2 = LM.add(x + 3, y + 1, z, [1, .5, .15], 500, 9, 'on', 2); award('loch'); shake(.5, h); }
function tickHoles(dt) {
  for (const h of [...Holes]) {
    h.t += dt; const e = sstep(0, 1.1, h.t), out = sstep(h.dur, h.dur - .5, h.t); h.r = 2.3 * e * out * (1 + .05 * Math.sin(h.t * 9)) + h.n * .012; h.spin = 1.6 * e;
    h.l2.x = h.x + Math.cos(h.t * 3) * 4; h.l2.z = h.z + Math.sin(h.t * 3) * 4; for (let i = 0; i < 9; i++) emitS(h.x, h.y, h.z, rnd(5, 24), rnd(TAU), rnd(-.9, .9), rnd(1.4, 2.6), .09, ...(Math.random() < .5 ? [11, 5, 1.4] : [4, 3, 12]), .36, 0, 7);
    const R = 52; for (const b of [...PH.all]) { if (b.house && !b.isRoof || b.tree || b.church && b.fixed || b.off) continue; const dx = h.x - b.x, dy = h.y - b.y, dz = h.z - b.z, d = Math.hypot(dx, dy, dz); if (d > R) continue; if (b.fixed) { if (d < 26 && b.mass && b.ent && h.t > .8) b.ent.loose(1); continue; } b.wake(); const f = Math.min(62, 950 / (d * d + 14) + 9 * (1 - d / R)) * e * dt * (b.mass > 1500 ? .45 : 1); b.vx += dx / d * f + -dz / d * f * .42; b.vy += dy / d * f + GRAV * .55 * dt * (1 - d / R); b.vz += dz / d * f + dx / d * f * .42; b.wx += rnd(-3, 3) * dt; b.wz += rnd(-3, 3) * dt; if (d < 2.4 + Math.max(b.hx, b.hz) * .5) { h.n++; if (b.ent) { const en = b.ent; if (en.isNpc) en.swallow(h); else { if (en.def.worth) addDamage(en.def.worth, h, en.def.name + ' verschluckt'); en.remove(); } } if (h.n === 25) award('horizont'); emitS(h.x, h.y, h.z, 0, 0, 0, .15, 2.6, 16, 9, 22, 1, 0, 6); Snd.play('thump', { pos: h, gain: .7, rate: .6, ref: 20 }); } }
    pullPlayer(h, dt, e); npcPull(h);
    if (h.t > h.dur) { Holes.splice(Holes.indexOf(h), 1); FXV.hole = Holes[0] || null; h.snd && h.snd.stop(.1); h.l.on = h.l2.on = false; FXV.flash = 1; shock(h, 95, 130, .12); boom(h.x, h.y, h.z, 24, { fire: false, scorch: false, c: [.7, .4, 1] }); burst({ p: 'geist', c: 'violett', c2: 'cyan', r: 62, n: 330, life: 3.4 }, h.x, h.y + 3, h.z, 0, 10, 0); burst({ p: 'kamuro', c: 'silber', c2: 'violett', r: 44, n: 170 }, h.x, h.y + 3, h.z, 0, 10, 0); Scorch.add(h.x, h.z, 9, .9, 1); }
  }
}
let pullPlayer = () => { }, npcPull = () => { };

// ---- KRAWUMM 9000: Druckwelle läuft sichtbar durchs Dorf, darüber ein Pilz aus Glut ----
const Waves = [];
function mega(x, y, z) {
  const g = Math.max(0, groundH(x, z)); FXV.flash = 1.25; shake(3); award('mega'); G.megaT = G.t; Snd.play('nuke', { pos: { x, y, z }, gain: 2.4, ref: 170 }); Snd.play('salute', { pos: { x, y, z }, gain: 1.6, ref: 120, rate: .5 }); Snd.deafen(1);
  LM.add(x, g + 14, z, [1, .86, .62], 260000, 2.2, 'flash', 9, .5); const L = LM.add(x, g + 24, z, [1, .40, .09], 46000, 17, 'burst', 16); L.follow = l => { l.y = g + 24 + 44 * (1 - Math.exp(-(G.t - l.t0) * .4)); };
  Scorch.add(x, z, 34, 1, 1); Scorch.add(x, z, 24, 1, 1); shock({ x, y: g + 4, z }, 85, 190, .16); later(.25, () => shock({ x, y: g + 4, z }, 70, 150, .07)); Waves.push({ x, z, y: g, r: 4, v: 78, max: 150, p: 60, done: new Set() });
  const lo = SET.q === 'low' ? .45 : 1, S = 25; for (let i = 0; i < 210 * lo; i++) emitM(x, g + 9, z, rnd(TAU), rnd(TAU), S * rnd(.86, 1.14), rnd(12, 19), 5, rnd(11, 17), .22, .19, .18, .92, rnd(1.1, 1.75), 1, 0, .3, 1); // Kopf
  for (let i = 0; i < 120 * lo; i++) { const a = rnd(TAU), q = rnd(1, 4.5), h = rnd(0, 1); emitM(x + Math.cos(a) * q, g + 1 + h * 12, z + Math.sin(a) * q, -Math.cos(a) * .6, 16 + h * 20, -Math.sin(a) * .6, rnd(9, 15), 2.6, rnd(6, 9), .25, .22, .20, .85, rnd(.9, 1.5), .42, .5, .3, 0, h * .9); } // Stiel
  for (let i = 0; i < 130 * lo; i++) { const a = rnd(TAU), v = rnd(26, 58); emitM(x + Math.cos(a) * 3, g + rnd(1, 3), z + Math.sin(a) * 3, Math.cos(a) * v, rnd(1, 7), Math.sin(a) * v, rnd(6, 11), 2.4, rnd(8, 13), .72, .75, .82, .62, i % 4 ? 0 : 1.1, .75, .45); } // Bodenwelle
  for (let i = 0; i < 900 * lo; i++) { const a = rnd(TAU), b = rnd(.02, 1), h = Math.sqrt(1 - b * b), v = rnd(20, 85); emitS(x, g + 3, z, Math.cos(a) * h * v, b * v, Math.sin(a) * h * v, rnd(1.2, 3.6), rnd(.1, .3), 13, 6.5, 1.8, .7, 1, 5, 0, 6, 1, .12, .5); }
  for (let i = 0; i < 46; i++) { const a = rnd(TAU), b = rnd(.35, 1), h = Math.sqrt(1 - b * b), v = rnd(35, 80); emitT(x, g + 5, z, Math.cos(a) * h * v, b * v, Math.sin(a) * h * v, rnd(2.4, 4), 1.4, 9, 4, .9, .35, .42, 1.3, .7, 1, .4); }
  const B = ['rot', 'gold', 'gruen', 'blau', 'violett', 'silber', 'magenta', 'orange']; for (let i = 0; i < 15; i++) later(1.1 + i * .23, () => { const a = rnd(TAU), r = rnd(14, 60); burst(pick([{ p: 'kamuro', c: 'gold', r: 42 }, { p: 'peonie', c: pick(B), c2: pick(B), r: 38, tip: 'knister' }, { p: 'tausend', c: 'bunt', r: 38, n: 11 }, { p: 'palme', c: 'gold', c2: pick(B), r: 40 }]), x + Math.cos(a) * r, g + rnd(55, 112), z + Math.sin(a) * r); });
  for (let i = 0; i < 40; i++) { const a = rnd(TAU), v = rnd(10, 34), d = Debris.chunk(x + Math.cos(a) * 2, g + 1, z + Math.sin(a) * 2, Math.cos(a) * v, rnd(14, 42), Math.sin(a) * v, rnd(.2, .8), [.05, .045, .04], .8, 1); d.hot = 1; }
}
function tickWaves(dt) {
  for (const w of [...Waves]) {
    const r0 = w.r; w.r += w.v * dt; w.v = Math.max(34, w.v - 20 * dt); const k = Math.pow(1 - w.r / w.max, 1.35);
    if (w.r >= w.max) { Waves.splice(Waves.indexOf(w), 1); continue; } const dm = 330 * k * k + 14 * k;
    for (const h of Houses) if (!w.done.has(h)) { const d = Math.max(0, Math.hypot(h.x - w.x, h.z - w.z) - 5); if (d < w.r) { w.done.add(h); h.hit(dm, w.x, 0, w.z, 14 * k); for (const v of h.win) if (!v.broken && !v.gone && Math.random() < k * 2) later(rnd(.3), () => Win.smash(v)); } }
    if (!w.done.has(church) && Math.hypot(church.x - w.x, church.z - w.z) < w.r + 4) { w.done.add(church); church.hit(dm * 1.5, w.x, 0, w.z, 10 * k); for (const v of church.win) if (Math.random() < k * 2) Win.smash(v); }
    for (const b of [...PH.all]) { if (w.done.has(b) || b.dead) continue; const dx = b.x - w.x, dz = b.z - w.z, d = Math.hypot(dx, dz); if (d > w.r) continue; w.done.add(b); if (b.ent && b.ent.blast) b.ent.blast(k, 14 * k, w.x, w.y, w.z); if (b.fixed) continue; const v = Math.min(36, 40 * k * (b.mass > 500 ? .62 : 1)); b.wake(); b.vx += dx / (d || 1) * v; b.vz += dz / (d || 1) * v; b.vy += v * rnd(.35, .75); b.wx += rnd(-7, 7) * k; b.wz += rnd(-7, 7) * k; }
    Trees.blast(w.x, w.z, w.r * .82, k); wavePeople(w, k);
    const n = SET.q === 'low' ? 2 : 6; for (let i = 0; i < n; i++) { const a = rnd(TAU), px = w.x + Math.cos(a) * w.r, pz = w.z + Math.sin(a) * w.r; emitM(px, Math.max(groundH(px, pz), WATER) + 1, pz, Math.cos(a) * 16, rnd(1, 5), Math.sin(a) * 16, rnd(2, 4), 1.4, rnd(4, 7), ...STAUB.hell, .45 * (k + .2), 0, 1); }
    onBoom(w.x, 1, w.z, w.r, 8 * k, true);
  }
}
let wavePeople = () => { };

function tickItems(dt) {
  for (const e of [...Active]) if (!e.gone) e.tick(dt); Rockets.tick(dt); Ropes.tick(dt); tickHoles(dt); tickWaves(dt);
  for (const e of Ents) { const b = e.body; if (b.moved) { b.moved = false; e.b.put(e.slot, b, e.scale); if (e.x2) wheelPose(e); } }
}
function reloadAll() { let n = 0; for (const e of Ents) if (e.state === 'done') { e.reload(); n++; } return n; }
function igniteAll(px, pz) { const L = Ents.filter(e => e.def.kind && e.state === 'idle' && !e.world); L.sort((a, b) => Math.hypot(a.body.x - px, a.body.z - pz) - Math.hypot(b.body.x - px, b.body.z - pz)); L.forEach((e, i) => later(Math.min(6, i * .09), () => e.ignite(false, .5))); return L.length; }
