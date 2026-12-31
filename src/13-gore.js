// ============================================================
//  13b Körperteile – Schnittflächen, Knochen, Fleisch als Physikobjekte
//  Kennung im Eigenleuchten: ROH = nasses Fleisch, ZW = zweite Farbe
//  (Handschuh, Haar, Stiefel), FEST = Farbe bleibt, wie sie ist
// ============================================================
const ROH = -1, ZW = -2, FEST = -3, WS = '#ffffff', N0 = [0, 0, 0];
const FLEISCH = ['#b0161c', '#c93a38', '#7f0b11', '#d6564c'], FETT = '#dcb878', KNOCHEN = '#efe3c8', MARK = '#8a241b', SEHNE = '#e4d8be', HAUTF = '#dca07c';
const OA = .27, UA = .235, OS = .37, US = .335; // Oberarm, Unterarm, Oberschenkel, Unterschenkel in Metern
const matNpc = worldMat({ gore: true });
// Röhre zwischen zwei Punkten, am Ende gerundet
const kap = (B, a, b, r0, r1, c, em = 0, seg = 7, ball = true) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-4, k = r1 / r0, q = new Quaternion().setFromUnitVectors(V(0, 1, 0), V(dx / l, dy / l, dz / l)); B.add(prim('cyl' + k.toFixed(3) + seg + false, () => new THREE.CylinderGeometry(k, 1, 1, seg, 1, false)), c, new Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V(r0, l, r0)), em); if (ball) B.sph(r1 * 1.01, b[0], b[1], b[2], c, [1, 1, 1], em, seg); return b; };
const ringG = (B, rx, rz, t, x, y, z, c, em) => B.add(prim('tor0.1010', () => new THREE.TorusGeometry(1, .1, 6, 16)), c, B.mat(x, y, z, Math.PI / 2, 0, 0, rx, rz, t * 10), em);
// ab Eckpunkt i0 alles um einen Punkt drehen
function dreh(B, i0, px, py, pz, rx, ry = 0, rz = 0) { const m = new Matrix4().makeTranslation(px, py, pz).multiply(new Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))).multiply(new Matrix4().makeTranslation(-px, -py, -pz)); _n3.getNormalMatrix(m); for (let i = i0; i < B.P.length; i += 3) { _va.set(B.P[i], B.P[i + 1], B.P[i + 2]).applyMatrix4(m); _vb.set(B.N[i], B.N[i + 1], B.N[i + 2]).applyMatrix3(_n3); B.P[i] = _va.x; B.P[i + 1] = _va.y; B.P[i + 2] = _va.z; B.N[i] = _vb.x; B.N[i + 1] = _vb.y; B.N[i + 2] = _vb.z; } }
// Zerrissener Stoff: ausgefranster Saum, mal kurz, mal lang, dazu einzelne lose Streifen
function fetzenG(B, r, y, s, n = 9, em = 0, k = 1, c1 = [.05, .045, .04], x = 0, z = 0, sz = 1, fb = [1, 1, 1]) {
  const sd = n * 3.7 + r * 91, N = Math.max(16, Math.round(n * 2.5)), H = i => { const a = i / N * TAU, p = noise2(Math.cos(a) * 1.5 + sd, Math.sin(a) * 1.5 - sd), w = noise2(Math.cos(a) * 4 + sd * 2, Math.sin(a) * 4 + 9); return r * k * (.05 + 1.15 * p * p + .50 * hash2(i % N + 3, n * 5 + 1) * w); }, farb = (v, i) => { const g = lerp(.88, .50, v * v) * (.88 + .24 * hash2(i, 7)); return v > .95 ? c1 : [g * fb[0], g * fb[1], g * fb[2]]; };
  for (const d of [1, -1]) netz(B, N, 3, (u, v) => { const i = Math.round(u * N) % N, h = H(i), a = u * TAU + v * v * (hash2(i, 31) - .5) * .30, o = 1 + v * v * (.05 + .55 * h / r) + v * .10 * (hash2(i, 13) - .3); return { p: [x + Math.cos(a) * r * o, y + s * h * v * (1 - .3 * v * Math.min(1, h / r)), z + Math.sin(a) * r * o * sz], c: farb(v, i), e: em }; }, d);
  const M = 2 + (n >> 2); for (let i = 0; i < M; i++) { const a = i * TAU / M + hash2(i, n) * 1.6, ca = Math.cos(a), sa = Math.sin(a), l = r * k * (.7 + 1.1 * hash2(i, n + 1)), w = r * (.05 + .10 * hash2(i, n + 2)), P = []; let R = r * 1.01, Y = 0, th = .25 + .6 * hash2(i, n + 3); for (let j = 0; j <= 4; j++) { P.push([R, Y]); R += Math.sin(th) * l / 4; Y += Math.cos(th) * l / 4; th += .30 + .45 * hash2(i, n + 4); } for (const d of [1, -1]) netz(B, 1, 4, (u, v) => { const [q, t] = P[Math.round(v * 4)], b = (u - .5) * 2 * w * (1 - .6 * v) + (hash2(i * 5 + (v * 4 | 0), n) - .5) * w; return { p: [x + ca * q - sa * b, y + s * t, z + (sa * q + ca * b) * sz], c: farb(v, i), e: em }; }, d, false); }
}
// Gesteppte Jacke: Wülste mit eingezogenen Nähten statt glatter Röhren
function wulst(B, y0, y1, r0, r1, n, hi = .05, sg = 12, em = 0, x = 0) {
  if (coarse) sg = Math.max(8, sg - 4); const W = coarse ? 2 : 4; netz(B, sg, n * W, (u, v) => { const a = u * TAU, w = Math.abs(Math.sin(v * n * Math.PI)), r = lerp(r0, r1, v) * (1 + hi * (Math.pow(w, .5) - .6)) * (1 + .010 * Math.sin(a * 5 + Math.floor(v * n - .001) * 2.1) * w), h = 1 - .36 * Math.pow(1 - w, 2.5); return { p: [x + Math.cos(a) * r, lerp(y0, y1, v), Math.sin(a) * r], c: [h, h, h], e: em }; }, y1 < y0 ? 1 : -1);
}
// Fläche über einem Gitter: f(u, v) liefert Ort p, Farbe c, Kennung e; um = Umlaufsinn
const mx3 = (a, b, t) => { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
function netz(B, n, m, f, um = 1, ring = true) {
  const W = ring ? n : n + 1, Q = []; for (let j = 0; j <= m; j++) for (let i = 0; i < W; i++) Q.push(f(i / n, j / m)); const at = (i, j) => Q[j * W + (ring ? (i + n) % n : clamp(i, 0, n))];
  for (let j = 0; j <= m; j++) for (let i = 0; i < W; i++) { const a = at(i - 1, j).p, b = at(i + 1, j).p, c = at(i, Math.max(0, j - 1)).p, d = at(i, Math.min(m, j + 1)).p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z), g = Q[j * W + i]; g.n = l < 1e-13 ? [0, um, 0] : [x / l * um, y / l * um, z / l * um]; }
  const P = g => { B.P.push(g.p[0], g.p[1], g.p[2]); B.N.push(g.n[0], g.n[1], g.n[2]); B.C.push(g.c[0], g.c[1], g.c[2]); B.E.push(g.e); B.U.push(.992, .992); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); for (const g of um > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) P(g); }
}
// Abrisskante bei y, Öffnung nach oben (s=1) oder unten (s=-1): eingerissene Haut, Fettschicht, einzelne Muskelbündel
// mit Bindegewebe, splitternder Röhrenknochen mit Mark, Hautlappen, Sehnen und Adern
function schnitt(B, r, y, s, o = {}) {
  const x0 = o.x || 0, z0 = o.z || 0, sz = o.sz || 1, fein = !!o.fein, len = o.len === undefined ? .7 : o.len, bn = o.bones || [[0, 0, .24]], sd = (r * 1733 | 0) % 97 + (o.sd || 0), h = (a, b) => hash2(a * 7 + 3 + sd, b * 13 + sd * 3), nz = (a, f, k) => noise2(Math.cos(a) * f + k * 7.3 + sd, Math.sin(a) * f - k * 3.1 + sd);
  const F = FLEISCH.map(lin), fett = lin(FETT), haut = lin(o.haut || HAUTF), dunkel = [.045, .002, .003], rot = lin('#8e0d12'), fas = lin('#d9a79a'), Z = [], N = fein ? 80 : 20; for (let i = 0; i < 13; i++) { const a = i < 4 ? i * TAU / 4 + h(i, 1) : (i - 4) * TAU / 9 + h(i, 1) * .5, q = i < 4 ? .2 + .1 * h(i, 2) : .55 + .16 * h(i, 2); Z.push([Math.cos(a) * q, Math.sin(a) * q, -.16 + .62 * h(i, 3) * h(i, 4) + .1 * h(i, 5), i]); }
  const rim = a => r * (.03 + .62 * Math.max(0, nz(a, 1.5, 1) - .42) + .14 * nz(a, 4.5, 2));
  netz(B, N, fein ? 24 : 7, (u, q) => { const a = u * TAU, ca = Math.cos(a), sa = Math.sin(a), R = rim(a), fi = .855 + .10 * nz(a, 2.5, 3); let hh, c, e = ROH;
    if (q > .97) { hh = R; c = mx3(haut, rot, .35 + .5 * nz(a, 6, 4)); e = FEST; } else if (q > fi) { const n = noise2(ca * q * 14 + sd, sa * q * 14); hh = R * .62 + r * (.10 * n - .02); c = mx3(mx3(fett, rot, .30 + .9 * nz(a, 4, 5) * nz(a, 9, 7)), dunkel, .35 * n); }
    else { const px = ca * q, pz = sa * q; let d1 = 9, d2 = 9, w = Z[0]; for (const z of Z) { const d = Math.hypot(px - z[0], pz - z[1]); if (d < d1) { d2 = d1; d1 = d; w = z; } else if (d < d2) d2 = d; } const g = sstep(0, .13, d2 - d1), n = noise2(px * 17 + sd, pz * 17 - sd); hh = r * (lerp(-.20, w[2] + .17 * Math.sqrt(Math.max(0, 1 - d1 * d1 * 9)), g) + .07 * (n - .5)); c = mx3(mx3(dunkel, fas, .4 * h(w[3], 7)), mx3(F[w[3] % 4], F[(w[3] + 2) % 4], n * .6), g); }
    const k = q > .9 ? 1 + (q - .9) * .5 : 1; return { p: [x0 + ca * q * r * k, y + s * hh, z0 + sa * q * r * k * sz], c, e }; }, s);
  netz(B, N, 2, (u, v) => { const a = u * TAU, hh = lerp(rim(a), -r * .06, v), k = lerp(1.05, 1.005, v) * r; return { p: [x0 + Math.cos(a) * k, y + s * hh, z0 + Math.sin(a) * k * sz], c: mx3(haut, rot, (1 - v) * .5 + .35 * nz(a, 7, 6)), e: FEST }; }, s);
  bn.forEach(([bx, bz, br], bi) => { if (!len) return; const X = x0 + bx * r, Zz = z0 + bz * r * sz, q = r * br, l = r * len * (.7 + .5 * h(bi, 8)), a0 = h(bi, 9) * TAU, el = lin(KNOCHEN), mk = lin(MARK), H = a => l * (1 + .2 * Math.cos(a - a0)) + q * (1.9 * noise2(Math.cos(a) * 3.2 + bi * 9 + sd, Math.sin(a) * 3.2 + sd) ** 2 - .2), PR = [[1.08, () => -r * .2, .9, FEST], [1, a => H(a) * .3, .5, FEST], [.98, a => H(a) * .9, .1, FEST], [.92, H, 0, FEST], [.66, a => H(a) - q * .12, .14, FEST], [.58, a => H(a) * .9 - q * .5, 1, ROH], [0, () => l * .9 - q * .4, 1, ROH]];
    netz(B, fein ? 26 : 8, 6, (u, v) => { const a = u * TAU, [w, f, b, e] = PR[Math.round(v * 6)]; return { p: [X + Math.cos(a) * q * w, y + s * f(a), Zz + Math.sin(a) * q * w], c: b === 1 ? mx3(mk, dunkel, .5 * noise2(u * 7, v * 9)) : mx3(el, rot, b * (.5 + .8 * noise2(u * 9, v * 5 + bi))), e }; }, -s); });
  const nf = o.fz === undefined ? 6 : o.fz; for (let i = 0; i < nf; i++) { // Hautlappen und Muskelstränge hängen über den Rand
    const a = i * TAU / nf + h(i, 10) * .8, ca = Math.cos(a), sa = Math.sin(a), hl = i % 3 === 0, l = r * (.5 + h(i, 11)), w = r * (hl ? .2 + .16 * h(i, 12) : .07 + .08 * h(i, 12)), S = fein ? 8 : 4, bahn = []; let R = r * (hl ? 1.03 : .55 + .35 * h(i, 14)), Y = hl ? rim(a) * .9 : r * .02, th = .3 + .5 * h(i, 15); for (let k = 0; k <= S; k++) { bahn.push([R, Y]); R += Math.sin(th) * l / S; Y += Math.cos(th) * l / S; th += (1.5 + 1.7 * h(i, 13)) / S; }
    for (const d of [1, -1]) netz(B, 2, S, (u, v) => { const [q, t] = bahn[Math.round(v * S)], b = (u - .5) * 2 * w * (1 - .75 * v * v) * (.85 + .3 * noise2(v * 6 + i, u * 3)); return { p: [x0 + ca * q - sa * b, y + s * t, z0 + (sa * q + ca * b) * sz], c: hl && d < 0 ? mx3(haut, rot, .3 + .7 * v) : mx3(F[i % 4], dunkel, .15 + .5 * v), e: hl && d < 0 ? FEST : ROH }; }, d * s, false); }
  for (let i = 0; i < (fein ? 7 : 3); i++) { const a = 1 + i * 2.1 + h(i, 16), q = r * (.25 + .45 * h(i, 17)), ad = i % 3 === 0, t = r * (ad ? .062 : .042), c = ad ? '#c4121a' : i % 3 === 1 ? SEHNE : '#cfa79c'; let P = [x0 + Math.cos(a) * q, y - s * r * .05, z0 + Math.sin(a) * q * sz], th = .15 + .5 * h(i, 18); const l = r * (ad ? .5 : .55 + .8 * h(i, 19)), S = fein ? 5 : 2; for (let k = 0; k < S; k++) { const Q = [P[0] + Math.cos(a + k * .3) * Math.sin(th) * l / S, P[1] + s * Math.cos(th) * l / S, P[2] + Math.sin(a + k * .3) * Math.sin(th) * l / S]; kap(B, P, Q, t * (1 - k * .5 / S), t * (1 - (k + 1) * .5 / S), c, ROH, fein ? 7 : 5); P = Q; th += ad ? .15 : .55; } if (ad) B.sph(t * .42, P[0], P[1] + s * t * .28, P[2], '#1c0104', [1, 1, 1], FEST, 6); }
}

