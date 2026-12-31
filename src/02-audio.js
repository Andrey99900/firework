// ============================================================
//  02 Klang – alles wird beim Start berechnet, keine Tondateien
// ============================================================
const SR = 44100;
const nzb = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; return a; };
// Biquad-Filter: 0 = Tiefpass, 1 = Hochpass, 2 = Bandpass; Frequenz darf von f0 nach f1 gleiten
function biq(x, type, f0, q = .707, f1 = f0) {
  const n = x.length, y = new Float32Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 63) === 0 && (i === 0 || f1 !== f0)) {
      const f = Math.min(f0 * Math.pow(f1 / f0, i / n), SR * .45), w = TAU * f / SR, c = Math.cos(w), s = Math.sin(w) / (2 * q), a0 = 1 + s;
      if (type === 0) { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (type === 1) { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = s / a0; b1 = 0; b2 = -b0; }
      a1 = -2 * c / a0; a2 = (1 - s) / a0;
    }
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const sec = d => d * SR | 0;
function norm(x, p = .95) { let m = 1e-6; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } const k = p / m; for (let i = 0; i < x.length; i++) x[i] *= k; return x; }
function fadeEnd(x, d = .02) { const n = Math.min(sec(d), x.length); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }
function addTo(o, x, g = 1, at = 0) { for (let i = 0; i < x.length && i + at < o.length; i++) o[i + at] += x[i] * g; return o; }
// nahtlose Schleife: Ende in den Anfang überblenden
function loopify(x, d = .3) { const f = sec(d), n = x.length - f, o = x.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); } return o; }

