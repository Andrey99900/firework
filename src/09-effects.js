// ============================================================
//  09 Effekte – Trümmer, Explosionen, Sternbilder, Geschosse
// ============================================================
const stats = Object.assign({ dmg: 0, fired: 0, bursts: 0, glass: 0, houses: 0, chain: 0, best: 0, fly: 0, wund: 0, tot: 0, glied: 0 }, {});
let shakeV = 0;
function shake(a, p) { if (p) { const c = camera.position, d = Math.hypot(p.x - c.x, (p.y || 0) - c.y, p.z - c.z); a *= 1 / (1 + (d / 26) ** 2); } shakeV = Math.min(1.6, shakeV + a); }
let addDamage = () => { }, award = () => { }, onBoom = () => { }, onBurst = () => { };

// ---- Trümmerteile ohne gegenseitige Kollision ----
const Debris = {
  cap: coarse ? 420 : 1300, list: [], i: 0,
  init() { this.mesh = new THREE.InstancedMesh(new MB().box(1, 1, 1, 0, 0, 0, [1, 1, 1]).geo(), matPlain, this.cap); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < this.cap; i++) { this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); this.mesh.setColorAt(i, new Color(1, 1, 1)); } this.mesh.count = 0; scene.add(this.mesh); },
  chunk(x, y, z, vx, vy, vz, s, c, fl = .7, lg = 1, life = rnd(35, 80)) {
    const i = this.i++ % this.cap, d = this.list[i] || (this.list[i] = {}); d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.sx = s * lg; d.sy = s * fl; d.sz = s; d.ax = rnd(-1, 1); d.ay = rnd(-1, 1); d.az = rnd(-1, 1); const l = Math.hypot(d.ax, d.ay, d.az) || 1; d.ax /= l; d.ay /= l; d.az /= l; d.an = rnd(TAU); d.w = rnd(-13, 13); d.life = life; d.on = true; d.rest = false; d.hot = 0; this.mesh.count = Math.max(this.mesh.count, i + 1); this.mesh.setColorAt(i, _col.setRGB(c[0], c[1], c[2])); this.mesh.instanceColor.needsUpdate = true; return d;
  },
  glass(x, y, z, nx, nz, w, h, p) { const n = Math.min(12, 5 + w * h * 3 | 0); for (let i = 0; i < n; i++) { const u = rnd(-.5, .5) * w, o = rnd(1.5, 5) * p; this.chunk(x + nz * u, y + rnd(-.5, .5) * h, z - nx * u, nx * o + rnd(-1.5, 1.5), rnd(-1, 3), nz * o + rnd(-1.5, 1.5), rnd(.06, .19), [.5, .62, .68], .08, rnd(.7, 1.6), rnd(12, 26)); } for (let i = 0; i < 10; i++) emitS(x, y, z, nx * rnd(1, 7) + rnd(-2, 2), rnd(-1, 4), nz * rnd(1, 7) + rnd(-2, 2), rnd(.4, 1), .03, .8, .95, 1.1, .6, 1, 5); Snd.play('glass', { pos: { x, y, z }, gain: .5, ref: 9 }); },
  tick(dt) {
    let ch = false; const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const d = L[i]; if (!d.on) continue; d.life -= dt; if (d.life <= 0) { d.on = false; this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); ch = true; continue; } if (d.rest && d.life > 1) continue; ch = true;
      if (!d.rest) {
        d.vy -= GRAV * dt; const k = Math.exp(-.25 * dt); d.vx *= k; d.vz *= k; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.an += d.w * dt; const g = groundH(d.x, d.z), hh = Math.min(d.sx, d.sy, d.sz) * .5;
        if (g < WATER && d.y < WATER) { if (d.vy < -3) splash(d.x, d.z, .25); d.vy *= .9; d.vx *= .94; d.vz *= .94; if (d.y < WATER - 1.5) d.life = 0; }
        else if (d.y < g + hh) { d.y = g + hh; if (d.vy < -2.2) { d.vy *= -.33; d.vx *= .62; d.vz *= .62; d.w *= -.55; } else { d.vy = 0; d.vx *= .72; d.vz *= .72; if (d.vx * d.vx + d.vz * d.vz < .25) { d.rest = true; d.ax = 0; d.ay = 1; d.az = 0; if (d.sy > hh * 2.02) { const t = d.sy; d.sy = d.sz; d.sz = t; } d.y = g + d.sy * .5; } } }
        if (d.hot && Math.random() < dt * 24) emitS(d.x, d.y, d.z, rnd(-.6, .6), rnd(1), rnd(-.6, .6), rnd(.3, .9), .05, 4, 1.4, .25, .6, .6, 5);
      }
      const s = d.life < 1 ? d.life : 1; this.mesh.setMatrixAt(i, _m.compose(_va.set(d.x, d.y, d.z), _qa.setFromAxisAngle(_vb.set(d.ax, d.ay, d.az), d.an), _vc.set(d.sx * s, d.sy * s, d.sz * s)));
    }
    if (ch) this.mesh.instanceMatrix.needsUpdate = true;
  },
  clear() { this.list.forEach((d, i) => { d.on = false; this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); }); this.mesh.instanceMatrix.needsUpdate = true; },
};
const _col = new Color();

