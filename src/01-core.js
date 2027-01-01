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
  // Antwortet ein Server gar nicht, kommt nach 15 Sekunden der nächste dran; beim letzten wird gewartet
  try { THREE = await (/cdnjs|^\.\//.test(url) ? import(url) : Promise.race([import(url), new Promise((_, nein) => setTimeout(() => nein(new Error('keine Antwort')), 15000))])); break; } catch (e) { console.warn('3D-Bibliothek nicht erreichbar:', url, e && e.message); }
}
if (!THREE) { BOOT.fail('Die 3D-Bibliothek konnte nicht geladen werden. Prüfe deine Internetverbindung.', 'nochmal'); throw new Error('three.js fehlt'); }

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
// Wartet, bis der Browser wirklich ein Bild gezeigt hat (im Hintergrund höchstens 100 ms)
const nextFrame = () => new Promise(r => { const z = setTimeout(r, 100); requestAnimationFrame(() => setTimeout(() => { clearTimeout(z); r(); }, 0)); });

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

// Grafikstufen. emb = Funken pro Schweif, shadow = Kachelgröße der Schattenkarte, ao = Verdeckung (Teiler), dome = Himmelskarte, gras = Reichweite der drei Rasenringe in m
const QUALITY = {
  low:    { name: 'Niedrig', res: .75, dpr: 1.25, msaa: 0, emb: 14, lights: 3,  shadow: 1024, kask: 2, pcf: 0, ao: 0, smokeDiv: 3, reflect: 0,   bloom: 5, snow: 900,  dome: 1024, wolk: 26, gras: [0, 3.2, 9],  detail: 0 },
  medium: { name: 'Mittel',  res: .9,  dpr: 1.25, msaa: 0, emb: 22, lights: 5,  shadow: 1024, kask: 3, pcf: 1, ao: 2, smokeDiv: 2, reflect: .35, bloom: 6, snow: 2000, dome: 1024, wolk: 34, gras: [2.4, 6, 16], detail: 1 },
  high:   { name: 'Hoch',    res: 1,   dpr: 1.5,  msaa: 4, emb: 32, lights: 7,  shadow: 2048, kask: 3, pcf: 2, ao: 2, smokeDiv: 2, reflect: .5,  bloom: 6, snow: 3600, dome: 2048, wolk: 44, gras: [4, 9, 22], detail: 2 },
  ultra:  { name: 'Ultra',   res: 1,   dpr: 2,    msaa: 4, emb: 48, lights: 10, shadow: 2048, kask: 3, pcf: 2, ao: 1, smokeDiv: 2, reflect: .7,  bloom: 7, snow: 5000, dome: 2048, wolk: 60, gras: [6, 14, 30], detail: 2 },
};

const SET = Object.assign({
  q: coarse ? 'low' : 'high', qFest: false, autoRes: true, vol: .8, music: .85, sens: 1, invY: false, fov: 75,
  fassung: 2, time: 'tag', jahr: 'sommer', snow: true, aurora: false, wind: .35, bubbles: true, shake: !calm, flash: !calm, blut: true,
}, (s => { if (s.fassung !== 2) { delete s.time; delete s.jahr; s.fassung = 2; } for (const k of ['vol', 'music', 'sens', 'fov', 'wind']) if (!Number.isFinite(s[k])) delete s[k]; return s; })(store.get('settings', {}) || {})); // beschädigte Zahlen fallen auf den Grundwert zurück
if (!QUALITY[SET.q]) SET.q = 'high'; if (SET.jahr !== 'winter') SET.jahr = 'sommer';
const saveSet = () => store.set('settings', SET);

// Startwache: Endet ein Start mit einem Absturz, fängt der nächste eine Grafikstufe tiefer an, ganz unten mit der Sparfassung.
// Als Absturz zählt, wenn die Seite in der ersten Minute verschwindet, ohne sich abzumelden
const Wache = {
  n: 0, alt: null, zu: false, start: store.get('start', null),
  an() {
    const a = this.start, L = Object.keys(QUALITY); this.start = { q: SET.q, n: 0, zu: 0, s: '', t: Date.now() };
    if (/einfach/.test(location.hash)) SET.q = 'low';
    if (a && !a.zu && QUALITY[a.q]) { this.alt = a; this.n = this.start.n = (a.n || 0) + 1; const i = L.indexOf(a.q); if (i > 0) { SET.q = L[Math.min(i - 1, L.indexOf(SET.q))]; SET.qFest = false; } else { SET.q = 'low'; Object.assign(QUALITY.low, { res: .6, dpr: 1, emb: 9, lights: 2, shadow: 512, smokeDiv: 4, snow: 400, dome: 512, wolk: 18, gras: [0, 2.4, 6] }); } saveSet(); BOOT.notiz(`Letzter Start abgebrochen (${a.q}, „${a.s}“), jetzt ${SET.q}`); }
    BOOT.schritt = s => this.merk(0, s); this.merk(0, 'Anfang');
    addEventListener('pagehide', () => this.merk(1)); document.addEventListener('visibilitychange', () => this.merk(document.hidden ? 1 : 0));
  },
  merk(zu, s) { if (this.zu) return; const o = this.start; o.q = SET.q; o.zu = zu; o.t = Date.now(); if (s) o.s = s; store.set('start', o); },
  gut() { if (this.zu) return; this.merk(1); this.zu = true; }, // läuft seit einer Minute
};

Wache.an();

// Spielzustand
const G = {
  t: 0, real: 0, dt: 0, scale: 1, scaleGoal: 1, slow: false, mode: 'menu', // menu | play | pause | bag | lab
  wind: V(1.4, 0, .5), q: QUALITY[SET.q], hud: true,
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
//  aEm = Eigenleuchten je Eckpunkt, aT = Lage auf der Oberfläche und Stoff
//  fest = true: Teile behalten ihre Farbe, auch wenn das Exemplar eingefärbt ist
//  tri = true: Netz für Materialien, die den Stoff von drei Seiten auflegen (Figuren)
//  st('holz') wählt den Stoff, zweiter Wert: 0 matt, 1 glänzend, 2 Metall, 3 Autolack
// ------------------------------------------------------------
const _m = new Matrix4(), _e = new THREE.Euler(), _qa = new Quaternion(), _va = V(), _vb = V(), _vc = V(), _n3 = new THREE.Matrix3();
const GEO = {};
const prim = (k, f) => GEO[k] || (GEO[k] = f());
// Quader mit gebrochenen Kanten: dieselben 24 Ecken, um b eingerückt, dazu Kanten- und Eckflächen
const KANTE = (() => {
  const N = [], S = [], I = [], T = [], id = (a, s, u, v) => ((a * 2 + (s > 0 ? 1 : 0)) * 4 + (u > 0 ? 1 : 0) * 2 + (v > 0 ? 1 : 0));
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const n = [0, 0, 0], q = [0, 0, 0]; n[a] = s; q[a] = s; q[(a + 1) % 3] = u; q[(a + 2) % 3] = v; N.push(...n); S.push(...q); const [x, y, z] = q; T.push(...(a === 0 ? [-s * z, y] : a === 1 ? [x, -s * z] : [s * x, y]).map(v => v * .5 + .5)); }
  const tri = (a, b, c) => { const p = i => [S[i * 3] * (N[i * 3] ? 1 : .9), S[i * 3 + 1] * (N[i * 3 + 1] ? 1 : .9), S[i * 3 + 2] * (N[i * 3 + 2] ? 1 : .9)], A = p(a), B = p(b), C = p(c), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]) < 0) I.push(a, c, b); else I.push(a, b, c); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) quad(id(a, s, -1, -1), id(a, s, 1, -1), id(a, s, 1, 1), id(a, s, -1, 1));
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const t of [-1, 1]) quad(id(a, s, t, -1), id(a, s, t, 1), id((a + 1) % 3, t, 1, s), id((a + 1) % 3, t, -1, s)); // Kante zwischen Achse a und der nächsten
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(id(0, x, y, z), id(1, y, z, x), id(2, z, x, y));
  return { N: new Float32Array(N), S, I, F: I.slice(0, 36), T: new Float32Array(T) };
})();
function kantenBox(w, h, d, b) {
  const glatt = mbGrob || b < .015 && !G.q.detail; if (glatt) b = 0; // grob: nur die sechs Seiten
  const p = new Float32Array(72), H = [w / 2, h / 2, d / 2], { N, S } = KANTE; for (let i = 0; i < 72; i++) p[i] = S[i] * (H[i % 3] - (N[i] ? 0 : b));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(KANTE.T, 2)); g.setIndex(glatt ? KANTE.F : KANTE.I); return g;
}
const AUTOST = {}; for (const c of ['#8a6238', '#6d4a28', '#c9a36a', '#9a6f42', '#8a5c30', '#54402a', '#43321f', '#6d5439', '#5f4830', '#5b4a35', '#4a3018', '#4a2f1a']) AUTOST[c] = 'holz'; for (const c of ['#b48a5a', '#a77b46', '#7a5a34', '#4a2508']) AUTOST[c] = 'karton'; for (const c of ['#8b9098', '#c9ced6', '#b9bec7', '#d6dae0', '#aab0b8', '#777d86', '#555b64', '#c9a227', '#d9a21b']) AUTOST[c] = ['metall', 2]; for (const c of ['#3b3f46', '#2a2d33', '#5e636b', '#4a4f57', '#23262c', '#17191d', '#17181c']) AUTOST[c] = ['metall', 1];
let mbZ = 1; const mbR = () => { mbZ = Math.imul(mbZ, 1103515245) + 12345 | 0; return (mbZ >>> 8 & 65535) / 65536; };
let mbGrob = false; // baut Gegenstände vereinfacht: scharfe Kanten, weniger Ecken an Rundungen. Für die Ferne und die Schatten
class MB {
  constructor(fase = .007) { this.P = []; this.N = []; this.C = []; this.E = []; this.U = []; this.Q = []; this.T = null; this.fase = mbGrob ? 0 : fase; this.tri = false; this.st('glatt'); this.auto = true; } // T: Etikettbereich [u0, v0, u1, v1], sonst weißer Texturpunkt
  st(name, art = 0, o = {}) { const s = STOFFE[name]; this.M = STOFF_NR[name] + art * .25; if (!(this.M >= 0)) throw new Error('Unbekannter Stoff: ' + name); this.k = 1 / (s.t * (o.k || 1)); this.kr = 1 / (o.k || 1); this.weit = o.weit === undefined ? !!s.weit : o.weit; this.faser = !!s.faser; this.quer = !!o.quer; this.auto = false; return this; }
  add(g, col, m, em = 0, sh = null) {
    if (this.auto) { const a = this.T ? 'karton' : AUTOST[col]; if (a) { this.st(...[].concat(a)); this.add(g, col, m, em, sh); this.st('glatt'); this.auto = true; return this; } } // ohne ausdrückliche Wahl: Stoff nach Farbe
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index, cnt = ix ? ix.count : p.count, c = Array.isArray(col) ? col : lin(col), e = m.elements, k = this.k, M = this.M;
    _n3.getNormalMatrix(m); const s0 = Math.hypot(e[0], e[1], e[2]) || 1, s1 = Math.hypot(e[4], e[5], e[6]) || 1, s2 = Math.hypot(e[8], e[9], e[10]) || 1;
    // Muster: durchgehend nach dem Bauplan oder je Teil zufällig versetzt; Fasern laufen längs
    let o0, o1, o2, x0 = 0, x1 = 0, x2 = 0; if (this.weit) { o0 = (e[12] * e[0] + e[13] * e[1] + e[14] * e[2]) / s0; o1 = (e[12] * e[4] + e[13] * e[5] + e[14] * e[6]) / s1; o2 = (e[12] * e[8] + e[13] * e[9] + e[14] * e[10]) / s2; } else { o0 = mbR() * 7; o1 = mbR() * 7; o2 = mbR() * 7; }
    if (this.faser) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; x0 = (b.max.x - b.min.x) * s0; x1 = (b.max.y - b.min.y) * s1; x2 = (b.max.z - b.min.z) * s2; }
    const L = _tri, P = this.P, N = this.N, C = this.C, E = this.E, U = this.U, Q = this.Q, T = this.T, eigen = g.attributes.aTuv;
    for (let j = 0; j < cnt; j++) {
      const i = ix ? ix.getX(j) : j, q = j % 3 * 3; const lx = p.getX(i), ly = p.getY(i), lz = p.getZ(i); L[q] = lx * s0; L[q + 1] = ly * s1; L[q + 2] = lz * s2;
      _va.set(lx, ly, lz).applyMatrix4(m); _vb.fromBufferAttribute(n, i).applyMatrix3(_n3).normalize();
      const s = sh ? sh(_va.x, _va.y, _va.z, _vb) : 1;
      P.push(_va.x, _va.y, _va.z); N.push(_vb.x, _vb.y, _vb.z); C.push(c[0] * s, c[1] * s, c[2] * s); E.push(em || (this.fest ? -.01 : 0));
      if (T && u) U.push(lerp(T[0], T[2], u.getX(i)), lerp(T[1], T[3], u.getY(i))); else U.push(.992, .992);
      if (eigen) { Q.push(eigen.getX(i) * k, eigen.getY(i) * k, M); continue; }
      if (q === 6) { // Dreieck fertig: Fläche bestimmen und abwickeln
        const ax = L[3] - L[0], ay = L[4] - L[1], az = L[5] - L[2], bx = L[6] - L[0], by = L[7] - L[1], bz = L[8] - L[2], nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx);
        const a = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2, sw = this.faser && (a === 0 ? x2 < x1 : a === 1 ? x0 < x2 : x0 < x1) !== this.quer;
        for (let v = 0; v < 9; v += 3) { const u0 = (a === 0 ? L[v + 2] + o2 : L[v] + o0) * k, v0 = (a === 1 ? L[v + 2] + o2 : L[v + 1] + o1) * k; if (sw) Q.push(v0, u0, M); else Q.push(u0, v0, M); }
      }
    }
    if (this.tri) for (let i = Q.length - cnt * 3; i < Q.length; i += 3) { Q[i] = this.kr; Q[i + 1] = 0; }
    return this;
  }
  mat(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return _m.compose(_vc.set(x, y, z), _qa.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), V(sx, sy, sz)).clone(); }
  // Quader; Kanten sind leicht gebrochen, damit sie das Licht fangen (fase 0 = scharf)
  box(w, h, d, x, y, z, col, r = [0, 0, 0], em = 0, sh, fase) {
    const ka = fase === undefined ? this.fase : fase, b = mbGrob || ka < .012 && !G.q.detail ? 0 : Math.min(ka, Math.min(w, h, d) * .22);
    if (b > .0004 && em <= 0) return this.add(kantenBox(w, h, d, b), col, this.mat(x, y, z, r[0], r[1], r[2]), em, sh);
    return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), col, this.mat(x, y, z, r[0], r[1], r[2], w, h, d), em, sh);
  }
  cyl(rt, rb, h, x, y, z, col, r = [0, 0, 0], em = 0, seg = 10, open = false) {
    const k = rb > 0 ? rt / rb : 1; seg = mbGrob ? Math.min(seg, rb > .2 ? 10 : 6) : seg > 7 ? Math.max(seg, Math.min(28, Math.round(10 + rb * 40))) : seg; const g = prim('cyl' + k.toFixed(3) + seg + open, () => new THREE.CylinderGeometry(k, 1, 1, seg, 1, open));
    return this.add(g, col, this.mat(x, y, z, r[0], r[1], r[2], rb, h, rb), em);
  }
  cone(rad, h, x, y, z, col, r = [0, 0, 0], em = 0, seg = 8) { return this.add(seg > 7 ? prim('conr' + (mbGrob ? 7 : seg), () => new THREE.ConeGeometry(1, 1, mbGrob ? 7 : Math.max(seg, 16))) : prim('cone' + seg, () => flat(new THREE.ConeGeometry(1, 1, seg))), col, this.mat(x, y, z, r[0], r[1], r[2], rad, h, rad), em); }
  sph(rad, x, y, z, col, sc = [1, 1, 1], em = 0, seg = 10) { seg = mbGrob ? Math.min(seg, rad > .2 ? 9 : 6) : seg > 7 ? Math.max(seg, Math.min(26, Math.round(11 + rad * 50))) : seg; return this.add(prim('sph' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(4, seg * .7 | 0))), col, this.mat(x, y, z, 0, 0, 0, rad * sc[0], rad * sc[1], rad * sc[2]), em); }
  tor(rad, tube, x, y, z, col, r = [0, 0, 0], em = 0, arc = TAU) { return this.add(prim('tor' + (tube / rad).toFixed(2) + arc.toFixed(2) + mbGrob, () => new THREE.TorusGeometry(1, tube / rad, mbGrob ? 4 : 8, mbGrob ? 12 : 26, arc)), col, this.mat(x, y, z, r[0], r[1], r[2], rad, rad, rad), em); }
  // Dreiecksprisma (Giebel): Breite w (x), Höhe h, Tiefe d (z)
  prism(w, h, d, x, y, z, col, r = [0, 0, 0]) {
    const g = prim('prism', () => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); e.translate(0, 0, -.5); return e; });
    return this.add(g, col, this.mat(x, y, z, r[0], r[1], r[2], w, h, d));
  }
  beam(ax, ay, az, bx, by, bz, t, col, em = 0, t2 = t) {
    const a = V(ax, ay, az), b = V(bx, by, bz), d = b.clone().sub(a), l = d.length();
    const q = new Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), f = G.q.detail ? Math.min(this.fase, Math.min(t, t2, l) * .22) : 0; a.add(b).multiplyScalar(.5);
    if (f > .0004 && em <= 0) return this.add(kantenBox(t, l, t2, f), col, new Matrix4().compose(a, q, V(1, 1, 1)), em);
    return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), col, new Matrix4().compose(a, q, V(t, l, t2)), em);
  }
  // Viereck mit eigener Lage auf dem Stoff: vier Ecken, vier Paare in Metern; zeigt zur Seite von hin
  feld(a, b, c, d, q, col, hin) {
    const k = this.k, C = Array.isArray(col) ? col : lin(col); _va.copy(b).sub(a); _vb.copy(c).sub(a); _vc.crossVectors(_va, _vb).normalize(); let I = [0, 1, 2, 0, 2, 3]; if (hin && _vc.dot(hin) < 0) { _vc.negate(); I = [0, 2, 1, 0, 3, 2]; } const P = [a, b, c, d];
    for (const i of I) { if (!P[i]) continue; this.P.push(P[i].x, P[i].y, P[i].z); this.N.push(_vc.x, _vc.y, _vc.z); this.C.push(C[0], C[1], C[2]); this.E.push(this.fest ? -.01 : 0); this.U.push(.992, .992); if (this.tri) this.Q.push(this.kr, 0, this.M); else this.Q.push(q[i][0] * k, q[i][1] * k, this.M); }
    return this;
  }
  tri3(a, b, c, q, col, hin) { const n = this.P.length; this.feld(a, b, c, c, [...q, q[2]], col, hin); this.P.length = n + 9; this.N.length = n + 9; this.C.length = n + 9; this.Q.length = n + 9; this.E.length = n / 3 + 3; this.U.length = n / 3 * 2 + 6; return this; }
  merge(o, m) { // anderes MB einfügen
    _n3.getNormalMatrix(m);
    for (let i = 0; i < o.P.length; i += 3) {
      _va.set(o.P[i], o.P[i + 1], o.P[i + 2]).applyMatrix4(m); _vb.set(o.N[i], o.N[i + 1], o.N[i + 2]).applyMatrix3(_n3).normalize();
      this.P.push(_va.x, _va.y, _va.z); this.N.push(_vb.x, _vb.y, _vb.z);
    }
    for (const v of o.C) this.C.push(v); for (const v of o.E) this.E.push(v); for (const v of o.U) this.U.push(v); for (const v of o.Q) this.Q.push(v);
    return this;
  }
  geo() { return dicht(this, true); }
}
// Netz aus einem MB: Gleiche Ecken werden zusammengelegt, die Grafikkarte rechnet dann jede nur einmal
function dicht(B, uv) {
  const n = B.E.length, { P, N, C, E, Q, U } = B; let c = 64; while (c < n * 1.6) c <<= 1; const H = new Int32Array(c).fill(-1), I = new Uint32Array(n), K = new Uint32Array(n), t = new Float64Array(1), b = new Int32Array(t.buffer); let m = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 3; let h = 17; for (let a = 0; a < 3; a++) { t[0] = P[p + a]; h = Math.imul(h ^ b[0], 0x9E3779B1); h = Math.imul(h ^ b[1] ^ h >>> 15, 0x85EBCA6B); } h = (h ^ h >>> 13) & c - 1;
    for (; ;) {
      const j = H[h]; if (j < 0) { H[h] = m; K[m] = i; I[i] = m++; break; } const o = K[j], q = o * 3;
      if (P[q] === P[p] && P[q + 1] === P[p + 1] && P[q + 2] === P[p + 2] && E[o] === E[i] && Q[q + 2] === Q[p + 2] && Q[q] === Q[p] && Q[q + 1] === Q[p + 1] && (!uv || U[o * 2] === U[i * 2] && U[o * 2 + 1] === U[i * 2 + 1]) && Math.abs(N[q] - N[p]) + Math.abs(N[q + 1] - N[p + 1]) + Math.abs(N[q + 2] - N[p + 2]) < .03 && Math.abs(C[q] - C[p]) + Math.abs(C[q + 1] - C[p + 1]) + Math.abs(C[q + 2] - C[p + 2]) < .01) { I[i] = j; break; } h = h + 1 & c - 1;
    }
  }
  const g = new THREE.BufferGeometry(), A = (S, w) => { const a = new Float32Array(m * w); for (let i = 0; i < m; i++) for (let k = 0; k < w; k++) a[i * w + k] = S[K[i] * w + k]; return new THREE.BufferAttribute(a, w); };
  g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 3)); g.setAttribute('aEm', A(E, 1)); if (uv) g.setAttribute('uv', A(U, 2)); g.setAttribute('aT', A(Q, 3)); g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(I) : I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// Netz vergröbern: Ecken je Würfel der Kante h zusammenlegen, zusammengefallene Dreiecke weglassen. Dünne Teile bleiben dabei verbunden