const SFX = {
  // Explosionsknall: scharfer Riss + Körper + Tiefbass + rollendes Grollen
  boom(d, body, sub, crack, rumble, k = 1.6) {
    const n = sec(d), o = new Float32Array(n), c = biq(nzb(n), 1, 1100), b = biq(nzb(n), 0, body, .8, body * .2), r = biq(biq(nzb(n), 0, 190), 0, 120);
    let ph = 0, mod = .5, goal = .5;
    for (let i = 0; i < n; i++) {
      const t = i / SR; ph += TAU * sub * (1 + 2.2 * Math.exp(-t / .035)) / SR;
      if ((i & 2047) === 0) goal = .15 + Math.random() * .85; mod += (goal - mod) * .0009;
      o[i] = Math.tanh(k * (c[i] * Math.exp(-t / .011) * crack + b[i] * Math.exp(-t / (d * .13)) * 2.4 + Math.sin(ph) * Math.exp(-t / (d * .16)) * 1.15 + r[i] * rumble * 9 * mod * Math.min(1, t / .12) * Math.exp(-t / (d * .32))));
    }
    return fadeEnd(norm(o), .15);
  },
  crackle(d, count, f = 3600, tight = 1) {
    const o = new Float32Array(sec(d + .1));
    for (let j = 0; j < count; j++) {
      const u = Math.pow(Math.random(), tight), at = sec(u * d), len = sec(rnd(.002, .012)), g = rnd(.25, 1) * (1 - u * .6), ff = f * rnd(.5, 1.7); let l = 0;
      for (let i = 0; i < len * 5 && at + i < o.length; i++) { const e = Math.exp(-i / len) * g, w = Math.random() * 2 - 1; l += (w - l) * Math.min(1, ff / 9000); o[at + i] += (w - l * .4) * e; }
    }
    return norm(o);
  },
  thump() {
    const n = sec(.55), o = new Float32Array(n), a = biq(nzb(n), 0, 900, .7, 140), h = biq(nzb(n), 2, 480, .8); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * (48 + 130 * Math.exp(-t / .03)) / SR; o[i] = Math.tanh(1.8 * (Math.sin(ph) * Math.exp(-t / .1) + a[i] * Math.exp(-t / .07) * 1.5 + h[i] * Math.exp(-t / .03))); }
    return fadeEnd(norm(o));
  },
  whistle(d, f0, f1) {
    const n = sec(d), o = new Float32Array(n), air = biq(nzb(n), 2, 3400, 1.2); let p = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, u = t / d, f = lerp(f0, f1, u * u) * (1 + .05 * Math.sin(TAU * 31 * t) + .04 * Math.sin(TAU * 7 * t)); p += TAU * f / SR; o[i] = (Math.sin(p) + .45 * Math.sin(2 * p + .4) + .3 * Math.sin(3 * p) + air[i] * .7) * Math.min(1, t / .03) * (1 - sstep(.82, 1, u)); }
    return norm(o, .8);
  },
  hiss(d) { const n = sec(d), o = biq(biq(nzb(n), 1, 700), 0, 7000, .7, 2600), l = biq(nzb(n), 0, 260); for (let i = 0; i < n; i++) { const u = i / n; o[i] = (o[i] + l[i] * 3) * Math.min(1, u * 14) * Math.pow(1 - u, 1.3); } return norm(o, .8); },
  jet(d) { const n = sec(d), o = biq(nzb(n), 0, 1100), l = biq(nzb(n), 0, 130), h = biq(nzb(n), 1, 2500); for (let i = 0; i < n; i++) o[i] = Math.tanh(2 * (o[i] + l[i] * 5 + h[i] * .25)); return loopify(norm(o, .8)); },
  fuse(d) { const n = sec(d), o = biq(nzb(n), 1, 3200), c = SFX.crackle(d, 90, 5200); for (let i = 0; i < n; i++) o[i] = o[i] * (.28 + .12 * Math.sin(i / SR * 41)) + (c[i] || 0) * .8; return loopify(norm(o, .7)); },
  fountain(d) { const n = sec(d), o = biq(biq(nzb(n), 1, 900), 0, 6500), l = biq(nzb(n), 0, 300), c = SFX.crackle(d, 260, 4200); for (let i = 0; i < n; i++) o[i] = o[i] * .5 + l[i] * .8 + (c[i] || 0) * .55; return loopify(norm(o, .8)); },
  fire(d) { const n = sec(d), l = biq(nzb(n), 0, 320), m = biq(nzb(n), 2, 700, .6), c = SFX.crackle(d, 70, 2600); let a = .5, g = .5; for (let i = 0; i < n; i++) { if ((i & 4095) === 0) g = rnd(.3, 1); a += (g - a) * .0006; l[i] = l[i] * 2.4 * a + m[i] * .35 * a + (c[i] || 0) * .7; } return loopify(norm(l, .8)); },
  wind(d) { const n = sec(d), a = biq(nzb(n), 0, 420), b = biq(nzb(n), 2, 900, 2.5); for (let i = 0; i < n; i++) { const u = i / n * TAU; a[i] = a[i] * (.6 + .35 * Math.sin(u * 2)) + b[i] * .12 * (1 + Math.sin(u * 3 + 1)); } return loopify(norm(a, .7), 1); },
  glass(d, cnt = 16) {
    const n = sec(d), o = new Float32Array(n), h = biq(nzb(n), 1, 4200);
    for (let i = 0; i < n; i++) o[i] = h[i] * Math.exp(-i / SR / .04) * 1.2;
    for (let j = 0; j < cnt; j++) { const at = sec(Math.random() ** 2 * d * .6), f = rnd(2200, 9000), dc = rnd(.03, .18), g = rnd(.1, .5); for (let i = 0; i + at < n; i++) { const t = i / SR; if (t > dc * 6) break; o[i + at] += Math.sin(TAU * f * t) * Math.exp(-t / dc) * g; } }
    return fadeEnd(norm(o));
  },
  modal(d, fs, dc, click = .6) { // angeschlagener Körper (Holz, Metall, Glocke)
    const n = sec(d), o = new Float32Array(n), c = biq(nzb(sec(.03)), 0, 3500);
    fs.forEach(([f, g, k = 1]) => { for (let i = 0; i < n; i++) { const t = i / SR; o[i] += Math.sin(TAU * f * t) * Math.exp(-t / (dc * k)) * g; } });
    for (let i = 0; i < c.length; i++) o[i] += c[i] * click * (1 - i / c.length);
    return fadeEnd(norm(o));
  },
  thud(d) { const n = sec(d), a = biq(nzb(n), 0, 420, .7, 90), s = biq(nzb(n), 2, 1700, .8); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = a[i] * Math.exp(-t / .07) * 2 + s[i] * Math.exp(-t / .05) * .25; } return fadeEnd(norm(a)); },
  splash(d) { const n = sec(d), a = biq(nzb(n), 2, 900, .6, 420), h = biq(nzb(n), 1, 2200); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = (a[i] * 2 + h[i] * .4) * Math.min(1, t / .015) * Math.exp(-t / (d * .22)); } return fadeEnd(norm(a)); },
  step() { const n = sec(.2), o = new Float32Array(n), s = biq(nzb(n), 2, 2300, .7), g = SFX.crackle(.13, 26, 3000); for (let i = 0; i < n; i++) { const u = i / n; o[i] = s[i] * Math.sin(Math.PI * Math.min(1, u * 1.4)) ** 2 * .6 + (g[i] || 0) * .7; } return fadeEnd(norm(biq(o, 0, 4200), .8)); },
  alarm(kind) {
    const d = kind ? 1.0 : 1.2, n = sec(d), o = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, f = kind ? (t % .5 < .25 ? 1180 : 880) : lerp(620, 1500, (t * 2.5) % 1); p += TAU * f / SR; o[i] = Math.tanh(3 * Math.sin(p)) * (kind ? ((t % .25) < .21 ? 1 : 0) : 1); }
    return norm(biq(o, 0, 3800), .6);
  },
  siren() { const n = sec(1.6), o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = t < .8 ? 435 : 580; p += TAU * f / SR; o[i] = Math.sin(p) + .5 * Math.sin(2 * p) + .35 * Math.sin(3 * p) + .2 * Math.sin(5 * p); } return norm(o, .6); },
  // Stimmen: Sägezahn-Chor durch Vokalfilter
  choir(d, voices, lo, hi, glide, formA, formB, amp) {
    const n = sec(d), raw = new Float32Array(n);
    for (let v = 0; v < voices; v++) {
      const f0 = lo * Math.pow(hi / lo, Math.random()), st = sec(rnd(.35) * d * .6), len = Math.min(n - st, sec(d * rnd(.5, .9))), vib = rnd(4, 6.5), g = rnd(.5, 1); let p = Math.random();
      for (let i = 0; i < len; i++) { const u = i / len, f = f0 * glide(u) * (1 + .012 * Math.sin(TAU * vib * i / SR + v)); p += f / SR; if (p > 1) p -= 1; raw[st + i] += (2 * p - 1) * g * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .6; }
    }
    const o = new Float32Array(n);
    formA.forEach((f, j) => addTo(o, biq(raw, 2, f, [5, 7, 9][j], formB[j]), [1, .8, .4][j]));
    const air = biq(nzb(n), 2, 1500, .6); for (let i = 0; i < n; i++) o[i] = (o[i] + air[i] * .12) * (amp ? amp(i / n) : 1);
    return fadeEnd(norm(o, .85), .1);
  },
  claps(d, rate) { const o = new Float32Array(sec(d)); for (let j = 0; j < d * rate; j++) { const at = sec(Math.random() * d), f = rnd(900, 2100), L = sec(.03), c = biq(nzb(L), 2, f, 1.4); for (let i = 0; i < L && at + i < o.length; i++) o[at + i] += c[i] * Math.exp(-i / SR / .008) * rnd(.4, 1); } for (let i = 0; i < o.length; i++) o[i] *= Math.sin(Math.PI * i / o.length) ** .5; return norm(o, .7); },
};