// ---- Glieder, von NPC, losen Teilen und dem eigenen Körper gemeinsam benutzt ----
const gOarm = (B, y, em = 0) => { B.sph(.071, 0, y, 0, WS, [1, 1, 1], em, 10); wulst(B, y, y - OA, .069, .060, 3, .10, 11, em); };
const gUarm = (B, y, em = 0) => { B.sph(.058, 0, y, 0, WS, [1, 1, 1], em, 9); wulst(B, y, y - .195, .060, .050, 2, .10, 11, em); B.cyl(.050, .052, .036, 0, y - .205, 0, '#bdbdbd', N0, em, 10); };
function gHand(B, y, si, em, c = WS, fing = 5) { // si: -1 rechts, 1 links; Finger krümmen sich zum Körper
  const m = -si; B.cyl(.030, .036, .045, 0, y - .004, 0, c, N0, em, 8); B.sph(.041, 0, y - .052, 0, c, [.56, 1.15, 1], em, 9);
  for (let i = 0; i < 4 && i < fing; i++) { const z = .031 - i * .0205, l = [.030, .034, .032, .025][i], a = [m * .004, y - .088, z], b = [a[0] + m * Math.sin(.35) * l, a[1] - Math.cos(.35) * l, z]; kap(B, a, b, .0106, .0098, c, em, 6); kap(B, b, [b[0] + m * Math.sin(.95) * l * .85, b[1] - Math.cos(.95) * l * .85, z], .0098, .0084, c, em, 6); }
  if (fing > 4) { const b = [m * .014, y - .058, .058]; kap(B, [m * .006, y - .03, .032], b, .0125, .0112, c, em, 6); kap(B, b, [m * .022, y - .086, .064], .0112, .0095, c, em, 6); }
}
const gObein = (B, y, em = 0) => { B.sph(.094, 0, y, 0, WS, [1, .9, 1], em, 10); B.cyl(.096, .075, OS, 0, y - OS / 2, 0, WS, N0, em, 10); };
const gSchuh = (B, y, em, x = 0) => { B.cyl(.064, .068, .17, x, y - US + .055, 0, WS, N0, em, 10); ringG(B, .070, .070, .012, x, y - US + .135, 0, '#b8b8b8', em); B.box(.112, .075, .20, x, y - US - .045, .055, WS, N0, em); B.sph(.057, x, y - US - .04, .15, WS, [1, .72, .95], em, 9); B.box(.122, .024, .285, x, y - US - .083, .052, '#1a1a1c', N0, FEST); for (let i = 0; i < 4; i++) B.box(.056, .007, .010, x, y - US + .03 - i * .022, .068 + i * .014, '#e6d8b0', [.5, 0, i & 1 ? .3 : -.3], FEST); };
const gUbein = (B, y, em = 0, schuh = ZW) => { B.sph(.075, 0, y, 0, WS, [1, 1, 1], em, 9); B.cyl(.074, .062, .25, 0, y - .125, 0, WS, N0, em, 10); gSchuh(B, y, schuh); };
function gKopf(B, y, o = {}) { // Ursprung am Halsansatz
  B.sph(.175, 0, y + .16, 0, WS, [.93, 1.07, .98], 0, 16); B.sph(.10, 0, y + .065, .055, WS, [1.05, .7, .95], 0, 10); if (!o.ohneHals) B.cyl(.066, .078, .1, 0, y, 0, WS, N0, 0, 9);
  kap(B, [0, y + .185, .166], [0, y + .135, .196], .016, .026, '#f6b29c', 0, 7); for (const e of [-1, 1]) { B.sph(.034, e * .066, y + .195, .143, '#f4efe6', [1, 1.1, .62], FEST, 9); B.sph(.018, e * .066, y + .195, .160, o.tot ? '#5b6a70' : '#20344a', [1, 1.05, .5], FEST, 7); B.sph(.0085, e * .066, y + .195, .1685, '#050506', [1, 1, .4], FEST, 6); B.box(.056, .013, .016, e * .068, y + .247, .156, WS, [0, e * .3, e * -.12], ZW); B.sph(.036, e * .166, y + .16, -.005, '#f0c0a8', [.42, 1, .75], 0, 7); }
  B.sph(.183, 0, y + .205, -.03, WS, [.98, .93, .98], ZW, 14); B.box(.066, .012, .014, 0, y + .072, .148, '#9c3a34', N0, 0);
}
const gMund = B => { B.sph(.036, 0, .062, .133, '#23040a', [1, 1.25, .62], FEST, 9); B.box(.044, .009, .012, 0, .092, .150, '#f2ecd8', N0, FEST); B.sph(.019, 0, .040, .142, '#c4545a', [1, .5, .7], ROH, 7); };
const gLid = B => { for (const e of [-1, 1]) B.sph(.0375, e * .066, .195, .1425, '#e8c4b0', [1, 1.08, .66], 0, 8); };
const gHut = (B, y) => { B.sph(.19, 0, y + .24, -.012, WS, [1, .82, 1], 0, 14); B.cyl(.193, .193, .062, 0, y + .235, -.012, '#d8d8d8', N0, 0, 16); B.sph(.056, 0, y + .415, -.012, '#f6f3ea', [1, 1, 1], FEST, 9); };
function rippen(B, y, s, n = 4) { // offener Brustkorb: gebogene Rippen an der Wirbelsäule
  for (let j = 0; j < n; j++) for (const e of [-1, 1]) { let p = null; const q = .165 - j * .014, yy = y + s * j * .052; for (let k = 0; k < 7; k++) { const a = -1.45 + k * .42 * (1 - j * .05), n2 = [e * Math.cos(a) * q, yy + s * k * .009, Math.sin(a) * q * .8]; if (p) kap(B, p, n2, .0115, k === 6 ? .007 : .0115, KNOCHEN, FEST, 6, k === 6); p = n2; } }
  for (let j = 0; j < n + 1; j++) { B.box(.05, .036, .05, 0, y + s * (j * .046 - .01), -.128, KNOCHEN, [0, 0, (j % 2 - .5) * .12], FEST); B.box(.02, .024, .05, 0, y + s * (j * .046 - .01), -.166, KNOCHEN, N0, FEST); } B.sph(.12, 0, y + s * .04, -.02, FLEISCH[2], [1, .6, .8], ROH, 9); B.sph(.055, .045, y + s * .05, .03, FLEISCH[0], [1, 1.2, .9], ROH, 9);
}
function darmG(B, x, y, z, n, k = 1) { let p = [x, y, z]; for (let i = 1; i < n; i++) { const a = i * .85, q = (.03 + i * .0042) * k, b = [x + Math.cos(a) * q, y + Math.sin(i * 1.9) * .016 - i * .0008, z + Math.sin(a) * q]; kap(B, p, b, .0165, .0175, i % 5 ? '#d07a70' : '#b04a4c', ROH, 6); p = b; } }

