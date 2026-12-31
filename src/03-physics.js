// ============================================================
//  03 Physik – eigener Starrkörper-Löser für Quader und Zylinder
//  (SAT + Kontakt-Clipping + sequentielle Impulse mit Warmstart)
// ============================================================
const GRAV = 11.5, WATER = -.45, MARG = .014; // MARG: Kontakte schon kurz vor der Berührung (stabile Stapel)
let groundH = () => 0;                 // wird von der Welt gesetzt
class Body {
  constructor(o) {
    this.id = Body.n++; this.shape = o.shape || 0; // 0 Quader, 1 Zylinder (Achse y, Radius hx)
    this.hx = o.hx; this.hy = o.hy; this.hz = o.shape ? o.hx : o.hz;
    this.bx = o.shape ? o.hx * .87 : o.hx; this.bz = o.shape ? o.hx * .87 : o.hz; // Halbmaße für Körper-Körper-Tests
    this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0; this.qx = 0; this.qy = 0; this.qz = 0; this.qw = 1;
    if (o.q) { this.qx = o.q.x; this.qy = o.q.y; this.qz = o.q.z; this.qw = o.q.w; } else if (o.ry) { this.qy = Math.sin(o.ry / 2); this.qw = Math.cos(o.ry / 2); }
    this.vx = 0; this.vy = 0; this.vz = 0; this.wx = 0; this.wy = 0; this.wz = 0;
    this.mass = o.mass || 0; this.fixed = !!o.fixed || !this.mass; this.im = 0; this.ax = 0; this.ay = 0; this.az = 0; // im = wirksame inverse Masse
    this.r = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]); this.I = new Float64Array(6);
    this.x0 = 0; this.x1 = 0; this.y0 = 0; this.y1 = 0; this.z0 = 0; this.z1 = 0;
    this.fr = o.fr === undefined ? .62 : o.fr; this.re = o.re === undefined ? .12 : o.re; this.grav = 1; this.float = o.float === undefined ? 1.5 : o.float;
    this.sleep = !!o.sleep; this.still = 0; this.gc = null; this.gn = 0; this.ent = o.ent || null; this.off = false; this.impT = o.impT || 1e9; this.held = false; this.stamp = 0; this.wet = 0; this.moved = true;
    this.inertia(); this.sync();
  }
  inertia() {
    const m = this.mass; if (!m) { this.ax = this.ay = this.az = 0; return; }
    if (this.shape) { const r = this.hx, h = this.hy * 2; this.ay = 1 / (m * r * r / 2); this.ax = this.az = 1 / (m * (3 * r * r + h * h) / 12); }
    else { const x = this.hx * this.hx, y = this.hy * this.hy, z = this.hz * this.hz; this.ax = 3 / (m * (y + z)); this.ay = 3 / (m * (x + z)); this.az = 3 / (m * (x + y)); }
    const k = Math.min(this.ax, this.ay, this.az) * 9; this.ax = Math.min(this.ax, k); this.ay = Math.min(this.ay, k); this.az = Math.min(this.az, k); // dünne Bretter stabil halten
  }
  sync() {
    const { qx: x, qy: y, qz: z, qw: w, r, I } = this;
    r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y - w * z); r[2] = 2 * (x * z + w * y);
    r[3] = 2 * (x * y + w * z); r[4] = 1 - 2 * (x * x + z * z); r[5] = 2 * (y * z - w * x);
    r[6] = 2 * (x * z - w * y); r[7] = 2 * (y * z + w * x); r[8] = 1 - 2 * (x * x + y * y);
    const a = this.ax, b = this.ay, c = this.az;
    I[0] = r[0] * r[0] * a + r[1] * r[1] * b + r[2] * r[2] * c; I[1] = r[0] * r[3] * a + r[1] * r[4] * b + r[2] * r[5] * c; I[2] = r[0] * r[6] * a + r[1] * r[7] * b + r[2] * r[8] * c;
    I[3] = r[3] * r[3] * a + r[4] * r[4] * b + r[5] * r[5] * c; I[4] = r[3] * r[6] * a + r[4] * r[7] * b + r[5] * r[8] * c; I[5] = r[6] * r[6] * a + r[7] * r[7] * b + r[8] * r[8] * c;
    const { hx, hy, hz } = this, ex = Math.abs(r[0]) * hx + Math.abs(r[1]) * hy + Math.abs(r[2]) * hz, ey = Math.abs(r[3]) * hx + Math.abs(r[4]) * hy + Math.abs(r[5]) * hz, ez = Math.abs(r[6]) * hx + Math.abs(r[7]) * hy + Math.abs(r[8]) * hz;
    this.x0 = this.x - ex; this.x1 = this.x + ex; this.y0 = this.y - ey; this.y1 = this.y + ey; this.z0 = this.z - ez; this.z1 = this.z + ez; this.moved = true;
  }
  wake() { if (this.sleep) { this.sleep = false; if (!this.fixed) PH.wakeQ.push(this); } this.still = 0; }
  setPos(x, y, z) { this.x = x; this.y = y; this.z = z; this.sync(); }
  setQ(q) { this.qx = q.x; this.qy = q.y; this.qz = q.z; this.qw = q.w; this.sync(); }
  quat(q) { return q.set(this.qx, this.qy, this.qz, this.qw); }
  // Impuls an einem Punkt (Welt)
  push(jx, jy, jz, px, py, pz) {
    if (this.fixed) return; this.wake(); const m = 1 / this.mass; this.vx += jx * m; this.vy += jy * m; this.vz += jz * m;
    if (px !== undefined) { const rx = px - this.x, ry = py - this.y, rz = pz - this.z, tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx, I = this.I; this.wx += I[0] * tx + I[1] * ty + I[2] * tz; this.wy += I[1] * tx + I[3] * ty + I[4] * tz; this.wz += I[2] * tx + I[4] * ty + I[5] * tz; }
  }
  local(x, y, z, o) { const r = this.r; o.x = this.x + r[0] * x + r[1] * y + r[2] * z; o.y = this.y + r[3] * x + r[4] * y + r[5] * z; o.z = this.z + r[6] * x + r[7] * y + r[8] * z; return o; }
  release() { if (this.fixed && this.mass) { this.fixed = false; this.sleep = false; this.still = 0; PH.wakeQ.push(this); } }
}
Body.n = 1;

