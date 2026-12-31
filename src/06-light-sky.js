// ============================================================
//  06 Licht und Himmel
// ============================================================
const hemi = new THREE.HemisphereLight(0x223355, 0x0b0d14, 1); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xaec6ff, .5); scene.add(moon, moon.target);
const flashSun = new THREE.DirectionalLight(0xffffff, 0); scene.add(flashSun, flashSun.target);
const MOON_DIR = V(-.42, .52, -.81).normalize();
const skyDir = MOON_DIR.clone();

const LM = {
  list: [], pts: [], cur: [], fx: 0, fz: 0, moonT: 0, burst: null,
  build() {
    for (const p of this.pts) scene.remove(p); this.pts = [];
    for (let i = 0; i < G.q.lights; i++) { const p = new THREE.PointLight(0xffffff, 0, 0, 2); scene.add(p); this.pts.push(p); }
    const s = G.q.shadow; for (const [l, ext] of [[moon, 95], [flashSun, 80]]) {
      l.castShadow = s > 0; const c = l.shadow; if (c.map) { c.map.dispose(); c.map = null; } c.mapSize.set(Math.max(512, s), Math.max(512, s)); c.camera.left = c.camera.bottom = -ext; c.camera.right = c.camera.top = ext; c.camera.near = 1; c.camera.far = 420; c.camera.updateProjectionMatrix(); c.bias = -.0006; c.normalBias = .06; c.autoUpdate = false; c.needsUpdate = true;
    }
    renderer.shadowMap.enabled = s > 0;
  },
  // o: x,y,z,c,I (Stärke), life, tau, soft (Radius), kind 'burst' | 'flash' | 'on'
  add(x, y, z, c, I, life, kind = 'burst', soft = 2, tau = .12) { const l = { x, y, z, c, I, life, kind, soft: soft * soft, tau, t0: G.t, on: true, cur: 0, sd: Math.random() * 9 }; this.list.push(l); return l; },
  tick(dt) {
    const T = G.t, cam = camera.matrixWorld.elements, cx = cam[12], cy = cam[13], cz = cam[14]; let gl = U.uGlow.value.set(0, 0, 0), load = 0;
    this.list = this.list.filter(l => l.on && (l.kind === 'on' || T - l.t0 < l.life));
    for (const l of this.list) {
      const t = T - l.t0;
      if (l.follow) l.follow(l);
      if (l.kind === 'burst') { const f = Math.max(0, 1 - t / l.life); l.cur = t < 0 ? 0 : l.I * (2.1 * Math.exp(-t / .075) + Math.pow(f, 1.7) * (.9 + .1 * Math.sin(T * 43 + l.sd))); }
      else if (l.kind === 'flash') l.cur = t < 0 ? 0 : l.I * Math.exp(-t / l.tau);
      else l.cur = l.I * (.8 + .13 * Math.sin(T * 31 + l.sd * 5) + .1 * Math.sin(T * 17.3 + l.sd) + .07 * Math.sin(T * 53 + l.sd * 2));
      const d2 = (l.x - cx) ** 2 + (l.y - cy) ** 2 + (l.z - cz) ** 2, e = l.cur / (d2 + 260); l.w = e; load += e;
      const g = l.cur / (d2 + 5200) * .0026; gl.x += l.c[0] * g; gl.y += l.c[1] * g; gl.z += l.c[2] * g;
    }
    const L = this.list.filter(l => l.cur > .02).sort((a, b) => b.w - a.w);
    for (let i = 0; i < NL; i++) { const l = L[i], p = U.uLP.value[i], c = U.uLC.value[i]; if (l) { p.set(l.x, l.y, l.z, l.soft + .6); c.set(l.c[0] * l.cur, l.c[1] * l.cur, l.c[2] * l.cur); } else { p.set(0, -999, 0, 1); c.set(0, 0, 0); } }
    // hellstes Licht am Himmel wirft Schatten
    let b = null; if (G.q.shadow) for (const l of L) if (l.y > 9 && l.cur / ((l.x - cx) ** 2 + l.y * l.y + (l.z - cz) ** 2) > .02) { b = l; break; }
    const look = camera.getWorldDirection(_va), fx = cx + look.x * 32, fz = cz + look.z * 32;
    if (b) { const d = _vb.set(b.x - fx, b.y, b.z - fz), r2 = d.lengthSq(); d.normalize(); flashSun.position.set(fx, 0, fz).addScaledVector(d, 170); flashSun.target.position.set(fx, 0, fz); flashSun.target.updateMatrixWorld(); flashSun.intensity = b.cur / Math.max(r2, 160); flashSun.color.setRGB(b.c[0], b.c[1], b.c[2]); flashSun.shadow.needsUpdate = true; }
    else if (flashSun.intensity) { flashSun.intensity = 0; }
    let k = 0; for (const l of L) { if (l === b) continue; if (k >= this.pts.length) break; const p = this.pts[k++]; p.position.set(l.x, Math.max(l.y, .4), l.z); p.color.setRGB(l.c[0], l.c[1], l.c[2]); p.intensity = Math.min(l.cur, 90000); }
    for (; k < this.pts.length; k++) this.pts[k].intensity = 0;
    // Mond-/Sonnenschatten nur gelegentlich neu rechnen
    this.moonT -= dt; if (G.q.shadow && (this.moonT <= 0 || Math.hypot(fx - this.fx, fz - this.fz) > 9)) { this.moonT = PH.active > 0 ? .09 : .5; this.fx = fx; this.fz = fz; moon.target.position.set(fx, 0, fz); moon.position.set(fx, 0, fz).addScaledVector(skyDir, 190); moon.target.updateMatrixWorld(); moon.shadow.needsUpdate = true; }
    FXV.load = damp(FXV.load, load, load > FXV.load ? 12 : 2.2, dt); FXV.expo = ENV.expo / (1 + Math.min(FXV.load, 8) * .055);
  },
};

