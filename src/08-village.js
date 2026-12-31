// ============================================================
//  08 Dorf – Häuser, Kirche, Laternen, Schilder
// ============================================================
const PLASTER = ['#e6d8bd', '#d9a566', '#b5604b', '#93a487', '#7f94a8', '#d59f92', '#ece6d9', '#c4ae82', '#9db3ab', '#c98a5a'], ROOFC = ['#5e2f26', '#3a3f4a', '#6d3b2d', '#4b302b'], DOORS = ['#7a1f1f', '#1f4a3a', '#24406b', '#5a3a1f', '#6b2a55'];
const SNOWC = [.84, .89, .97], TIMBER = [.055, .031, .018];
const Houses = [];
let church = null;

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function fitText(g, text, x, y, max, size, font, weight = '') { let s = size; do { g.font = `${weight} ${s}px ${font}`; if (g.measureText(text).width <= max) break; s -= 2; } while (s > 8); g.fillText(text, x, y); return s; }
function signMesh(lines, w, h, bg, fg, glow = .62) {
  const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach((l, i) => fitText(g, l, W / 2, n === 1 ? H / 2 : H * (i ? .74 : .38), W - 60, i ? H * .2 : H * (n === 1 ? .5 : .42), 'Bungee, "Arial Black", sans-serif')); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new Color(glow, glow, glow) }));
}