const mkC = () => ({ px: 0, py: 0, pz: 0, nx: 0, ny: 1, nz: 0, pen: 0, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, jn: 0, j1: 0, j2: 0, mn: 0, m1: 0, m2: 0, t1x: 0, t1y: 0, t1z: 0, t2x: 0, t2y: 0, t2z: 0, bias: 0, on: false });
const PH = {
  all: [], map: new Map(), stamp: 0, wakeQ: [], events: [], iters: 9, active: 0,
  add(b) { this.all.push(b); b.dead = false; return b; },
  remove(b) { const i = this.all.indexOf(b); if (i >= 0) this.all.splice(i, 1); b.dead = true; this.wakeNear(b); },
  wakeNear(b, m = .12) { for (const o of this.all) if (o !== b && o.sleep && !o.fixed && o.x0 < b.x1 + m && o.x1 > b.x0 - m && o.y0 < b.y1 + m && o.y1 > b.y0 - m && o.z0 < b.z1 + m && o.z1 > b.z0 - m) o.wake(); },

  step(dt) {
    const all = this.all, st = ++this.stamp; let nAct = 0;
    // geweckte Körper wecken ihre Nachbarn (Stapel)
    for (let k = 0; k < this.wakeQ.length && k < 600; k++) if (!this.wakeQ[k].dead) this.wakeNear(this.wakeQ[k], .03); this.wakeQ.length = 0;
    for (const b of all) {
      if (b.fixed || b.sleep || b.off) { b.im = 0; continue; } nAct++;
      b.im = 1 / b.mass; if (!b.held) b.vy -= GRAV * b.grav * dt;
      let dl = .04, da = .5;
      if (b.y0 < WATER && groundH(b.x, b.z) < WATER) { // Auftrieb
        const f = clamp((WATER - b.y0) / Math.max(.05, b.y1 - b.y0), 0, 1); if (!b.held) b.vy += GRAV * b.float * f * dt; dl = 1.6 * f + .1; da = 2.2 * f + .5; if (!b.wet && b.vy < -2) this.events.push({ splash: true, a: b, speed: -b.vy, x: b.x, y: WATER, z: b.z }); b.wet = 1;
      } else b.wet = 0;
      const kl = Math.exp(-dl * dt), ka = Math.exp(-da * dt); b.vx *= kl; b.vy *= kl; b.vz *= kl; b.wx *= ka; b.wy *= ka; b.wz *= ka;
      const v2 = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz; if (v2 > 8100) { const k = 90 / Math.sqrt(v2); b.vx *= k; b.vy *= k; b.vz *= k; } const w2 = b.wx * b.wx + b.wy * b.wy + b.wz * b.wz; if (w2 > 600) { const k = 24.5 / Math.sqrt(w2); b.wx *= k; b.wy *= k; b.wz *= k; }
    }
    this.active = nAct;
    // Breitphase: nach x0 sortiert
    for (let i = 1; i < all.length; i++) { const b = all[i], v = b.x0; let j = i - 1; while (j >= 0 && all[j].x0 > v) { all[j + 1] = all[j]; j--; } all[j + 1] = b; }
    const live = [];
    if (nAct) for (let i = 0; i < all.length; i++) {
      const a = all[i]; if (a.off) continue; const mx = a.x1, ai = a.fixed || a.sleep;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j]; if (b.x0 > mx + MARG) break; if (b.off || ai && (b.fixed || b.sleep)) continue;
        if (a.y0 > b.y1 + MARG || b.y0 > a.y1 + MARG || a.z0 > b.z1 + MARG || b.z0 > a.z1 + MARG) continue;
        if (a.group && a.group === b.group && a.fixed === b.fixed && a.groupT > G.t) continue;
        const p = a.id < b.id ? a : b, q = p === a ? b : a, n = boxBox(p, q); if (!n) continue;
        const key = p.id * 2097152 + q.id; let m = this.map.get(key); if (!m) { m = { a: p, b: q, c: [], n: 0, st: 0, fresh: true }; this.map.set(key, m); } else m.fresh = m.st !== st - 1;
        // alte Impulse über die Nähe der Punkte übernehmen
        const old = m.c, on = m.fresh ? 0 : m.n; for (let k = 0; k < on; k++) old[k].on = true;
        const tmp = []; for (let k = 0; k < n; k++) {
          let best = null, bd = .0036; for (let l = 0; l < on; l++) { const o = old[l]; if (!o.on) continue; const d = (o.px - CX[k]) ** 2 + (o.py - CY[k]) ** 2 + (o.pz - CZ[k]) ** 2; if (d < bd) { bd = d; best = o; } }
          const c = mkC(); if (best) { best.on = false; c.jn = best.jn; c.j1 = best.j1; c.j2 = best.j2; }
          c.px = CX[k]; c.py = CY[k]; c.pz = CZ[k]; c.pen = CP[k]; c.nx = NRM[0]; c.ny = NRM[1]; c.nz = NRM[2]; tmp.push(c);
        }
        m.c = tmp; m.n = n; m.st = st; live.push(m);
        // Schlafende wecken, wenn etwas Schnelles kommt
        if (p.sleep && !p.fixed && !q.sleep) { if (q.vx * q.vx + q.vy * q.vy + q.vz * q.vz > .35) { p.wake(); p.im = 1 / p.mass; } } else if (q.sleep && !q.fixed && !p.sleep) { if (p.vx * p.vx + p.vy * p.vy + p.vz * p.vz > .35) { q.wake(); q.im = 1 / q.mass; } }
      }
    }
    if ((st & 63) === 0) for (const [k, m] of this.map) if (m.st !== st && !((m.a.sleep || m.a.fixed) && (m.b.sleep || m.b.fixed)) || m.a.dead || m.b.dead) this.map.delete(k);
    // Vorbereitung
    const inv = 1 / dt;
    for (const m of live) { const a = m.a, b = m.b, mu = Math.sqrt(a.fr * b.fr), re = Math.max(a.re, b.re); m.mu = mu; let imp = 0; for (let i = 0; i < m.n; i++) { const c = m.c[i]; prep(c, a, b, inv, re); if (c.vn0 < imp) imp = c.vn0; } m.v0 = -imp; }
    const gl = [];
    for (const b of all) { if (!b.im || b.off) continue; const lim = groundMax(b); if (b.y0 > lim) { if (b.gc) for (const c of b.gc) c.on = false; b.gn = 0; continue; } groundContacts(b); if (b.gn) { gl.push(b); let imp = 0; for (const c of b.gc) if (c.on) { prep(c, null, b, inv, b.re); if (c.vn0 < imp) imp = c.vn0; } b.v0 = -imp; } }
    for (const m of live) for (let i = 0; i < m.n; i++) warm(m.c[i], m.a, m.b);
    for (const b of gl) for (const c of b.gc) if (c.on) warm(c, null, b);
    // Lösen
    for (let it = 0; it < this.iters; it++) {
      for (const m of live) for (let i = 0; i < m.n; i++) solve(m.c[i], m.a, m.b, m.mu);
      for (const b of gl) for (const c of b.gc) if (c.on) solve(c, null, b, b.fr);
    }
    // Aufprall-Ereignisse
    for (const m of live) { let j = 0; for (let i = 0; i < m.n; i++) j += m.c[i].jn; if (m.v0 > 1.6 || j > m.a.impT || j > m.b.impT) this.events.push({ a: m.a, b: m.b, imp: j, speed: m.v0, x: m.c[0].px, y: m.c[0].py, z: m.c[0].pz }); }
    for (const b of gl) if (b.v0 > 1.8) { let j = 0, k = null; for (const c of b.gc) if (c.on) { j += c.jn; k = c; } this.events.push({ a: null, b, imp: j, speed: b.v0, x: k.px, y: k.py, z: k.pz }); }
    // Integrieren und Schlafen
    for (const b of all) {
      if (!b.im) continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const h = dt * .5, { qx, qy, qz, qw, wx, wy, wz } = b; let x = qx + h * (wx * qw + wy * qz - wz * qy), y = qy + h * (wy * qw + wz * qx - wx * qz), z = qz + h * (wz * qw + wx * qy - wy * qx), w = qw - h * (wx * qx + wy * qy + wz * qz);
      const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); b.qx = x * l; b.qy = y * l; b.qz = z * l; b.qw = w * l; b.sync();
      const e = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz + (wx * wx + wy * wy + wz * wz) * .12;
      if (b.held || e > .035) b.still = 0; else { b.still += dt; if (b.still > .55 && (b.gn || b.wet || e < .012)) { b.sleep = true; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } }
      if (b.y < -30) { b.y = 3; b.vy = 0; }
    }
  },

  // Strahl gegen alle Körper und den Boden. Ergebnis: {t, body, n, p}
  ray(ox, oy, oz, dx, dy, dz, max = 100, skip = null, solidOnly = false) {
    let best = max, hb = null, nx = 0, ny = 1, nz = 0, hit = false;
    for (const b of this.all) {
      if (b === skip || b.off || solidOnly && !b.fixed) continue;
      const cx = b.x - ox, cy = b.y - oy, cz = b.z - oz, r = b.r;
      const pr = cx * dx + cy * dy + cz * dz, ra = b.hx + b.hy + b.hz; if (pr < -ra || pr > best + ra) continue;
      const q2 = cx * cx + cy * cy + cz * cz - pr * pr; if (q2 > b.hx * b.hx + b.hy * b.hy + b.hz * b.hz) continue;
      let t0 = 0, t1 = best, ax = -1, sg = 1, ok = true;
      for (let i = 0; i < 3; i++) {
        const e = r[i] * cx + r[3 + i] * cy + r[6 + i] * cz, f = r[i] * dx + r[3 + i] * dy + r[6 + i] * dz, h = i === 0 ? b.hx : i === 1 ? b.hy : b.hz;
        if (Math.abs(f) > 1e-9) { let a = (e + h) / f, c = (e - h) / f, s = 1; if (a > c) { const k = a; a = c; c = k; s = -1; } if (a > t0) { t0 = a; ax = i; sg = s; } if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } }
        else if (-e - h > 0 || -e + h < 0) { ok = false; break; }
      }
      if (ok && ax >= 0 && t0 < best) { best = t0; hb = b; hit = true; nx = r[ax] * sg; ny = r[3 + ax] * sg; nz = r[6 + ax] * sg; }
    }
    // Boden abtasten
    if (dy < 0 || oy < 40) {
      let t = 0, pt = 0, g = 0; const s0 = oy - groundH(ox, oz);
      if (s0 > 0) for (let i = 0; i < 160 && t < best; i++) {
        const y = oy + dy * t, h = groundH(ox + dx * t, oz + dz * t); g = y - h;
        if (g < 0) { let a = pt, b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (oy + dy * m - groundH(ox + dx * m, oz + dz * m) < 0) b = m; else a = m; } if (b < best) { best = b; hb = null; hit = true; const x = ox + dx * b, z = oz + dz * b; groundN(x, z); nx = GN[0]; ny = GN[1]; nz = GN[2]; } break; }
        pt = t; t += Math.max(.12, g * .45 / Math.max(.05, -dy + .35)); if (dy >= 0 && g > 60) break;
      }
    }
    return hit ? { t: best, body: hb, nx, ny, nz, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best } : null;
  },
  near(x, y, z, r, fn) { for (const b of [...this.all]) { if (b.off || b.dead) continue; const dx = clamp(x, b.x0, b.x1) - x, dy = clamp(y, b.y0, b.y1) - y, dz = clamp(z, b.z0, b.z1) - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) fn(b, Math.sqrt(d2)); } },
};
const GN = [0, 1, 0];
function groundN(x, z) { const e = .4, a = groundH(x + e, z) - groundH(x - e, z), b = groundH(x, z + e) - groundH(x, z - e), l = Math.hypot(a, 2 * e, b); GN[0] = -a / l; GN[1] = 2 * e / l; GN[2] = -b / l; }
const groundMax = b => Math.max(groundH(b.x0, b.z0), groundH(b.x1, b.z0), groundH(b.x0, b.z1), groundH(b.x1, b.z1), groundH(b.x, b.z)) + .02;