function dust(x, y, z, r, n, c = STAUB.hell, a = .5) { for (let i = 0; i < n; i++) { const an = rnd(TAU), s = Math.random(); emitM(x + Math.cos(an) * r * s, y + rnd(r * .3), z + Math.sin(an) * r * s, Math.cos(an) * r * rnd(.4, 1.3), rnd(.4, 2.4), Math.sin(an) * r * rnd(.4, 1.3), rnd(2.2, 5.5), r * .25, r * rnd(.6, 1.1), c[0], c[1], c[2], a * rnd(.5, 1), 0, 1.7, .25); } }
function fireAt(x, y, z, s) { emitM(x, y, z, rnd(-.4, .4), rnd(1, 2.4), rnd(-.4, .4), rnd(.5, .95), s * .35, s * .8, .1, .09, .08, .85, 1.25, .5, 3.2, 1.5); if (Math.random() < .3) emitM(x, y + s, z, rnd(-.4, .4), rnd(1.5, 3), rnd(-.4, .4), rnd(3, 5.5), s * .5, s * 2.2, .07, .065, .065, .42, 0, .5, 1.7); if (Math.random() < .5) emitS(x, y, z, rnd(-1, 1), rnd(2, 5), rnd(-1, 1), rnd(.6, 1.8), .05, 5, 1.6, .25, .8, -.12, 2); }
function splash(x, z, s) { const y = WATER + .05; for (let i = 0; i < 6 + s * 22; i++) { const a = rnd(TAU), v = rnd(.5, 3) * (1 + s); emitM(x + Math.cos(a) * s * .4, y, z + Math.sin(a) * s * .4, Math.cos(a) * v, rnd(2, 6) * (.5 + s), Math.sin(a) * v, rnd(.5, 1.1), .12 + s * .12, .3 + s * .5, .7, .8, .9, .5, 0, 1, -7); } if (s > .4) Snd.play('splash', { pos: { x, y, z }, gain: Math.min(1.2, .4 + s * .4), ref: 12 }); }

