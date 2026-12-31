// ============================================================
//  13a Blut – Tropfen, Flecken, Lachen, Spuren, Spritzer auf der Linse
//  Tropfen fliegen auf der Grafikkarte und bleiben als Fleck liegen.
//  Flecken multiplizieren den Untergrund: Schnee, Pflaster und Wände
//  behalten dadurch ihr Licht und ihre Schatten.
// ============================================================
const blutAn = () => SET.blut !== false && G.mode !== 'show';
// Fleck als Höhenfeld: unruhiger Rand, kurze Zacken in Spritzrichtung, abgesetzte Tröpfchen
function fleckFeld(r, q, rau, zack, sat, weich = 11) {
  const C = 256, H = new Float32Array(C * C), A = new Float32Array(1024), s1 = r(0, 99), s2 = r(0, 99), Z = Array.from({ length: zack }, () => [r(0, TAU), Math.pow(r(0, 1), 1.7) * q * .85 + q * .06, r(.03, .075)]);
  for (let i = 0; i < 1024; i++) { const a = i / 1024 * TAU; let v = q * (1 + rau * (fbm(Math.cos(a) * 1.5 + s1, Math.sin(a) * 1.5 + s2, 4) - .5) * 2.4); for (const [b, l, w] of Z) { const e = wrapA(a - b) / w; if (e * e < 9) v += l * Math.exp(-e * e); } A[i] = v; }
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const dx = x - 128, dy = y - 128, e = Math.hypot(dx, dy); if (e < 125) H[y * C + x] = clamp((A[((Math.atan2(dy, dx) / TAU + 1) * 1024 | 0) & 1023] - e) / weich + .2, 0, 1) * (.74 + .26 * fbm(x * .05 + s1, y * .05 + s2, 2) * 2); }
  for (let k = 0; k < sat; k++) { const a = r(0, TAU), t = Math.pow(r(0, 1), 1.5), D = q * 1.12 + t * (118 - q * 1.12), p = r(1.8, 5.4) * (1.15 - t * .6), e = 1 + r(0, 1.5) * t, ca = Math.cos(a), sa = Math.sin(a), X = 128 + ca * D, Y = 128 + sa * D, m = Math.ceil(p * e + 1); for (let y = Math.max(1, Y - m | 0); y < Math.min(255, Y + m); y++) for (let x = Math.max(1, X - m | 0); x < Math.min(255, X + m); x++) { const dx = x - X, dy = y - Y, u = (dx * ca + dy * sa) / (p * e), v = (-dx * sa + dy * ca) / p, h = clamp((1 - Math.hypot(u, v)) * 2.2, 0, 1), o = y * C + x; if (h > H[o]) H[o] = h; } }
  return H;
}
// Musterbogen: 4 × 4 Felder mit Blutdicke von 0 bis 1
const BLUTBOGEN = (() => {
  const S = 1024, C = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
  const R = seeded(4711), r = (a, b) => a + (b - a) * R(); let ox = 0, oy = 0;
  const dot = (x, y, q, k = 1) => { const w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, `rgba(255,255,255,${k})`); w.addColorStop(.6, `rgba(255,255,255,${k * .55})`); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); };
  const line = (x0, y0, x1, y1, q0, q1, k = .55) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1.5, Math.min(q0, q1) * .6))); for (let i = 0; i <= n; i++) { const t = i / n; dot(lerp(x0, x1, t), lerp(y0, y1, t), lerp(q0, q1, t), k); } };
  const cell = (i, f) => { ox = (i % 4) * C; oy = (i >> 2) * C; g.save(); g.beginPath(); g.rect(ox + 3, oy + 3, C - 6, C - 6); g.clip(); g.translate(ox + C / 2, oy + C / 2); f(); g.restore(); };
  for (let i = 8; i < 10; i++) cell(i, () => { // gerichteter Strahl von links nach rechts
    for (let k = 0; k < 130; k++) { const a = r(-.34, .34) * (.4 + .6 * R()), d = Math.pow(R(), .75) * 222, x = -118 + Math.cos(a) * d, y = Math.sin(a) * d, l = r(4, 26) * (.35 + d / 230), q = r(2.4, 7.5) * (1.15 - d / 330); line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, q, q * .7); } dot(-104, 0, 20);
  });
  for (let i = 10; i < 12; i++) cell(i, () => { // Spritzer an der Wand, der herunterläuft
    dot(0, -78, 40); for (let k = 0; k < 12; k++) { const a = r(0, TAU), d = r(14, 46); dot(Math.cos(a) * d, -78 + Math.sin(a) * d * .75, r(8, 20)); } for (let k = 0; k < 20; k++) dot(r(-110, 110), r(-122, -20), r(3, 8)); for (let k = 0; k < 7; k++) { const x = r(-52, 52), l = r(40, 176); line(x, -80, x + r(-5, 5), -80 + l, 7, 4); dot(x, -78 + l, r(7, 10)); }
  });
  cell(12, () => { for (let k = 0; k < 46; k++) { const y = (R() + R() + R() - 1.5) * 74, a = r(-104, 10), l = r(40, 170), n = 9, q = r(3, 11), z = r(.10, .30), w = r(-7, 7); for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, e = Math.sin(Math.PI * (u + .5 / n)); line(a + l * u, y + w * Math.sin(u * 4), Math.min(108, a + l * v), y + w * Math.sin(v * 4), q * (.35 + .65 * e), q * (.35 + .65 * e), z * e); } } for (let k = 0; k < 26; k++) dot(r(-112, 112), r(-86, 86), r(2, 5), .8); }); // Schleifspur
  cell(13, () => { for (let k = 0; k < 7; k++) { const y = -104 + k * 16, w = 30 + 14 * Math.sin((k + 1) / 7 * Math.PI); line(-w, y, w, y + 3, 7, 7, .5); } line(-24, 40, 24, 40, 8, 8); line(-28, 60, 28, 60, 9, 9); line(-28, 80, 28, 80, 9, 9); line(-20, 98, 20, 98, 8, 8); for (const s of [-1, 1]) { line(s * 34, -96, s * 24, 10, 4, 4, .4); line(s * 28, 36, s * 24, 100, 4, 4, .4); } }); // Stiefel
  cell(14, () => { dot(0, 36, 44, .8); dot(-16, 54, 30, .6); dot(20, 52, 28, .6); [[-44, -30, 11], [-20, -78, 12], [4, -90, 12], [28, -76, 12]].forEach(([x, y, q], k) => { const bx = -26 + k * 18, by = 2; line(bx, by, lerp(bx, x, .42), lerp(by, y, .42), q, q, .4); line(lerp(bx, x, .56), lerp(by, y, .56), x, y, q, q * .9, .5); }); line(38, 40, 76, 2, 14, 11, .45); for (let k = 0; k < 9; k++) dot(r(-90, 90), r(60, 118), r(3, 6)); }); // Hand
  cell(15, () => { for (let k = 0; k < 15; k++) dot(r(-96, 96), r(-96, 96), r(7, 21)); for (let k = 0; k < 24; k++) dot(r(-112, 112), r(-112, 112), r(3, 6)); }); // Tropfen
  const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < 6; i++) { const H = fleckFeld(r, r(40, 56), .5, 6 + R() * 7 | 0, 34); for (let k = 0; k < C * C; k++) { const o = (((i >> 2) * C + (k / C | 0)) * S + (i % 4) * C + k % C) * 4; d[o] = d[o + 1] = d[o + 2] = H[k] * 255; d[o + 3] = 255; } }
  for (const i of [6, 7]) for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { // Lache: Höhenfeld, die Schwelle wandert nach außen
    const u = x / C * 2 - 1, v = y / C * 2 - 1, w = Math.hypot(u, v) + (fbm(u * 1.9 + i * 7.3 + 9, v * 1.9 + 4, 4) - .5) * .85, h = clamp(1 - w * 1.06, 0, 1) * sstep(.99, .9, Math.max(Math.abs(u), Math.abs(v))), o = (((i >> 2) * C + y) * S + (i % 4) * C + x) * 4; d[o] = d[o + 1] = d[o + 2] = h * 255; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
})();
const blutTex = new THREE.CanvasTexture(BLUTBOGEN); blutTex.generateMipmaps = true; blutTex.minFilter = THREE.LinearMipmapLinearFilter; blutTex.anisotropy = 4;
const UB = Object.assign({}, U, { uBlutT: { value: blutTex }, uLampT: WU.uLampT, uLampK: WU.uLampK });
const GLSL_BLUT = `uniform sampler2D uBlutT;
vec2 feld(float c,vec2 co){return (vec2(mod(c,4.),3.-floor(c*.25+.001))+co*.488+.5)*.25;}
vec3 durch(float d,float alt){return exp(-mix(vec3(1.02,6.0,5.4),vec3(1.75,5.2,4.4),alt)*d);}`; // Licht, das durch die Blutschicht kommt
const MULT = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const ADDI = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const DECK = { ...ADDI, blendDst: THREE.OneMinusSrcAlphaFactor }; // Glanz deckt, was darunter liegt: übereinanderliegende Lachen werden nicht heller
const GB = '11.5'; // gleiche Schwerkraft wie GRAV

