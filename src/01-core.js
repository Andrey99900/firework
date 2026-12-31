// ============================================================
//  KRAWUMM – 01 Grundlagen: Bibliothek laden, Helfer, Spielzustand
// ============================================================
const BOOT = window.__boot;
let THREE = null;
for (const url of [
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js',
  'https://unpkg.com/three@0.170.0/build/three.module.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.170.0/three.module.min.js',
]) {
  try { THREE = await import(url); break; } catch (e) { console.warn('3D-Bibliothek nicht erreichbar:', url, e && e.message); }
}
if (!THREE) { BOOT.fail('Die 3D-Bibliothek konnte nicht geladen werden. Prüfe deine Internetverbindung und lade die Seite neu.'); throw new Error('three.js fehlt'); }

const { Vector3, Quaternion, Matrix4, Color } = THREE;
const TAU = Math.PI * 2;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapA = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const nextFrame = () => new Promise(r => setTimeout(r, 0));

// Zufall mit festem Startwert – das Dorf sieht immer gleich aus
function seeded(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Werte-Rauschen 2D
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), a), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), a), b);
}
function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }

// Lokaler Speicher – darf fehlen oder werfen
const store = {
  get(k, d) { try { const v = localStorage.getItem('krawumm.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('krawumm.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('krawumm.' + k); } catch (e) { /* egal */ } },
};

const coarse = matchMedia('(pointer: coarse)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Grafikstufen. emb = Funken pro Schweif, sparks/trails/smoke = Puffergrößen
const QUALITY = {
  low:    { name: 'Niedrig', res: .7,  dpr: 1,    msaa: 0, emb: 14, lights: 3, shadow: 0,    smokeDiv: 3, reflect: 0,   bloom: 5, snow: 900 },
  medium: { name: 'Mittel',  res: .85, dpr: 1.25, msaa: 0, emb: 22, lights: 5, shadow: 1024, smokeDiv: 2, reflect: .35, bloom: 6, snow: 2000 },
  high:   { name: 'Hoch',    res: 1,   dpr: 1.5,  msaa: 4, emb: 32, lights: 7, shadow: 2048, smokeDiv: 2, reflect: .5,  bloom: 6, snow: 3600 },
  ultra:  { name: 'Ultra',   res: 1,   dpr: 2,    msaa: 4, emb: 48, lights: 10, shadow: 3072, smokeDiv: 2, reflect: .7, bloom: 7, snow: 5000 },
};

const SET = Object.assign({
  q: coarse ? 'low' : 'high', autoRes: true, vol: .8, music: .85, sens: 1, invY: false, fov: 75,
  time: 'nacht', snow: true, aurora: false, wind: .35, bubbles: true, shake: !calm, flash: !calm, blut: true,
}, store.get('settings', {}));
if (!QUALITY[SET.q]) SET.q = 'high';
const saveSet = () => store.set('settings', SET);

// Spielzustand
const G = {
  t: 0, real: 0, dt: 0, scale: 1, scaleGoal: 1, slow: false, mode: 'menu', // menu | play | pause | bag | lab
  wind: V(1.4, 0, .5), q: QUALITY[SET.q], hud: true, frame: 0,
};

// Zeitgesteuerte Aktionen in Spielzeit (absteigend sortiert, letzte zuerst dran)
const timers = [];
function later(dt, fn) {
  const t = G.t + dt; let lo = 0, hi = timers.length;
  while (lo < hi) { const m = lo + hi >> 1; if (timers[m].t > t) lo = m + 1; else hi = m; }
  const it = { t, fn }; timers.splice(lo, 0, it); return it;
}
function runTimers() {
  let n = 0;
  while (timers.length && timers[timers.length - 1].t <= G.t && n++ < 4000) { const it = timers.pop(); if (it.fn) it.fn(); }
}

// Farben (linear). Feuerwerksfarben sind bewusst gesättigt.
const lin = (() => { const c = new Color(), m = new Map(); return h => { let v = m.get(h); if (!v) { c.set(h); v = [c.r, c.g, c.b]; m.set(h, v); } return v; }; })();
const FC = {
  rot: [1, .06, .04], orange: [1, .3, .03], gold: [1, .56, .15], gelb: [1, .8, .1], limette: [.55, 1, .08], gruen: [.08, 1, .14], mint: [.12, 1, .5],
  cyan: [.06, .8, 1], blau: [.07, .2, 1], violett: [.45, .1, 1], magenta: [1, .08, .7], rosa: [1, .36, .62], weiss: [1, .93, .84], silber: [.8, .88, 1], glut: [1, .26, .05],
};
const FCN = { rot: 'Rot', orange: 'Orange', gold: 'Gold', gelb: 'Gelb', limette: 'Limette', gruen: 'Grün', mint: 'Mint', cyan: 'Türkis', blau: 'Blau', violett: 'Violett', magenta: 'Magenta', rosa: 'Rosa', weiss: 'Weiß', silber: 'Silber' };
const VIVID = ['rot', 'gruen', 'blau', 'gold', 'violett', 'magenta', 'cyan', 'orange', 'limette', 'rosa'];
function hsl3(h, s = 1, l = .5) {
  const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0) ** 1.9, f(8) ** 1.9, f(4) ** 1.9];
}
const fcol = c => Array.isArray(c) ? c : c === 'bunt' ? FC[pick(VIVID)] : FC[c] || FC.gold;