// ---- Explosion am Boden. p: .1 = Kracher, 1 = Kanonenschlag, 5 = TNT, 60 = Fassbombe ----
const forceR = p => 5 * Math.pow(p, .42);
function boom(x, y, z, p, o = {}) {
  const R = forceR(p), q = Math.sqrt(p), c3 = Math.cbrt(p), gy = Math.max(groundH(x, z), WATER), low = y - gy < R * .35, wet = groundH(x, z) < WATER && y < WATER + .6, tint = o.c || [1, .72, .4];
  LM.add(x, y + .4 + c3 * .4, z, [1, .8, .52], 1500 * Math.pow(p, .78), .6 + c3 * .25, 'flash', .6, .055 + c3 * .035); if (p > .3) LM.add(x, y + 1, z, [1, .4, .1], 260 * Math.pow(p, .8), .5 + c3 * .5, 'burst', 1);
  if (o.fire !== false && p > .25) for (let i = 0, n = 4 + q * 7 | 0; i < n; i++) { const a = rnd(TAU), b = rnd(-.2, 1), v = rnd(1, 5.5) * c3, h = Math.sqrt(Math.max(0, 1 - b * b)); emitM(x + rnd(-.3, .3) * c3, y + rnd(.3) * c3, z + rnd(-.3, .3) * c3, Math.cos(a) * h * v, b * v + 1.6 * c3, Math.sin(a) * h * v, rnd(.55, 1) * (.8 + c3 * .35), .45 * c3, 1.7 * c3, .12, .10, .09, .9, rnd(1.1, 1.75), 2.2, 1.6, 1.2); }
  for (let i = 0, n = Math.min(30, 3 + q * 6) | 0; i < n; i++) { const a = rnd(TAU), v = rnd(.4, 3) * c3, g = o.smoke || .24 + rnd(.2); emitM(x + Math.cos(a) * c3 * .4, y + rnd(.6) * c3, z + Math.sin(a) * c3 * .4, Math.cos(a) * v, rnd(.6, 3.4) * c3, Math.sin(a) * v, rnd(2.5, 5) * (.8 + c3 * .3), .6 * c3, 2.6 * c3, g, g * .96, g * .92, .5, 0, 1.3, .8, .4, 0, .06); }
  if (low && !wet) { // Staubring, hochgeschleuderte Erde und Brocken
    const as = strasse(x, z) < .1, st = STAUB.erde, hell = STAUB.hell, br = as ? [.045, .045, .05] : WU.uSchnee.value > .5 ? [.62, .66, .72] : [.10, .070, .042]; for (let i = 0, n = Math.min(34, 4 + q * 9) | 0; i < n; i++) { const a = rnd(TAU), v = rnd(5, 12) * c3, c = as || i & 1 ? hell : st; emitM(x + Math.cos(a) * .4, gy + .25, z + Math.sin(a) * .4, Math.cos(a) * v, rnd(.4, 2.5), Math.sin(a) * v, rnd(1.3, 2.8), .4 * c3, 1.7 * c3, c[0], c[1], c[2], .5, 0, 2.8, .15); }
    if (p > .3 && o.scorch !== false) { for (let i = 0, n = Math.min(30, 4 + q * 8) | 0; i < n; i++) { const a = rnd(TAU), h = rnd(.12, .6), v = rnd(6, 13) * Math.pow(p, .2), k = rnd(.8, 1.4); emitM(x, gy + .2, z, Math.cos(a) * h * v, v, Math.sin(a) * h * v, rnd(1, 1.9), .12 * c3, .62 * c3, br[0] * k, br[1] * k, br[2] * k, .85, 0, .55, -8.4, 1); }
      for (let i = 0, n = Math.min(34, q * 8) | 0; i < n; i++) { const a = rnd(TAU), v = rnd(2, 8) * (.6 + c3 * .4), k = rnd(.7, 1.5); Debris.chunk(x, gy + .2, z, Math.cos(a) * v, rnd(4, 12) * (.6 + c3 * .3), Math.sin(a) * v, rnd(.03, .10) * (.7 + c3 * .3), br.map(u => u * k), rnd(.5, .9), rnd(.8, 1.5), rnd(20, 60)); }
      if (p >= .5) Krater.add(x, z, (as ? .60 : .75) * Math.pow(p, .42) * rnd(.92, 1.08), (as ? .15 : .22) * Math.pow(p, .45)); } }
  for (let i = 0, n = Math.min(420, 16 + q * 60) | 0; i < n; i++) { const a = rnd(TAU), b = low ? rnd(.05, 1) : rnd(-1, 1), h = Math.sqrt(1 - b * b), v = rnd(5, 21) * (.55 + c3 * .4); emitS(x, y + .1, z, Math.cos(a) * h * v, b * v, Math.sin(a) * h * v, rnd(.3, 1.3) * (.7 + c3 * .25), rnd(.03, .075) * (1 + c3 * .25), 9 * tint[0], 9 * tint[1], 9 * tint[2], 1.1, 1.1, 5, 0, 5, 1.2, .15, .55); }
  if (low && !wet && o.scorch !== false) Scorch.add(x, z, (.55 + 1.25 * Math.pow(p, .42)) * rnd(.9, 1.1), Math.min(1, .5 + p * .5), Math.min(1, .55 + p * .5));
  if (wet) splash(x, z, Math.min(5, c3 * 1.4));
  if (o.paper) for (let i = 0, n = 14 + q * 22 | 0; i < n; i++) { const a = rnd(TAU), v = rnd(2, 10) * (.6 + c3 * .4); emitC(x, y + .1, z, Math.cos(a) * v, rnd(2, 9), Math.sin(a) * v, rnd(.018, .04), Math.random() < .75 ? o.paper : [.75, .66, .5], rnd(60, 140), Math.max(0, gy)); }
  if (p > 1.6) shock({ x, y: y + .6, z }, 46 + c3 * 14, R * 2.6, Math.min(.09, .022 * c3)); shake(Math.min(1.5, .16 + c3 * .32) * (p < .3 ? .35 : 1), { x, y, z });
  if (!o.mute) { const pos = { x, y, z }; if (p < .3) Snd.play('pop', { pos, gain: .9, ref: 9 }); else if (p < 2.2) Snd.play('salute', { pos, gain: 1.05, ref: 18, rate: 1.12 - p * .08 }); else if (p < 12) { Snd.play('salute', { pos, gain: .8, ref: 24, rate: .8 }); Snd.play('boomM', { pos, gain: 1.25, ref: 34 }); } else { Snd.play('salute', { pos, gain: .9, ref: 40, rate: .6 }); Snd.play('boomL', { pos, gain: 1.7, ref: 60 }); } }
  const dc = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z); if (p > .5) { Snd.deafen(1.5 * c3 / (1 + dc * .42)); FXV.flash = Math.max(FXV.flash, Math.min(.85, c3 * 1.5 / (3 + dc))); }
  boomForce(x, y, z, R, p, o); onBoom(x, y, z, R, p);
}
// Druckwelle auf Körper, Häuser und Scheiben
function boomForce(x, y, z, R, p, o = {}) {
  const J = 330 * Math.pow(p, .72);
  PH.near(x, y, z, R, (b, d) => {
    const f = Math.pow(1 - d / R, 1.15); if (b.ent && b.ent.blast) b.ent.blast(f, p, x, y, z, o); if (b.fixed || b.dead) return;
    const ar = Math.min(9, b.hx * b.hy + b.hy * b.hz + b.hx * b.hz) + .02; let dx = b.x - x, dy = b.y - y + R * .16 + .25, dz = b.z - z; const l = Math.hypot(dx, dy, dz) || 1, j = Math.min(J * f * ar, b.mass * 34); b.push(dx / l * j, dy / l * j, dz / l * j, b.x + rnd(-.45, .45) * b.hx, b.y + rnd(-.45, .45) * b.hy, b.z + rnd(-.45, .45) * b.hz);
  });
  if (p < .16) return;
  const dmg = 27 * Math.pow(p, .85), HR = R * 1.15;
  if (p > .35 && !o.soft) { for (const h of Houses) { const d = boxDist(h, x, y, z); if (d < HR) h.hit(dmg * (1 - d / HR) ** 1.4, x, y, z, p); } if (church && !church.fallen) { const dx = Math.max(0, Math.abs(x - church.x) - 3.2), dz = Math.max(0, Math.abs(z - church.z) - 3.2), d = Math.hypot(dx, dz, Math.max(0, y - 26)); if (d < HR) church.hit(dmg * (1 - d / HR) ** 1.4, x, y, z, p); } }
  const WR = R * (p > .6 ? 2 : .8); let k = 0; for (const w of Win.list) { if (w.broken || w.gone) continue; const d = Math.hypot(w.x - x, w.y - y, w.z - z); if (d > WR || Math.random() > (1 - d / WR) * 1.7) continue; if (k++ > 60) break; later(d / 340, () => Win.smash(w, 1)); }
}
function boxDist(h, x, y, z) { const c = Math.cos(h.ry), s = Math.sin(h.ry), dx = x - h.x, dz = z - h.z, u = Math.abs(dx * c - dz * s) - h.w / 2, v = Math.abs(dx * s + dz * c) - h.d / 2; return Math.hypot(Math.max(0, u), Math.max(0, v), Math.max(0, y - h.H - h.rh * .5)); }