function buildHouse(o, R) {
  const B = new MB(), T = new MB(), { w, d, fl, ridge, style } = o, fh = 2.7, H = .5 + fl * fh, W = [], fach = style === 'fach', ov = .55, bay = o.shop ? 1 : 0;
  const pitch = o.pitch || rndR(R, .8, 1), run = (ridge === 'x' ? d : w) / 2, rh = run * Math.tan(pitch), len = (ridge === 'x' ? w : d);
  const sides = [[0, w, d / 2], [Math.PI / 2, d, w / 2], [Math.PI, w, d / 2], [-Math.PI / 2, d, w / 2]]; // vorne, rechts, hinten, links
  const M = (s, u, y, off, sx = 1, sy = 1, sz = 1, rz = 0) => new Matrix4().makeRotationY(sides[s][0]).multiply(new Matrix4().compose(V(u, y, sides[s][2] + off), new Quaternion().setFromAxisAngle(V(0, 0, 1), rz), V(sx, sy, sz)));
  const bx = prim('box', () => new THREE.BoxGeometry(1, 1, 1)), put = (g, s, u, y, off, sx, sy, sz, c, rz, em) => g.add(bx, c, M(s, u, y, off, sx, sy, sz, rz), em || 0);
  B.box(w + .18, .5, d + .18, 0, .25, 0, '#6a6663');
  B.box(w, H - .5, d, 0, .5 + (H - .5) / 2, 0, o.col, [0, 0, 0], 0, (x, y) => y < 1 ? .72 : 1);
  // Fachwerk
  if (fach) for (let s = 0; s < 4; s++) {
    const L = sides[s][1]; for (let i = o.stone ? 1 : 0; i <= fl; i++) put(B, s, 0, .5 + i * fh - (i === fl ? .1 : 0), .02, L + .1, .2, .12, TIMBER);
    const n = Math.round(L / 1.55); for (let i = 0; i <= n; i++) { const u = -L / 2 + L * i / n; const y0 = o.stone ? .5 + fh : .5; put(B, s, clamp(u, -L / 2 + .08, L / 2 - .08), (y0 + H) / 2, .015, .16, H - y0, .1, TIMBER); }
    for (let f = o.stone ? 1 : 0; f < fl; f++) for (const e of [-1, 1]) { const u = e * (L / 2 - L / n / 2); put(B, s, u, .5 + f * fh + fh / 2, .012, .13, Math.hypot(fh - .2, L / n) - .1, .09, TIMBER, e * Math.atan2(L / n, fh)); }
  } else for (let s = 0; s < 4; s++) { const L = sides[s][1]; put(B, s, 0, H - .12, .03, L + .12, .24, .12, '#d8d2c6'); for (const e of [-1, 1]) for (let y = .8; y < H - .4; y += .62) put(B, s, e * (L / 2 - .12), y, .02, (y / .62 | 0) & 1 ? .34 : .5, .3, .08, '#c9c2b5'); }
  // Fenster und Tür
  const door = pick2(R, DOORS), shut = pick2(R, ['#2f5b46', '#7a2b25', '#2f4d73', '#6d5530']);
  for (let s = 0; s < 4; s++) {
    const L = sides[s][1], n = Math.max(1, Math.floor((L - .7) / 2.2));
    for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
      const u = (i + .5) * L / n - L / 2, y = .5 + f * fh + 1.52, mid = Math.floor(n / 2);
      if (s === 0 && f === 0 && (o.shop || i === mid)) { if (i === mid) {
        const du = o.shop ? 0 : u; put(B, 0, du, 1.62, .05, 1.36, 2.32, .14, '#d9d2c4'); put(B, 0, du, 1.56, .1, 1.08, 2.12, .1, door); put(B, 0, du, 1.98, .16, .62, .62, .04, [.9, .55, .22], 0, .55); put(B, 0, du, .16, .55, 1.9, .3, 1.1, '#7d7a78'); put(B, 0, du, .33, .55, 1.95, .06, 1.12, SNOWC); put(B, 0, du - .4, 1.5, .18, .06, .16, .08, [.7, .55, .2]);
        B.add(prim('tk', () => new THREE.TorusGeometry(.23, .075, 5, 12)), [.02, .11, .04], M(0, du, 1.35, .19)); put(B, 0, du, 1.12, .24, .16, .12, .05, [.75, .03, .03]); put(B, 0, du, 2.98, .22, .2, .3, .22, [1, .62, .26], 0, 4.5); put(B, 0, du, 3.17, .22, .3, .07, .32, '#22252b'); o.doorU = du;
      } continue; }
      const lit = R() < (o.dark || .74) ? .55 + R() * .55 : R() < .3 ? .06 : 0, kind = s === 0 && R() < .28 ? 1 : R() < .09 ? 2 : 0;
      W.push([M(s, u, y, .045, 1, 1.35, 1), kind === 2 ? .8 : kind === 1 ? 1 : lit, kind]);
      put(B, s, u, y - .74, .1, 1.2, .08, .26, SNOWC); if (!fach && (s === 0 || s === 2)) for (const e of [-1, 1]) put(B, s, u + e * .74, y, .05, .42, 1.35, .07, shut);
    }
  }
  if (o.shop) { for (const e of [-1, 1]) { const sw = w / 2 - 1.5; W.push([M(0, e * (w / 4 + .42), 1.72, .05, sw, 1.95, 1), 1, 4]); put(B, 0, e * (w / 4 + .42), .68, .06, sw + .2, .3, .2, '#4a3a2c'); const cn = Math.round(sw / .5); for (let i = 0; i < cn; i++) B.add(bx, i & 1 ? [.8, .82, .85] : lin(o.awn), M(0, e * (w / 4 + .42) - sw / 2 + (i + .5) * sw / cn, 2.98, .62, sw / cn, .06, 1.35).multiply(new Matrix4().makeRotationX(.42))); } }
  // Dach
  const a = Math.atan2(rh, run), ex = run + ov, sl = ex / Math.cos(a), yc = H + rh / 2 - ov * Math.tan(a) / 2, L2 = len + ov * 1.5, rc = o.roof;
  for (const e of [-1, 1]) { const f = (thk, l, off, c, sh = 0, x = 0) => { const p = [0, yc + Math.cos(a) * off + Math.sin(a) * sh, e * (ex / 2 + Math.sin(a) * off - Math.cos(a) * sh)]; if (ridge === 'x') T.box(L2 + x, thk, l, p[0], p[1], p[2], c, [e * a, 0, 0]); else T.box(l, thk, L2 + x, p[2], p[1], 0, c, [0, 0, -e * a]); }; f(.16, sl, .08, rc); f(.17, sl - .3, .23, SNOWC, .12, .06); }
  if (ridge === 'x') { T.box(L2 + .1, .24, .44, 0, H + rh + .22, 0, SNOWC); T.prism(d, rh, w - .02, 0, H, 0, o.col, [0, Math.PI / 2, 0]); } else { T.box(.44, .24, L2 + .1, 0, H + rh + .22, 0, SNOWC); T.prism(w, rh, d - .02, 0, H, 0, o.col); }
  const gs = ridge === 'x' ? [1, 3] : [0, 2], GW = [];
  for (const s of gs) { GW.push([M(s, 0, H + rh * .34, .045, .85, 1.0, 1), R() < .6 ? .8 : 0, 0]); if (fach) { const g2 = run * 2; for (const [u, h] of [[-run * .5, rh * .48], [run * .5, rh * .48]]) put(T, s, u, H + h / 2, .015, .15, h, .1, TIMBER); put(T, s, 0, H + rh * .62, .015, g2 * .37, .15, .1, TIMBER); put(T, s, 0, H + rh * .8, .015, .14, rh * .34, .1, TIMBER); } }
  const cx = ridge === 'x' ? w * .27 : run * .42, cz = ridge === 'x' ? -run * .3 : d * .22, cy = H + rh * (ridge === 'x' ? .72 : .6); T.box(.74, 2.1, .74, cx, cy + .75, cz, '#7a4436'); T.box(.9, .14, .9, cx, cy + 1.84, cz, '#5a3329'); T.box(.84, .14, .84, cx, cy + 1.96, cz, SNOWC); o.chim = [cx, cy + 2.1, cz];
  // Lichterkette und Eiszapfen an der Traufe
  const cols = o.lights === 'bunt' ? [[1, .05, .04], [.05, .9, .1], [.06, .2, 1], [1, .6, .05]] : [[1, .62, .24]];
  if (o.lights) { if (ridge === 'x') { const n = L2 / .55 | 0, ye = H - ov * Math.tan(a) - .02; for (let i = 0; i <= n; i++) T.box(.1, .13, .1, -L2 / 2 + L2 * i / n, ye - .08 - .1 * Math.abs(Math.sin(i * 1.05)), ex + .06, cols[i % cols.length], [0, 0, 0], 5); } else for (const e of [-1, 1]) { const n = sl / .55 | 0; for (let i = 0; i <= n; i++) { const t = i / n; T.box(.1, .13, .1, e * ex * (1 - t), H - ov * Math.tan(a) + (rh + ov * Math.tan(a)) * t - .16, L2 / 2 + .06, cols[i % cols.length], [0, 0, 0], 5); } } }
  if (ridge === 'x') for (let i = 0; i < 9; i++) { const h = .2 + R() * .5; T.cone(.045, h, (R() - .5) * w, H - ov * Math.tan(a) - h / 2 - .02, (R() < .5 ? -1 : 1) * (ex - .03), [.6, .72, .85], [Math.PI, 0, 0], 0, 4); }
  return { body: B, roof: T, win: W, gwin: GW, H, rh };
}
const rndR = (R, a, b) => a + R() * (b - a), pick2 = (R, a) => a[R() * a.length | 0];