// Tageszeiten
const TIMES = {
  nacht:      { name: 'Nacht', top: [.0020, .0042, .0140], hor: [.0085, .0140, .0340], sky: [.085, .135, .31], gnd: [.035, .045, .08], hemi: 1.0, sun: [.58, .73, 1], sunI: .66, amb: [.016, .023, .05], star: 1, lamp: 1, expo: 1.3, bloom: [.55, 1.6], fog: .0019, dir: [-.42, .52, -.81] },
  daemmerung: { name: 'Dämmerung', top: [.022, .036, .115], hor: [.30, .125, .085], sky: [.30, .30, .52], gnd: [.16, .12, .13], hemi: 1.7, sun: [1, .52, .32], sunI: 1.15, amb: [.10, .085, .12], star: .35, lamp: .9, expo: 1.1, bloom: [.7, 1.9], fog: .0019, dir: [-.86, .17, -.42] },
  tag:        { name: 'Tag', top: [.11, .25, .62], hor: [.52, .66, .84], sky: [.62, .76, 1], gnd: [.55, .55, .58], hemi: 2.3, sun: [1, .93, .8], sunI: 3.3, amb: [.5, .56, .66], star: 0, lamp: .12, expo: .84, bloom: [1.3, 3], fog: .0010, dir: [-.45, .55, .6] },
};
const ENV = { expo: 1.2, lamp: 1, cur: null };
const mSky = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: Object.assign({ uTop: { value: V() }, uHor: { value: V() }, uStar: { value: 1 }, uMoonD: { value: skyDir }, uSunC: { value: V(1, 1, 1) }, uDayK: { value: 0 }, uAur: { value: 0 } }, { uT: U.uT, uLP: U.uLP, uLC: U.uLC, uGlow: U.uGlow }),
  vertexShader: 'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vec4 p=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: GLSL_NOISE + `
  varying vec3 vP;uniform vec3 uTop,uHor,uMoonD,uSunC,uGlow;uniform float uStar,uT,uDayK,uAur;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];
  void main(){
    vec3 d=normalize(vP);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(clamp(y*1.7,0.,1.),.55));
    vec2 q=d.xz/(y+.22);float cl=smoothstep(.46,.86,fb2(q*1.15+uT*.0035))*smoothstep(.02,.22,y);
    if(uStar>.01){ // Sterne in drei Größen
      vec3 s=d*190.;vec3 i=floor(s);float h=h21(i.xy+i.z*37.1);vec3 f=fract(s)-.5;float tw=.7+.3*sin(uT*(1.+h*4.)+h*90.);
      float mw=exp(-pow(dot(d,normalize(vec3(.55,.35,.75)))*3.2,2.));float st=smoothstep(.985-mw*.012,1.,h)*smoothstep(.45,.0,length(f))*tw;
      vec3 sc=mix(vec3(1.,.8,.6),vec3(.6,.78,1.),h21(i.yz));c+=sc*st*uStar*1.15*(1.-cl)*smoothstep(.0,.18,y);
      c+=vec3(.05,.06,.1)*mw*uStar*.30*(.5+fb2(d.xy*7.+d.z*5.))*smoothstep(.0,.4,y);
    }
    float m=dot(d,uMoonD);vec3 halo=uSunC*(pow(max(m,0.),900.)*.5+pow(max(m,0.),42.)*.05+pow(max(m,0.),7.)*.018);
    if(uDayK<.5){float r=acos(clamp(m,-1.,1.));float disk=smoothstep(.0245,.0232,r);vec3 a=normalize(cross(uMoonD,vec3(0,1,0))),b=cross(a,uMoonD);vec2 mp=vec2(dot(d,a),dot(d,b))*70.;c=mix(c,vec3(1.,.96,.86)*(1.25-.75*smoothstep(.42,.7,fb2(mp*1.4+3.))),disk*smoothstep(-.02,.06,d.y));c+=halo;}
    else c+=uSunC*(pow(max(m,0.),2400.)*30.+pow(max(m,0.),60.)*.35+pow(max(m,0.),6.)*.12);
    c=mix(c,mix(uHor*.8,vec3(.9),uDayK)*(.55+.9*uDayK),cl*mix(.42,.6,uDayK));
    if(uAur>.01&&d.y>.02){vec3 A=vec3(0.);for(int i=0;i<5;i++){float fi=float(i);vec2 p=d.xz/(d.y+.12)*(1.+fi*.055);p.x+=vn2(p*.7+uT*.02)*1.6;float w=vn2(vec2(p.x*1.7+uT*.03,p.y*.45));float band=pow(1.-abs(w-.5)*2.,14.);float ray=.55+.45*vn2(vec2(p.x*16.,uT*.35+fi));A+=mix(vec3(.05,1.,.42),vec3(.55,.12,1.),fi/4.)*band*ray;}c+=A*.16*uAur*smoothstep(.02,.25,d.y)*(1.-smoothstep(.62,.95,d.y));}
    // Leuchten der Atmosphäre um jede Explosion
    vec3 g=vec3(0.);for(int i=0;i<${NL};i++){vec3 l=uLP[i].xyz-cameraPosition;float r2=dot(l,l);float k=dot(d,l)/sqrt(r2);float e=1./(r2+900.);g+=uLC[i]*e*(exp((k-1.)*46.)*.030+exp((k-1.)*7.)*.0085)*(1.+cl*3.2);}
    c+=g;c=mix(c,uHor+uGlow,exp(-max(d.y,0.)*13.)*.75);
    gl_FragColor=vec4(c,1.);}`,
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mSky); skyMesh.scale.setScalar(2000); skyMesh.frustumCulled = false; skyMesh.renderOrder = -5; scene.add(skyMesh);

const envHooks = [];
function setTime(name) {
  const e = TIMES[name] || TIMES.nacht; SET.time = TIMES[name] ? name : 'nacht'; ENV.cur = e; ENV.expo = e.expo; ENV.lamp = e.lamp; mBright.uniforms.uTh.value.set(...e.bloom);
  const s = mSky.uniforms; s.uTop.value.set(...e.top); s.uHor.value.set(...e.hor); s.uStar.value = e.star; s.uDayK.value = name === 'tag' ? 1 : 0; s.uSunC.value.set(...e.sun); s.uAur.value = SET.aurora && name !== 'tag' ? 1 : 0;
  skyDir.set(...e.dir).normalize(); hemi.color.setRGB(...e.sky); hemi.groundColor.setRGB(...e.gnd); hemi.intensity = e.hemi; moon.color.setRGB(...e.sun); moon.intensity = e.sunI;
  U.uFogC.value.setRGB(...e.hor); U.uFogD.value = e.fog; U.uAmb.value.set(...e.amb); U.uSnowA.value = name === 'tag' ? .5 : 1; LM.moonT = 0; for (const f of envHooks) f(e, name);
}