function groundContacts(b) {
  if (!b.gc) { b.gc = []; for (let i = 0; i < (b.shape ? 14 : 8); i++) b.gc.push(mkC()); }
  const r = b.r, gc = b.gc; b.gn = 0;
  const test = (i, x, y, z) => {
    const c = gc[i], h = groundH(x, z); if (y < h + MARG) { if (!c.on) { c.jn = c.j1 = c.j2 = 0; c.on = true; } c.px = x; c.py = y; c.pz = z; if (h === 0) { c.nx = 0; c.ny = 1; c.nz = 0; c.pen = -y; } else { groundN(x, z); c.nx = GN[0]; c.ny = GN[1]; c.nz = GN[2]; c.pen = (h - y) * GN[1]; } b.gn++; } else c.on = false;
  };
  if (!b.shape) {
    for (let i = 0; i < 8; i++) { const x = i & 1 ? b.hx : -b.hx, y = i & 2 ? b.hy : -b.hy, z = i & 4 ? b.hz : -b.hz; test(i, b.x + r[0] * x + r[1] * y + r[2] * z, b.y + r[3] * x + r[4] * y + r[5] * z, b.z + r[6] * x + r[7] * y + r[8] * z); }
    if (b.gn > 4) { // nur die vier tiefsten behalten
      const on = gc.filter(c => c.on).sort((p, q) => q.pen - p.pen); for (let i = 4; i < on.length; i++) { on[i].on = false; b.gn--; }
    }
  } else {
    const ax = r[1], ay = r[4], az = r[7], up = Math.abs(ay) > .93; // fast aufrecht: Rand abtasten
    for (let i = 0; i < 12; i++) { if (!up) { gc[i].on = false; continue; } const s = i < 6 ? -1 : 1, a = (i % 6) * TAU / 6, x = Math.cos(a) * b.hx, z = Math.sin(a) * b.hx, y = s * b.hy; test(i, b.x + r[0] * x + r[1] * y + r[2] * z, b.y + r[3] * x + r[4] * y + r[5] * z, b.z + r[6] * x + r[7] * y + r[8] * z); }
    let dx = ay * ax, dy = -1 + ay * ay, dz = ay * az; const l = Math.hypot(dx, dy, dz);
    for (let k = 0; k < 2; k++) { const c = gc[12 + k], s = k ? 1 : -1; if (l < .37) { c.on = false; continue; } const f = b.hx / l; test(12 + k, b.x + ax * s * b.hy + dx * f, b.y + ay * s * b.hy + dy * f, b.z + az * s * b.hy + dz * f); }
    if (b.gn) { const k = up ? .97 : .992; b.wx *= k; b.wy *= k; b.wz *= k; }
  }
}
function invI(I, x, y, z, o) { o[0] = I[0] * x + I[1] * y + I[2] * z; o[1] = I[1] * x + I[3] * y + I[4] * z; o[2] = I[2] * x + I[4] * y + I[5] * z; }
const _o = [0, 0, 0];
function effMass(a, b, ax, ay, az, bx, by, bz, nx, ny, nz) {
  let k = 0;
  if (a && a.im) { const x = ay * nz - az * ny, y = az * nx - ax * nz, z = ax * ny - ay * nx; invI(a.I, x, y, z, _o); k += a.im + _o[0] * x + _o[1] * y + _o[2] * z; }
  if (b.im) { const x = by * nz - bz * ny, y = bz * nx - bx * nz, z = bx * ny - by * nx; invI(b.I, x, y, z, _o); k += b.im + _o[0] * x + _o[1] * y + _o[2] * z; }
  return k > 0 ? 1 / k : 0;
}
function applyJ(a, b, c, x, y, z) {
  if (a && a.im) { a.vx -= x * a.im; a.vy -= y * a.im; a.vz -= z * a.im; const { ax, ay, az } = c, I = a.I, tx = ay * z - az * y, ty = az * x - ax * z, tz = ax * y - ay * x; a.wx -= I[0] * tx + I[1] * ty + I[2] * tz; a.wy -= I[1] * tx + I[3] * ty + I[4] * tz; a.wz -= I[2] * tx + I[4] * ty + I[5] * tz; }
  if (b.im) { b.vx += x * b.im; b.vy += y * b.im; b.vz += z * b.im; const { bx, by, bz } = c, I = b.I, tx = by * z - bz * y, ty = bz * x - bx * z, tz = bx * y - by * x; b.wx += I[0] * tx + I[1] * ty + I[2] * tz; b.wy += I[1] * tx + I[3] * ty + I[4] * tz; b.wz += I[2] * tx + I[4] * ty + I[5] * tz; }
}
let RVX = 0, RVY = 0, RVZ = 0;
function relV(a, b, c) {
  RVX = b.vx + b.wy * c.bz - b.wz * c.by; RVY = b.vy + b.wz * c.bx - b.wx * c.bz; RVZ = b.vz + b.wx * c.by - b.wy * c.bx;
  if (a) { RVX -= a.vx + a.wy * c.az - a.wz * c.ay; RVY -= a.vy + a.wz * c.ax - a.wx * c.az; RVZ -= a.vz + a.wx * c.ay - a.wy * c.ax; }
}
function prep(c, a, b, inv, re) {
  if (a) { c.ax = c.px - a.x; c.ay = c.py - a.y; c.az = c.pz - a.z; } c.bx = c.px - b.x; c.by = c.py - b.y; c.bz = c.pz - b.z;
  const { nx, ny, nz } = c;
  if (Math.abs(nx) > .57) { const l = 1 / Math.hypot(ny, nx); c.t1x = ny * l; c.t1y = -nx * l; c.t1z = 0; } else { const l = 1 / Math.hypot(nz, ny); c.t1x = 0; c.t1y = nz * l; c.t1z = -ny * l; }
  c.t2x = ny * c.t1z - nz * c.t1y; c.t2y = nz * c.t1x - nx * c.t1z; c.t2z = nx * c.t1y - ny * c.t1x;
  c.mn = effMass(a, b, c.ax, c.ay, c.az, c.bx, c.by, c.bz, nx, ny, nz); c.m1 = effMass(a, b, c.ax, c.ay, c.az, c.bx, c.by, c.bz, c.t1x, c.t1y, c.t1z); c.m2 = effMass(a, b, c.ax, c.ay, c.az, c.bx, c.by, c.bz, c.t2x, c.t2y, c.t2z);
  relV(a, b, c); const vn = RVX * nx + RVY * ny + RVZ * nz; c.vn0 = vn;
  c.bias = c.pen < 0 ? c.pen * inv : Math.min(.18 * inv * Math.max(0, c.pen - .006), 3.5); if (vn < -1.4) c.bias = Math.max(c.bias, -vn * re);
}
// Impulse des letzten Schritts vorab anwenden – erst wenn alle Geschwindigkeiten gemessen sind
function warm(c, a, b) {
  const k = .96; c.jn *= k; c.j1 *= k; c.j2 *= k; const { nx, ny, nz } = c;
  applyJ(a, b, c, nx * c.jn + c.t1x * c.j1 + c.t2x * c.j2, ny * c.jn + c.t1y * c.j1 + c.t2y * c.j2, nz * c.jn + c.t1z * c.j1 + c.t2z * c.j2);
}
function solve(c, a, b, mu) {
  relV(a, b, c); let d = -(RVX * c.nx + RVY * c.ny + RVZ * c.nz - c.bias) * c.mn, o = c.jn; c.jn = Math.max(0, o + d); d = c.jn - o; if (d) applyJ(a, b, c, c.nx * d, c.ny * d, c.nz * d);
  relV(a, b, c); const mx = mu * c.jn;
  let e = -(RVX * c.t1x + RVY * c.t1y + RVZ * c.t1z) * c.m1; o = c.j1; c.j1 = clamp(o + e, -mx, mx); e = c.j1 - o;
  let f = -(RVX * c.t2x + RVY * c.t2y + RVZ * c.t2z) * c.m2; o = c.j2; c.j2 = clamp(o + f, -mx, mx); f = c.j2 - o;
  if (e || f) applyJ(a, b, c, c.t1x * e + c.t2x * f, c.t1y * e + c.t2y * f, c.t1z * e + c.t2z * f);
}