let rubbleGeo = null;
function mkRubble() {
  return [0, 1, 2].map(v => { const m = new MB(), R = seeded(90 + v), c = ['#b8a88c', '#8a5a48', '#6a625c', '#4a2d1c', '#9a8f80', '#3a2417', '#7a4436'];
    for (let i = 0; i < 58; i++) { const x = (R() + R() - 1) * .56, z = (R() + R() - 1) * .56, e = 1 - Math.hypot(x, z) * 1.5; m.box(.05 + R() * .16, .10 + R() * .3, .05 + R() * .14, x, Math.max(.02, e * R() * .75), z, pick2(R, c), [R() * 3, R() * 3, R() * 3]); }
    for (let i = 0; i < 9; i++) { const a = R() * TAU; m.box(.022, .55 + R() * .7, .022, Math.cos(a) * R() * .4, .3, Math.sin(a) * R() * .4, '#2a1a10', [(R() - .5) * 2, R() * 3, (R() - .5) * 2]); }
    for (const [x, z, r] of [[-.46, -.46, 0], [.46, -.44, 1], [.45, .46, 2]]) { const h = .5 + R() * .7; m.box(.22, h, .035, x * .84, h / 2, z, '#c8b99c'); m.box(.035, h * (.5 + R() * .5), .2, x, h * .3, z * .84, '#bcae93'); }
    return m.geo(); });
}

