// ============================================================
//  07f Formen – gewölbte Körper aus Abstandsfunktionen (Karosserien,
//  Hände, Köpfe): f(x, y, z) < 0 heißt innen. Daraus wird ein glattes Netz
// ============================================================
const sMin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, sMax = (a, b, k) => -sMin(-a, -b, k);
// Weicher geschlossener Umriss durch Punkte [u, v]; ein drittes Feld 1 macht dort eine Ecke
function umriss(P, n = 5) {
  const O = [], m = P.length, w = i => P[(i + m) % m]; for (let i = 0; i < m; i++) { const b = w(i), c = w(i + 1), a = b[2] ? b : w(i - 1), d = c[2] ? c : w(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); O.push([f(0), f(1)]); } } return O;
}
function flaeche(Q) { // Abstand zu einem Vieleck in der Ebene, innen negativ
  const n = Q.length, X = Float64Array.from(Q, q => q[0]), Y = Float64Array.from(Q, q => q[1]); return (u, v) => { let d = 1e9, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = X[j] - X[i], ey = Y[j] - Y[i], wx = u - X[i], wy = v - Y[i]; let t = (wx * ex + wy * ey) / (ex * ex + ey * ey); t = t < 0 ? 0 : t > 1 ? 1 : t; const bx = wx - ex * t, by = wy - ey * t, q = bx * bx + by * by; if (q < d) d = q; const c1 = v >= Y[i], c2 = v < Y[j], c3 = ex * wy > ey * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s; } return s * Math.sqrt(d); };
}
const spiegelU = P => [...P, ...P.filter(p => p[0] > 1e-4).reverse().map(p => [-p[0], p[1], p[2]])]; // halber Umriss → ganzer
const _gr = V(); function gefaelle(f, x, y, z, e, o = _gr) { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e); return o.set(a - b - c + d, -a - b + c + d, -a + b - c + d).multiplyScalar(.25 / e); }
// Netz über f im Kasten lo–hi mit Kantenlänge h. o.kanten: Funktionen, an deren Nulllinie das Netz saubere Kanten bekommt.
// o.saum: [Wand, Höhe] für waagerecht abgeschnittene Stoffe, der Saum liegt dann als glatter Ring genau auf der Schnittkante
// o.farbe(x, y, z, B): wählt je Dreieck den Stoff und liefert die Farbe (null = Loch), o.ton(x, y, z, nx, ny, nz): Faktor je Eckpunkt
function form(B, f, lo, hi, h, o) {
  lo = lo.map(v => v - h); hi = hi.map(v => v + h); // eine Zelle Luft, sonst fehlen in groben Stufen Flächen am Rand des Kastens
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, F = new Float32Array(nx * ny * nz).fill(9), S = 4, g = V(), K = o.kanten || [], SA = o.saum || [];
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { if (Math.abs(f(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h)) > h * 4.4) { const s = f(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h) < 0 ? -9 : 9; for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[(c * ny + b) * nx + a] = s; continue; } for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[(c * ny + b) * nx + a] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], R = [], co = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], C = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1, i >> 1 & 1, i >> 2]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = (k * ny + j) * nx + i; let m = 0; for (let c = 0; c < 8; c++) if (F[q + co[c]] < 0) m |= 1 << c; if (!m || m === 255) continue; let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of ED) if ((m >> a & 1) !== (m >> b & 1)) { const u = F[q + co[a]], v = F[q + co[b]], t = u / (u - v), A = C[a], E = C[b]; x += A[0] + (E[0] - A[0]) * t; y += A[1] + (E[1] - A[1]) * t; z += A[2] + (E[2] - A[2]) * t; n++; }
    x = lo[0] + (i + x / n) * h; y = lo[1] + (j + y / n) * h; z = lo[2] + (k + z / n) * h; const e = h * .06, auf = (fn, st = 1) => { const d = fn(x, y, z); gefaelle(fn, x, y, z, e, g); const l = Math.max(g.lengthSq(), .25), s = clamp(d / l, -h, h) * st; x -= g.x * s; y -= g.y * s; z -= g.z * s; };
    let sa = 0; for (let w = 0; w < SA.length && !sa; w++) {
      const [wand, yh] = SA[w], hoch = (a, b) => yh.call ? yh(a, b) : yh, xa = lo[0] + i * h, za = lo[2] + k * h, Y = hoch(xa + h / 2, za + h / 2); if (Y < lo[1] + j * h || Y >= lo[1] + (j + 1) * h) continue;
      const W = [[xa, za], [xa + h, za], [xa + h, za + h], [xa, za + h]].map(p => [p[0], p[1], wand(p[0], Y, p[1])]); let a = 0, c = 0, n = 0; for (let r = 0; r < 4; r++) { const p = W[r], q = W[r + 1 & 3]; if (p[2] < 0 === q[2] < 0) continue; const t = p[2] / (p[2] - q[2]); a += lerp(p[0], q[0], t); c += lerp(p[1], q[1], t); n++; } if (!n) continue;
      a /= n; c /= n; for (let r = 0; r < 3; r++) { const d = wand(a, Y, c), gx = (wand(a + e, Y, c) - wand(a - e, Y, c)) / (2 * e), gz = (wand(a, Y, c + e) - wand(a, Y, c - e)) / (2 * e), l = Math.max(gx * gx + gz * gz, .25); a -= gx * d / l; c -= gz * d / l; } x = a; z = c; y = hoch(a, c); sa = w + 1;
    }
    let kn = sa ? K.length + sa : 0; if (!sa) { auf(f); auf(f); } if (!sa) for (let w = 0; w < K.length; w++) { // auf die nächste Grenzlinie ziehen: entlang der Oberfläche, nicht hinein
      const x0 = x, y0 = y, z0 = z; let d = K[w](x, y, z); if (Math.abs(d) > h * .75) continue; let ok = true; for (let r = 0; r < 4; r++) { gefaelle(f, x, y, z, h * .3, g).normalize(); const nx0 = g.x, ny0 = g.y, nz0 = g.z; gefaelle(K[w], x, y, z, e, g); const q0 = g.x * nx0 + g.y * ny0 + g.z * nz0, tx = g.x - nx0 * q0, ty = g.y - ny0 * q0, tz = g.z - nz0 * q0, l = tx * tx + ty * ty + tz * tz; if (l < .02 || !r && Math.abs(d) / Math.sqrt(l) > h * .62) { ok = false; break; } x -= tx * d / l; y -= ty * d / l; z -= tz * d / l; auf(f); d = K[w](x, y, z); }
      if (!ok || Math.hypot(x - x0, y - y0, z - z0) > h * 1.1) { x = x0; y = y0; z = z0; } else { kn = w + 1; break; } }
    gefaelle(f, x, y, z, h * .22, g); const l = g.length(); id[q] = P.length / 3; P.push(x, y, z); N.push(g.x / l, g.y / l, g.z / l); R.push(sa || l < (o.falte || .9) ? -1 - kn : kn);
  }
  const E = B.E, p = [0, 0, 0], tri = (a, b, c) => {
    const x = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3, col = o.farbe(x, y, z, B); if (!col) return; const M = B.M, kk = B.k, em = B.fest ? -.01 : B.em || 0, ab = o.ton;
    for (const v of [a, b, c]) { const X = P[v * 3], Y = P[v * 3 + 1], Z = P[v * 3 + 2]; let n0 = N[v * 3], n1 = N[v * 3 + 1], n2 = N[v * 3 + 2]; if (R[v] < 0) { gefaelle(f, lerp(X, x, .42), lerp(Y, y, .42), lerp(Z, z, .42), h * .1, g).normalize(); n0 = g.x; n1 = g.y; n2 = g.z; } const s = ab ? ab(X, Y, Z, n0, n1, n2) : 1; B.P.push(X, Y, Z); B.N.push(n0, n1, n2); if (s.length) B.C.push(col[0] * s[0], col[1] * s[1], col[2] * s[2]); else B.C.push(col[0] * s, col[1] * s, col[2] * s); E.push(em); B.U.push(.992, .992); const ax = Math.abs(n0), ay = Math.abs(n1), az = Math.abs(n2); if (B.tri) B.Q.push(B.kr, 0, M); else if (ax > ay && ax > az) B.Q.push(Z * kk, Y * kk, M); else if (ay > az) B.Q.push(X * kk, Z * kk, M); else B.Q.push(X * kk, Y * kk, M); }
  }, d2 = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2, kn = i => R[i] < 0 ? -1 - R[i] : R[i];
  const quad = (a, b, c, d, um) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const ac = kn(a) && kn(a) === kn(c), bd = kn(b) && kn(b) === kn(d); let s = d2(a, c) <= d2(b, d); if (ac !== bd) s = ac; if (s) { if (um) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } } else if (um) { tri(a, d, b); tri(b, d, c); } else { tri(a, b, d); tri(b, c, d); } };
  const sx = 1, sy = nx, sz = nx * ny; for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = (k * ny + j) * nx + i, a = F[q] < 0;
    if (a !== F[q + sx] < 0) quad(id[q - sy - sz], id[q - sz], id[q], id[q - sy], !a); if (a !== F[q + sy] < 0) quad(id[q - sx - sz], id[q - sx], id[q], id[q - sz], !a); if (a !== F[q + sz] < 0) quad(id[q - sx - sy], id[q - sy], id[q], id[q - sx], !a); }
  return B;
}
function strahl(f, x, y, z, dx, dy, dz, max = 4) { let t = 0; for (let i = 0; i < 90; i++) { const d = f(x + dx * t, y + dy * t, z + dz * t); if (d < .0004) return V(x + dx * t, y + dy * t, z + dz * t); t += Math.max(d * .8, .0004); if (t > max) return null; } return V(x + dx * t, y + dy * t, z + dz * t); }
// Schmales Band auf der Oberfläche (Fugen, Zierleisten): Punkte werden aus Richtung d auf die Form geworfen
function faden(B, f, pts, d, b, col, he = .0012, schritt = .05) {
  const L = [], g = V(), t = V(), s = V(); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], c = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) / schritt)); for (let k = i ? 1 : 0; k <= n; k++) { const u = k / n, q = strahl(f, lerp(a[0], c[0], u), lerp(a[1], c[1], u), lerp(a[2], c[2], u), d[0], d[1], d[2]); if (q) L.push(q); } }
  let A = null; for (let i = 0; i < L.length; i++) { const p = L[i]; gefaelle(f, p.x, p.y, p.z, .004, g).normalize(); t.copy(L[Math.min(L.length - 1, i + 1)]).sub(L[Math.max(0, i - 1)]).normalize(); s.crossVectors(g, t).normalize(); const Q = [p.clone().addScaledVector(s, b / 2).addScaledVector(g, he), p.clone().addScaledVector(s, -b / 2).addScaledVector(g, he)]; if (A) B.feld(A[0], A[1], Q[1], Q[0], [[0, 0], [b, 0], [b, .05], [0, .05]], col, g.clone()); A = Q; } return B;
}
// Drehteil um die x-Achse: Umriss aus [x, r]
function drehteil(P, seg = 28) { if (mbGrob) seg = Math.max(7, Math.round(seg * .4)); const pts = P.map(p => new THREE.Vector2(Math.max(p[1], 1e-4), p[0])), g = new THREE.LatheGeometry(pts, seg); g.rotateZ(-Math.PI / 2); return g; }

