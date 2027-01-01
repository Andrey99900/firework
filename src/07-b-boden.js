// ============================================================
//  07b Boden – Straßen mit Bordstein, Gehwege, Rasen, Krater, Ufer, Berge
// ============================================================
const lakeS = (x, z) => { const u = x / 250, v = (z + 200) / 140; return (Math.sqrt(u * u + v * v) - 1) * 140 + (noise2(x * .023 + 5, z * .023 + 3) - .5) * 9; }; // ungefähre Meter bis zum Ufer
const ROADS = { main: -8, west: -34, east: 34, back: 96 };
const DORF = { x: 138, z0: -46, z1: 124 }; // ebener Bereich
// Abstand zum Fahrbahnrand (innen negativ), Einmündungen mit 4 m ausgerundet. Draußen biegen die Straßen ab und verschwinden im Tal
const strasse = (x, z) => { const k = sstep(0, 260, Math.abs(x) - 138), e = 62 * sstep(0, 230, z - 124), a = z < -8 ? 99 : Math.abs(Math.abs(x) - 34 - e) - 2.8, b = Math.min(Math.abs(z + 8 - 55 * k) - 3.4, Math.abs(z - 96 + 49 * k) - 2.8); return a > 0 && b > 0 && a < 4 && b < 4 ? 4 - Math.hypot(4 - a, 4 - b) : Math.min(a, b); };
const markt = (x, z) => { const a = Math.abs(x) - 31.2, b = Math.abs(z - 24.7) - 29.3; return Math.min(Math.max(a, b), Math.hypot(x, z - 62) - 17); };
const inDorf = (x, z) => z > DORF.z0 && z < DORF.z1 && x > -DORF.x && x < DORF.x;
const fahrT = (x, z) => .09 * clamp((138 - Math.abs(x)) / 4, 0, 1) * clamp((124 - z) / 4, 0, 1); // die Fahrbahn liegt 9 cm tiefer
groundH = (x, z) => {
  if (inDorf(x, z)) { const d = strasse(x, z), h = d >= 0 ? 0 : -fahrT(x, z) * Math.min(1, -d * 18); return Krater.n ? h - Krater.tiefe(x, z) : h; }
  const s = lakeS(x, z), kr = Krater.n ? Krater.tiefe(x, z) : 0; if (s <= 0) return -.5 - Math.min(5, -s * .24) - kr; let h = 0; if (s < 6) { const k = 1 - s / 6; h = -.5 * k * k; }
  let d = Math.hypot(Math.max(0, Math.abs(x) - 138), Math.max(0, z - 124)); if (z < -46) d = Math.min(d, s * 1.5); if (z < -190) d = Math.max(d, s - 14);
  if (d > 0) h += (sstep(0, 230, d) * (18 + 74 * fbm(x * .0075 + 3, z * .0075 + 8, 4)) + d * .045) * (z < -60 ? 1 : lerp(.13, 1, sstep(3, 135, strasse(x, z))));
  return h - kr;
};

// ---- Krater: jede Explosion gräbt den Boden wirklich um. Dieselbe Formel rechnet die Physik und die Grafikkarte ----
const Krater = {
  N: 800, n: 0, q: [], wipe: true, k: 0, CAP: 260,
  init() {
    const s = coarse ? 1024 : 2048, N = this.N; this.a = new Float32Array(N * N); this.b = new Float32Array(N * N);
    this.rt = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, type: THREE.HalfFloatType, format: THREE.RGFormat, generateMipmaps: false }); WU.uKratT.value = this.rt.texture; this.sc = new THREE.Scene();
    this.mat = new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthTest: false, depthWrite: false, uniforms: { p: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 u;void main(){u=position.xy*1.9;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec4 p;void main(){float a=atan(u.y,u.x),q=length(u)/(1.+.10*sin(3.*a+p.y)+.06*sin(7.*a+p.y*2.3));gl_FragColor=vec4(p.x*max(0.,1.-q*q),p.x*.17*smoothstep(.74,1.02,q)*(1.-smoothstep(1.1,1.75,q)),0.,1.);}' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.mesh.frustumCulled = false; this.sc.add(this.mesh);
  },
  // Mulde mit aufgeworfenem Rand; wiederholte Treffer graben tiefer
  add(x, z, r, t) {
    if (Math.abs(x) > MAPS / 2 - r * 2 || Math.abs(z) > MAPS / 2 - r * 2 || lakeS(x, z) < 1) return; const N = this.N, c = MAPS / N, vor = this.n ? Math.max(0, this.roh(this.a, x, z)) : 0; t = Math.min(2.6, t * (1 - vor * .24) + vor); r *= 1 + vor * .22; const s = Math.random() * 40, R = r * 1.9;
    const i0 = Math.max(0, Math.floor((x - R) / c + N / 2)), i1 = Math.min(N - 1, Math.ceil((x + R) / c + N / 2)), j0 = Math.max(0, Math.floor((z - R) / c + N / 2)), j1 = Math.min(N - 1, Math.ceil((z + R) / c + N / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i - N / 2) * c - x, dz = (j - N / 2) * c - z, a = Math.atan2(dz, dx), q = Math.hypot(dx, dz) / r / (1 + .10 * Math.sin(3 * a + s) + .06 * Math.sin(7 * a + s * 2.3)), o = j * N + i; if (q < 1) this.a[o] = Math.max(this.a[o], t * (1 - q * q)); if (q > .74 && q < 1.75) this.b[o] = Math.max(this.b[o], t * .17 * sstep(.74, 1.02, q) * (1 - sstep(1.1, 1.75, q))); }
    this.n++; this.q.push([x, z, r, t, s]); const m = this.patch; if (m) { const i = this.k++ % this.CAP; m.setMatrixAt(i, _m.makeScale(R, 1, R).setPosition(x, 0, z)); m.count = Math.min(this.k, this.CAP); m.instanceMatrix.needsUpdate = true; }
    for (const b of PH.all) if (b.sleep && !b.fixed && Math.abs(b.x - x) < R + 1 && Math.abs(b.z - z) < R + 1) b.wake(); Schatten.neu();
  },
  roh(f, x, z) { const N = this.N, u = x / MAPS * N + N / 2, v = z / MAPS * N + N / 2, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0; const a = u - i, b = v - j, o = j * N + i; return (f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + N] * (1 - a) + f[o + N + 1] * a) * b; },
  tiefe(x, z) { const a = this.roh(this.a, x, z), b = this.roh(this.b, x, z); return a || b ? a - b * (1 - Math.min(1, a * 5)) : 0; },
  tick() {
    if (!this.q.length && !this.wipe) return; renderer.setRenderTarget(this.rt); if (this.wipe) { renderer.setClearColor(0, 0); renderer.clear(true, false, false); this.wipe = false; }
    for (const [x, z, r, t, s] of this.q.splice(0, 40)) { this.mesh.position.set(x, z, 0); this.mesh.scale.set(r * 1.9, r * 1.9, 1); this.mat.uniforms.p.value.set(t, s, 0, 0); renderer.render(this.sc, LampMap.cam); }
  },
  reset() { this.a.fill(0); this.b.fill(0); this.n = this.k = 0; this.q.length = 0; this.wipe = true; if (this.patch) this.patch.count = 0; },
};