function grober(g, h) {
  const { position: p, normal: n, color: c, aEm: e, aT: t } = g.attributes, I = g.index.array, ort = new Map(), eck = new Map(), O = [], W = [], Z = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.floor(x / h) + ',' + Math.floor(y / h) + ',' + Math.floor(z / h); let o = ort.get(k); if (!o) { ort.set(k, o = [0, 0, 0, 0]); O.push(o); } o[0] += x; o[1] += y; o[2] += z; o[3]++;
    const q = k + ',' + t.getZ(i) + ',' + e.getX(i); let j = eck.get(q); if (j === undefined) { eck.set(q, j = W.length); W.push({ o, n: [0, 0, 0], n0: [n.getX(i), n.getY(i), n.getZ(i)], c: [0, 0, 0], m: 0, e: e.getX(i), t: [t.getX(i), t.getY(i), t.getZ(i)] }); } const w = W[j]; w.n[0] += n.getX(i); w.n[1] += n.getY(i); w.n[2] += n.getZ(i); w.c[0] += c.getX(i); w.c[1] += c.getY(i); w.c[2] += c.getZ(i); w.m++; Z[i] = j;
  }
  const J = [], da = new Set(); for (let i = 0; i < I.length; i += 3) { let a = Z[I[i]], b = Z[I[i + 1]], d = Z[I[i + 2]]; const A = W[a].o, B = W[b].o, D = W[d].o; if (A === B || B === D || A === D) continue; if (b < a && b < d) [a, b, d] = [b, d, a]; else if (d < a && d < b) [a, b, d] = [d, a, b]; const k = a + ',' + b + ',' + d; if (da.has(k)) continue; da.add(k); J.push(a, b, d); }
  const f = new THREE.BufferGeometry(), A = (w, F) => { const a = new Float32Array(W.length * w); W.forEach((v, i) => a.set(F(v), i * w)); return new THREE.BufferAttribute(a, w); };
  f.setAttribute('position', A(3, v => [v.o[0] / v.o[3], v.o[1] / v.o[3], v.o[2] / v.o[3]])); f.setAttribute('normal', A(3, v => { const l = Math.hypot(...v.n); return l > v.m * .15 ? v.n.map(q => q / l) : v.n0; })); f.setAttribute('color', A(3, v => v.c.map(q => q / v.m))); f.setAttribute('aEm', A(1, v => [v.e])); f.setAttribute('aT', A(3, v => v.t)); f.setIndex(new THREE.BufferAttribute(new Uint16Array(J), 1)); f.computeBoundingSphere(); f.computeBoundingBox(); return f;
}
const _tri = new Float64Array(9);
function flat(g) { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; }