class House {
  constructor(o, R) {
    Object.assign(this, o); this.o = o; const g = buildHouse(o, R); this.H = g.H; this.rh = g.rh; this.m = new Matrix4().makeRotationY(o.ry).setPosition(o.x, 0, o.z); this.hpMax = 60 + o.w * o.d * o.fl * .55; this.worth = Math.round(o.w * o.d * o.fl * 1450 / 1000) * 1000;
    this.body = new THREE.Mesh(g.body.geo(), matPlain); this.body.applyMatrix4(this.m); this.body.castShadow = this.body.receiveShadow = true; scene.add(this.body);
    const rg = g.roof.geo(); this.ry0 = this.H + this.rh * .4; rg.translate(0, -this.ry0, 0); this.roofM = new Matrix4().multiplyMatrices(this.m, new Matrix4().makeTranslation(0, this.ry0, 0)); this.roof = new THREE.Mesh(rg, matProp); this.roof.castShadow = this.roof.receiveShadow = true; this.roof.matrixAutoUpdate = false; scene.add(this.roof);
    this.win = g.win.map(([m, l, k]) => Win.add(new Matrix4().multiplyMatrices(this.m, m), l, k, this)); this.gwin = g.gwin.map(([m, l, k]) => Win.add(new Matrix4().multiplyMatrices(this.m, m), l, k, this));
    this.lamps = []; const lp = V(o.doorU || 0, 0, o.d / 2 + 1.2).applyMatrix4(this.m); this.lamps.push(LampMap.add(lp.x, lp.z, 5.5, .55)); this.door = lp;
    for (const w of this.win) if (w.lit > .3 && w.y < 3.2) this.lamps.push(LampMap.add(w.x + w.nx * 1.5, w.z + w.nz * 1.5, w.w > 1.5 ? 6 : 3.4, w.w > 1.5 ? .6 : .2 * w.lit, [1, .6, .26]));
    if (o.sign) { const s = signMesh(o.sign, Math.min(o.w - 1, 5.4), 1.05, o.sbg || '#1d2430', o.sfg || '#ffd98a'); s.applyMatrix4(new Matrix4().multiplyMatrices(this.m, new Matrix4().makeTranslation(0, 3.62, o.d / 2 + .13))); scene.add(s); this.signM = s; const b = new THREE.Mesh(new THREE.BoxGeometry(Math.min(o.w - 1, 5.4) + .12, 1.17, .1).setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(72).fill(.04), 3)), matPlain); s.add(b); b.position.z = -.055; }
    this.reset(true);
  }
  mkCol() {
    const { o, H, rh } = this, q = new Quaternion().setFromAxisAngle(V(0, 1, 0), o.ry), add = (hx, hy, hz, y) => { const b = PH.add(new Body({ x: o.x, y, z: o.z, hx, hy, hz, q })); b.house = this; return b; }; const rx = o.ridge === 'x';
    this.cols = [add(o.w / 2, H / 2, o.d / 2, H / 2)]; this.rcols = [add(rx ? o.w / 2 + .3 : o.w * .36, rh * .24, rx ? o.d * .36 : o.d / 2 + .3, H + rh * .24), add(rx ? o.w / 2 + .3 : o.w * .16, rh * .24, rx ? o.d * .16 : o.d / 2 + .3, H + rh * .7)];
  }
  reset(first) {
    if (!first) { for (const b of [...this.cols, ...this.rcols]) if (!b.dead) PH.remove(b); if (this.rb && !this.rb.dead) PH.remove(this.rb); if (this.rub) { scene.remove(this.rub); this.rub = null; } }
    this.hp = this.hpMax; this.stage = 0; this.burn = 0; this.rb = null; this.body.visible = true; if (this.signM) this.signM.visible = true; this.roof.visible = true; this.roof.matrix.copy(this.roofM); this.roof.matrixWorldNeedsUpdate = true; this.mkCol(); for (const l of this.lamps) { l.on = true; } LampMap.dirty = true;
  }
  hit(dmg, x, y, z, pow) {
    if (this.stage > 2) return; this.hp -= dmg;
    if (this.stage < 1 && this.hp < this.hpMax * .62) { this.stage = 1; this.burn = 14; addDamage(this.worth * .12 | 0, { x: this.x, y: this.H + 2, z: this.z }, 'Dachstuhl brennt'); }
    if (this.stage < 2 && this.hp < this.hpMax * .36) this.popRoof(x, y, z, pow);
    if (this.hp <= 0) this.collapse(x, z, pow);
  }
  popRoof(x, y, z, pow) { // Dach fliegt am Stück davon
    this.stage = 2; for (const b of this.rcols) if (!b.dead) PH.remove(b); const p = V(0, 0, 0).applyMatrix4(this.roofM), q = new Quaternion().setFromAxisAngle(V(0, 1, 0), this.ry);
    this.rb = PH.add(new Body({ x: p.x, y: p.y + .1, z: p.z, hx: this.w / 2, hy: this.rh * .42, hz: this.d / 2, mass: 2600, q, re: .05, float: 1.3 })); this.rb.house = this; this.rb.isRoof = true; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, v = 5 + Math.min(16, pow * 1.1); this.rb.vx = dx / d * v * .35; this.rb.vz = dz / d * v * .35; this.rb.vy = v; this.rb.wx = rnd(-1.4, 1.4); this.rb.wz = rnd(-1.4, 1.4); this.rb.wy = rnd(-.6, .6);
    for (const w of this.gwin) { if (!w.broken) Win.smash(w); Win.hide(w); } addDamage(this.worth * .3 | 0, { x: this.x, y: this.H + 4, z: this.z }, 'Dach abgedeckt'); Snd.play('wood', { pos: p, gain: 1.4, rate: .45, ref: 40 }); this.burn = 18; dust(this.x, this.H, this.z, this.w * .6, 10, [.5, .46, .42]);
    for (let i = 0; i < 26; i++) Debris.chunk(this.x + rnd(-this.w, this.w) * .45, this.H + rnd(2), this.z + rnd(-this.d, this.d) * .45, dx / d * rnd(9) + rnd(-5, 5), rnd(6, 16), dz / d * rnd(9) + rnd(-5, 5), pick([.35, .5, .7]), [.12, .05, .035], rnd(.1, .25), rnd(1, 3)); award('dach');
  }
  collapse(x, z, pow) {
    if (this.stage < 2) this.popRoof(x, 0, z, pow); this.stage = 3; this.burn = 26; for (const b of this.cols) if (!b.dead) PH.remove(b); this.body.visible = false; if (this.signM) this.signM.visible = false; for (const w of this.win) { if (!w.broken) Win.smash(w, .4); Win.hide(w); } for (const l of this.lamps) LampMap.off(l);
    if (!rubbleGeo) rubbleGeo = mkRubble(); const r = this.rub = new THREE.Mesh(rubbleGeo[(this.x * 7 + this.z | 0) % 3 < 0 ? 0 : Math.abs(this.x * 7 + this.z | 0) % 3], matPlain); r.applyMatrix4(this.m); r.scale.set(this.w * 1.02, 3.1, this.d * 1.02); r.castShadow = r.receiveShadow = true; scene.add(r);
    const q = new Quaternion().setFromAxisAngle(V(0, 1, 0), this.ry), b = PH.add(new Body({ x: this.x, y: .45, z: this.z, hx: this.w * .44, hy: .5, hz: this.d * .44, q })); b.house = this; this.cols = [b];
    const c = lin(this.col), dx = this.x - x, dz = this.z - z, d = Math.hypot(dx, dz) || 1; for (let i = 0; i < 70; i++) { const s = rnd(.25, 1.1); Debris.chunk(this.x + rnd(-this.w, this.w) * .5, rnd(.6, this.H), this.z + rnd(-this.d, this.d) * .5, dx / d * rnd(1, 11) + rnd(-6, 6), rnd(2, 13), dz / d * rnd(1, 11) + rnd(-6, 6), s, i % 4 ? c.map(v => v * .8) : TIMBER, i % 4 ? rnd(.3, .8) : .2, i % 4 ? 1 : rnd(3, 6)); }
    dust(this.x, 1.5, this.z, this.w * .8, 26, [.62, .58, .54]); Scorch.add(this.x, this.z, this.w * 1.1, .55, .9); Snd.play('boomL', { pos: { x: this.x, y: 3, z: this.z }, gain: 1.1, rate: .8, ref: 45 }); addDamage(this.worth * .58 | 0, { x: this.x, y: 5, z: this.z }, 'Haus zerstört'); stats.houses++; award('haus'); if (stats.houses >= 10) award('strasse'); shake(1.1, this);
  }
  tick(dt) {
    if (this.rb) { if (!this.rb.sleep) { const b = this.rb; this.roof.matrix.compose(_va.set(b.x, b.y, b.z), b.quat(_qa), V(1, 1, 1)); this.roof.matrixWorldNeedsUpdate = true; if (!b.hitG && b.gn && b.v0 > 3) { b.hitG = true; dust(b.x, .4, b.z, 6, 14, [.8, .84, .9]); Snd.play('wood', { pos: b, gain: 1.6, rate: .4, ref: 40 }); shake(.8, b); } } }
    if (this.burn > 0) { this.burn -= dt; const y = this.stage > 2 ? .8 : this.stage === 2 ? this.H : this.H + this.rh * .6; if (Math.random() < dt * 17) fireAt(this.x + rnd(-this.w, this.w) * .4, y + rnd(.6), this.z + rnd(-this.d, this.d) * .4, rnd(1.2, 2.6)); if (!this.fl || !this.fl.on) this.fl = LM.add(this.x, y + 2, this.z, [1, .42, .1], 420, 9, 'on', 3); if (!this.fs || !this.fs.on) this.fs = Snd.play('fire', { loop: true, pos: { x: this.x, y, z: this.z }, gain: .8, ref: 16 }); if (this.burn <= 0) { this.fl.on = false; this.fl = null; if (this.fs) this.fs.stop(1); this.fs = null; } }
  }
}