// ---- gemeinsame Formen für Boden und Gras ----
const GLSL_BODEN = `
vec2 biegung(vec2 p){return vec2(smoothstep(0.,260.,abs(p.x)-138.),62.*smoothstep(0.,230.,p.y-124.));}
float strasse(vec2 p){vec2 k=biegung(p);float a=p.y<-8.?99.:abs(abs(p.x)-34.-k.y)-2.8,b=min(abs(p.y+8.-55.*k.x)-3.4,abs(p.y-96.+49.*k.x)-2.8);return a>0.&&b>0.&&a<4.&&b<4.?4.-length(vec2(4.-a,4.-b)):min(a,b);}
float markt(vec2 p){return min(max(abs(p.x)-31.2,abs(p.y-24.7)-29.3),length(p-vec2(0.,62.))-17.);}
// Farbspiel des Rasens: trockene, satte und dunkle Stellen
vec3 grasF(vec2 w,float a,float b){vec3 c=mix(vec3(.80,.93,.82),vec3(1.18,1.08,.90),a);return mix(c,vec3(1.75,1.35,.95),smoothstep(.56,.80,b)*.55);}`;
const BODEN_V = `
varying vec3 vWP,vWN;uniform sampler2D uKratT;
#ifdef KRATER
${GLSL_BODEN}
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  p=modelMatrix*p;
  #ifdef KRATER
  vec4 k=textureLod(uKratT,p.xz/${MAPS}.+.5,0.);float d=strasse(p.xz);float f=.09*clamp((138.-abs(p.x))*.25,0.,1.)*clamp((124.-p.z)*.25,0.,1.)*step(-46.,p.z);p.y=(d<0.?-f*min(1.,-d*18.):0.)-(k.r-k.g*(1.-min(1.,k.r*5.)))+.002;n=vec3(0.,1.,0.);
  #endif
  vWP=p.xyz;vWN=n;gl_Position=projectionMatrix*viewMatrix*p;}`;