const kn1 = { bones: [[-.34, 0, .24], [.36, .05, .2]], len: .85 }; // Elle und Speiche, Schien- und Wadenbein
const TEILE = {
  finger: { n: 'Finger', h: [.018, .036, .018], m: .1, g: B => { kap(B, [0, .012, 0], [0, -.012, .003], .0115, .0105, WS, 0, 7); kap(B, [0, -.012, .003], [0, -.034, .012], .0105, .009, WS, 0, 7); schnitt(B, .0115, .014, 1, { len: 1.1, fz: 4 }); B.sph(.0066, 0, -.030, .0195, '#ecd0c2', [.95, 1.25, .45], FEST, 8); } },
  hand: { n: 'Hand', h: [.045, .095, .06], m: .5, g: B => { gHand(B, .06, -1, 0); fetzenG(B, .038, .078, 1, 8, 0, .9); schnitt(B, .034, .076, 1, kn1); } },
  uarm: { n: 'Unterarm', h: [.06, .2, .06], m: 1.6, g: B => { gUarm(B, .15); gHand(B, .15 - UA, -1, ZW); fetzenG(B, .058, .165, 1, 9); schnitt(B, .052, .165, 1, kn1); } },
  arm: { n: 'Arm', h: [.075, .3, .09], m: 3.6, g: B => { gUarm(B, 0); gHand(B, -UA, -1, ZW); dreh(B, 0, 0, 0, 0, -.55); gOarm(B, .27); fetzenG(B, .070, .30, 1, 10, 0, 1.1); schnitt(B, .062, .30, 1, { len: .35, bones: [[0, 0, .3]] }); B.sph(.027, 0, .332, 0, KNOCHEN, [1, 1, 1], FEST, 9); } },
  ubein: { n: 'Unterschenkel', h: [.072, .23, .13], m: 4, g: B => { gUbein(B, .19); fetzenG(B, .076, .215, 1, 10); schnitt(B, .068, .215, 1, { ...kn1, len: .75 }); } },
  bein: { n: 'Bein', h: [.1, .41, .13], m: 11, g: B => { gUbein(B, 0); dreh(B, 0, 0, 0, 0, .35); gObein(B, OS); fetzenG(B, .098, OS + .03, 1, 11, 0, 1.1); schnitt(B, .088, OS + .03, 1, { len: .32, bones: [[0, 0, .27]] }); kap(B, [0, OS + .05, 0], [-.045, OS + .085, 0], .020, .018, KNOCHEN, FEST, 8); B.sph(.031, -.058, OS + .096, 0, KNOCHEN, [1, 1, 1], FEST, 9); } },
  fuss: { n: 'Stiefel mit Fuß', h: [.07, .1, .14], m: 1.6, g: B => { gSchuh(B, US + .02, 0); schnitt(B, .056, .15, 1, { ...kn1, len: .6 }); } },
  kopf: { n: 'Kopf', h: [.165, .17, .165], m: 5, re: .3, g: B => { gKopf(B, -.17, { tot: 1 }); const i = B.P.length; gMund(B); for (let k = i + 1; k < B.P.length; k += 3) B.P[k] -= .17; schnitt(B, .070, -.215, -1, { bones: [[0, -.35, .3]], len: .5 }); B.tor(.018, .007, 0, -.232, .03, '#e8c9b0', [Math.PI / 2, 0, 0], ROH); fetzenG(B, .074, -.205, -1, 8, 0, .5, [.4, .05, .04]); } },
  ober: { n: 'Oberkörper', h: [.235, .22, .18], m: 24, g: B => { wulst(B, .21, -.09, .178, .226, 3, .045, 18); B.sph(.19, 0, .21, 0, WS, [1.05, .5, .85], 0, 12); B.box(.02, .26, .01, 0, .06, .205, '#555555', [-.16, 0, 0]); fetzenG(B, .225, -.09, -1, 14, 0, .55); schnitt(B, .205, -.09, -1, { bones: [], fz: 8, sz: .9 }); rippen(B, -.10, -1, 4); for (const e of [-1, 1]) { const i = B.P.length; schnitt(B, .060, 0, 1, { len: .2 }); dreh(B, i, 0, 0, 0, 0, 0, -e * 1.45); for (let k = i; k < B.P.length; k += 3) { B.P[k] += e * .175; B.P[k + 1] += .17; } } schnitt(B, .072, .275, 1, { bones: [[0, -.35, .3]], len: .4 }); } },
  becken: { n: 'Unterleib', h: [.25, .16, .2], m: 17, g: B => { wulst(B, .11, -.11, .236, .272, 2, .04, 18); B.cyl(.255, .255, .012, 0, -.105, 0, '#6a6a6c', N0, 0, 14); fetzenG(B, .235, .10, 1, 14, 0, .55); schnitt(B, .215, .10, 1, { bones: [], fz: 8, sz: .9 }); for (let j = 0; j < 4; j++) B.box(.052, .036, .052, 0, .12 + j * .044, -.10 + j * .006, KNOCHEN, [0, 0, (j % 2 - .5) * .2], FEST); darmG(B, .04, .15, .05, 24); let p = [.12, .14, .1]; for (let i = 0; i < 9; i++) { const q = [.15 + i * .018, .13 - i * .035, .14 + Math.sin(i) * .03]; kap(B, p, q, .0165, .017, '#d07a70', ROH, 6); p = q; } for (const e of [-1, 1]) schnitt(B, .088, -.115, -1, { x: e * .115, len: .3 }); } },
  brocken: { n: 'Fleisch', h: [.085, .05, .075], m: 1.6, g: B => { for (let i = 0; i < 6; i++) B.sph(.034 + .022 * hash2(i, 1), (hash2(i, 2) - .5) * .1, (hash2(i, 3) - .5) * .04, (hash2(i, 4) - .5) * .08, FLEISCH[i % 4], [1.1, .7, 1], ROH, 8); B.sph(.032, .04, .024, .02, FETT, [1.2, .5, 1], ROH, 7); B.box(.09, .006, .07, -.01, .034, -.01, HAUTF, [.1, .4, .15], FEST); for (let i = 0; i < 3; i++) kap(B, [(i - 1) * .03, 0, .03], [(i - 1) * .05, -.02, .08 + .02 * i], .004, .002, SEHNE, ROH, 5); } },
  rippe: { n: 'Rippenstück', h: [.11, .05, .09], m: 1.8, g: B => { for (let j = 0; j < 3; j++) { let p = null; for (let k = 0; k < 6; k++) { const a = .3 + k * .42, q = [Math.cos(a) * .12, (j - 1) * .036, Math.sin(a) * .11 - .05]; if (p) kap(B, p, q, .011, k === 5 ? .006 : .011, KNOCHEN, FEST, 6, k === 5); p = q; } } for (let i = 0; i < 6; i++) B.sph(.026, Math.cos(.5 + i * .35) * .115, (hash2(i, 5) - .5) * .06, Math.sin(.5 + i * .35) * .105 - .05, FLEISCH[i % 4], [1, .8, 1], ROH, 7); } },
  knochen: { n: 'Knochen', h: [.03, .13, .03], m: .5, g: B => { B.cyl(.014, .016, .18, 0, -.02, 0, KNOCHEN, N0, FEST, 8); for (const e of [-1, 1]) B.sph(.023, e * .013, -.12, 0, KNOCHEN, [1, .9, 1], FEST, 8); for (let i = 0; i < 4; i++) B.cone(.007, .04 + .03 * hash2(i, 2), Math.cos(i * 1.6) * .009, .085, Math.sin(i * 1.6) * .009, KNOCHEN, N0, FEST, 4); B.cyl(.009, .009, .003, 0, .072, 0, MARK, N0, ROH, 7); for (let i = 0; i < 4; i++) B.sph(.017, Math.cos(i * 1.7) * .012, -.09 + i * .03, Math.sin(i * 1.7) * .012, FLEISCH[i], [1, 1.4, 1], ROH, 6); } },
  darm: { n: 'Gedärm', h: [.13, .035, .13], m: 1.4, re: .05, g: B => { darmG(B, 0, 0, 0, 30, .95); B.sph(.045, .02, 0, 0, FLEISCH[0], [1, .5, 1], ROH, 8); } },
  auge: { n: 'Auge', h: [.02, .02, .02], m: .05, re: .5, shape: 0, g: B => { B.sph(.022, 0, 0, 0, '#f6f1e6', [1, 1, 1], FEST, 12); B.sph(.0118, 0, 0, .0135, '#2f6b9a', [1, 1, .8], FEST, 9); B.sph(.006, 0, 0, .0205, '#050506', [1, 1, .6], FEST, 7); let p = [0, 0, -.019]; for (let i = 0; i < 4; i++) { const q = [Math.sin(i) * .006, -i * .004, -.03 - i * .012]; kap(B, p, q, .004, .003, FLEISCH[i % 2], ROH, 5); p = q; } } },
  hut: { n: 'Mütze', h: [.17, .11, .17], m: .2, float: 3, g: B => gHut(B, -.29) },
  dienst: { n: 'Dienstmütze', h: [.17, .07, .17], m: .2, float: 3, g: B => gDienst(B, -.29) },
};
const gDienst = (B, y) => { B.cyl(.21, .18, .09, 0, y + .32, 0, '#14306a', N0, FEST, 16); B.cyl(.184, .184, .06, 0, y + .255, 0, '#0b1c40', N0, FEST, 16); B.box(.2, .015, .12, 0, y + .235, .18, '#08080a', [.25, 0, 0], FEST); B.sph(.022, 0, y + .30, .195, '#e8b90e', [1, 1, .4], FEST, 6); };