// iP Ort, Start | iV Geschwindigkeit, Dauer | iC Dicke, Fleckfaktor, Zähigkeit, Größe | iD Aufschlagzeit, Zufall, Bodenhöhe, Feld
const mTropfen = new THREE.ShaderMaterial({
  uniforms: UB, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 iP,iV,iC,iD;uniform float uT,uProj,uPx,uLampK;uniform vec3 uAmb;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];uniform sampler2D uLampT;varying vec2 vU;varying vec3 vI;varying float vF,vS;
  void main(){float t=uT-iP.w;gl_Position=vec4(2.,2.,2.,1.);vU=vec2(0.);vI=vec3(0.);vF=0.;vS=1.;if(t<0.||t>=iD.x)return;
    vec3 p=iP.xyz+iV.xyz*t,v=iV.xyz;p.y-=.5*${GB}*t*t;v.y-=${GB}*t;vec4 a=viewMatrix*vec4(p,1.);if(a.z>-.12)return;vec3 w=(viewMatrix*vec4(v,0.)).xyz;float sp=length(w.xy)+1e-4;vec2 d=w.xy/sp;
    float s=max(min(iC.w,-a.z*.0055)*(1.+.25*sin(t*38.+iD.y*60.)),.75*uPx*-a.z/uProj),len=min(sp*.011,min(.10,-a.z*.024));vec2 co=position.xy;vU=co;vS=1.+len/s;a.xy+=d*co.x*(s+len)+vec2(-d.y,d.x)*co.y*s;
    vec3 I=uAmb*3.6+texture2D(uLampT,p.xz/${MAPS}.+.5).rgb*uLampK*exp(-max(p.y-3.6,0.)*.5)*.8;for(int i=0;i<${NL};i++){vec3 l=uLP[i].xyz-p;I+=uLC[i]/(dot(l,l)+uLP[i].w)*.22;}vI=I/(1.+max(I.r,max(I.g,I.b))*.42);vF=-a.z;gl_Position=projectionMatrix*a;}`,
  fragmentShader: `uniform vec3 uFogC,uGlow;uniform float uFogD;varying vec2 vU;varying vec3 vI;varying float vF,vS;void main(){float br=mix(1.,mix(.22,1.,smoothstep(-1.,.35,vU.x)),smoothstep(1.3,3.,vS)),r=vU.x*vU.x+vU.y*vU.y/(br*br);if(r>1.)discard;float n=sqrt(1.-r);vec3 c=vec3(.21,.004,.006)*vI*(.35+.9*n)+vI*pow(max(0.,1.-length(vU-vec2(-.2,.45))*1.9),3.)*.55;gl_FragColor=vec4(mix(c,uFogC+uGlow,1.-exp(-vF*uFogD)),1.);}`,
});
const mFleck = new THREE.ShaderMaterial({ uniforms: UB, ...MULT,
  vertexShader: `attribute vec4 iP,iV,iC,iD;uniform float uT,uFogD,uProj,uPx;varying vec2 vU;varying vec3 vA;` + GLSL_BLUT + `
  void main(){float t=uT-iP.w,tl=iD.x;gl_Position=vec4(2.,2.,2.,1.);vU=vec2(0.);vA=vec3(0.);if(t<tl||t>iV.w||iC.y<=0.)return;
    vec3 v=iV.xyz,p=iP.xyz+v*tl;p.y=iD.z+.012+fract(iD.y*37.)*.01;float vy=abs(v.y-${GB}*tl),vh=length(v.xz),a=t-tl,st=1.+min(2.4,vh/(vy+.8)*.75);vec2 d=vh>.01?v.xz/vh:vec2(1.,0.);
    float s=iC.w*iC.y*(.4+.6*(1.-exp(-a*20.)))*(1.+.18*(1.-exp(-a*.12)));vec4 o=viewMatrix*vec4(p,1.);float mn=.9*uPx*-o.z/uProj,k=1.;if(s<mn){k=s/mn;s=mn;}
    vec2 co=position.xy;p.xz+=d*co.x*s*st+vec2(-d.y,d.x)*co.y*s/sqrt(st);o=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*o;gl_Position.z-=.0002*gl_Position.w;
    vU=feld(iD.w,co);vA=vec3(iC.x*k*(1.-smoothstep(iV.w*.86,iV.w,t)),exp(o.z*uFogD),clamp(a/110.,0.,1.));}`,
  fragmentShader: GLSL_BLUT + `varying vec2 vU;varying vec3 vA;void main(){float h=texture2D(uBlutT,vU).r,c=smoothstep(.24,.42,h)*(.45+.6*h)*vA.x;if(c<.008)discard;gl_FragColor=vec4(mix(vec3(1.),durch(c,vA.z),vA.y),1.);}`,
});
// iP Ort, Start | iN Normale, Drehung | iS Halbmaße, Feld, Zufall | iA Dicke, Wachszeit, Dauer, Art (1 Lache, 2 läuft herunter)
const V_DECAL = `attribute vec4 iP,iN,iS,iA;uniform float uT;varying vec2 vU,vC;varying vec4 vA;varying vec3 vP,vN,vX,vY;varying float vM;` + GLSL_BLUT + `
  void main(){float t=uT-iP.w;gl_Position=vec4(2.,2.,2.,1.);vU=vC=vec2(0.);vA=vec4(0.);vP=vN=vX=vY=vec3(0.);vM=iA.w;if(t<0.||t>iA.z)return;
    vec3 n=iN.xyz,T,B;if(abs(n.y)>.7){T=vec3(cos(iN.w),0.,sin(iN.w));T=normalize(T-n*dot(T,n));B=cross(n,T);}else{B=normalize(vec3(0.,1.,0.)-n*n.y);T=cross(B,n);}
    vec2 co=position.xy;float g=1.-exp(-t*3./max(iA.y,.02)),s=iA.w<.5?.55+.45*g:1.;vec3 p=iP.xyz+n*(.014+iS.w*.008)+T*co.x*iS.x*s+B*co.y*iS.y*s;vP=p;vN=n;vX=T;vY=B;vC=co;vU=feld(iS.z,co);
    vec4 o=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*o;gl_Position.z-=.0003*gl_Position.w;vA=vec4(iA.x*(1.-smoothstep(iA.z*.88,iA.z,t)),g,t,-o.z);}`;
const F_DECAL = GLSL_BLUT + `varying vec2 vU,vC;varying vec4 vA;varying vec3 vP,vN,vX,vY;varying float vM;uniform float uFogD;
  float dicke(vec2 u){float h=texture2D(uBlutT,u).r;if(vM>.5&&vM<1.5){float q=mix(.8,.05,vA.y);return smoothstep(q,q+.035,h)*(.55+.75*smoothstep(q,q+.4,h));}float c=smoothstep(.24,.40,h)*(.42+.65*h);if(vM>1.5)c*=smoothstep(-.02,.05,vA.y*1.9-(1.-(vC.y*.5+.5)));return c;}
  float hoehe(vec2 u){if(vM>.5&&vM<1.5){float q=mix(.8,.05,vA.y);return smoothstep(q-.01,q+.07,texture2D(uBlutT,u).r)*.55;}return dicke(u);}`;
const mDecal = new THREE.ShaderMaterial({ uniforms: UB, ...MULT, vertexShader: V_DECAL, fragmentShader: F_DECAL + `void main(){float c=dicke(vU)*vA.x;if(c<.008)discard;gl_FragColor=vec4(mix(vec3(1.),durch(c,clamp(vA.z/140.,0.,1.)),exp(-vA.w*uFogD)),1.);}` });
// Zweiter Durchgang: nasser Glanz, in dem sich Feuerwerk und Laternen spiegeln
const mGlanz = new THREE.ShaderMaterial({ uniforms: UB, ...DECK, vertexShader: V_DECAL, fragmentShader: `uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];uniform vec3 uAmb;uniform sampler2D uLampT;uniform float uLampK;` + F_DECAL + `
  void main(){float c=dicke(vU);if(c<.02||vA.w>45.)discard;float e=.0035,hx=hoehe(vU+vec2(e,0.))-hoehe(vU-vec2(e,0.)),hy=hoehe(vU+vec2(0.,e))-hoehe(vU-vec2(0.,e));vec3 n=normalize(vN-(vX*hx+vY*hy)*.9),v=normalize(cameraPosition-vP);
    vec3 lp=texture2D(uLampT,vP.xz/${MAPS}.+.5).rgb*uLampK*exp(-max(vP.y-3.6,0.)*.5),I=uAmb*1.6+lp*.7,S=vec3(0.);for(int i=0;i<${NL};i++){vec3 l=uLP[i].xyz-vP;vec3 q=uLC[i]/(dot(l,l)+uLP[i].w);I+=q*.2*max(dot(n,normalize(l)),0.);S+=q*pow(max(dot(n,normalize(normalize(l)+v)),0.),90.)*1.6;}
    vec3 r=reflect(-v,n);float fr=.03+.24*pow(1.-max(dot(n,v),0.),4.);S+=(min(uAmb,vec3(2.))*.55+lp*(.35+2.2*pow(max(r.y,0.),6.)*step(.02,abs(hx)+abs(hy))))*fr;
    float nass=exp(-vA.z/70.)*smoothstep(45.,20.,vA.w);float al=smoothstep(.10,.95,c)*min(vA.x,1.)*exp(-vA.w*uFogD);gl_FragColor=vec4((vec3(.075,.0011,.0017)*min(I,vec3(3.))+S/(1.+max(S.r,max(S.g,S.b))*1.6)*vec3(.60,.46,.44)*nass)*min(c*1.4,1.)*min(vA.x,1.),al*.85);}` });

class BPool extends Pool { constructor(cap) { super(cap, 16); this.geo.setAttribute('iN', this.geo.attributes.iV); this.geo.setAttribute('iS', this.geo.attributes.iC); this.geo.setAttribute('iA', this.geo.attributes.iD); this.geo.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]); } }
const Blut = {
  refs: [], pf: [], menge: 0,
  build() {
    const lo = SET.q === 'low'; for (const [k, cap, mats] of [['B', lo ? 2200 : 9000, [mTropfen, mFleck]], ['D', lo ? 420 : 1600, [mDecal, mGlanz]]]) {
      if (POOLS[k]) { POOLS[k].ms.forEach(m => m.removeFromParent()); POOLS[k].geo.dispose(); } const p = POOLS[k] = new BPool(cap); p.ms = mats.map((mat, i) => { const m = new THREE.Mesh(p.geo, mat); m.frustumCulled = false; m.renderOrder = k === 'B' ? 1 : 2 + i; scene.add(m); return m; }); p.mesh = p.ms[0];
    } this.refs = [];
  },
  // ein Tropfen; th = Dicke des Flecks, sp = Fleckgröße im Verhältnis zum Tropfen
  drop(x, y, z, vx, vy, vz, s, th = 1, sp = rnd(1.8, 3.4), life = rnd(150, 300)) {
    const P = POOLS.B, G2 = GRAV; let gy = 0, tl = 0; for (let k = 0; k < 2; k++) { const h = Math.max(0, y - gy); tl = (vy + Math.sqrt(vy * vy + 2 * G2 * h)) / G2; const q = groundH(x + vx * tl, z + vz * tl); if (Math.abs(q - gy) < .02) break; gy = q; } if (gy < WATER) { gy = WATER; sp = 0; if (tl > .1 && Math.random() < .1) later(tl, () => emitM(x + vx * tl, WATER + .05, z + vz * tl, 0, .1, 0, 1.6, .05, .35, .4, .01, .015, .5, 0, 2, 0)); }
    const i = P.slot(G.t + life) * 16, d = P.d; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = G.t; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = th; d[i + 9] = sp; d[i + 10] = 0; d[i + 11] = s; d[i + 12] = Math.max(.001, tl); d[i + 13] = Math.random(); d[i + 14] = gy; d[i + 15] = Math.random() < .75 ? Math.random() * 6 | 0 : 15;
  },
  // Schwall in eine Richtung: n Tropfen, Tempo v, Öffnung w (0 = Strahl, 1 = alles)
  spritz(x, y, z, dx, dy, dz, n, v, w = .4, s = .016, th = 1) { if (SET.q === 'low') n = Math.ceil(n * .45); const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; for (let i = 0; i < n; i++) { const q = v * rnd(.25, 1.1), e = Math.random(); this.drop(x, y, z, (dx + rnd(-w, w)) * q, (dy + rnd(-w, w)) * q, (dz + rnd(-w, w)) * q, s * (.35 + e * e * 1.3), th); } },
  nebel(x, y, z, k = 1, vx = 0, vy = 0, vz = 0) { for (let i = 0, n = 3 + k * 6; i < n; i++) emitM(x + rnd(-.15, .15) * k, y + rnd(-.15, .15) * k, z + rnd(-.15, .15) * k, vx + rnd(-2, 2) * k, vy + rnd(-.6, 2) * k, vz + rnd(-2, 2) * k, rnd(.5, 1.5), .12 * (.6 + k * .4), rnd(.4, .9) * (.5 + k * .5), .30, .007, .009, rnd(.28, .5), 0, 2.4, -.7, .8); },
  decal(cell, x, y, z, nx, ny, nz, rot, sx, sy = sx, th = 1, grow = .12, life = 420, mode = 0, ref = null) {
    const P = POOLS.D, n = P.slot(G.t + life), i = n * 16, d = P.d; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = G.t; d[i + 4] = nx; d[i + 5] = ny; d[i + 6] = nz; d[i + 7] = rot; d[i + 8] = sx; d[i + 9] = sy; d[i + 10] = cell; d[i + 11] = Math.random(); d[i + 12] = th; d[i + 13] = grow; d[i + 14] = life; d[i + 15] = mode; this.refs[n] = ref ? { b: ref, x: ref.x, y: ref.y, z: ref.z, r: ref.qw } : null; return n;
  },
  weg(n) { POOLS.D.d[n * 16 + 14] = 0; POOLS.D.patch(n); this.refs[n] = null; },
  // Untergrund unter einem Punkt suchen: Boden, Bühne, Dach …
  boden(x, y, z, skip) { const h = PH.ray(x, y + .1, z, 0, -1, 0, 6, skip); if (h && h.body && !h.body.fixed) return { x, y: groundH(x, z), z, nx: 0, ny: 1, nz: 0, body: null }; return h && h.ny > .5 ? h : { x, y: groundH(x, z), z, nx: 0, ny: 1, nz: 0, body: null }; },
  fleck(x, y, z, r, th = 1, cell = Math.random() * 6 | 0, rot = rnd(TAU), skip = null, life) { const h = this.boden(x, y, z, skip); if (h.y < WATER) return; this.decal(cell, h.x, h.y, h.z, h.nx, h.ny, h.nz, rot, r, r, th, .12, life, 0, h.body); },
  lache(x, y, z, r, t = 14, skip = null) { const h = this.boden(x, y, z, skip); if (h.y < WATER) return -1; const n = this.decal(6 + (Math.random() * 2 | 0), h.x, h.y, h.z, h.nx, h.ny, h.nz, rnd(TAU), r, r, 1.15, t, 600, 1, h.body); this.pf.push({ x: h.x, y: h.y, z: h.z, r, t, t0: G.t }); if (this.pf.length > 48) this.pf.shift(); return n; },
  inLache(x, y, z) { for (const p of this.pf) { const g = p.r * .72 * (1 - Math.exp(-(G.t - p.t0) * 3 / p.t)); if (G.t - p.t0 < 240 && Math.abs(y - p.y) < .5 && (x - p.x) ** 2 + (z - p.z) ** 2 < g * g) return true; } return false; },
  // Strahlen gegen Wände und Boden: dort bleiben große Spritzer hängen
  wand(x, y, z, dx, dy, dz, n, max = 4.5, w = .9, size = .4, skip = null) {
    const l0 = Math.hypot(dx, dy, dz) || 1; for (let i = 0; i < n; i++) { let a = dx / l0 + rnd(-w, w), b = dy / l0 + rnd(-w, w) * .8, c = dz / l0 + rnd(-w, w); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; const h = PH.ray(x, y, z, a, b, c, max, skip); if (!h || h.y < WATER || h.body && (!h.body.fixed || h.body.ent && h.body.ent.isTeil)) continue; const s = size * rnd(.5, 1.25) * (1 - h.t / max * .45), fl = Math.abs(h.ny) > .7; if (fl) { const sl = Math.hypot(a, c), str = sl > .6; this.decal(str ? 8 + (i & 1) : Math.random() * 6 | 0, h.x + a / (sl || 1) * s * .6, h.y, h.z + c / (sl || 1) * s * .6, h.nx, h.ny, h.nz, str ? Math.atan2(c, a) : rnd(TAU), s * (str ? 1.35 : 1), s * (str ? .8 : 1), rnd(.7, 1.1), .1, 420, 0, h.body); } else this.decal(10 + (i & 1), h.x, h.y - s * .35, h.z, h.nx, h.ny, h.nz, 0, s * .9, s * 1.3, 1, rnd(2, 6), 420, 2, h.body); }
  },
  tick() { const n = this.refs.length; if (!n) return; for (let k = 0; k < 24; k++) { const i = this.ri = ((this.ri || 0) + 1) % n, r = this.refs[i]; if (r && (r.b.dead || r.b.off || Math.abs(r.b.x - r.x) + Math.abs(r.b.y - r.y) + Math.abs(r.b.z - r.z) + Math.abs(r.b.qw - r.r) > .02)) this.weg(i); } },
  clear() { for (const k of ['B', 'D']) if (POOLS[k]) { POOLS[k].clear(); POOLS[k].buf.needsUpdate = true; } this.refs = []; this.pf = []; Linse.clear(); },
};
poolHooks.push(() => Blut.build());

// ---- Blut auf der Linse ----
const Linse = { // Spritzer auf der Kameralinse: unscharfe Tropfen, die langsam herunterlaufen
  L: [], spr: [], t: 0,
  init() {
    this.c = $('#blut'); this.g = this.c.getContext('2d'); const R = seeded(99), r = (a, b) => a + (b - a) * R(); for (let i = 0; i < 8; i++) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data, N = 3 + r(0, 5) | 0, K = Array.from({ length: N }, (_, k) => k ? [128 + r(-34, 34), 128 + r(-30, 30), r(13, 34)] : [128, 128, r(40, 56)]); for (let k = 0; k < 9; k++) { const a = r(0, TAU), q = r(66, 116); K.push([128 + Math.cos(a) * q, 128 + Math.sin(a) * q, r(2.5, 7.5)]); }
      const h = new Float32Array(65536); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let v = 0; for (const [X, Y, q] of K) { const e = ((x - X) ** 2 + (y - Y) ** 2) / (q * q); if (e < 6) v += Math.exp(-e * 1.25); } h[y * 256 + x] = v + (fbm(x * .035 + i * 9, y * .035, 3) - .5) * .16 * Math.min(1, v * 3); }
      for (let k = 0; k < 65536; k++) { const v = h[k], a = sstep(.24, .40, v), gx = h[Math.min(65535, k + 3)] - h[Math.max(0, k - 3)], gy = h[Math.min(65535, k + 768)] - h[Math.max(0, k - 768)], s = clamp((gx * .5 + gy) * 1.6 * sstep(1, .45, v), 0, 1), e = sstep(.75, .3, v); d[k * 4] = 96 - e * 46 + s * 84; d[k * 4 + 1] = 2 + s * 40; d[k * 4 + 2] = 4 + s * 40; d[k * 4 + 3] = a * (150 + e * 84); }
      g.putImageData(im, 0, 0); this.spr.push(c); }
  },
  treffer(n, big = 1) { if (!blutAn() || !this.c) return; for (let i = 0; i < n; i++) { const e = Math.random(); this.L.push({ x: rnd(-.02, 1.02), y: rnd(-.02, .92), s: (.010 + e * e * e * .075) * big, a: rnd(TAU), i: Math.random() * 8 | 0, t: 0, T: rnd(5, 10), v: e > .62 ? rnd(.010, .05) : 0, l: 0, p: rnd(9) }); } while (this.L.length > 46) this.L.shift(); },
  tick(dt) {
    if (!this.L.length) { if (this.on) { this.on = false; this.c.width = 1; } return; } this.t += dt; for (const d of this.L) { d.t += dt; if (d.v) d.l += d.v * dt * Math.exp(-d.t * .55) * (1.2 + Math.sin(d.t * 5 + d.p)); } this.L = this.L.filter(d => d.t < d.T); if (this.t < .05) return; this.t = 0;
    const W = Math.min(960, innerWidth), H = Math.round(W * innerHeight / innerWidth), g = this.g; this.on = true; if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } else g.clearRect(0, 0, W, H); const M = Math.max(W, H);
    for (const d of this.L) { const a = Math.min(1, (d.T - d.t) / 2.5), x = d.x * W, y = d.y * H, s = d.s * M; g.globalAlpha = a; const l = d.l * H * 2.2; if (l > s * .3) { const w = clamp(s * .06, 1.2, 4), y0 = y + s * .25, n = Math.ceil(l / 7), X = t => x + Math.sin(t * .045 + d.p) * w * 1.1 + Math.sin(t * .11 + d.p * 3) * w * .5, q = g.createLinearGradient(0, y0, 0, y0 + l); q.addColorStop(0, 'rgba(74,2,6,.25)'); q.addColorStop(.75, 'rgba(66,1,5,.62)'); q.addColorStop(1, 'rgba(60,1,4,.86)'); g.fillStyle = q; g.beginPath(); for (let k = 0; k <= n; k++) { const t = k / n * l; g.lineTo(X(t) - w * (.55 + .35 * k / n), y0 + t); } g.arc(X(l), y0 + l, w * 1.35, Math.PI * 1.1, -Math.PI * .1, true); for (let k = n; k >= 0; k--) { const t = k / n * l; g.lineTo(X(t) + w * (.55 + .35 * k / n), y0 + t); } g.fill(); } g.setTransform(Math.cos(d.a), Math.sin(d.a), -Math.sin(d.a), Math.cos(d.a), x, y); g.drawImage(this.spr[d.i], -s, -s, s * 2, s * 2); g.setTransform(1, 0, 0, 1, 0, 0); } g.globalAlpha = 1;
  },
  clear() { this.L = []; },
};

// ---- Klänge ----
Object.assign(SFX, {
  schrei(d, f0, rau, tief) { // Schrei: gepresste Stimme mit rauem Unterton
    const n = sec(d), raw = new Float32Array(n); let p = 0, j = 0; const k = rnd(3, 5), up = rnd(1.35, 1.75); for (let i = 0; i < n; i++) { const u = i / n, t = i / SR; j += (Math.random() * 2 - 1 - j) * .003; const f = f0 * (1 + (up - 1) * sstep(0, .16, u) - .42 * sstep(.62, 1, u)) * (1 + .03 * Math.sin(TAU * k * t) + j * .5); p += f / SR; if (p > 1) p -= 1; const am = 1 - rau * .5 * (1 + Math.sin(TAU * (f * .5) * t + Math.sin(TAU * 33 * t))) * .6; raw[i] = ((2 * p - 1) * .8 + (p < .5 ? .3 : -.3)) * am + (Math.random() * 2 - 1) * .16; }
    const o = new Float32Array(n), F = tief ? [780, 1220, 2500, 3300] : [980, 1500, 2900, 4100]; F.forEach((f, i) => addTo(o, biq(raw, 2, f, [4, 5, 7, 8][i], f * .86), [1, .9, .7, .35][i])); for (let i = 0; i < n; i++) { const u = i / n; o[i] = Math.tanh(o[i] * 2.6) * Math.min(1, u * 26) * (1 - sstep(.72, 1, u)); } return fadeEnd(norm(o, .9), .06);
  },
  stoehn(d, f0, gurgel) { const n = sec(d), raw = new Float32Array(n), w = nzb(n); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, t = i / SR, f = f0 * (1 + .22 * Math.sin(Math.PI * u) - .25 * u) * (1 + .02 * Math.sin(TAU * 5 * t)); p += f / SR; if (p > 1) p -= 1; raw[i] = (2 * p - 1) * .8 + w[i] * .3; } const o = new Float32Array(n); [480, 860, 2300].forEach((f, i) => addTo(o, biq(raw, 2, f, [4, 5, 6][i], f * .82), [1, .7, .22][i])); for (let i = 0; i < n; i++) { const u = i / n, t = i / SR; o[i] *= Math.sin(Math.PI * Math.min(1, u * 1.06)) ** .7 * (gurgel ? .35 + .65 * Math.max(0, Math.sin(TAU * (11 + 5 * Math.sin(t * 9)) * t)) : 1); } return fadeEnd(norm(o, .85), .08); },
  matsch(d, k) { const n = sec(d), o = new Float32Array(n), a = biq(nzb(n), 2, 1900, .7, 420), b = biq(nzb(n), 0, 380, .8, 120); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = a[i] * Math.exp(-t / .05) * 1.6 + b[i] * Math.exp(-t / .09) * 2.2; } for (let q = 0; q < k; q++) { const at = sec(Math.random() ** 1.6 * d * .7), f0 = rnd(180, 620), l = sec(rnd(.025, .07)); let p = 0; for (let i = 0; i < l && at + i < n; i++) { const u = i / l; p += TAU * f0 * (1 + 1.1 * u) / SR; o[at + i] += Math.sin(p) * Math.sin(Math.PI * u) * rnd(.45, .55); } } return fadeEnd(norm(o)); },
  knack() { const n = sec(.26), o = new Float32Array(n), T = [0, rnd(.012, .03), rnd(.04, .075), rnd(.09, .12)]; T.forEach((t0, q) => { const at = sec(t0), f = rnd(700, 1500), h = biq(nzb(sec(.02)), 1, 1500); for (let i = 0; i + at < n; i++) { const t = i / SR; o[at + i] += (Math.sin(TAU * f * t) * Math.exp(-t / .006) + .5 * Math.sin(TAU * f * 2.7 * t) * Math.exp(-t / .003) + (h[i] || 0) * Math.exp(-t / .005) * 1.4) * (q ? rnd(.4, .9) : 1); } }); return fadeEnd(norm(o)); },
  herz() { const n = sec(.62), o = new Float32Array(n); for (const [t0, f, g] of [[0, 54, 1], [.24, 66, .72]]) { const at = sec(t0); for (let i = 0; i + at < n; i++) { const t = i / SR; o[at + i] += Math.sin(TAU * f * t * (1 - t * .6)) * Math.exp(-t / .07) * Math.min(1, t / .006) * g; } } return fadeEnd(norm(o, .95)); },
  strahl() { const n = sec(.34), a = biq(nzb(n), 2, 2600, .8, 1300), b = biq(nzb(n), 1, 5200); for (let i = 0; i < n; i++) { const u = i / n; a[i] = (a[i] + b[i] * .3) * Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 1.4; } return fadeEnd(norm(a, .7)); },
  wuerg() { const n = sec(1.5), a = SFX.stoehn(1.5, 105, true), b = biq(nzb(n), 2, 900, .8, 500), m = SFX.matsch(.8, 16); for (let i = 0; i < n; i++) { const u = i / n; a[i] = a[i] * .8 + b[i] * sstep(.3, .4, u) * sstep(.95, .7, u) * .9; } return norm(addTo(a, m, .6, sec(.5))); },
  tinnitus() { const n = sec(2), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.sin(TAU * 5210 * t) + .5 * Math.sin(TAU * 5223 * t) + .25 * Math.sin(TAU * 7870 * t); } return norm(o, .5); },
});
SOUND_JOBS.push(['schrei', () => [[300, .75, 1], [270, .9, 1], [345, .6, 1], [470, .7, 0], [540, .55, 0], [430, .85, 0]].map(([f, r, t]) => SFX.schrei(rnd(1.1, 1.8), f, r, t))], ['stoehn', () => [SFX.stoehn(1.2, 128), SFX.stoehn(1.5, 112), SFX.stoehn(1.1, 205), SFX.stoehn(1.4, 188)]], ['roechel', () => [SFX.stoehn(1.9, 96, true), SFX.stoehn(1.7, 150, true)]],
  ['matsch', () => [SFX.matsch(.42, 5), SFX.matsch(.5, 9), SFX.matsch(.36, 4), SFX.matsch(.6, 13)]], ['knack', () => [SFX.knack(), SFX.knack(), SFX.knack()]], ['herz', () => [SFX.herz()]], ['strahl', () => [SFX.strahl(), SFX.strahl()]], ['wuerg', () => [SFX.wuerg()]], ['tinnitus', () => [SFX.tinnitus()]]);
