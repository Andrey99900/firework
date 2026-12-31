// ============================================================
//  12b Vorgärten – Wege, Einfahrten, Beete, Hecken und Zäune vor jedem Haus
// ============================================================
// Lage je Haus: u längs der Front, v nach vorn. Tiefe = Strecke bis zum Gehweg
function gartenMass(h) {
  const L = local2(h.x, h.z, h.ry); let t = 0; for (let v = h.d / 2; v < h.d / 2 + 9; v += .05) { const p = L(0, v); if (strasse(p[0], p[1]) < 2.0) { t = v; break; } } const j = Math.abs(h.x * 3.7 + h.z * 1.3 | 0);
  return { L, t, j, zufahrt: t && !h.shop && h.w < 11.2 ? h.w / 2 + 1.95 : 0, art: h.shop || !t ? -1 : [0, 1, 0, 2, 1, 0, 3][j % 7] };
}
const Gaerten = {
  build() { // feste Teile: ein Netz je Straßenseite, wird von Kratern mit ausgeschnitten
    const teile = new Map(), R = seeded(61); for (const h of Houses) {
      const g = h.garten = gartenMass(h), key = (h.x < 0 ? 'l' : 'r') + (h.z > 80 ? 's' : h.z > 14 ? 'm' : 'n'); if (!teile.has(key)) teile.set(key, new MB(.004)); const B = teile.get(key), m = new Matrix4().makeRotationY(h.ry).setPosition(h.x, 0, h.z), T = new MB(.004), f = h.d / 2, du = h.doorU || 0; Maske.kahl(h.x, h.z, h.w + .5, h.d + .5, h.ry);
      const kahl = (u, v, w, d) => { const p = g.L(u, v); Maske.kahl(p[0], p[1], w, d, h.ry); }; if (h.shop) { if (g.t) { const p = (g.t + f) / 2; T.st('platten').box(h.w, .05, g.t - f + .05, 0, .0, p, [.92, .90, .87], [0, 0, 0], 0, undefined, 0); kahl(0, p, h.w, g.t - f + .1); } B.merge(T, m); continue; }
      const v1 = g.t || f + 3.2, l = v1 - f - 1.1; T.st('platten'); for (let i = 0, n = Math.max(1, Math.round(l / .62)); i < n; i++) T.box(1.16 + rndR(R, -.02, .02), .06, l / n - .025, du + rndR(R, -.012, .012), .002 + rndR(R, 0, .006), f + 1.15 + (i + .5) * l / n, [.94, .92, .88].map(v => v * rndR(R, .88, 1.08)), [0, rndR(R, -.012, .012), 0]); kahl(du, f + 1.1 + l / 2, 1.24, l + .1);
      if (g.zufahrt) { const u = g.zufahrt, a = v1, b = f - 6.6, c = [[.80, .78, .74], [.86, .70, .60], [.72, .72, .74]][g.j % 3]; T.st('pflaster').feld(V(u - 1.4, .012, b), V(u + 1.4, .012, b), V(u + 1.4, .012, a), V(u - 1.4, .012, a), [[0, 0], [2.8, 0], [2.8, a - b], [0, a - b]], c, V(0, 1, 0)); T.st('beton'); for (const e of [-1.44, 1.44]) T.box(.08, .10, a - b, u + e, .0, (a + b) / 2, [.50, .49, .47]); kahl(u, (a + b) / 2, 3.0, a - b); }
      // Blumenbeete an der Hauswand
      for (const e of [-1, 1]) { const x0 = e > 0 ? du + 1.15 : -h.w / 2 + .1, x1 = e > 0 ? h.w / 2 - .1 : du - 1.15; if (x1 - x0 < .7) continue; const c = (x0 + x1) / 2, w = x1 - x0; T.st('erde').box(w, .07, .52, c, .012, f + .33, [.9, .85, .8], [0, 0, 0], 0, undefined, .03); T.st('stein'); for (let i = 0, n = w / .24 | 0; i < n; i++) T.box(w / n - .015, .09, .07, x0 + (i + .5) * w / n, .02, f + .62, [.52, .49, .44].map(v => v * rndR(R, .8, 1.15)), [rndR(R, -.1, .1), rndR(R, -.12, .12), 0]); kahl(c, f + .34, w, .66);
        const F = pick2(R, [[[.80, .04, .05], [.72, .03, .10]], [[.86, .58, .04], [.85, .40, .03]], [[.80, .78, .75], [.78, .55, .66]], [[.30, .10, .52], [.45, .20, .62]]]), n = w * [10, 22, 34][G.q.detail] | 0; blattHaufen(T, n * 2, () => [V(x0 + .1 + R() * (w - .2), .05 + R() * .16, f + .14 + R() * .36), V(R() - .5, 1.1, .5 + R() * .4)], .11, LAUBF, R); g.blumen = g.blumen || []; for (let i = 0; i < n / 5; i++) g.blumen.push([V(x0 + .1 + R() * (w - .2), .22 + R() * .13, f + .16 + R() * .34).applyMatrix4(m), F[R() * 2 | 0], R() * 6]); }
      B.merge(T, m); }
    this.boden = [...teile.values()].map(B => { const m = new THREE.Mesh(B.geo(), matLiegt); m.castShadow = false; scene.add(m); return m; });
    // Blüten nur im Sommer, daher eigenes Netz
    { const B = new MB(0), up = V(0, 1, 0), Rr = seeded(62); B.st('glatt'); for (const h of Houses) for (const [p, c, a] of h.garten.blumen || []) { const s = .035 + Rr() * .02, n = V(Rr() - .5, 1.6, Rr() - .5).normalize(), t = V(1, 0, 0).addScaledVector(n, -n.x).normalize(), b = V().crossVectors(n, t); for (let i = 0; i < 5; i++) { const q = a + i * TAU / 5, d = t.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)), e = t.clone().multiplyScalar(Math.cos(q + 1.57)).addScaledVector(b, Math.sin(q + 1.57)); B.feld(p, p.clone().addScaledVector(d, s * .62).addScaledVector(e, s * .42), p.clone().addScaledVector(d, s * 1.15).addScaledVector(n, -.006), p.clone().addScaledVector(d, s * .62).addScaledVector(e, -s * .42), [[0, 0], [.02, 0], [.02, .02], [0, .02]], c, up); } B.tri3(p.clone().addScaledVector(t, -.010).addScaledVector(n, .004), p.clone().addScaledVector(t, .010).addScaledVector(n, .004), p.clone().addScaledVector(b, .014).addScaledVector(n, .004), [[0, 0], [.02, 0], [0, .02]], [.80, .50, .04], up); }
      this.blueten = new THREE.Mesh(B.geo(), matLiegt); scene.add(this.blueten); }
  },
};
function gartenSachen(W) { // was kaputtgehen kann
  const w = winter(); let nA = 0; for (const h of Houses) {
    const g = h.garten; if (!g) continue; const { L, t, j, art } = g, S = (id, u, v, r = 0, o) => { const p = L(u, v); return spawn(id, p[0], groundH(p[0], p[1]), p[1], h.ry + r, o ? { ...W, ...o } : W); }, f = h.d / 2, du = h.doorU || 0, nah = Math.hypot(h.x, h.z - 20) < 112;
    if (h.shop) { if (t > f + 1) for (const e of [-1, 1]) S('rosen', e * (h.w / 2 - .5), f + .55, j); continue; } if (!t) { S('busch', -h.w / 2 + .8, f + .7); S('busch', h.w / 2 - .8, f + .7, 1); continue; }
    if (nah) { // Einfassung zum Gehweg, Lücken für Weg und Einfahrt
      const id = art === 0 ? 'hecke' : art === 1 ? 'zaun' : null, v = t - .42, x0 = -h.w / 2 - .7, x1 = g.zufahrt ? g.zufahrt - 1.75 : h.w / 2 + .7; if (id) for (const [a, b] of [[x0, du - .85], [du + .85, x1]]) { const n = Math.floor((b - a + .35) / 2.0); for (let i = 0; i < n; i++) S(id, a + (b - a - n * 2.0) / 2 + 1 + i * 2.0, v); if (id === 'zaun') continue; }
      else if (art === 2) for (let u = x0 + .4; u < x1; u += 1.35) { if (Math.abs(u - du) > 1.1) S((u * 3 | 0) & 1 ? 'rosen' : 'busch', u, v - .1, u); }
      S('postkasten', du - .95, t - .22, 0, { tint: [[.03, .09, .06], [.55, .55, .54], [.30, .02, .02], [.03, .03, .035], [.05, .12, .24]][j % 5] }); }
    if (j % 3 !== 1) S('busch', h.w / 2 - .7, f + 1.15, j); if (j % 4 === 0) S('rosen', du - 1.35, f + .95, j);
    if (j % 3 === 0) S('tonne', g.zufahrt ? g.zufahrt - 1.7 : h.w / 2 + .5, f - 1.2, 0); if (j % 4 === 1) S('zwerg', du + 1.55, f + 1.0, .2); if (w && j % 4 === 2) S('schneemann', h.w / 2 - 1.6, f + 1.8, .3);
    if (g.zufahrt && j % 5 !== 2 && nA < 15) { const v = j % 9 === 4; nA++; S(v ? 'bulli' : 'auto', g.zufahrt, f - 1.6 - (j % 3) * .5, j % 2 ? Math.PI : 0, { tint: v ? BULLIS[j % 3] : LACKE[j % 9] }); }
  }
}