// Batch mit Wundwerten je Exemplar: iG = Blut, Ruß, Zufall, Glut; iH = zweite Farbe
const gAttr = (geo, cap) => { const a = geo.getAttribute('iG'), h = geo.getAttribute('iH'), na = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), nh = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); if (a) { na.array.set(a.array.subarray(0, Math.min(a.array.length, cap * 4))); nh.array.set(h.array.subarray(0, Math.min(h.array.length, cap * 3))); } na.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iG', na); geo.setAttribute('iH', nh); };
class GBatch extends Batch {
  mk(cap) { super.mk(cap); gAttr(this.geo, cap); }
  wund(i, b, r, s, g) { const a = this.geo.getAttribute('iG'); a.setXYZW(i, b, r, s, g); a.needsUpdate = true; }
  zwei(i, c) { const a = this.geo.getAttribute('iH'); a.setXYZ(i, c[0], c[1], c[2]); a.needsUpdate = true; }
}
const NIX = V(0, 0, 0);
const Teile = {
  L: [], max: coarse ? 48 : 150, b: {}, n: 0,
  batch(k) { return this.b[k] || (this.b[k] = new GBatch((() => { const B = new MB(); TEILE[k].g(B); return B.geo(); })(), matNpc, 12)); },
  // o: c Farbe, c2 zweite Farbe, q Drehung, von Name, blut, char, trail
  neu(k, x, y, z, vx, vy, vz, o = {}) {
    if (this.L.length >= this.max) { const a = this.L.find(t => t.body !== T_.grab && !t.eigen && t.body.sleep) || this.L.find(t => t.body !== T_.grab && !t.eigen); if (a) a.remove(); else return null; } const t = new Teil(k, x, y, z, vx, vy, vz, o); this.L.push(t); this.n++; return t;
  },
  tick(dt) { for (const t of [...this.L]) t.tick(dt); },
  clear() { for (const t of [...this.L]) t.remove(); },
};
class Teil {
  constructor(k, x, y, z, vx, vy, vz, o) {
    const d = TEILE[k]; this.k = k; this.isTeil = true; this.state = 'idle'; this.half = d.h; this.def = { id: 'teil', name: (o.von === 'Du' ? (k === 'hand' || k === 'hut' ? 'Deine ' : 'Dein ') : o.von ? (/[sxzß]$/.test(o.von) ? o.von + '’ ' : o.von + 's ') : '') + d.n, hidden: true, worth: 0, half: d.h, mass: d.m }; this.eigen = !!o.eigen; this.seite = o.seite; this.t = 0; this.nT = 0; this.tr = o.trail === undefined ? 1 : o.trail; this.sd = Math.random(); this.bl = o.blut === undefined ? .5 : o.blut; this.ch = o.char || 0; this.gl = o.glut || 0;
    const b = this.body = PH.add(new Body({ x, y, z, hx: d.h[0], hy: d.h[1], hz: d.h[2], mass: Math.max(.35, d.m), q: o.q || new Quaternion().setFromEuler(_e.set(rnd(TAU), rnd(TAU), rnd(TAU))), fr: .75, re: d.re === undefined ? .12 : d.re, float: d.float || 1.3 })); b.ent = this; b.vx = vx; b.vy = vy; b.vz = vz; const w = 14 / (1 + d.m * .16); b.wx = rnd(-w, w); b.wy = rnd(-w, w); b.wz = rnd(-w, w); b.groupT = G.t + .3; b.group = 9e5 + (o.gr || 0);
    this.b = Teile.batch(k); this.slot = this.b.alloc(); const c = o.c || [1, 1, 1]; this.b.tint(this.slot, c[0], c[1], c[2]); this.b.zwei(this.slot, o.c2 || [.05, .05, .06]); this.faerben(); this.b.put(this.slot, b);
  }
  faerben() { this.b.wund(this.slot, this.bl, this.ch, this.sd, this.gl); }
  get trocken() { return this.k === 'hut' || this.k === 'dienst'; }
  tick(dt) {
    const b = this.body; this.t += dt; if (b.moved) { b.moved = false; this.b.put(this.slot, b, this.unsicht ? NIX : ONE); } if (this.gl > 0) { this.gl = Math.max(0, this.gl - dt * .09); if ((this.gT = (this.gT || 0) - dt) < 0) { this.gT = .15; this.faerben(); } if (Math.random() < dt * 5 * this.gl) emitM(b.x, b.y + .05, b.z, rnd(-.1, .1), .5, rnd(-.1, .1), rnd(1.5, 3), .06, .5, .3, .3, .32, .35, 0, .6, .6); }
    if (this.trocken) return; const v = Math.hypot(b.vx, b.vy, b.vz); if (!b.sleep && v > 1.6 && this.t < 7 && this.tr > 0) { this.nT -= dt * v * this.tr; if (this.nT < 0) { this.nT = .32; const n = this.half[1] > .15 ? 3 : 1; for (let i = 0; i < n; i++) { b.local(0, this.half[1] * .9, 0, _tp); Blut.drop(_tp.x, _tp.y, _tp.z, b.vx * .55 + rnd(-.8, .8), b.vy * .55 + rnd(-.5, 1), b.vz * .55 + rnd(-.8, .8), rnd(.006, .017)); } } }
    if (!this.lag && b.sleep) { this.lag = true; if (this.half[1] > .06 || this.half[0] > .07) Blut.lache(b.x, b.y, b.z, clamp(.10 + Math.cbrt(TEILE[this.k].m) * .13, .12, .5), 9, b); }
  }
  auf(c) { // Aufschlag
    if (this.trocken) return; const s = c.speed; if (s < 1.5 || G.t < (this.aT || 0)) return; this.aT = G.t + .14; const m = TEILE[this.k].m; Snd.play(this.k === 'knochen' ? 'knack' : 'matsch', { pos: c, gain: clamp(s * .07, .08, .7) * clamp(.4 + m * .06, .4, 1.1), ref: 6, rate: clamp(1.35 - m * .02, .75, 1.35) }); if (this.t > 60) return; const b = this.body, dx = c.x - b.x, dy = c.y - b.y, dz = c.z - b.z, l = Math.hypot(dx, dy, dz) || 1, h = PH.ray(b.x, b.y, b.z, dx / l, dy / l, dz / l, .9, b), r = clamp(.07 + s * .014 + Math.cbrt(m) * .06, .08, .5); if (h && h.y > WATER && (!h.body || h.body.fixed)) { if (Math.abs(h.ny) > .7) Blut.decal(Math.random() * 6 | 0, h.x, h.y, h.z, h.nx, h.ny, h.nz, rnd(TAU), r, r, .9, .1, 420, 0, h.body); else Blut.decal(10 + (Math.random() * 2 | 0), h.x, h.y - r * .4, h.z, h.nx, h.ny, h.nz, 0, r * 1.1, r * 1.6, 1, 4, 420, 2, h.body); } if (s > 3.5) Blut.spritz(c.x, c.y + .04, c.z, 0, 1, 0, Math.min(10, 2 + s), 1 + s * .16, .9, .010);
  }
  heat(k) { if (this.ch < 1) { this.ch = Math.min(1, this.ch + k * .5); this.gl = Math.min(1, this.gl + k * .5); this.faerben(); } }
  blast(f, p) { const k = f * p; if (k < .05) return; this.ch = Math.min(1, this.ch + k * .3); this.lag = false; this.faerben(); if (k > .8 && TEILE[this.k].m > 1.3 && this.k !== 'brocken' && !this.eigen) this.platzen(); }
  platzen() { const b = this.body, x = b.x, y = b.y + .1, z = b.z, n = TEILE[this.k].m > 9 ? 4 : 2; this.remove(); for (let i = 0; i < n; i++) Teile.neu(pick(['brocken', 'brocken', 'knochen', 'rippe']), x + rnd(-.1, .1), y, z + rnd(-.1, .1), rnd(-5, 5), rnd(3, 9), rnd(-5, 5), { blut: 1 }); Blut.nebel(x, y, z, .7); Blut.spritz(x, y, z, 0, 1, 0, 24, 6, 1); Snd.play('matsch', { pos: { x, y, z }, gain: .8, ref: 8, rate: .8 }); }
  loose() { } hurt() { }
  remove() { if (this.gone) return; this.gone = true; if (T_.grab === this.body) T_.grab = null; if (!this.body.dead) PH.remove(this.body); this.b.release(this.slot); const i = Teile.L.indexOf(this); if (i >= 0) Teile.L.splice(i, 1); }
}