const BUF = {};   // Name → [Float32Array | AudioBuffer]
const SOUND_JOBS = [
  ['boomS', () => [0, 1, 2].map(i => SFX.boom(1.2, 1500 + i * 300, 74 - i * 6, 1.6, .5))],
  ['boomM', () => [0, 1, 2].map(i => SFX.boom(2.2, 1000 + i * 180, 56 - i * 5, 1.2, .9))],
  ['boomL', () => [0, 1].map(i => SFX.boom(3.8, 700 + i * 120, 42 - i * 4, 1, 1.4, 2.2))],
  ['nuke', () => [SFX.boom(9, 420, 27, .9, 2.4, 3)]],
  ['salute', () => [0, 1, 2].map(() => SFX.boom(1.5, 3600, 95, 3.4, .6, 2.6))],
  ['pop', () => [0, 1, 2, 3].map(() => SFX.boom(.28, 4200, 190, 2.6, 0, 2))],
  ['crackle', () => [0, 1, 2].map(i => SFX.crackle(1.5 + i * .3, 210, 3400, .8))],
  ['sizzle', () => [SFX.crackle(2.6, 900, 5600, .7), SFX.crackle(2.2, 700, 4800, .7)]],
  ['thump', () => [0, 1, 2].map(() => SFX.thump())],
  ['whistle', () => [SFX.whistle(1.5, 2100, 3900), SFX.whistle(1.3, 3300, 1700), SFX.whistle(1.7, 1700, 3000)]],
  ['hiss', () => [SFX.hiss(1.5), SFX.hiss(1.1)]],
  ['jet', () => [SFX.jet(2.4)]], ['fuse', () => [SFX.fuse(1.8)]], ['fountain', () => [SFX.fountain(2.6)]], ['fire', () => [SFX.fire(3.4)]], ['wind', () => [SFX.wind(8)]],
  ['glass', () => [SFX.glass(1), SFX.glass(1.3, 26), SFX.glass(.7, 9)]],
  ['wood', () => [SFX.modal(.35, [[190, 1], [430, .6], [910, .35], [1530, .2]], .04, 1.2), SFX.modal(.4, [[150, 1], [370, .7], [760, .4]], .05, 1.4), SFX.modal(.3, [[260, 1], [590, .6], [1210, .3]], .03, 1.1)]],
  ['metal', () => [SFX.modal(1.1, [[310, .8], [517, .7], [843, .6], [1290, .5], [2110, .35], [3370, .2]], .22, 1), SFX.modal(.8, [[220, 1], [391, .8], [712, .5], [1480, .4]], .14, 1.2)]],
  ['thud', () => [SFX.thud(.4), SFX.thud(.5)]], ['splash', () => [SFX.splash(1.4)]],
  ['step', () => [0, 1, 2, 3].map(() => SFX.step())],
  ['alarm', () => [SFX.alarm(0), SFX.alarm(1)]], ['siren', () => [SFX.siren()]],
  ['bell', () => [SFX.modal(6, [[98, .55, 1.6], [196, 1, 1.2], [233, .5, .8], [294, .35, .6], [392, .6, .6], [523, .3, .35], [588, .25, .3], [784, .2, .22], [1046, .12, .15]], 1.6, .5)]],
  ['ooh', () => [SFX.choir(2.6, 26, 130, 380, u => 1 + .32 * Math.sin(Math.PI * Math.min(1, u * 1.25)), [420, 820, 2500], [520, 900, 2500]), SFX.choir(2.3, 22, 140, 400, u => 1.3 - .3 * u, [700, 1150, 2600], [560, 950, 2500])]],
  ['cheer', () => { const a = SFX.choir(3.2, 34, 150, 460, u => 1 + .22 * Math.sin(Math.PI * u * 1.6), [430, 1900, 2700], [780, 1250, 2700]); addTo(a, SFX.claps(3.2, 55), .45); return [norm(a)]; }],
  ['yelp', () => [[290, .8], [370, .65], [230, .9], [330, .5]].map(([f, d]) => SFX.choir(d, 1, f, f * 1.01, u => 1 + .75 * Math.sin(Math.PI * Math.min(1, u * 1.5)) - .2 * u, [760, 1250, 2700], [700, 1100, 2600]))],
  ['click', () => [SFX.modal(.09, [[1250, 1], [2100, .4]], .012, .4)]], ['ok', () => [SFX.modal(.5, [[880, 1], [1318, .8], [1760, .3]], .11, .1)]],
  ['drone', () => { const n = sec(4), o = new Float32Array(n), h = biq(nzb(n), 2, 240, 3); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.sin(TAU * 41.25 * t) + .7 * Math.sin(TAU * 43 * t) + .5 * Math.sin(TAU * 82.5 * t + Math.sin(TAU * .5 * t) * 3) + h[i]; } return [loopify(norm(o), .5)]; }],
];