// ------------------------------------------------------------
//  Netz-Baukasten: sammelt farbige Grundkörper zu einer Geometrie
//  aEm = Eigenleuchten je Eckpunkt
// ------------------------------------------------------------
const _m = new Matrix4(), _e = new THREE.Euler(), _qa = new Quaternion(), _va = V(), _vb = V(), _vc = V(), _n3 = new THREE.Matrix3();
const GEO = {};
const prim = (k, f) => GEO[k] || (GEO[k] = f());
class MB {
  constructor() { this.P = []; this.N = []; this.C = []; this.E = []; this.U = []; this.T = null; } // T: Etikettbereich [u0, v0, u1, v1], sonst weißer Texturpunkt
  add(g, col, m, em = 0, sh = null) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index, cnt = ix ? ix.count : p.count, c = Array.isArray(col) ? col : lin(col);
    _n3.getNormalMatrix(m);
    for (let j = 0; j < cnt; j++) {
      const i = ix ? ix.getX(j) : j;
      _va.fromBufferAttribute(p, i).applyMatrix4(m); _vb.fromBufferAttribute(n, i).applyMatrix3(_n3).normalize();
      const s = sh ? sh(_va.x, _va.y, _va.z, _vb) : 1;
      this.P.push(_va.x, _va.y, _va.z); this.N.push(_vb.x, _vb.y, _vb.z); this.C.push(c[0] * s, c[1] * s, c[2] * s); this.E.push(em);
      const t = this.T; if (t && u) this.U.push(lerp(t[0], t[2], u.getX(i)), lerp(t[1], t[3], u.getY(i))); else this.U.push(.992, .992);
    }
    return this;
  }
  mat(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return _m.compose(_vc.set(x, y, z), _qa.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), V(sx, sy, sz)).clone(); }
  box(w, h, d, x, y, z, col, r = [0, 0, 0], em = 0, sh) { return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), col, this.mat(x, y, z, r[0], r[1], r[2], w, h, d), em, sh); }
  cyl(rt, rb, h, x, y, z, col, r = [0, 0, 0], em = 0, seg = 10, open = false) {
    const k = rb > 0 ? rt / rb : 1; const g = prim('cyl' + k.toFixed(3) + seg + open, () => new THREE.CylinderGeometry(k, 1, 1, seg, 1, open));
    return this.add(g, col, this.mat(x, y, z, r[0], r[1], r[2], rb, h, rb), em);
  }
  cone(rad, h, x, y, z, col, r = [0, 0, 0], em = 0, seg = 8) { return this.add(prim('cone' + seg, () => flat(new THREE.ConeGeometry(1, 1, seg))), col, this.mat(x, y, z, r[0], r[1], r[2], rad, h, rad), em); }
  sph(rad, x, y, z, col, sc = [1, 1, 1], em = 0, seg = 10) { return this.add(prim('sph' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(4, seg * .7 | 0))), col, this.mat(x, y, z, 0, 0, 0, rad * sc[0], rad * sc[1], rad * sc[2]), em); }
  tor(rad, tube, x, y, z, col, r = [0, 0, 0], em = 0, arc = TAU) { return this.add(prim('tor' + (tube / rad).toFixed(2) + arc.toFixed(2), () => new THREE.TorusGeometry(1, tube / rad, 6, 18, arc)), col, this.mat(x, y, z, r[0], r[1], r[2], rad, rad, rad), em); }
  // Dreiecksprisma (Giebel): Breite w (x), Höhe h, Tiefe d (z)
  prism(w, h, d, x, y, z, col, r = [0, 0, 0]) {
    const g = prim('prism', () => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); e.translate(0, 0, -.5); return e; });
    return this.add(g, col, this.mat(x, y, z, r[0], r[1], r[2], w, h, d));
  }
  beam(ax, ay, az, bx, by, bz, t, col, em = 0, t2 = t) {
    const a = V(ax, ay, az), b = V(bx, by, bz), d = b.clone().sub(a), l = d.length();
    const q = new Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), col, new Matrix4().compose(a.add(b).multiplyScalar(.5), q, V(t, l, t2)), em);
  }
  merge(o, m) { // anderes MB einfügen
    _n3.getNormalMatrix(m);
    for (let i = 0; i < o.P.length; i += 3) {
      _va.set(o.P[i], o.P[i + 1], o.P[i + 2]).applyMatrix4(m); _vb.set(o.N[i], o.N[i + 1], o.N[i + 2]).applyMatrix3(_n3).normalize();
      this.P.push(_va.x, _va.y, _va.z); this.N.push(_vb.x, _vb.y, _vb.z);
    }
    for (const v of o.C) this.C.push(v); for (const v of o.E) this.E.push(v); for (const v of o.U) this.U.push(v);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aEm', new THREE.Float32BufferAttribute(this.E, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
function flat(g) { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; }