// ---- Kirche: der Turm kann umstürzen ----
class Church {
  constructor() {
    const S = '#b7a688', D = '#8b7c64', N = new MB(), T = new MB(), x = 0, z = 58; this.x = x; this.z = z;
    N.box(11.4, .8, 21, 0, .4, 14, D); N.box(11, 9, 20.6, 0, 4.9, 14, S, [0, 0, 0], 0, (a, y) => y < 2 ? .72 : 1); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { N.box(.8, 7.4, .9, e * 5.75, 3.7, 5 + i * 3.7, D); N.box(.86, .2, 1, e * 5.75, 7.5, 5 + i * 3.7, SNOWC, [0, 0, e * .5]); }
    const rh = 7.2, a = Math.atan2(rh, 5.5), sl = 6.2 / Math.cos(a); for (const e of [-1, 1]) { N.box(sl, .2, 21.4, e * 3.05, 9.4 + rh / 2 - .4, 14, '#3a3f4a', [0, 0, -e * a]); N.box(sl - .3, .2, 21.5, e * 3.05 + e * Math.sin(a) * .16, 9.4 + rh / 2 - .22 + .1, 14, SNOWC, [0, 0, -e * a]); } N.prism(11, rh, 20.4, 0, 9.35, 14, S); N.box(.5, .3, 21.6, 0, 9.4 + rh + .1, 14, SNOWC);
    this.nave = new THREE.Mesh(N.geo(), matPlain); this.nave.position.set(x, 0, z); 
    // Turm, Ursprung in der Mitte
    const h = 23, c = h / 2; T.box(7.2, 1, 7.2, 0, .5 - c, 0, D); T.box(6.4, h - 1, 6.4, 0, .5, 0, S, [0, 0, 0], 0, (q, y) => y < 0 ? .74 : 1); for (const y of [7.4, 14.6, 22.8]) T.box(6.8, .35, 6.8, 0, y - c, 0, D); for (const e of [-1, 1]) for (const f of [-1, 1]) for (let y = 1.4; y < h - 1; y += .9) T.box((y / .9 | 0) & 1 ? .9 : 1.25, .5, (y / .9 | 0) & 1 ? 1.25 : .9, e * 2.85, y - c, f * 2.85, '#a39276');
    for (let s = 0; s < 4; s++) { const q = new Matrix4().makeRotationY(s * Math.PI / 2), b = prim('box', () => new THREE.BoxGeometry(1, 1, 1)); for (const e of [-1, 1]) { T.add(b, [.02, .02, .025], q.clone().multiply(new Matrix4().compose(V(e * 1.1, 19.6 - c, 3.22), new Quaternion(), V(1.1, 2.6, .1)))); for (let i = 0; i < 6; i++) T.add(b, '#5a4a38', q.clone().multiply(new Matrix4().compose(V(e * 1.1, 18.6 - c + i * .42, 3.28), new Quaternion().setFromAxisAngle(V(1, 0, 0), .6), V(1.1, .28, .05)))); } }
    T.cone(5.2, 12, 0, h / 2 + 6, 0, '#2f4a45', [0, Math.PI / 4, 0], 0, 4); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; T.add(prim('spS', () => { const g = new THREE.BufferGeometry(), p = [-3.3, 0, 3.72, 3.3, 0, 3.72, 0, 7.4, 1.45, -3.3, 0, 3.72, 0, 7.4, 1.45, -1.5, 5.6, 2.02]; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }), SNOWC, new Matrix4().makeRotationY(q).setPosition(0, h / 2 + .06, 0)); }
    T.sph(.42, 0, h / 2 + 12.1, 0, [.95, .62, .18], [1, 1, 1], .25); T.box(.12, 1.7, .12, 0, h / 2 + 13.2, 0, [.95, .62, .18], [0, 0, 0], .25); T.box(.9, .12, .12, 0, h / 2 + 13.4, 0, [.95, .62, .18], [0, 0, 0], .25);
    T.box(2.5, 3.6, .3, 0, 1.9 - c, -3.2, D); T.box(1.9, 3.1, .3, 0, 1.6 - c, -3.3, '#4a2c1a'); T.box(3.2, .3, 1.6, 0, .15 - c, -4, '#7d7a78');
    this.tower = new THREE.Mesh(T.geo(), matProp); this.tower.matrixAutoUpdate = false; this.h = h; for (const m of [this.nave, this.tower]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
    // Turmuhr zeigt die echte Uhrzeit
    this.clockT = canvasTex(256, 256, () => { }); const cm = new THREE.MeshBasicMaterial({ map: this.clockT, color: new Color(1.5, 1.4, 1.2) }); for (let s = 0; s < 4; s++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.55, 32), cm); m.applyMatrix4(new Matrix4().makeRotationY(s * Math.PI / 2).multiply(new Matrix4().makeTranslation(0, 16.4 - c, 3.27))); this.tower.add(m); }
    this.win = []; for (const e of [-1, 1]) for (let i = 0; i < 5; i++) this.win.push(Win.add(new Matrix4().makeRotationY(e * Math.PI / 2).setPosition(x + e * 5.56, 4.9, z + 6.85 + i * 3.7).multiply(new Matrix4().makeScale(1.7, 4.8, 1)), 1, 3, this)); for (const w of this.win) LampMap.add(w.x + w.nx * 2.6, w.z, 4, .16, pick([[1, .3, .2], [.35, .5, 1], [1, .6, .2]]));
    this.bodies(); this.clock();
  }
  bodies() {
    this.tb = PH.add(new Body({ x: this.x, y: this.h / 2, z: this.z, hx: 3.2, hy: this.h / 2, hz: 3.2, mass: 42000, fixed: true, re: .02, fr: .8 })); this.tb.church = this; this.nb = PH.add(new Body({ x: this.x, y: 4.7, z: this.z + 14, hx: 5.6, hy: 4.7, hz: 10.4 })); this.nb.church = this; this.nb2 = PH.add(new Body({ x: this.x, y: 11.8, z: this.z + 14, hx: 2.6, hy: 2.6, hz: 10.4 })); this.nb2.church = this;
    this.sp = PH.add(new Body({ x: this.x, y: this.h + 4, z: this.z, hx: 1.5, hy: 4, hz: 1.5 })); this.sp.church = this; this.hp = 260; this.fallen = false; this.sync();
  }
  sync() { const b = this.tb; this.tower.matrix.compose(_va.set(b.x, b.y, b.z), b.quat(_qa), V(1, 1, 1)); this.tower.matrixWorldNeedsUpdate = true; }
  clock() {
    const d = new Date(), g = this.clockT.image.getContext('2d'), c = 128; g.clearRect(0, 0, 256, 256); g.fillStyle = '#f7edd2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#1a1712'; g.lineWidth = 10; g.beginPath(); g.arc(c, c, 120, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.lineWidth = i % 3 ? 6 : 12; g.beginPath(); g.moveTo(c + Math.sin(a) * 88, c - Math.cos(a) * 88); g.lineTo(c + Math.sin(a) * 106, c - Math.cos(a) * 106); g.stroke(); }
    const hand = (a, l, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(c - Math.sin(a) * 14, c + Math.cos(a) * 14); g.lineTo(c + Math.sin(a) * l, c - Math.cos(a) * l); g.stroke(); }; const [H, M] = this.force || [d.getHours(), d.getMinutes()]; hand((H % 12 + M / 60) * TAU / 12, 58, 14); hand(M * TAU / 60, 92, 8); this.clockT.needsUpdate = true;
  }
  hit(dmg, x, y, z, pow) {
    if (this.fallen) return; this.hp -= dmg; if (this.hp > 0) return; this.fallen = true; PH.remove(this.sp); const b = this.tb, dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || 1; b.release(); b.wx = dz / d * .32; b.wz = -dx / d * .32; b.vy = 1.2; addDamage(2400000, { x: b.x, y: 20, z: b.z }, 'Kirchturm gefällt'); Snd.play('bell', { pos: b, gain: 1.5, rate: .8, ref: 60 }); dust(b.x, 1, b.z, 7, 20, [.66, .62, .56]); award('turm');
  }
  tick(dt) {
    if (!this.fallen || this.tb.sleep) return; const b = this.tb; if (!b.boom && b.gn && Math.abs(b.r[4]) < .35 && b.v0 > 2) { b.boom = true; shake(2.4, b); Snd.play('boomL', { pos: b, gain: 1.6, rate: .7, ref: 70 }); for (let i = 0; i < 8; i++) { const p = b.local(0, lerp(-10, 18, i / 7), 0, V()); dust(p.x, .8, p.z, 5, 9, [.78, .78, .8]); for (let k = 0; k < 9; k++) Debris.chunk(p.x + rnd(-3, 3), rnd(1, 4), p.z + rnd(-3, 3), rnd(-9, 9), rnd(3, 12), rnd(-9, 9), rnd(.3, 1), lin('#a39276'), rnd(.5, 1), 1); } boomForce(b.x, 1, b.z, 26, 9); Snd.play('bell', { pos: b, gain: 1.6, rate: .62, ref: 70 }); } this.sync();
  }
  reset() { for (const b of [this.tb, this.nb, this.nb2, this.sp]) if (!b.dead) PH.remove(b); this.bodies(); }
}