const L_ = k => STOFF_NB[k] + '.';
const BODEN_F = GLSL_NOISE + GLSL_LICHT + GLSL_KNOPF + GLSL_BODEN + `
varying vec3 vWP,vWN;uniform sampler2DArray tBA,tBN;uniform sampler2D uLampT,uScorchT,uMaskT,uKratT;uniform float uLampK,uSchnee;
vec3 gA=vec3(0.),gN=vec3(0.,0.,1.);float gR=1.,gO=1.,gH=0.;vec2 dX,dY;
void lies(float l,vec2 u,float k,out vec3 A,out vec4 M,out float H){vec3 q=vec3(u*k,l);vec4 a=textureGrad(tBA,q,dX*k,dY*k);A=2.*a.rgb*a.rgb;H=a.a;M=textureGrad(tBN,q,dX*k,dY*k);}
void lege(float l,vec2 u,float k,vec3 f,float w){if(w<.004)return;vec3 A;vec4 M;float H;lies(l,u,k,A,M,H);w=min(w,1.);gA=mix(gA,A*f,w);gN=mix(gN,nz(M.xy),w);gR=mix(gR,M.b,w);gO=mix(gO,M.a,w);gH=mix(gH,H,w);}
void main(){
  vec2 w=vWP.xz,muv=w/${MAPS}.+.5;float inM=step(max(abs(muv.x-.5),abs(muv.y-.5)),.499);vec3 V=cameraPosition-vWP;float D=length(V);V/=D;vec3 G=normalize(vWN);dX=dFdx(w);dY=dFdy(w);
  #ifndef BERG
  vec2 kr=texture2D(uKratT,muv).rg*inM;
  #ifdef KRATER
  if(max(kr.r,kr.g)<.010)discard;
  { float e=1./2048.;vec2 a=texture2D(uKratT,muv+vec2(e,0.)).rg-texture2D(uKratT,muv-vec2(e,0.)).rg,b=texture2D(uKratT,muv+vec2(0.,e)).rg-texture2D(uKratT,muv-vec2(0.,e)).rg;float f=1.-min(1.,kr.r*5.),m=${MAPS}./1024.;G=normalize(vec3(a.x-a.y*f,m,b.x-b.y*f));}
  #else
  if(max(kr.r,kr.g)>.014)discard;
  #endif
  vec3 mk=texture2D(uMaskT,muv).rgb*inM;vec4 sc=texture2D(uScorchT,muv)*inM;
  float d=strasse(w),n1=fb2(w*.42),n2=vn2(w*3.1),n3=fb2(w*.045+7.),n4=vn2(w*13.),dorf=step(-46.,w.y)*step(abs(w.x),138.)*step(w.y,124.),fern=smoothstep(14.,60.,D),frei=1.;
  if(d<0.){ // Fahrbahn: Fahrspuren, Risse, Flicken, Markierung
    lege(${L_('asphalt')},w,${1 / 2.4},vec3(1.),1.);lege(${L_('asphalt')},w.yx+.37,${1 / 6.1},vec3(1.05),.30+.3*fern);
    vec2 bg=biegung(w);float qh=w.y+8.-55.*bg.x,qb=w.y-96.+49.*bg.x;bool H=abs(qh)<3.5,B=!H&&abs(qb)<2.9;float laengs=H?w.x:B?w.x+300.:w.y+700.,quer=H?qh:B?qb:abs(w.x)-34.-bg.y;
    vec2 z=vec2(laengs/11.,quer/3.);vec2 zi=floor(z),zf=fract(z);float h=h21(zi+3.1);if(h<.17){vec2 a=vec2(h21(zi+7.),h21(zi+9.))*.35,b=1.-vec2(h21(zi+11.),h21(zi+13.))*.35;vec2 e=min(zf-a,b-zf)*vec2(11.,3.);float m=min(e.x,e.y)+.05*(n4-.5);float in_=smoothstep(0.,.03,m);gA*=mix(1.,.66+.1*h21(zi),in_);gA=mix(gA,vec3(.012),smoothstep(.05,.0,abs(m))*.75);gN=mix(gN,vec3(0.,0.,1.),in_*.4);}
    float spur=exp(-pow((abs(abs(quer)-1.65)-.75)*3.2,2.));gA*=1.-.14*spur;gR-=.09*spur;gA*=.82+.34*n1;
    float ri=abs(fb2(w*.55+3.)-.5),rm=smoothstep(.50,.66,n3+.12*n1);gA=mix(gA,vec3(.014),smoothstep(.0115,.003,ri+.004*n4)*rm*.9);
    gA=mix(gA,gA*vec3(.62,.55,.45),smoothstep(-.55,.0,d+.25*n1)*.65);gA*=1.-.35*smoothstep(.72,.80,n1)*smoothstep(.4,.7,n2);
    float ab=smoothstep(.22,.55,n1*.7+n4*.5),ma=0.;if(H){ma=step(abs(quer),.065)*step(fract(w.x/6.),.5)*step(4.6,abs(w.x));ma=max(ma,step(abs(w.x),1.75)*step(fract((w.y+8.)/1.0+.25),.5)*step(abs(w.y+8.),3.05));}
    gA=mix(gA,vec3(.60,.60,.57)*(.8+.3*n4),ma*ab*.92);
  }else if(dorf>.5&&d<.15){lege(${L_('platten')},w,.5,vec3(.9),1.);gN=vec3(0.,0.,1.);
  }else if(markt(w)<0.){lege(${L_('pflaster')},w,${1 / 2.6},vec3(1.),1.);gA*=mix(vec3(.80,.78,.75),vec3(1.12,1.10,1.06),n1);gA*=.9+.25*n3;
  }else if(dorf>.5&&d<1.95+.05*(n4-.5)){lege(${L_('platten')},vec2(w.x,w.y),.5,vec3(1.),1.);gA*=mix(vec3(.80,.78,.74),vec3(1.10),n1);float mo=smoothstep(1.65,1.95,d+.12*(n4-.5));gA=mix(gA,vec3(.045,.060,.022),mo*.7);
  }else{ // Rasen, Wiese, Hang, Ufer
    frei=0.;float hang=smoothstep(.5,6.,vWP.y),wi=max(step(w.y,-13.4),hang);
    lege(${L_('rasen')},w,${1 / 2.2},vec3(1.),1.);lege(${L_('rasen')},w.yx*vec2(1.,-1.)+.5,${1 / 7.4},vec3(1.),.35+.35*fern);gA*=grasF(w,n1,n3);gA*=mix(1.,.80+.30*n2,wi);
    float wald=hang*smoothstep(.36,.46,vn2(w*.025));gA=mix(gA,gA*vec3(.52,.50,.45)+vec3(.012,.008,.003),wald*.8);
    float erd=smoothstep(.30,.72,mk.r+(n1-.5)*.55+(n2-.5)*.3)*(1.-hang);lege(${L_('erde')},w,${1 / 2.6},vec3(1.15,1.1,1.),erd);lege(${L_('kies')},w,${1 / 1.5},vec3(.9),erd*smoothstep(.45,.75,n3+n2*.2)*.8);
    float st=smoothstep(.62,.80,1.-G.y+(n1-.5)*.18);if(st>.01){lege(${L_('fels')},vec2(w.x+w.y,vWP.y),.0625,vec3(1.),st);}
    float uf=smoothstep(-.03,-.20,vWP.y+(n1-.5)*.12);lege(${L_('kies')},w,${1 / 1.5},vec3(.86,.80,.68),uf);gA*=mix(1.,.45,smoothstep(${(WATER + .10).toFixed(2)},${(WATER - .02).toFixed(2)},vWP.y));gR=mix(gR,.35,smoothstep(${(WATER + .08).toFixed(2)},${(WATER).toFixed(2)},vWP.y));
    gA*=mix(1.,.72,smoothstep(2.35,1.95,d)*dorf);
  }
  #ifdef KRATER
  { // Schichten: Grasnarbe oder Asphalt, Schotter, Erde, Lehm
    float t=kr.r+(n2-.5)*.07+(n4-.5)*.035,au=smoothstep(.0,.05,kr.g)*smoothstep(.35,.62,n1*.6+n2*.4+kr.g*2.);vec3 e=mix(vec3(1.05,1.,.95),vec3(1.75,1.42,1.05),smoothstep(.55,1.1,t));
    if(frei>.5){float a=smoothstep(.10,.13,t);gA*=mix(1.,.5,smoothstep(.0,.03,t));lege(${L_('kies')},w,${1 / 1.5},vec3(.8),a);lege(${L_('erde')},w,${1 / 2.6},e,smoothstep(.27,.33,t));}
    else{lege(${L_('erde')},w,${1 / 2.6},e*.72,smoothstep(.015,.05,t));lege(${L_('erde')},w,${1 / 2.6},e,smoothstep(.10,.16,t));}
    lege(${L_('erde')},w,${1 / 2.6},vec3(1.),au*.9);gO*=1.-.25*smoothstep(.1,1.2,kr.r);}
  #endif
  float me=smoothstep(.30,.55,sc.g+(n1-.5)*.35+(n2-.5)*.25),so=smoothstep(.16,.62,sc.r+(n2-.5)*.32+(n4-.5)*.18);
  if(frei<.5)lege(${L_('erde')},w,${1 / 2.6},vec3(.85),me*.92);
  float sn=0.;if(uSchnee>.01){sn=frei>.5?(d<0.?smoothstep(.45,.75,n1+.25*exp(-pow(abs(d)-.3,2.)*6.))*.75:smoothstep(.30,.60,n1+n2*.15)*.92):1.;
    #ifdef KRATER
    sn*=smoothstep(.05,.0,kr.r);
    #endif
    sn*=uSchnee*(1.-me)*smoothstep(-.4,-.06,vWP.y+(n2-.5)*.12)*(1.-smoothstep(.40,.62,1.-G.y));lege(${L_('schnee')},w,${1 / 2.8},vec3(1.),sn);}
  gA=mix(gA,vec3(.014,.012,.011),so*.92);gR=mix(gR,.95,so);
  #else // ---- Berge: Wald, Almen, Fels, Schnee ----
  float sn=0.,n1=fb2(w*.012),n2=fb2(w*.05+4.),y=vWP.y+(n1-.5)*90.,st=1.-G.y;vec3 q=vWP/46.;vec3 bw=pow(abs(G),vec3(4.));bw/=bw.x+bw.y+bw.z;
  { vec3 A=vec3(0.),a;vec4 M;float H;vec2 x0=dFdx(q.zy),x1=dFdy(q.zy),z0=dFdx(q.xy),z1=dFdy(q.xy),y0=dFdx(q.xz),y1=dFdy(q.xz);a=textureGrad(tBA,vec3(q.zy,${L_('fels')}),x0,x1).rgb;A+=a*a*2.*bw.x;a=textureGrad(tBA,vec3(q.xy,${L_('fels')}),z0,z1).rgb;A+=a*a*2.*bw.z;a=textureGrad(tBA,vec3(q.xz,${L_('fels')}),y0,y1).rgb;A+=a*a*2.*bw.y;gA=A*(.75+.5*n1);}
  gA=mix(gA,vec3(.085,.115,.040)*(.7+.6*n2),smoothstep(.42,.24,st+(n2-.5)*.25)*smoothstep(330.,190.,y));
  { float t=vn2(w*.115)*.6+vn2(w*.31+5.)*.4,wa=smoothstep(.62,.40,st+(n2-.5)*.18)*smoothstep(190.,120.,y);gA=mix(gA,vec3(.022,.042,.014)*(.45+1.1*t),wa);G=normalize(G+wa*vec3(vn2(w*.23)-.5,0.,vn2(w*.23+7.)-.5)*.9);}
  sn=smoothstep(.62,.40,st+(n2-.5)*.3)*max(uSchnee,smoothstep(250.,330.,y));gA=mix(gA,vec3(.78,.83,.92),sn);
  gN=vec3(0.,0.,1.);gR=.95;gO=1.;
  #endif
  vec3 N=normalize(G*gN.z+vec3(gN.x,0.,gN.y));float sh=
  #ifdef BERG
  1.;
  #else
  sonne(vWP,G);
  #endif
  float aI;vec3 o=lichtS(vWP,N,G,V,gA,gR,0.,gO,sh,0.,aI);vec3 lp=texture2D(uLampT,muv).rgb*uLampK*inM;o+=gA*lp*(.7+.3*gO);
  if(sn>.3&&D<26.){vec2 sg=floor(w*85.);float hh=h21(sg),tw=fract(hh*57.+dot(V,vec3(9.,5.,11.))),sp=step(.988,h21(sg+7.7))*pow(tw,28.)*sn*smoothstep(26.,6.,D);o+=(uSunE*sh+amb(N)*.5+lp)*sp*7.;}
  o=dunst(o,vWP,V,D,aI);gl_FragColor=vec4(o,aI);}`;