// ============================================================
//  Sternbilder am Himmel
// ============================================================
// Punkte gleichmäßig auf einer Kugel, zufällig gedreht
function sphereDirs(n, jit = .12) { const o = [], q = new Quaternion().setFromEuler(new THREE.Euler(rnd(TAU), rnd(TAU), rnd(TAU))), v = V(); for (let i = 0; i < n; i++) { const y = 1 - (i + .5) * 2 / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; v.set(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(q); v.x += rnd(-jit, jit); v.y += rnd(-jit, jit); v.z += rnd(-jit, jit); o.push([v.x, v.y, v.z]); } return o; }
const SHAPES = {
  herz: () => { const p = []; for (let i = 0; i < 60; i++) { const t = i / 60 * TAU; p.push([Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); } return p; },
  stern: () => { const p = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10, b = (i + 1) * TAU / 10, r = i & 1 ? .42 : 1, s = i & 1 ? 1 : .42; for (let k = 0; k < 7; k++) { const t = k / 7; p.push([lerp(Math.sin(a) * r, Math.sin(b) * s, t), lerp(Math.cos(a) * r, Math.cos(b) * s, t)]); } } return p; },
  smiley: () => { const p = []; for (let i = 0; i < 54; i++) { const a = i / 54 * TAU; p.push([Math.cos(a), Math.sin(a)]); } for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; p.push([e * .36 + Math.cos(a) * .08, .32 + Math.sin(a) * .13]); } for (let i = 0; i < 18; i++) { const a = Math.PI * (1.12 + .76 * i / 17); p.push([Math.cos(a) * .6, Math.sin(a) * .6 + .06]); } return p; },
  falter: () => { const p = []; for (let i = 0; i < 150; i++) { const t = i / 150 * TAU, r = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) + Math.sin(t / 12) ** 5; p.push([Math.sin(t) * r / 3, Math.cos(t) * r / 3]); } return p; },
  spirale: () => { const p = []; for (let i = 0; i < 126; i++) { const k = (i / 3 | 0) / 42, a = (i % 3) * TAU / 3 + k * 5.2; p.push([Math.cos(a) * k, Math.sin(a) * k]); } return p; },
  flocke: () => { const p = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6, c = Math.cos(a), s = Math.sin(a); for (let k = 1; k < 10; k++) p.push([c * k / 9, s * k / 9]); for (const r of [.45, .72]) for (const e of [-1, 1]) for (let k = 1; k < 4; k++) { const b = a + e * .95; p.push([c * r + Math.cos(b) * k * .085, s * r + Math.sin(b) * k * .085]); } } return p; },
};
const textCache = new Map();
// Ersatz aus 5 mal 7 Punkten je Zeichen (fünf Spalten, unterstes Bit oben), falls der Browser das Auslesen der Schrift verfälscht
const PUNKTE = { A: '7c1211127c', B: '7f49494936', C: '3e41414122', D: '7f4141413e', E: '7f49494941', F: '7f09090901', G: '3e41415173', H: '7f0808087f', I: '00417f4100', J: '2040413f01', K: '7f08142241', L: '7f40404040', M: '7f021c027f', N: '7f0408107f', O: '3e4141413e', P: '7f09090906', Q: '3e4151215e', R: '7f09192946', S: '2649494932', T: '03017f0103', U: '3f4040403f', V: '1f2040201f', W: '3f4038403f', X: '6314081463', Y: '0304780403', Z: '6159494d43', Ä: '7815141578', Ö: '3845444538', Ü: '3c4140413c', 0: '3e5149453e', 1: '00427f4000', 2: '7249494946', 3: '2141494d33', 4: '1814127f10', 5: '2745454539', 6: '3c4a494931', 7: '4121110907', 8: '3649494936', 9: '464949291e', '!': '00005f0000', '?': '0201590906', '.': '0000606000', ',': '0000503000', '-': '0808080808', '+': '08083e0808', '&': '3649562050', '/': '2010080402', ':': '0000140000' };
function punktText(str) { const p = [], w = str.length * 50 + 10; [...str].forEach((z, i) => { const g = PUNKTE[z]; if (g) for (let s = 0; s < 5; s++) { const b = parseInt(g.substr(s * 2, 2), 16); for (let k = 0; k < 7; k++) if (b >> k & 1) for (const [u, v] of [[0, 0], [4, 0], [0, 4], [4, 4]]) p.push([(10 + i * 50 + s * 8 + u - w / 2) / 50, (24 - k * 8 - v) / 50]); } }); p.half = Math.max(1, w / 100); return p; }
function textPoints(str) {
  str = String(str).slice(0, 14).toUpperCase() || 'PROST'; if (textCache.has(str)) return textCache.get(str); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), F = '800 80px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.font = F; if ('letterSpacing' in g) g.letterSpacing = '6px'; const w = Math.ceil(g.measureText(str).width) + 20; c.width = w; c.height = 100; g.font = F; if ('letterSpacing' in g) g.letterSpacing = '6px'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(str, 10, 54);
  const d = g.getImageData(0, 0, w, 100).data, st = str.length > 8 ? 5 : 4; let p = [], rand = 0; for (let x = 0; x < w; x++) rand += d[(99 * w + x) * 4 + 3]; // die unterste Zeile ist immer leer
  if (rand > w * 4) p = punktText(str); else { for (let y = 0; y < 100; y += st) for (let x = 0; x < w; x += st) if (d[(y * w + x) * 4 + 3] > 130) p.push([(x - w / 2) / 50, (50 - y) / 50]); p.half = Math.max(1, w / 100); } textCache.set(str, p); return p;
}
const nextYear = () => { const d = new Date(); return d.getMonth() === 0 && d.getDate() < 15 ? d.getFullYear() : d.getFullYear() + 1; };