// ---- Quader gegen Quader: Ergebnis in CX/CY/CZ/CP und NRM (von a nach b) ----
const CX = new Float64Array(16), CY = new Float64Array(16), CZ = new Float64Array(16), CP = new Float64Array(16), NRM = new Float64Array(3);
const _C = new Float64Array(9), _A = new Float64Array(9), _T = new Float64Array(3), _ha = new Float64Array(3), _hb = new Float64Array(3);
let PU = new Float64Array(48), QU = new Float64Array(48);
function boxBox(a, b) {
  const R = a.r, S = b.r, C = _C, A = _A, T = _T, ha = _ha, hb = _hb, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  ha[0] = a.bx; ha[1] = a.hy; ha[2] = a.bz; hb[0] = b.bx; hb[1] = b.hy; hb[2] = b.bz;
  for (let i = 0; i < 3; i++) { T[i] = dx * R[i] + dy * R[3 + i] + dz * R[6 + i]; for (let j = 0; j < 3; j++) { const v = R[i] * S[j] + R[3 + i] * S[3 + j] + R[6 + i] * S[6 + j]; C[i * 3 + j] = v; A[i * 3 + j] = Math.abs(v) + 1e-7; } }
  let fa = -1e9, ia = 0, fb = -1e9, ib = 0, fe = -1e9, ie = 0, je = 0;
  for (let i = 0; i < 3; i++) { const s = Math.abs(T[i]) - (ha[i] + A[i * 3] * hb[0] + A[i * 3 + 1] * hb[1] + A[i * 3 + 2] * hb[2]); if (s > MARG) return 0; if (s > fa) { fa = s; ia = i; } }
  for (let j = 0; j < 3; j++) { const s = Math.abs(T[0] * C[j] + T[1] * C[3 + j] + T[2] * C[6 + j]) - (hb[j] + A[j] * ha[0] + A[3 + j] * ha[1] + A[6 + j] * ha[2]); if (s > MARG) return 0; if (s > fb) { fb = s; ib = j; } }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const l2 = 1 - C[i * 3 + j] * C[i * 3 + j]; if (l2 < 1e-4) continue; const i1 = (i + 1) % 3, i2 = (i + 2) % 3, j1 = (j + 1) % 3, j2 = (j + 2) % 3;
    const s = (Math.abs(T[i2] * C[i1 * 3 + j] - T[i1] * C[i2 * 3 + j]) - (ha[i1] * A[i2 * 3 + j] + ha[i2] * A[i1 * 3 + j] + hb[j1] * A[i * 3 + j2] + hb[j2] * A[i * 3 + j1])) / Math.sqrt(l2);
    if (s > MARG) return 0; if (s > fe) { fe = s; ie = i; je = j; }
  }
  const f = Math.max(fa, fb);
  if (fe * .9 > f + .012) { // Kante gegen Kante
    let nx = R[3 + ie] * S[6 + je] - R[6 + ie] * S[3 + je], ny = R[6 + ie] * S[je] - R[ie] * S[6 + je], nz = R[ie] * S[3 + je] - R[3 + ie] * S[je]; const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l; if (nx * dx + ny * dy + nz * dz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    let ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z;
    for (let k = 0; k < 3; k++) { if (k !== ie) { const s = (nx * R[k] + ny * R[3 + k] + nz * R[6 + k]) > 0 ? ha[k] : -ha[k]; ax += s * R[k]; ay += s * R[3 + k]; az += s * R[6 + k]; } if (k !== je) { const s = (nx * S[k] + ny * S[3 + k] + nz * S[6 + k]) > 0 ? -hb[k] : hb[k]; bx += s * S[k]; by += s * S[3 + k]; bz += s * S[6 + k]; } }
    const ux = R[ie], uy = R[3 + ie], uz = R[6 + ie], vx = S[je], vy = S[3 + je], vz = S[6 + je], wx = ax - bx, wy = ay - by, wz = az - bz, uv = ux * vx + uy * vy + uz * vz, uw = ux * wx + uy * wy + uz * wz, vw = vx * wx + vy * wy + vz * wz, dn = 1 - uv * uv, s = clamp((uv * vw - uw) / dn, -ha[ie], ha[ie]), t = clamp((vw - uv * uw) / dn, -hb[je], hb[je]);
    CX[0] = (ax + ux * s + bx + vx * t) / 2; CY[0] = (ay + uy * s + by + vy * t) / 2; CZ[0] = (az + uz * s + bz + vz * t) / 2; CP[0] = -fe; NRM[0] = nx; NRM[1] = ny; NRM[2] = nz; return 1;
  }
  // Fläche gegen Fläche
  const useB = fb * .95 > fa + .01, X = useB ? b : a, Y = useB ? a : b, XR = X.r, YR = Y.r, hx = useB ? hb : ha, hy = useB ? ha : hb, i = useB ? ib : ia, sx = useB ? -1 : 1;
  const px = Y.x - X.x, py = Y.y - X.y, pz = Y.z - X.z, sg = (px * XR[i] + py * XR[3 + i] + pz * XR[6 + i]) > 0 ? 1 : -1, nx = XR[i] * sg, ny = XR[3 + i] * sg, nz = XR[6 + i] * sg, iu = (i + 1) % 3, iv = (i + 2) % 3;
  let j = 0, bd = -1, bs = 1; for (let k = 0; k < 3; k++) { const d = nx * YR[k] + ny * YR[3 + k] + nz * YR[6 + k]; if (Math.abs(d) > bd) { bd = Math.abs(d); j = k; bs = d > 0 ? -1 : 1; } }
  const jk = (j + 1) % 3, jl = (j + 2) % 3, cx = px + YR[j] * bs * hy[j], cy = py + YR[3 + j] * bs * hy[j], cz = pz + YR[6 + j] * bs * hy[j];
  let n = 4, P = PU, Q = QU;
  for (let k = 0; k < 4; k++) { const p = (k === 1 || k === 2 ? 1 : -1) * hy[jk], q = (k > 1 ? 1 : -1) * hy[jl], x = cx + YR[jk] * p + YR[jl] * q, y = cy + YR[3 + jk] * p + YR[3 + jl] * q, z = cz + YR[6 + jk] * p + YR[6 + jl] * q; P[k * 3] = x * XR[iu] + y * XR[3 + iu] + z * XR[6 + iu]; P[k * 3 + 1] = x * XR[iv] + y * XR[3 + iv] + z * XR[6 + iv]; P[k * 3 + 2] = x * nx + y * ny + z * nz - hx[i]; }
  for (let e = 0; e < 4 && n; e++) { // gegen vier Seitenebenen beschneiden
    const ax = e >> 1, s = e & 1 ? -1 : 1, lim = ax ? hx[iv] : hx[iu]; let m = 0;
    for (let k = 0; k < n; k++) { const o = k * 3, r = ((k + 1) % n) * 3, d0 = lim - s * P[o + ax], d1 = lim - s * P[r + ax]; if (d0 >= 0) { Q[m] = P[o]; Q[m + 1] = P[o + 1]; Q[m + 2] = P[o + 2]; m += 3; } if (d0 * d1 < 0) { const t = d0 / (d0 - d1); Q[m] = P[o] + (P[r] - P[o]) * t; Q[m + 1] = P[o + 1] + (P[r + 1] - P[o + 1]) * t; Q[m + 2] = P[o + 2] + (P[r + 2] - P[o + 2]) * t; m += 3; } }
    n = m / 3; const k = P; P = Q; Q = k;
  }
  let c = 0; for (let k = 0; k < n && c < 8; k++) { const u = P[k * 3], v = P[k * 3 + 1], w = P[k * 3 + 2]; if (w > MARG) continue; const h = hx[i] + w * .5; CX[c] = X.x + XR[iu] * u + XR[iv] * v + nx * h; CY[c] = X.y + XR[3 + iu] * u + XR[3 + iv] * v + ny * h; CZ[c] = X.z + XR[6 + iu] * u + XR[6 + iv] * v + nz * h; CP[c++] = -w; }
  NRM[0] = nx * sx; NRM[1] = ny * sx; NRM[2] = nz * sx; return c;
}