const bodenMat = (d = {}) => mitLicht(new THREE.ShaderMaterial({ vertexShader: BODEN_V, fragmentShader: BODEN_F, uniforms: WU, defines: d }));
const matBoden = bodenMat();

// ---- Masken: R Trampelpfad, G hier wächst kein Gras, B Blumenwiese ----
const Maske = {
  init() {
    const S = this.S = coarse ? 1024 : 2048, c = this.c = document.createElement('canvas'); c.width = c.height = S; const g = this.g = c.getContext('2d'), k = this.k = S / MAPS; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.setTransform(k, 0, 0, k, S / 2, S / 2); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
    const R = seeded(5), path = (w, pts, a = 170) => { g.strokeStyle = `rgb(${a},${a},0)`; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    path(3.4, [[0, -11], [0, -22], [2, -40], [0, -52]]); path(2.2, [[-62, -53], [-30, -49], [0, -51], [24, -50], [62, -54]]); path(1.7, [[0, -26], [-26, -34], [-40, -46]]); path(1.7, [[2, -30], [30, -36], [24, -52]]); g.fillStyle = 'rgb(75,40,0)'; g.beginPath(); g.ellipse(0, -30, 19, 9, 0, 0, TAU); g.fill();
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(120,90,0,.5)'; g.beginPath(); g.arc(R() * 130 - 65, -14 - R() * 36, .2 + R() * .6, 0, TAU); g.fill(); }
    this.t = new THREE.CanvasTexture(c); this.t.flipY = false; this.t.colorSpace = THREE.NoColorSpace; this.t.anisotropy = 4; WU.uMaskT.value = this.t;
  },
  kahl(x, z, w, d, ry = 0) { const g = this.g; g.save(); g.translate(x, z); g.rotate(-ry); g.fillStyle = 'rgb(0,255,0)'; g.fillRect(-w / 2, -d / 2, w, d); g.restore(); },
  fertig() { this.t.needsUpdate = true; },
};
const buildMask = () => Maske.init();

function buildTerrain() {
  Krater.init(); const P = [], Nn = [], I = [], put = (x, y, z, n = [0, 1, 0]) => { P.push(x, y, z); Nn.push(...n); return P.length / 3 - 1; };
  // Fahrbahn unten, darüber die Inseln zwischen den Straßen
  { const X = [-138, -134, 134, 138], Z = [-46, 120, 124], id = Z.map(z => X.map(x => put(x, -fahrT(x, z), z))); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i], d = id[j + 1][i + 1]; I.push(a, c, b, b, c, d); } }
  for (const b of BLOCKS) { const o = blockRand(b).pts, s = new THREE.Shape(o.map(p => new THREE.Vector2(p.x, p.z))), g = new THREE.ShapeGeometry(s), q = g.attributes.position, k = P.length / 3; for (let i = 0; i < q.count; i++) put(q.getX(i), 0, q.getY(i)); for (let i = 0; i < g.index.count; i += 3) { const a = g.index.getX(i) + k, c = g.index.getX(i + 1) + k, e = g.index.getX(i + 2) + k; const cr = (P[c * 3] - P[a * 3]) * (P[e * 3 + 2] - P[a * 3 + 2]) - (P[c * 3 + 2] - P[a * 3 + 2]) * (P[e * 3] - P[a * 3]); if (cr > 0) I.push(a, e, c); else I.push(a, c, e); } }
  // Umland als Raster mit Loch; am Ufer feiner
  const f = coarse ? 2 : 1, gr = (a, b, n, st) => { const o = []; for (let i = 1; i <= n; i++) o.push(a + (b - a) * (st * i / n + (1 - st) * (i / n) ** 2.2)); return o; };
  const xs = []; for (let x = -280; x <= 280; x += 6 * f) if (Math.abs(Math.abs(x) - 138) > 3 * f) xs.push(x); xs.push(-138, 138, ...gr(280, 660, 13, .4), ...gr(-280, -660, 13, .4)); xs.sort((a, b) => a - b);
  const zs = []; for (let z = -47.5; z > -78; z -= 1.5 * f) zs.push(z); for (let z = -82; z > -350; z -= 6 * f) zs.push(z); zs.push(-46, 124, ...gr(-350, -660, 11, .5), ...gr(124, 660, 30, .3)); for (let z = -34; z < 122; z += 12) zs.push(z); zs.sort((a, b) => a - b);
  const id = zs.map(z => xs.map(x => { const e = 1.2, a = groundH(x + e, z) - groundH(x - e, z), b = groundH(x, z + e) - groundH(x, z - e), l = Math.hypot(a, 2 * e, b), rand_ = Math.abs(x) === 138 && z >= -46 && z <= 124 || (z === -46 || z === 124) && Math.abs(x) <= 138; return put(x, rand_ ? 0 : groundH(x, z), z, rand_ ? [0, 1, 0] : [-a / l, 2 * e / l, -b / l]); }));
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { if (xs[i] >= -138 && xs[i + 1] <= 138 && zs[j] >= -46 && zs[j + 1] <= 124) continue; const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i], d = id[j + 1][i + 1]; I.push(a, c, b, b, c, d); }
  const mk = (P, N, I, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return m; };
  mk(P, Nn, I, matBoden); buildBerge(mk);
  // Kraterflicken: feines Netz über jeder Mulde
  { const n = 44, g = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), m = Krater.patch = new THREE.InstancedMesh(g, bodenMat({ KRATER: 1 }), Krater.CAP); m.count = 0; m.frustumCulled = false; scene.add(m); }
  buildBordstein();
}
// Inseln zwischen den Straßen: Rechtecke, an Einmündungen gerundet. s = Seiten an der Straße [links, rechts, vorn (−z), hinten]
const BLOCKS = [
  { x0: -138, x1: 138, z0: -46, z1: -11.4, s: [0, 0, 0, 1] }, { x0: -138, x1: -36.8, z0: -4.6, z1: 93.2, s: [0, 1, 1, 1] }, { x0: -31.2, x1: 31.2, z0: -4.6, z1: 93.2, s: [1, 1, 1, 1] }, { x0: 36.8, x1: 138, z0: -4.6, z1: 93.2, s: [1, 0, 1, 1] },
  { x0: -138, x1: -36.8, z0: 98.8, z1: 124, s: [0, 1, 1, 0] }, { x0: -31.2, x1: 31.2, z0: 98.8, z1: 124, s: [1, 1, 1, 0] }, { x0: 36.8, x1: 138, z0: 98.8, z1: 124, s: [1, 0, 1, 0] }];