function buildVillage() {
  const R = seeded(2027), L = []; let n = 0;
  const add = (x, z, ry, o = {}) => { const st = o.style || (R() < .52 ? 'fach' : 'putz'); L.push(Object.assign({ x, z, ry, w: rndR(R, 8.6, 11.4), d: rndR(R, 7.8, 9.4), fl: R() < .3 ? 1 : R() < .75 ? 2 : 3, ridge: R() < .5 ? 'x' : 'z', style: st, stone: R() < .4, col: st === 'fach' ? pick2(R, ['#eadfc8', '#efe8d8', '#dcc59c', '#e3cfae', '#d8b98f']) : pick2(R, PLASTER), roof: pick2(R, ROOFC), lights: R() < .3 ? 'bunt' : R() < .6 ? 'warm' : null, awn: '#a8242a' }, o)); n++; };
  const P = Math.PI, m = ROADS.main;
  // Hauptstraße Süd, mit Läden an den Ecken zum Markt
  const shops = { '-48': { sign: ['PYRO-PAULE', 'Feuerwerk seit 1896'], sbg: '#b3131b', sfg: '#ffe28a', shop: true, fl: 2, w: 11.4, lights: 'bunt', awn: '#c9161f', ridge: 'z', col: '#e6d8bd', style: 'fach' }, 48: { sign: ['GASTHOF', 'Zum letzten Knall'], sbg: '#173a2c', sfg: '#f4d58a', shop: true, fl: 3, w: 11.4, lights: 'warm', awn: '#1f5a3f', ridge: 'x', style: 'fach' }, '-64': { sign: ['BÄCKEREI KRÜMEL'], sbg: '#5a3218', sfg: '#ffe9c4', shop: true, fl: 2, awn: '#d28b2d' }, 64: { sign: ['ALLES-SICHER', 'Versicherung – zahlt nie'], sbg: '#163a6b', sfg: '#ffffff', shop: true, fl: 2, awn: '#24599c' }, 80: { sign: ['OPTIK SCHIELER'], sbg: '#22333f', sfg: '#c9f0ff', shop: true, fl: 2, awn: '#3f7f95' } };
  for (const x of [48, 64, 80, 96, 112]) for (const s of [-1, 1]) add(s * x, m + 12.6, P, shops[s * x] || {});
  for (const x of [84, 101, 118]) for (const s of [-1, 1]) add(s * x, m - 13, 0);
  for (const z of [21, 37, 53, 69]) { add(-46.4, z, P / 2, z === 21 ? { sign: ['APOTHEKE', 'Ohrstöpsel ausverkauft'], shop: true, sbg: '#e9e4da', sfg: '#c0141c', awn: '#c0141c', fl: 2 } : {}); add(46.4, z, -P / 2, z === 21 ? { sign: ['POLIZEI'], sbg: '#12336e', sfg: '#ffffff', fl: 2, style: 'putz', col: '#dfe3e8' } : {}); }
  add(-22, 77, -P / 2, { fl: 2 }); add(22, 77, P / 2, { fl: 2 });
  for (const x of [60, 77, 94]) for (const s of [-1, 1]) add(s * x, ROADS.back - 12, 0);
  for (let x = -95; x <= 95; x += 19) add(x, ROADS.back + 12, P);
  for (const o of L) Houses.push(new House(o, R)); church = new Church();
  // Steg und Schwimmponton
  const pier = new MB(); for (let i = 0; i < 52; i++) pier.box(2.6, .09, .52, 24, .36, -52.4 - i * .6, i & 1 ? '#6d5439' : '#5f4830'); for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { pier.cyl(.12, .14, 4, 24 + e * 1.25, -1, -53 - i * 3.7, '#43321f', [0, 0, 0], 0, 7); pier.cyl(.17, .17, .1, 24 + e * 1.25, 1.03, -53 - i * 3.7, SNOWC, [0, 0, 0], 0, 7); } for (const e of [-1, 1]) pier.box(.07, .07, 30, 24 + e * 1.25, .84, -68, '#54402a');
  for (let i = 0; i < 18; i++) for (const e of [-1, 1]) pier.box(.08, .1, .08, 24 + e * 1.25, .74 - .05 * Math.abs(Math.sin(i * 1.3)), -53.4 - i * 1.68, [1, .62, .26], [0, 0, 0], 4);
  const pt = new MB(); pt.box(34, .7, 9, 0, 0, 0, '#3c4149'); pt.box(34.2, .1, 9.2, 0, .37, 0, '#5b4a35'); for (let i = 0; i < 9; i++) pt.cyl(.55, .55, 9.4, -16 + i * 4, -.35, 0, '#1f3a5e', [Math.PI / 2, 0, 0], 0, 10); for (let i = 0; i < 21; i++) { for (let j = 0; j < 3; j++) pt.cyl(.16, .16, 1.1 + (j === 1 ? .5 : 0), -15 + i * 1.5, .95 + (j === 1 ? .25 : 0), -2.4 + j * 2.2, j === 1 ? '#16181c' : '#23262c', [0, 0, 0], 0, 8, false); pt.box(1.2, .5, .7, -15 + i * 1.5, .65, 3.2, i % 2 ? '#b3131b' : '#e2b02a'); } for (const [x, z] of [[-16.6, -4], [16.6, -4], [-16.6, 4], [16.6, 4]]) { pt.box(.1, 1, .1, x, .9, z, '#777'); pt.box(.2, .2, .2, x, 1.45, z, [1, .1, .05], [0, 0, 0], 5); }
  const pm = new THREE.Mesh(pier.geo(), matSnow), pp = new THREE.Mesh(pt.geo(), matSnow); pp.position.set(0, WATER + .32, -118); for (const q of [pm, pp]) { q.castShadow = q.receiveShadow = true; scene.add(q); } PH.add(new Body({ x: 24, y: .3, z: -67.7, hx: 1.3, hy: .1, hz: 15.6 })); PH.add(new Body({ x: 0, y: WATER + .3, z: -118, hx: 17, hy: .4, hz: 4.5 })); LampMap.add(24, -67, 6, .3);
  // Ortsschilder
  for (const [x, z, ry] of [[-70, -12.6, -P / 2], [70, -12.6, P / 2], [-6.5, -14.2, P + .25]]) { const s = canvasTex(512, 300, (g, W, H) => { g.fillStyle = '#ffce1f'; g.fillRect(0, 0, W, H); g.strokeStyle = '#111'; g.lineWidth = 12; g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'Unterknallbach', W / 2, H * .4, W - 60, 90, '"Barlow Condensed", Arial, sans-serif', '700'); fitText(g, 'Landkreis Böllerfeld', W / 2, H * .72, W - 120, 46, '"Barlow Condensed", Arial, sans-serif', '500'); }); const m2 = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), worldMat({ map: s, noVC: true, double: true })); m2.position.set(x, 2.1, z); m2.rotation.y = ry; m2.castShadow = true; scene.add(m2); const pg = new MB(); for (const e of [-1, 1]) pg.cyl(.045, .045, 2.7, e * .8, 1.35, -.05, '#8b9098', [0, 0, 0], 0, 6); pg.box(1.95, .08, .14, 0, 2.7, 0, SNOWC); const pq = new THREE.Mesh(pg.geo(), matPlain); pq.position.set(x, 0, z); pq.rotation.y = ry; pq.castShadow = true; scene.add(pq); }
}