// ---- Räder: Reifen mit Flanke und Profil, Alufelge mit Speichen, Bremsscheibe ----
function rad(B, x, y, z, r, s, art, grob) {
  if (grob) { const m = new Matrix4().makeScale(s * r / .31, r / .31, r / .31).setPosition(x, y, z); B.fest = true; B.st('glatt').add(drehteil([[-.09, .15], [-.092, .30], [0, .311], [.092, .30], [.085, .20]].reverse(), 12), [.022, .022, .023], m); B.st('metall', 2).add(drehteil([[.085, .20], [.07, .0]].reverse(), 12), art ? [.62, .62, .62] : [.24, .245, .255], m); B.fest = false; return; }
  const m = new Matrix4().makeScale(s * r / .31, r / .31, r / .31).setPosition(x, y, z), hi = G.q.detail > 0, SI = art ? [.62, .62, .62] : [.50, .51, .53]; B.fest = true; B.st('glatt').add(drehteil([[-.09, .19], [-.098, .235], [-.092, .285], [-.075, .305], [-.03, .311], [.03, .311], [.075, .305], [.092, .285], [.098, .235], [.09, .205], [.075, .200]].reverse(), hi ? 26 : 16), [.022, .022, .023], m);
  B.st('metall', 2); if (art) { B.add(drehteil([[.078, .200], [.085, .185], [.062, .165], [.070, .10], [.100, .07], [.108, .0]].reverse(), 24), SI, m); }
  else { B.add(drehteil([[.080, .203], [.088, .196], [.080, .184], [-.02, .176]].reverse(), 22), SI, m); for (let i = 0; i < 5; i++) for (const e of [-.13, .13]) { const a = i / 5 * TAU + e, a2 = i / 5 * TAU + e * 2.1, p = (q, l) => [.066 - (l > .1 ? .0 : -.008), Math.cos(q) * l, Math.sin(q) * l], u = V(...p(a, .035)).applyMatrix4(m), v = V(...p(a2, .186)).applyMatrix4(m), d = v.clone().sub(u), l = d.length(), q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(V(s, 0, 0), d.clone().normalize(), V(s, 0, 0).cross(d).normalize())); B.add(kantenBox(.022, l, .026, hi ? .005 : .0001), SI, new Matrix4().compose(u.add(v).multiplyScalar(.5), q, V(1, 1, 1))); } B.add(drehteil([[.075, .048], [.084, .036], [.086, 0]].reverse(), 14), SI, m); B.add(drehteil([[.0, .15], [.004, .148], [.004, .06]].reverse(), 20), [.30, .30, .31], m); }
  B.st('glatt').add(drehteil([[-.03, .19], [-.028, 0]].reverse(), 14), [.010, .010, .011], m); B.fest = false;
}