function blockRand(b) { // Umriss im Uhrzeigersinn, dazu die Strecken am Bordstein
  const R = 4, { x0, x1, z0, z1, s: [l, r, v, h] } = b, pts = [], lines = []; const eck = (x, z, sx, sz, rund, a0) => { if (!rund) return [{ x, z }]; const o = []; for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; o.push({ x: x + sx * R + Math.cos(a) * R, z: z + sz * R + Math.sin(a) * R }); } return o; };
  const A = eck(x0, z0, 1, 1, l && v, Math.PI), B = eck(x1, z0, -1, 1, r && v, -Math.PI / 2), C = eck(x1, z1, -1, -1, r && h, 0), D = eck(x0, z1, 1, -1, l && h, Math.PI / 2); pts.push(...A, ...B, ...C, ...D);
  const seg = (P, Q, an) => { if (an) lines.push([P[P.length - 1], Q[0]]); }, bog = P => { for (let i = 0; i < P.length - 1; i += 2) lines.push([P[i], P[i + 2]]); }; seg(A, B, v); if (B.length > 1) bog(B); seg(B, C, r); if (C.length > 1) bog(C); seg(C, D, h); if (D.length > 1) bog(D); seg(D, A, l); if (A.length > 1) bog(A); return { pts, lines };
}
function buildBordstein() {
  const M = [], up = V(0, 1, 0); for (const b of BLOCKS) for (const [p, q] of blockRand(b).lines) { const L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(L / 1.02)), l = L / n, a = Math.atan2(-(q.z - p.z), q.x - p.x); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(p.x, q.x, t), z = lerp(p.z, q.z, t); M.push(new Matrix4().compose(V(x - Math.sin(a) * -.075, -.05 + (hash2(i, x | 0) - .5) * .006, z - Math.cos(a) * -.075), new Quaternion().setFromAxisAngle(up, a + (hash2(i + 9, z | 0) - .5) * .006), V((l - .008), 1, 1))); } }
  const g = new MB(0).st('beton', 0, { k: .5 }).add(kantenBox(1, .13, .15, .018), [.42, .415, .40], new Matrix4()).geo(), m = new THREE.InstancedMesh(g, matLiegt, M.length); M.forEach((x, i) => { m.setMatrixAt(i, x); const v = .82 + .3 * hash2(i, 5); m.setColorAt(i, new Color(v, v, v * .98)); }); m.frustumCulled = false; scene.add(m);
  Stapel.L.push({ mesh: m, geo: g, mat: matLiegt, n: M.length, cap: M.length, weit: 9, flach: true, einfach: () => new MB(0).st('beton', 0, { k: .5 }).box(1, .13, .15, 0, 0, 0, [.42, .415, .40]).geo() });
}
// ---- Bergkette: Kämme und Rinnen aus gefaltetem Rauschen, weich beleuchtet ----
const bergH = (x, z) => {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), nord = .62 + .85 * Math.max(0, -Math.sin(a)) ** 1.5, wx = x + 190 * (fbm(x * .0021 + 3, z * .0021 + 8, 3) - .5), wz = z + 190 * (fbm(x * .0021 + 31, z * .0021 + 5, 3) - .5);
  let k = 0, amp = 1, f = .0026, w = 1, n = 0; for (let i = 0; i < 6; i++) { let v = 1 - Math.abs(noise2(wx * f + 11 * i, wz * f + 7 * i) * 2 - 1); v *= v * w; w = clamp(v * 1.7, 0, 1); k += v * amp; n += amp; amp *= .48; f *= 2.07; } k /= n;
  const big = Math.pow(fbm(Math.cos(a) * 1.9 + 9, Math.sin(a) * 1.9 + 4, 3), 1.35); return -14 + sstep(520, 1020, r) * (70 + 560 * big * nord) * (.32 + 1.05 * k) * (1 - .45 * sstep(1250, 1700, r));
};
function buildBerge(mk) {
  const seg = coarse ? 240 : 420, lay = coarse ? 26 : 44, P = [], N = [], I = []; for (let l = 0; l <= lay; l++) { const t = l / lay, r = 500 + 1180 * Math.pow(t, 1.25); for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, e = 5 + 8 * t, h = bergH(x, z), dx = bergH(x + e, z) - bergH(x - e, z), dz = bergH(x, z + e) - bergH(x, z - e), q = Math.hypot(dx, 2 * e, dz); P.push(x, h, z); N.push(-dx / q, 2 * e / q, -dz / q); } }
  for (let l = 0; l < lay; l++) for (let i = 0; i < seg; i++) { const a = l * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; I.push(a, b, c, b, d, c); } mk(P, N, I, bodenMat({ BERG: 1 }));
}