/* Effekt-Beschreibung e:
   p Muster | c, c2 Farben | r Radius in m | n Sterne | life | tip Ende: 'knister' | 'blink' | 'teilen' | pist Kernfarbe | trail Schweif 0..1 | text */
function burst(e, x, y, z, vx = 0, vy = 0, vz = 0) {
  const r = (e.r || 32) * 1.32, col = fcol(e.c), col2 = e.c2 ? fcol(e.c2) : col, H = 10, big = Math.pow(r / 32, .5), size = (e.size || .62) * big, dens = SET.q === 'low' ? .62 : 1, pat = e.p || 'peonie'; let life = e.life || 2, pop = 0, glow = 1;
  const st = (dx, dy, dz, k, g, lf, c, c2, ch = 2, mode = 0, sz = size, h = H, dl = 0) => emitS(x, y, z, dx * r * k + vx, dy * r * k + vy, dz * r * k + vz, lf, sz, c[0] * h, c[1] * h, c[2] * h, k, g, mode, dl, c2[0] * h, c2[1] * h, c2[2] * h, ch);
  const tr = (dx, dy, dz, k, g, lf, el, c, h, sz, jit, fall, gl, mode = 0) => emitT(x, y, z, dx * r * k + vx, dy * r * k + vy, dz * r * k + vz, lf, el, c[0] * h, c[1] * h, c[2] * h, sz, k, g, jit * big, fall, gl, mode);
  // Ende eines Sterns: kleine Blitze an der vorausberechneten Stelle
  const P0 = { x, y, z }, V0 = {}, E = {};
  const tip = (dx, dy, dz, k, g, lf) => { if (!e.tip) return; V0.x = dx * r * k + vx; V0.y = dy * r * k + vy; V0.z = dz * r * k + vz; flyAt(P0, V0, k, g, lf, E); if (e.tip === 'knister') { for (let i = 0; i < 4; i++) emitS(E.x + rnd(-1.4, 1.4) * big, E.y + rnd(-1.4, 1.4) * big, E.z + rnd(-1.4, 1.4) * big, rnd(-5, 5), rnd(-5, 5), rnd(-5, 5), rnd(.09, .24), .42 * big, 24, 19, 12, 2, .3, 6, lf + rnd(-.25, .55)); pop = lf - .2; } else if (e.tip === 'blink') { for (let i = 0; i < 2; i++) emitS(E.x, E.y, E.z, rnd(-3, 3), rnd(-3, 2), rnd(-3, 3), rnd(1, 2.2), .55 * big, 15, 15, 16, 1.5, .25, 1, lf); } else if (e.tip === 'teilen') { velAt(V0, k, g, lf, V0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5, s = r * .55; const ax = Math.cos(a) * s, ay = Math.sin(a) * s; emitS(E.x, E.y, E.z, V0.x + ax * camR.x, V0.y + ay, V0.z + ax * camR.z, .85, size * .85, col2[0] * H, col2[1] * H, col2[2] * H, 2, .35, 0, lf); emitT(E.x, E.y, E.z, V0.x + ax * camR.x, V0.y + ay, V0.z + ax * camR.z, .85, .4, col2[0] * 4, col2[1] * 4, col2[2] * 4, size * .45, 2, .35, .3, 1, .3, 0, lf); } pop = lf; } };
  const N = n => Math.max(6, Math.round((e.n || n) * dens));
  const planar = (pts, k, g, lf, face = true, sc = 1) => { const a = face ? 0 : rnd(TAU), ti = face ? rnd(-.12, .12) : rnd(-1, 1), rx = camR.x * Math.cos(a) - camR.z * Math.sin(a), rz = camR.z * Math.cos(a) + camR.x * Math.sin(a), ux = -rz * Math.sin(ti), uy = Math.cos(ti), uz = rx * Math.sin(ti); pts.forEach(([u, v], i) => { const c = e.c === 'regenbogen' ? hsl3((u + 1) * .45, 1, .55) : e.c2 && !e.ch ? (i % 2 ? col : col2) : col; st((rx * u + ux * v) * sc, uy * v * sc, (rz * u + uz * v) * sc, k, g, lf * rnd(.94, 1), c, e.c2 && e.ch ? col2 : c, e.ch || 2, e.mode || 0, size * .92); }); };
  switch (pat) {
    case 'chrys': for (const [a, b, c] of sphereDirs(N(150), .07)) { const lf = life * rnd(.85, 1.05); st(a, b, c, 1.5, .34, lf, col, col2, .55); tr(a, b, c, 1.5, .34, lf, .6, e.c3 ? fcol(e.c3) : col, 3.2, size * .5, .35, 1.2, .25); tip(a, b, c, 1.5, .34, lf); } break;
    case 'weide': life = e.life || 4.2; for (const [a, b, c] of sphereDirs(N(84), .15)) { const lf = life * rnd(.8, 1.05); st(a, b * .9 + .12, c, .82, .30, lf, col, col, 2, 0, size * .7, 3.4); tr(a, b * .9 + .12, c, .82, .30, lf, 1.7, col, 2.5, size * .42, .55, 1.3, .75); tip(a, b * .9 + .12, c, .82, .3, lf); } glow = .8; break;
    case 'kamuro': life = e.life || 3.9; for (const [a, b, c] of sphereDirs(N(210), .06)) { const lf = life * rnd(.86, 1.04); st(a, b, c, 1.25, .27, lf, col, col2, .72, 0, size * .7, 5); tr(a, b, c, 1.25, .27, lf, 1.45, col, 2.3, size * .4, .4, 1.25, .95); tip(a, b, c, 1.25, .27, lf); } glow = 1.1; break;
    case 'palme': life = e.life || 2.6; { const n = N(14) / dens | 0; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.12, .12), b = .25 + (i % 2) * .45 + rnd(-.08, .08), h = Math.sqrt(1 - b * b), lf = life * rnd(.85, 1); st(Math.cos(a) * h, b, Math.sin(a) * h, 1.05, .52, lf, col, col, 2, 0, size * 1.6); for (let j = 0; j < 3; j++) tr(Math.cos(a) * h, b, Math.sin(a) * h, 1.05, .52, lf, 1.15 + j * .2, col, 3, size * .6, .55 + j * .35, 1.6, .35); tip(Math.cos(a) * h, b, Math.sin(a) * h, 1.05, .52, lf); } if (e.c2) for (const [a, b, c] of sphereDirs(N(30))) st(a * .32, b * .32, c * .32, 1.6, .3, 1.5, col2, col2); } break;
    case 'ring': { const n = N(54), p = []; for (let i = 0; i < n; i++) p.push([Math.cos(i / n * TAU), Math.sin(i / n * TAU)]); planar(p, 1.6, .3, life, false); if (e.pist) for (const [a, b, c] of sphereDirs(N(34))) st(a * .38, b * .38, c * .38, 1.6, .3, life * .9, fcol(e.pist), fcol(e.pist)); } break;
    case 'saturn': for (const [a, b, c] of sphereDirs(N(80))) st(a * .62, b * .62, c * .62, 1.6, .3, life * rnd(.9, 1), col, col); { const t = rnd(-.6, .6), q = rnd(TAU); for (let i = 0; i < 74; i++) { const a = i / 74 * TAU, u = Math.cos(a) * 1.28, v = Math.sin(a) * 1.28, yy = v * Math.sin(t), zz = v * Math.cos(t); st(u * Math.cos(q) - zz * Math.sin(q), yy, u * Math.sin(q) + zz * Math.cos(q), 1.6, .3, life, col2, col2); } } break;
    case 'atom': for (const [a, b, c] of sphereDirs(N(30))) st(a * .24, b * .24, c * .24, 1.6, .3, life, col2, col2); for (let k = 0; k < 3; k++) { const q = new Quaternion().setFromEuler(new THREE.Euler(k * 1.05 + .3, k * 2.1, .5)); for (let i = 0; i < 48; i++) { const v = V(Math.cos(i / 48 * TAU), 0, Math.sin(i / 48 * TAU)).applyQuaternion(q); st(v.x, v.y, v.z, 1.6, .3, life, col, col); } } break;
    case 'wuerfel': { const q = new Quaternion().setFromEuler(new THREE.Euler(rnd(TAU), rnd(TAU), 0)), v = V(); for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i <= 9; i++) { const p = [0, 0, 0]; p[ax] = i / 4.5 - 1; p[(ax + 1) % 3] = s; p[(ax + 2) % 3] = t; v.set(...p).multiplyScalar(.62).applyQuaternion(q); st(v.x, v.y, v.z, 1.6, .28, life, ax === 0 ? col : col2, ax === 0 ? col : col2); } } break;
    case 'crossette': life = e.life || .95; e = { ...e, tip: 'teilen' }; for (const [a, b, c] of sphereDirs(N(18) / dens | 0, .1)) { const lf = life * rnd(.96, 1.04); st(a, b, c, 1.1, .35, lf, col, col, 2, 0, size * 1.1); tr(a, b, c, 1.1, .35, lf, .55, col, 4, size * .55, .3, 1, .3); tip(a, b, c, 1.1, .35, lf); } break;
    case 'blink': life = e.life || 4.6; for (const [a, b, c] of sphereDirs(N(120), .2)) st(a, b, c, 2.2, .13, life * rnd(.6, 1), col, col, 2, 1, size * 1.05); glow = .7; break;
    case 'bienen': life = e.life || 2.5; for (const [a, b, c] of sphereDirs(N(46), .3)) { const lf = life * rnd(.75, 1.05), k = 1.7; const S0 = POOLS.S.head; st(a * .7, b * .7, c * .7, k, .2, lf, col, col2, .5, 3, size * .8); const sd = POOLS.S.d[S0 * 20 + 19], T0 = tr(a * .7, b * .7, c * .7, k, .2, lf, .42, col, 4, size * .4, .12, .6, .2, 3); POOLS.T.d[T0 * 20 + 19] = sd; } Snd.play('whistle', { pos: P0, gain: .22, ref: 40, rate: 1.2 }); break;
    case 'tausend': { const n = e.n || 15; for (const [a, b, c] of sphereDirs(n, .16)) { const lf = rnd(.85, 1.35), k = 1.5, d = { x: a * r * k, y: b * r * k, z: c * r * k }; emitT(x, y, z, d.x, d.y, d.z, lf, .4, 3.4, 2, .8, size * .4, k, .3, .2, 1, .4); flyAt(P0, d, k, .3, lf, E); const q = { ...E }, sub = { p: e.sub || 'peonie', c: e.c === 'bunt' ? pick(VIVID) : e.c, c2: e.c2, r: r * rnd(.3, .4), n: e.subN || 36, life: 1.5, tip: e.subTip, size: .42, quiet: 1 }; later(lf, () => burst(sub, q.x, q.y, q.z)); } } glow = .5; break;
    case 'geist': { const ax = V(rnd(-1, 1), rnd(-.3, .3), rnd(-1, 1)).normalize(); life = e.life || 2.9; for (const [a, b, c] of sphereDirs(N(170), .03)) { const w = (a * ax.x + b * ax.y + c * ax.z) * .5 + .5; st(a, b, c, 1.7, .22, life, col, col2, .08 + w * .5, 4, size); } } break;
    case 'regenbogen': for (const [a, b, c] of sphereDirs(N(190), .04)) { const h = hsl3(((Math.atan2(c, a) / TAU) + 1.5 + b * .25) % 1, 1, .55); st(a, b, c, 1.55, .3, life * rnd(.9, 1.05), h, h); } break;
    case 'qualle': life = e.life || 3.1; for (const [a, b, c] of sphereDirs(N(120), .05)) if (b > -.08) st(a, b * .8, c, 1.7, .16, life * rnd(.85, 1), col, col2, .5); for (let i = 0; i < 15; i++) { const a = rnd(TAU), q = rnd(.25, .85); tr(Math.cos(a) * q, -.1, Math.sin(a) * q, 1.7, .55, life, 1.5, col2, 3, size * .5, .3, 1.6, .5); } break;
    case 'zeitregen': life = e.life || 2.2; for (const [a, b, c] of sphereDirs(N(100), .12)) { const lf = life * rnd(.8, 1); tr(a, b, c, 1.4, .32, lf, 2.3, col, 4.6, size * .5, .9, .8, 1); st(a, b, c, 1.4, .32, lf, col, col, 2, 2, size * .6); } pop = 1.1; glow = .9; break;
    case 'herz': case 'stern': case 'smiley': case 'falter': case 'spirale': case 'flocke': planar(SHAPES[pat](), 1.65, .22, e.life || 2.4, true, pat === 'falter' ? 1.05 : 1); break;
    case 'text': { const p = textPoints(e.text === 'JAHR' || !e.text ? nextYear() : e.text), k = 1.7; life = e.life || 3.4; const f = Math.min(1.25, 3.6 / p.half + .32); planar(p.map(([u, v]) => [u * f, v * f]), k, .13, life, true, 1); glow = 1.2; } break;
    case 'salut': for (const [a, b, c] of sphereDirs(N(46), .3)) st(a, b, c, 3.4, .5, rnd(.25, .5), FC.silber, FC.gold, .5, 5, size * .5, 16); LM.add(x, y, z, [1, .95, .85], 60 * r * r, .5, 'flash', 3, .07); break;
    default: // Päonie, wahlweise mit Kern und Farbwechsel
      for (const [a, b, c] of sphereDirs(N(130 + r), .05)) { const lf = life * rnd(.86, 1.06); st(a, b, c, 1.55, .32, lf, col, col2, .5, e.mode || 0); if (e.trail) tr(a, b, c, 1.55, .32, lf, .35 + e.trail * .5, col, 2.6, size * .4, .3, 1, .3); tip(a, b, c, 1.55, .32, lf); }
      if (e.pist) for (const [a, b, c] of sphereDirs(N(48), .06)) st(a * .46, b * .46, c * .46, 1.55, .32, life * .92, fcol(e.pist), fcol(e.pist));
  }
  // Blitz, Rauch, Klang
  const lc = e.c === 'regenbogen' || e.c === 'bunt' ? [.8, .8, .8] : [lerp(.2, col[0], .85), lerp(.2, col[1], .85), lerp(.2, col[2], .85)];
  LM.add(x, y, z, lc, 26 * r * r * glow * (e.bright || 1), life * .92, 'burst', r * .62);
  emitS(x, y, z, 0, 0, 0, .16, r * .13, 26, 24, 20, 1, 0, 6);
  for (let i = 0, n = e.quiet ? 2 : 5 + r * .11 | 0; i < n; i++) { const a = rnd(TAU), b = rnd(-1, 1), h = Math.sqrt(1 - b * b), v = r * rnd(.25, .95); emitM(x, y, z, Math.cos(a) * h * v * 1.5 + vx * .3, b * v * 1.5 + vy * .3, Math.sin(a) * h * v * 1.5 + vz * .3, rnd(6, 12), r * .07, r * rnd(.22, .42), .40, .41, .44, rnd(.07, .15), 0, 1.5, -.12, .12); }
  const pos = { x, y, z }, S = pat === 'salut' ? 'salute' : r < 13 ? 'pop' : r < 30 ? 'boomS' : r < 62 ? 'boomM' : 'boomL'; Snd.play(S, { pos, gain: (e.quiet ? .35 : pat === 'salut' ? 1.15 : .95) * (e.gain || 1), ref: 22 + r * .75, rate: r < 13 ? .8 : clamp(1.25 - r * .006, .7, 1.2) });
  if (pop) later(pop, () => Snd.play(e.tip === 'teilen' ? 'pop' : pat === 'zeitregen' ? 'sizzle' : 'crackle', { pos, gain: .7, ref: 30 + r * .5 })); else if (pat === 'kamuro' || pat === 'weide') later(.5, () => Snd.play('sizzle', { pos, gain: .28, ref: 40, rate: .8 }));
  stats.bursts++; onBurst(x, y, z, r, e);
  const gh = y - Math.max(groundH(x, z), WATER); if (gh < 9 && !e.quiet) boom(x, y, z, Math.min(2.2, .22 + r * .028), { mute: true, scorch: gh < 2.5, c: col, fire: false });
}
const camR = { x: 1, z: 0 }; // rechte Kamerarichtung: Schriften und Formen zeigen zum Spieler