const Snd = {
  ctx: null, bus: null, voices: 0, lx: 0, ly: 0, lz: 0, rx: 1, rz: 0, fx: 0, fz: -1, loops: new Set(), delayK: 1, duck: 1,
  // Der Audiokontext darf erst nach einer Nutzeraktion starten
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.deaf = c.createBiquadFilter(); this.deaf.type = 'lowpass'; this.deaf.frequency.value = 20000;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 9; comp.attack.value = .002; comp.release.value = .22;
    this.bus = c.createGain(); this.verb = c.createGain(); this.musicBus = c.createGain();
    const cv = c.createConvolver(); cv.normalize = true; cv.buffer = this.impulse(c);
    const vg = c.createGain(); vg.gain.value = .9;
    this.verb.connect(cv); cv.connect(vg); vg.connect(this.deaf); this.bus.connect(this.deaf); this.deaf.connect(this.master); this.musicBus.connect(this.master); this.master.connect(comp); comp.connect(c.destination);
    for (const k in BUF) BUF[k] = BUF[k].map(a => { if (!(a instanceof Float32Array)) return a; const b = c.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); return b; });
    this.volume(); if (c.state === 'suspended') c.resume().catch(() => {});
    this.windL = this.play('wind', { loop: true, gain: .16, flat: true });
  },
  impulse(c) { // Talhall: einzelne Bergechos plus dichter Nachhall
    const n = c.sampleRate * 4 | 0, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let l = 0;
      for (let i = 0; i < n; i++) { const t = i / c.sampleRate, w = Math.random() * 2 - 1; l += (w - l) * lerp(.5, .06, Math.min(1, t / 2.2)); d[i] = l * Math.exp(-t * 1.5) * Math.min(1, t / .05) * .5; }
      [[.31, .5], [.55, .36], [.83, .3], [1.24, .22], [1.7, .15]].forEach(([t, g]) => { const s = (t + ch * .023) * c.sampleRate | 0; let q = 0; for (let i = 0; i < 2600; i++) { q += ((Math.random() * 2 - 1) - q) * .22; d[s + i] += q * g * Math.exp(-i / 700) * 1.6; } });
    }
    return b;
  },
  volume() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(SET.vol * SET.vol * 1.15, t, .05); this.musicBus.gain.setTargetAtTime(SET.music * .9, t, .05); this.bus.gain.setTargetAtTime(this.duck, t, .2); this.verb.gain.setTargetAtTime(this.duck * .8, t, .2); },
  listen(cam) { const e = cam.matrixWorld.elements; this.lx = e[12]; this.ly = e[13]; this.lz = e[14]; const l = Math.hypot(e[0], e[2]) || 1; this.rx = e[0] / l; this.rz = e[2] / l; this.fx = -e[8]; this.fz = -e[10]; },
  // o: pos {x,y,z}, gain, rate, ref (Entfernung mit voller Lautstärke), loop, flat (ohne Raumklang)
  play(name, o = {}) {
    const c = this.ctx, list = BUF[name]; if (!c || !list || c.state !== 'running' && !o.loop) return null;
    const buf = o.v !== undefined ? list[o.v % list.length] : pick(list); if (buf instanceof Float32Array) return null;
    let g = o.gain === undefined ? 1 : o.gain, d = 0, pan = 0, cut = 20000;
    if (!o.flat && o.pos) {
      const dx = o.pos.x - this.lx, dy = o.pos.y - this.ly, dz = o.pos.z - this.lz; d = Math.hypot(dx, dy, dz);
      const ref = o.ref || 14; g *= d < ref ? 1 : Math.pow(ref / d, .82); pan = d > .4 ? clamp((dx * this.rx + dz * this.rz) / Math.max(d, 3), -1, 1) * .85 : 0;
      cut = clamp(21000 * Math.exp(-d / 150), 420, 20000); if ((dx * this.fx + dz * this.fz) < 0) cut *= .72;
    }
    if (g < .004 || (!o.loop && this.voices > 70 && g < .25) || this.voices > 110) return null;
    const pitch = G.scale < .98 ? Math.pow(Math.max(G.scale, .05), .55) : 1, s = c.createBufferSource(); s.buffer = buf; s.loop = !!o.loop;
    s.playbackRate.value = (o.rate || 1) * pitch * (o.loop ? 1 : rnd(.95, 1.05));
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .3;
    const a = c.createGain(); a.gain.value = g; const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan;
    s.connect(f); f.connect(a); a.connect(p); p.connect(this.bus);
    if (!o.dry) { const w = c.createGain(); w.gain.value = o.flat ? .1 : clamp(.25 + d / 170, .25, 1); a.connect(w); w.connect(this.verb); }
    const at = c.currentTime + (o.flat ? 0 : d / 343 * this.delayK / Math.max(G.scale, .25)) + (o.at || 0);
    s.start(at, o.off || 0); this.voices++;
    const h = { s, a, p, f, o, g, rate: o.rate || 1, on: true, stop: (t = .12) => { if (!h.on) return; h.on = false; this.loops.delete(h); try { a.gain.setTargetAtTime(0, c.currentTime, t / 3); s.stop(c.currentTime + t * 2 + .05); } catch (e) { /* schon aus */ } } };
    s.onended = () => { this.voices--; h.on = false; this.loops.delete(h); };
    if (o.loop) this.loops.add(h);
    return h;
  },
  tick() { // Schleifen im Raum mitführen
    if (!this.ctx) return; const t = this.ctx.currentTime, pitch = G.scale < .98 ? Math.pow(Math.max(G.scale, .05), .55) : 1;
    for (const h of this.loops) {
      if (h.o.flat) continue; const q = h.o.pos; if (!q) continue;
      const dx = q.x - this.lx, dy = q.y - this.ly, dz = q.z - this.lz, d = Math.hypot(dx, dy, dz), ref = h.o.ref || 6;
      h.a.gain.setTargetAtTime(h.g0 !== undefined ? h.g0 : (h.o.gain === undefined ? 1 : h.o.gain) * (d < ref ? 1 : Math.pow(ref / d, 1.15)), t, .06);
      if (h.p.pan) h.p.pan.setTargetAtTime(d > .4 ? clamp((dx * this.rx + dz * this.rz) / Math.max(d, 3), -1, 1) * .85 : 0, t, .06);
      h.f.frequency.setTargetAtTime(clamp(20000 * Math.exp(-d / 110), 400, 20000), t, .08); h.s.playbackRate.setTargetAtTime(h.rate * pitch, t, .08);
    }
  },
  // Ohren zu nach nahem Knall
  deafen(k) {
    if (!this.ctx || k < .12) return; const c = this.ctx, t = c.currentTime, f = this.deaf.frequency; k = Math.min(1, k);
    f.cancelScheduledValues(t); f.setValueAtTime(lerp(6000, 380, k), t); f.exponentialRampToValueAtTime(20000, t + 1 + k * 3.2);
    if (k > .45) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 3350; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.02 * k, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 2.7); }
  },
  ui(n = 'click', g = .25) { this.play(n, { flat: true, gain: g, dry: true }); },
};
async function buildSounds(progress) {
  for (let i = 0; i < SOUND_JOBS.length; i++) { const [k, f] = SOUND_JOBS[i]; BUF[k] = f(); if ((i & 3) === 3) { progress(i / SOUND_JOBS.length); await nextFrame(); } }
}
document.addEventListener('visibilitychange', () => { if (!Snd.ctx) return; if (document.hidden) Snd.ctx.suspend(); else Snd.ctx.resume().catch(() => {}); });