// ---- Gras: Büschel aus echten Halmen rund um die Kamera, Ort und Form rechnet die Grafikkarte ----
const Gras = {
  ringe: [], uD: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  build() {
    for (const m of this.ringe) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); const i = lichtMats.indexOf(m.material); if (i >= 0) lichtMats.splice(i, 1); } this.ringe = [];
    const ring = (n, cell, blades, seg, w, lo, hi) => {
      const P = [], I = []; for (let b = 0; b < blades; b++) { const o = P.length / 3; for (let s = 0; s < seg; s++) { P.push(-1, s / seg, b, 1, s / seg, b); } P.push(0, 1, b); for (let s = 0; s < seg - 1; s++) { const a = o + s * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const a = o + (seg - 1) * 2; I.push(a, a + 1, a + 2); }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.instanceCount = n * n;
      const m = new THREE.Mesh(g, mitLicht(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Object.assign({ uG: { value: new THREE.Vector4(n, cell, lo, hi) }, uB: { value: new THREE.Vector2(w, blades) }, uM: { value: new THREE.Vector2() }, uD: this.uD }, WU), vertexShader: GRAS_V, fragmentShader: GRAS_F }))); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); this.ringe.push(m);
    };
    // nah viele feine Halme, weiter weg wenige breite: feinere wären dort schmaler als ein Bildpunkt
    let lo = 0; [[.118, 3, .0042], [.19, 2, .0088], [.40, 2, .0155]].forEach(([cell, seg, w], i) => { const r = G.q.gras[i], n = Math.round(r * 2 / cell); if (!n) return; ring(n, cell, 5, seg, w, lo, n * cell * .5); lo = n * cell * .36; });
  },
  tick() { // Gitter vor die Kamera schieben; Druckwellen drücken das Gras weg
    const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; for (const m of this.ringe) { const g = m.material.uniforms.uG.value, v = g.x * g.y * .36; m.material.uniforms.uM.value.set(e[12] - e[8] / l * v, e[14] - e[10] / l * v); m.visible = e[13] < 40; }
    for (let i = 0; i < 4; i++) { const h = FXV.shocks[i], o = this.uD.value[i]; if (h && h.y < 25) o.set(h.x, h.z, h.r, 1 - h.r / h.max); else o.w = 0; }
  },
};
const GRAS_V = GLSL_NOISE + '\n#define ECKPUNKT\n' + GLSL_LICHT + GLSL_BODEN + `
uniform vec4 uG,uD[4];uniform vec2 uB,uM;uniform vec3 uWind;uniform sampler2D uMaskT,uScorchT,uKratT;uniform float uSchnee;varying vec3 vWP,vN,vC;varying float vS,vT;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);vWP=vN=vC=vec3(0.);vS=1.;vT=0.;
  int id=gl_InstanceID,n=int(uG.x);vec2 c=floor(uM/uG.y)+vec2(float(id%n),float(id/n))-floor(uG.x*.5);vec3 h=vec3(h21(c),h21(c+37.),h21(c+91.));vec2 w=(c+h.xy)*uG.y;
  vec2 rel=w-cameraPosition.xz,cen=w-uM;float D=length(rel),rd=max(abs(cen.x),abs(cen.y)),fade=smoothstep(uG.w,uG.w*.72,rd)*(uG.z>0.?smoothstep(uG.z*.55,uG.z,D):1.);if(fade<.02)return;
  if(w.y<-46.||w.y>124.||abs(w.x)>138.)return;vec4 q=viewMatrix*vec4(w.x,0.,w.y,1.);if(q.z>1.5||abs(q.x)>-q.z*2.6+2.)return; // hinter oder neben der Kamera
  float d=strasse(w),n1=fb2(w*.42),n3=fb2(w*.045+7.);if(d<1.98+.10*h.z||markt(w)<.12*h.z)return;vec2 u=w/${MAPS}.+.5;vec3 mk=textureLod(uMaskT,u,0.).rgb;vec2 sc=textureLod(uScorchT,u,0.).rg,kr=textureLod(uKratT,u,0.).rg;
  float weg=max(mk.r*1.3,mk.g),k=(1.-smoothstep(.25,.62,weg+(h.z-.5)*.3))*(1.-smoothstep(.22,.5,max(sc.g,sc.r)+(h.x-.5)*.25))*(1.-smoothstep(.02,.05,max(kr.r,kr.g*.6)));if(k<.05||uSchnee>.6)return;
  float wiese=step(w.y,-13.4),b=position.z,f=h21(c+b*13.7),f2=h21(c*1.7+b*5.3+3.),rand_=smoothstep(2.5,2.0,d);
  float hoch=mix(.050+.028*f+.03*rand_,.10+.17*f*f+.10*smoothstep(.45,.75,n1),wiese)*(.7+.6*h.z)*k*fade,br=uB.x*(.7+.6*f2)*mix(1.,1.25,wiese)*(.5+.5*fade);
  float a=f*6.2831853,t=position.y,s=position.x;vec2 dir=vec2(cos(a),sin(a));vec2 ort=w+(vec2(f2,fract(f*7.3))-.5)*uG.y*1.25;
  // Wind in Wellen, dazu die Druckwelle
  float wv=vn2(ort*.35-uWind.xz*uT*.55)*1.5-.35+.25*sin(uT*4.1+f*20.+ort.x*2.);vec2 bi=dir*(.35+.5*f2)+uWind.xz*.16*wv;for(int i=0;i<4;i++){if(uD[i].w>0.){vec2 e=ort-uD[i].xy;float r=length(e);bi+=e/(r+.1)*exp(-pow((r-uD[i].z)*.28,2.))*3.2*uD[i].w;}}
  float bl=min(length(bi),1.6);bi*=bl/(length(bi)+1e-4);vec3 p=vec3(ort.x,0.,ort.y);float hh=hoch*(1.-.28*bl*bl*t*.6);p.y+=hh*t;p.xz+=bi*hoch*t*t*.9;
  vec2 sd=normalize(vec2(-rel.y,rel.x)+dir*.6*D);p.xz+=sd*s*br*(1.-t*.75);vec3 nn=normalize(vec3(dir.x*.55+bi.x*.2,1.,dir.y*.55+bi.y*.2));
  vec3 g=mix(vec3(.052,.105,.018),vec3(.118,.198,.036),f2)*grasF(ort,n1,n3)*1.12;g=mix(g,vec3(.30,.27,.11),step(.94,f2)*.8);
  if(wiese>.5&&b<.5&&h.z>.90&&uG.y<.2){ // Blüten: Gänseblümchen, Löwenzahn, Klee
    float art=h.x;p.y=hoch*(.75+.35*f);vec2 o=t<.2?vec2(s,-1.):t<.5?vec2(s,.0):vec2(s*.6,1.);if(t>.9)o=vec2(0.,1.2);p.xz=ort+bi*hoch*.5+o*(art<.45?.011:.014);g=art<.45?vec3(.78,.78,.74):art<.8?vec3(.85,.58,.02):vec3(.50,.16,.42);nn=vec3(0.,1.,0.);t=1.;}
  vWP=p;vN=nn;vT=t;vC=g;vS=sonne(p+vec3(0.,.02,0.),vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const GRAS_F = GLSL_NOISE + GLSL_LICHT + `
varying vec3 vWP,vN,vC;varying float vS,vT;uniform sampler2D uLampT;uniform float uLampK;
void main(){vec3 V=cameraPosition-vWP;float D=length(V);V/=D;vec3 N=normalize(vN);float oc=.30+.70*vT,aI;vec3 S=vec3(0.),L=uSunE*vS*max(dot(N,uSunD),0.);lichter(vWP,N,vec3(0.,1.,0.),V,.4,L,S);
  float du=pow(max(dot(-V,uSunD),0.),3.)*vS;vec3 I=vC*amb(N)*oc,o=I+vC*L*(.45+.55*vT)+vC*vec3(1.25,1.3,.35)*uSunE*du*.9*vT;o+=vC*texture2D(uLampT,vWP.xz/${MAPS}.+.5).rgb*uLampK*(.5+.5*vT);aI=lum(I)/(lum(o)+1e-4);o=dunst(o,vWP,V,D,aI);gl_FragColor=vec4(o,aI*.7);}`;