// ============================================================
//  Geschosse (Bomben aus Rohren, Kometen, Pistolenkugeln)
// ============================================================
const Shots = {
  list: [],
  // o: x,y,z, d {x,y,z} Richtung, h Steighöhe, eff Effekt, comet {c,el,size,...}, skip Körper, T Flugzeit
  fire(o) {
    const T = o.T || 1.1 + o.h * .0145, g = o.g !== undefined ? o.g : 2 * o.h / (9.81 * T * T), v = o.v || g * 9.81 * T, p = { x: o.x, y: o.y, z: o.z }, w = { x: o.d.x * v, y: o.d.y * v, z: o.d.z * v }, c = o.comet || {}, s = { p, w, k: .04, g, T, t0: G.t, last: { ...p }, eff: o.eff, skip: o.skip, a: -1, b: -1, pow: o.pow, hitR: o.hitR || .55 };
    const cc = fcol(c.c || 'gold'), sz = c.size || .3, I = c.I || 4; if (c.el !== 0) s.a = emitT(p.x, p.y, p.z, w.x, w.y, w.z, T, c.el || .5, cc[0] * I, cc[1] * I, cc[2] * I, sz * .6, .04, g, c.jit || .35, c.fall || 1.2, c.gl === undefined ? .5 : c.gl); s.b = POOLS.S.head; emitS(p.x, p.y, p.z, w.x, w.y, w.z, T, sz, cc[0] * I * 2.4, cc[1] * I * 2.4, cc[2] * I * 2.4, .04, g, 0);
    if (c.whistle) Snd.play('whistle', { pos: { x: o.x, y: o.y + 10, z: o.z }, gain: .35, ref: 24, v: c.whistle === true ? undefined : c.whistle });
    this.list.push(s); return s;
  },
  tick() {
    const n = { x: 0, y: 0, z: 0 };
    this.list = this.list.filter(s => {
      const t = Math.min(G.t - s.t0, s.T); flyAt(s.p, s.w, s.k, s.g, t, n); const L = s.last, dx = n.x - L.x, dy = n.y - L.y, dz = n.z - L.z, l = Math.hypot(dx, dy, dz);
      if (l > .001 && (n.y < 42 || L.y < 42)) { const h = PH.ray(L.x, L.y, L.z, dx / l, dy / l, dz / l, l, t < .2 ? s.skip : null); if (h && !(t < .1 && !h.body)) { this.end(s, h.x + h.nx * .3, h.y + h.ny * .3, h.z + h.nz * .3, t, h); return false; } const nh = npcNear(n.x, n.y, n.z, s.hitR); if (nh && t > .08) { this.end(s, n.x, n.y, n.z, t, { npc: nh }); return false; } if (n.y < WATER && groundH(n.x, n.z) < WATER) { splash(n.x, n.z, .8); this.end(s, n.x, WATER + .3, n.z, t); return false; } }
      L.x = n.x; L.y = n.y; L.z = n.z;
      if (t >= s.T) { if (s.eff) { velAt(s.w, s.k, s.g, t, n); burst(s.eff, L.x, L.y, L.z, n.x * .5, n.y * .5, n.z * .5); } return false; } return true;
    });
  },
  end(s, x, y, z, t, h) { killT(s.a, s.t0, t); killS(s.b, s.t0, t); if (s.eff) burst(s.eff, x, y, z); if (s.pow || !s.eff) boom(x, y, z, s.pow || .3, { fire: !!s.pow }); if (h && h.body && h.body.ent && h.body.ent.heat) h.body.ent.heat(.6); },
};
let npcNear = () => null;
// Abschussblitz und Pulverdampf an der Rohrmündung
function muzzle(x, y, z, d, s = 1, c = [1, .7, .35]) {
  LM.add(x + d.x * .4, y + d.y * .4, z + d.z * .4, c, 150 * s, .3, 'flash', .4, .06);
  for (let i = 0; i < 10 + s * 12; i++) { const v = rnd(4, 15) * (.6 + s * .4); emitS(x, y, z, d.x * v + rnd(-2, 2), d.y * v + rnd(-1, 2), d.z * v + rnd(-2, 2), rnd(.15, .5), .05, 9, 5, 1.6, 2, .9, 5); }
  for (let i = 0; i < 2 + s; i++) emitM(x, y, z, d.x * rnd(1, 5) * s + rnd(-.5, .5), d.y * rnd(1, 5) * s, d.z * rnd(1, 5) * s + rnd(-.5, .5), rnd(1.6, 3.6), .25 * s, 1.1 * s, .55, .55, .58, .32, i ? 0 : .7, 2, .5);
}
