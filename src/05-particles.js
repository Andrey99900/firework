// ============================================================
//  05 Partikel – die ganze Bewegung rechnet die Grafikkarte.
//  Jeder Stern folgt einer geschlossenen Flugformel mit Luftwiderstand,
//  deshalb kosten zehntausende Funken fast keine Prozessorzeit.
// ============================================================
const GLSL_MOVE = `
uniform float uT;uniform vec3 uWind;
vec3 fly(vec3 p0,vec3 v0,float k,float g,float t,float mode,float seed){
  k=max(k,.04);vec3 vt=uWind*.75+vec3(0.,-9.81*g/k,0.);if(k<.12)vt.xz*=.15;
  vec3 p=p0+vt*t+(v0-vt)*(1.-exp(-k*t))/k;
  if(mode>2.5&&mode<3.5){ // Bienen: schwirren davon
    float a=seed*80.+t*(9.+6.*fract(seed*7.)),r=min(t*2.4,3.2);vec3 d=normalize(v0+.001),s=normalize(cross(d,vec3(.3,1.,.2))),u=cross(s,d);p+=(s*cos(a)+u*sin(a)+d*sin(a*.37)*1.3)*r;}
  if(mode>6.5&&mode<7.5){ // Sog: spiralig ins Zentrum
    float R=v0.x*pow(max(0.,1.-t*k),.6),a=v0.y+t*(3.+26./(R+1.6));p=p0+vec3(cos(a)*R,sin(a+v0.z)*R*.16*sin(v0.z),sin(a)*R);}
  return p;}
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}`;
// dieselbe Formel für die CPU (Kollisionen, Tochterexplosionen)
function flyAt(p, v, k, g, t, o) {
  k = Math.max(k, .04); const w = k < .12 ? .15 : 1, wx = G.wind.x * .75 * w, wy = G.wind.y * .75 - 9.81 * g / k, wz = G.wind.z * .75 * w, e = (1 - Math.exp(-k * t)) / k;
  o.x = p.x + wx * t + (v.x - wx) * e; o.y = p.y + wy * t + (v.y - wy) * e; o.z = p.z + wz * t + (v.z - wz) * e; return o;
}
function velAt(v, k, g, t, o) { k = Math.max(k, .04); const w = k < .12 ? .15 : 1, wx = G.wind.x * .75 * w, wy = G.wind.y * .75 - 9.81 * g / k, wz = G.wind.z * .75 * w, e = Math.exp(-k * t); o.x = wx + (v.x - wx) * e; o.y = wy + (v.y - wy) * e; o.z = wz + (v.z - wz) * e; return o; }

// Ringpuffer mit 20 Werten je Teilchen
class Pool {
  constructor(cap, stride = 20) {
    this.cap = cap; this.st = stride; this.d = new Float32Array(cap * stride); this.head = 0; this.high = 0; this.last = 0; this.lo = -1; this.wrapped = false; this.used = 0;
    this.buf = new THREE.InstancedInterleavedBuffer(this.d, stride, 1); this.buf.setUsage(THREE.DynamicDrawUsage); this.geo = new THREE.InstancedBufferGeometry(); this.geo.instanceCount = 0;
    ['iP', 'iV', 'iC', 'iD', 'iM'].slice(0, stride / 4).forEach((n, i) => this.geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
  }
  slot(end) { const i = this.head; if (this.lo < 0) this.lo = i; this.head++; if (this.head > this.high) this.high = this.head; if (this.head >= this.cap) { this.head = 0; this.flushTo(this.cap); this.lo = 0; } if (end > this.last) this.last = end; this.used++; return i; }
  flushTo(hi) { if (this.lo >= 0 && hi > this.lo) { this.buf.addUpdateRange(this.lo * this.st, (hi - this.lo) * this.st); this.buf.needsUpdate = true; } this.lo = -1; }
  patch(i) { this.buf.addUpdateRange(i * this.st, this.st); this.buf.needsUpdate = true; }
  tick() { if (this.lo >= 0) this.flushTo(this.head); if (this.high && G.t > this.last) { this.head = 0; this.high = 0; } this.geo.instanceCount = this.high; }
  clear() { this.head = this.high = 0; this.lo = -1; this.last = 0; this.d.fill(0); }
}

const POOLS = {};
const DEPTHCUT = `uniform sampler2D uDepth;uniform float uDepthOn;uniform vec2 uRes;`;
// ---- S: Funken und Sterne als kurze Lichtstriche ----
const mSpark = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
  vertexShader: GLSL_MOVE + `
  attribute vec4 iP,iV,iC,iD,iM;uniform vec2 uRes;uniform float uProj,uShut,uPx,uGlut;varying vec3 vC;varying vec4 vS;varying float vH;
  void main(){
    float t=uT-iP.w,L=iV.w,mode=floor(iM.z+.5),sd=iM.w;vC=vec3(0.);vS=vec4(0.);vH=0.;gl_Position=vec4(2.,2.,2.,1.);
    if(t<=0.||t>=L)return;
    float f=t/L,sh=min(t,uShut);
    vec3 a=fly(iP.xyz,iV.xyz,iM.x,iM.y,t,mode,sd),b=fly(iP.xyz,iV.xyz,iM.x,iM.y,t-sh,mode,sd);
    if(mode==5.){if(a.y<.03){a.y=.03+(.03-a.y)*.32;b.y=min(b.y,a.y+.06);if(b.y<.03)b.y=.03+(.03-b.y)*.32;}}else{a.y=max(a.y,.03);b.y=max(b.y,.03);}
    vec4 ca=projectionMatrix*viewMatrix*vec4(a,1.),cb=projectionMatrix*viewMatrix*vec4(b,1.);
    if(ca.w<.12||cb.w<.12)return;
    vec2 pa=ca.xy/ca.w*uRes*.5,pb=cb.xy/cb.w*uRes*.5,d=pa-pb;float len=length(d);vec2 dir=len>.01?d/len:vec2(1.,0.);
    if(len>uRes.y*.6)return;
    float px=iC.w*uProj/ca.w,mn=1.15*uPx,k=1.;if(px<mn){k=px/mn;px=mn;}px=min(px,uRes.y*.09);
    float hw=px;
    vec3 c=mix(iC.rgb,iD.rgb,smoothstep(iD.w-.04,iD.w+.04,f));float I=1.;
    if(mode<4.5){ // Sterne
      I=(1.-smoothstep(.62,1.,f))*(.82+.18*sin(uT*47.+sd*90.));float hot=exp(-t*7.);c=mix(c,vec3(max(c.r,max(c.g,c.b))),hot*.75);I*=1.+hot*2.4;
      if(mode==1.){float s=step(.7,h11(floor(uT*17.+sd*113.)+sd*517.));I*=s*3.2*step(.06,f);} // Blinksterne
      if(mode==2.)I*=.25+1.7*step(.5,h11(floor(uT*26.)+sd*317.));
      if(mode==4.)I*=smoothstep(iD.w-.05,iD.w,f);
    }else if(mode==5.)I=pow(1.-f,1.4)*(.75+.5*h11(floor(uT*40.)+sd*200.));
    else if(mode==6.){I=pow(1.-f,2.)*1.6;hw*=1.+f*.8;}
    else I=(1.-pow(f,6.))*smoothstep(0.,.08,f);
    vC=c*I*k*uGlut*pow(2.*hw/(2.*hw+len),.55);vH=I;
    vec2 pr=vec2(-dir.y,dir.x),co=position.xy;vec2 p=mix(pb,pa,co.x*.5+.5)+dir*co.x*hw+pr*co.y*hw;
    vS=vec4((co.x>0.?len:0.)+co.x*hw,co.y*hw,len,hw);
    gl_Position=vec4(p/(uRes*.5)*ca.w,ca.z,ca.w);
  }`,
  fragmentShader: DEPTHCUT + `varying vec3 vC;varying vec4 vS;varying float vH;
  void main(){float x=clamp(vS.x,0.,vS.z);float r=length(vec2(vS.x-x,vS.y))/max(vS.w,1e-3);if(r>1.)discard;
    if(uDepthOn>.5&&gl_FragCoord.z>texture2D(uDepth,gl_FragCoord.xy/uRes).r+2e-6)discard;
    float tail=vS.z>1.?mix(.25,1.,x/vS.z):1.;float g=1.-r;float core=pow(g,5.);vec3 c=vC*(g*g*.9+core*1.2)*tail;c+=dot(vC,vec3(.33))*core*.8*tail;gl_FragColor=vec4(c,1.);}`,
});
// ---- T: Schweife aus einzeln verglühenden Funken ----
const mTrail = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: GLSL_MOVE + `
  attribute vec4 iP,iV,iC,iD,iM;uniform vec2 uRes;uniform float uProj,uEmb,uPx,uGlut;uniform sampler2D uDepth;uniform float uDepthOn;varying vec3 vC;
  void main(){
    float age=uT-iP.w,el=iD.x,sd=iM.w,id=float(gl_VertexID);gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec3(0.);
    if(age<=0.||age>iV.w+el)return;
    float rate=uEmb/el,n=floor(age*rate)-id;if(n<0.)return;
    float h=h11(n*1.37+sd*917.),te=(n+h)/rate;if(te>age||te>iV.w)return;
    float a=age-te,le=el*(.3+.7*h11(n*3.1+sd*431.));if(a>le)return;
    vec3 j=h31(n+sd*577.)*2.-1.,p=fly(iP.xyz,iV.xyz,iM.x,iM.y,te,iM.z,sd);
    p+=j*iD.y*(1.-exp(-2.2*a))+uWind*a*.55*(1.-exp(-1.5*a));p.y-=iD.z*a*a/(1.+a);p.y=max(p.y,.03);
    float f=1.-a/le,I=f*sqrt(f)*(1.5+2.6*exp(-a*7.));
    I*=mix(1.,2.6*step(.62,h11(floor(uT*21.+h*7.)+n*.71+sd*91.)),iD.w);
    vec4 c=projectionMatrix*viewMatrix*vec4(p,1.);if(c.w<.15)return;
    float px=iC.w*uProj/c.w*(.75+.75*h),mn=1.7*uPx,k=1.;if(px<mn){k=px/mn;px=mn;}px=min(px,22.*uPx);
    if(uDepthOn>.5){vec3 q=c.xyz/c.w;vec2 s=q.xy*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return;if(q.z*.5+.5>texture2D(uDepth,s).r+2e-6)return;}
    vC=iC.rgb*I*k*uGlut;gl_PointSize=px;gl_Position=c;
  }`,
  fragmentShader: `varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;r=1.-r;gl_FragColor=vec4(vC*r*r,1.);}`,
});

// ---- Rauch und Feuerbälle ----
const smokeTex = (() => {
  const S = 512, H = 256, d = new Uint8Array(S * S * 4), dens = new Float32Array(H * H);
  for (let k = 0; k < 4; k++) {
    const ox = (k & 1) * H, oy = (k >> 1) * H, s = k * 37.7;
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      const u = x / H * 2 - 1, v = y / H * 2 - 1, r = Math.hypot(u, v), a = fbm(u * 2.4 + s + 9, v * 2.4 + s, 5), b = Math.abs(fbm(u * 4.5 + s, v * 4.5 + 5 + s, 3) * 2 - 1);
      dens[y * H + x] = clamp((1.04 - r) * 1.25 + (a - .5) * 1.9 - b * .35, 0, 1) * sstep(1, .72, r);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      const i = y * H + x, q = ((oy + y) * S + ox + x) * 4, D = dens[i], l = dens[y * H + Math.max(0, x - 2)], r = dens[y * H + Math.min(H - 1, x + 2)], t = dens[Math.max(0, y - 2) * H + x], b = dens[Math.min(H - 1, y + 2) * H + x];
      const u = x / H * 2 - 1, v = y / H * 2 - 1; d[q] = D * 255; d[q + 1] = fbm(x / 22 + s, y / 22, 3) * 255; d[q + 2] = clamp(u * .55 + (l - r) * 2.6, -1, 1) * 127 + 128; d[q + 3] = clamp(v * .55 + (t - b) * 2.6, -1, 1) * 127 + 128;
    }
  }
  const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
U.uSmokeTex = { value: smokeTex }; U.uSonE = { value: V() }; U.uSonD = { value: V(0, 1, 0) }; U.uGlut = { value: 1 };
const mSmoke = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
  // iP: Ort, Startzeit | iV: Geschwindigkeit, Lebensdauer | iC: Farbe, Deckkraft | iD: Größe Start, Größe Ende, Hitze, Zufall | iM: Widerstand, Auftrieb, Drehung, Art (1 = Pilzkopf, -1 = Flamme am eigenen Körper)
  vertexShader: GLSL_MOVE + `
  attribute vec4 iP,iV,iC,iD,iM;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];uniform vec3 uAmb;varying vec2 vU;varying vec4 vA;varying vec3 vL,vD;varying vec4 vT;varying float vZ;
  void main(){
    float t=uT-iP.w,L=iV.w;gl_Position=vec4(2.,2.,2.,1.);vU=vec2(0.);vA=vec4(0.);vL=vec3(0.);vD=vec3(0.);vT=vec4(0.);vZ=0.;if(t<=0.||t>=L)return;
    float f=t/L,k=max(iM.x,.05),e=(1.-exp(-k*t))/k;vec3 p;
    if(iM.w>.5){ // rollender Pilzkopf: iV = Winkel, Startphase, Radius
      float H=iP.y+iV.z*2.35*(1.-exp(-t*.42)),R=iV.z*(.22+.78*(1.-exp(-t*.5))),r=R*.46,a=iV.y+t*(1.9*exp(-t*.12));
      float q=R+cos(a)*r;p=vec3(iP.x+cos(iV.x)*q,H+sin(a)*r*.9,iP.z+sin(iV.x)*q)+uWind*t*.35;
    }else{p=iP.xyz+iV.xyz*e+uWind*(t-(1.-exp(-.8*t))/.8)*.9;p.y+=iM.y*(t-(1.-exp(-.7*t))/.7);p.y=max(p.y,.15);}
    float sz=mix(iD.x,iD.y,1.-exp(-t*(iM.w>.5?.7:2.6/max(L*.45,.35))));
    float fade=smoothstep(0.,.05+.02*L*step(iD.z,.01),t)*(1.-smoothstep(.45,1.,f));
    vec3 I=vec3(0.),D=vec3(0.);
    for(int i=0;i<${NL};i++){vec3 d=uLP[i].xyz-p;float q=dot(d,d)+uLP[i].w;vec3 c=uLC[i]/q;I+=c;D+=normalize(d)*dot(c,vec3(.33));}
    vL=I*.10;vL=vL/(1.+max(vL.r,max(vL.g,vL.b))*1.7)+uAmb*.8;vD=(viewMatrix*vec4(D,0.)).xyz;vD/=(length(vD)+1e-4);
    vec4 v=viewMatrix*vec4(p,1.);float ich=step(iM.w,-.5),near=mix(smoothstep(.4,2.6,-v.z),smoothstep(.12,.3,-v.z),ich);
    float a=iD.w*40.+iM.z*t*.5,c=cos(a),s=sin(a);vec2 co=position.xy;v.xy+=mat2(c,s,-s,c)*co*sz;
    float v4=floor(iD.w*3.999);vU=(co*.5+.5)*.5*.985+.004+vec2(mod(v4,2.),floor(v4*.5))*.5;
    vA=vec4(iC.rgb,iC.a*fade*near);vT=vec4(iD.z*pow(max(0.,1.-f*1.15),1.6),f,c,s);vZ=ich>.5?v.z:-v.z;gl_Position=projectionMatrix*v;
  }`,
  fragmentShader: `uniform sampler2D uSmokeTex,uDepth;uniform vec3 uSonE,uSonD;uniform float uGlut;uniform vec2 uRes;uniform float uNear,uFar,uDepthOn;uniform float uSD;varying vec2 vU;varying vec4 vA;varying vec3 vL,vD;varying vec4 vT;varying float vZ;
  void main(){
    vec4 s=texture2D(uSmokeTex,vU);float d=smoothstep(vT.y*.42*s.g,.55+vT.y*.3,s.r);float a=d*vA.a;if(a<.004)discard;
    vec2 nn=s.ba*2.-1.;nn=vec2(vT.z*nn.x-vT.w*nn.y,vT.w*nn.x+vT.z*nn.y);vec3 n=normalize(vec3(nn,.65));
    float z=uNear*uFar/(uFar-texture2D(uDepth,gl_FragCoord.xy/uRes*uSD).r*(uFar-uNear));a*=clamp((z-abs(vZ))*(vZ<0.?14.:.9)+.15,0.,1.);
    float w=clamp(dot(n,vD)*.62+.5,0.,1.4);vec3 c=vA.rgb*vL*(.35+w*1.25);vec3 sd=(viewMatrix*vec4(uSonD,0.)).xyz;float so=clamp(dot(n,sd)*.62+.42,0.,1.)*(1.-.30*s.g);c+=vA.rgb*uSonE*so*.72;
    float h=vT.x*(.18+s.r*1.15)*(.25+1.5*s.g*s.g*1.4);vec3 e=vec3(1.,.17,.015)*smoothstep(.04,.5,h)*.55+vec3(1.,.40,.06)*smoothstep(.40,1.,h)*1.05+vec3(1.,.78,.42)*smoothstep(.95,1.8,h)*2.4;e*=mix(1.,uGlut,.6);
    gl_FragColor=vec4(c*a+e*a,a*(1.-.35*clamp(h,0.,1.)));}`,
});
U.uSD = { value: 1 };

// ---- C: Papierschnipsel, die liegen bleiben ----
const mConf = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide,
  vertexShader: GLSL_MOVE + `
  attribute vec4 iP,iV,iC,iD;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];uniform vec3 uAmb;varying vec3 vC;varying float vF;
  void main(){float t=uT-iP.w;gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vF=0.;if(t<0.||iV.w<=0.||t>iV.w)return;
    float k=iD.x,sd=iD.y;vec3 p=fly(iP.xyz,iV.xyz,k,.55,t,0.,sd);float sw=min(t*2.,1.);p.x+=sin(t*3.1+sd*70.)*.22*sw;p.z+=cos(t*2.7+sd*50.)*.22*sw;
    float g=iD.w+.012+fract(sd*37.)*.012,land=step(p.y,g);
    if(land>.5){float a=0.,b=t;for(int i=0;i<12;i++){float m=(a+b)*.5;if(fly(iP.xyz,iV.xyz,k,.55,m,0.,sd).y<g)b=m;else a=m;}p=fly(iP.xyz,iV.xyz,k,.55,b,0.,sd);sw=min(b*2.,1.);p.x+=sin(b*3.1+sd*70.)*.22*sw;p.z+=cos(b*2.7+sd*50.)*.22*sw;p.y=g;}
    float a=sd*63.+(1.-land)*t*(4.+9.*fract(sd*13.)),b2=(1.-land)*(t*(5.+8.*fract(sd*29.)))+land*.12*sin(sd*90.);
    vec3 X=vec3(cos(a),0.,sin(a)),Z=vec3(-sin(a)*cos(b2),sin(b2),cos(a)*cos(b2)),n=cross(Z,X);vec2 co=position.xy*iC.w*vec2(1.,.6+.8*fract(sd*5.));p+=X*co.x+Z*co.y;
    vec3 I=uAmb*1.6;for(int i=0;i<${NL};i++){vec3 d=uLP[i].xyz-p;float q=dot(d,d)+uLP[i].w;I+=uLC[i]/q*(.25+.75*abs(dot(normalize(d),n)))*.318;}
    vC=iC.rgb*I;vec4 v=viewMatrix*vec4(p,1.);vF=-v.z;gl_Position=projectionMatrix*v;}`,
  fragmentShader: `uniform vec3 uFogC,uGlow;uniform float uFogD;varying vec3 vC;varying float vF;void main(){gl_FragColor=vec4(mix(vC,uFogC+uGlow,1.-exp(-vF*uFogD)),1.);}`,
});

const QUAD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], poolHooks = [];
function buildPools() {
  const lo = SET.q === 'low', caps = { S: lo ? 16000 : 52000, T: lo ? 2600 : 9000, M: lo ? 700 : 2400, C: lo ? 2500 : 9000 };
  for (const [k, mat, sc, st] of [['S', mSpark, sparkScene, 20], ['T', mTrail, sparkScene, 20], ['M', mSmoke, smokeScene, 20], ['C', mConf, scene, 16]]) {
    if (POOLS[k]) { POOLS[k].mesh.removeFromParent(); POOLS[k].geo.dispose(); }
    const p = POOLS[k] = new Pool(caps[k], st);
    if (k === 'T') { p.geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(64 * 3), 3)); p.geo.setDrawRange(0, G.q.emb); p.mesh = new THREE.Points(p.geo, mat); }
    else { p.geo.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3)); p.geo.setIndex([0, 1, 2, 0, 2, 3]); p.mesh = new THREE.Mesh(p.geo, mat); }
    p.mesh.frustumCulled = false; p.mesh.renderOrder = k === 'M' ? 1 : 2; if (k === 'C') { p.mesh.castShadow = false; } sc.add(p.mesh);
  }
  U.uEmb.value = G.q.emb; for (const f of poolHooks) f();
}
// Funke/Stern: Ort, Geschwindigkeit, Dauer, Größe, Farbe, zweite Farbe ab Anteil ch, Widerstand, Schwere, Art, Verzögerung
function emitS(x, y, z, vx, vy, vz, life, size, r, g, b, k, gr, mode = 0, delay = 0, r2 = r, g2 = g, b2 = b, ch = 2) {
  const P = POOLS.S, t0 = G.t + delay, i = P.slot(t0 + life) * 20, d = P.d;
  d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = t0; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = size; d[i + 12] = r2; d[i + 13] = g2; d[i + 14] = b2; d[i + 15] = ch; d[i + 16] = k; d[i + 17] = gr; d[i + 18] = mode; d[i + 19] = Math.random();
}
// Schweif: el = Glühdauer der Funken, jit = Streuung, fall = Absinken, gl = Glitzern
function emitT(x, y, z, vx, vy, vz, life, el, r, g, b, size, k, gr, jit = .5, fall = 1.2, gl = 0, mode = 0, delay = 0) {
  const P = POOLS.T, t0 = G.t + delay, s = P.slot(t0 + life + el), i = s * 20, d = P.d;
  d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = t0; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = size; d[i + 12] = el; d[i + 13] = jit; d[i + 14] = fall; d[i + 15] = gl; d[i + 16] = k; d[i + 17] = gr; d[i + 18] = mode; d[i + 19] = Math.random(); return s;
}
function killT(s, t0, life) { const d = POOLS.T.d, i = s * 20; if (s < 0 || Math.abs(d[i + 3] - t0) > .001) return; d[i + 7] = life; POOLS.T.patch(s); }
function killS(s, t0, life) { const d = POOLS.S.d, i = s * 20; if (s < 0 || Math.abs(d[i + 3] - t0) > .001) return; d[i + 7] = life; POOLS.S.patch(s); }
function emitM(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, heat = 0, k = 1.2, up = .4, spin = .3, kind = 0, delay = 0) {
  const P = POOLS.M, t0 = G.t + delay, i = P.slot(t0 + life) * 20, d = P.d;
  d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = t0; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = a; d[i + 12] = s0; d[i + 13] = s1; d[i + 14] = heat; d[i + 15] = Math.random(); d[i + 16] = k; d[i + 17] = up; d[i + 18] = rnd(-spin, spin); d[i + 19] = kind;
}
function emitC(x, y, z, vx, vy, vz, size, c, life = 90, gy = 0) {
  const P = POOLS.C, i = P.slot(G.t + life) * 16, d = P.d;
  d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = G.t; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = c[0]; d[i + 9] = c[1]; d[i + 10] = c[2]; d[i + 11] = size; d[i + 12] = rnd(2.2, 4.5); d[i + 13] = Math.random(); d[i + 14] = 0; d[i + 15] = gy;
}

// ---- Schneefall ----
let snowMesh = null; U.uSnowBox = { value: 34 }; U.uSnowA = { value: 1 };
function buildSnow() {
  if (snowMesh) { snowMesh.removeFromParent(); snowMesh.geometry.dispose(); }
  const n = G.q.snow, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  snowMesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `uniform float uT,uSnowBox,uProj,uSnowA,uPx,uDepthOn;uniform vec3 uWind,uAmb;uniform sampler2D uDepth;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];varying vec3 vC;
    void main(){vec3 q=position;float s=fract(q.x*71.+q.y*13.);vec3 B=vec3(uSnowBox,uSnowBox*.6,uSnowBox);vec3 p=q*B+vec3(uWind.x*uT*.8+sin(uT*.9+s*40.)*.5,-uT*(1.+.7*s),uWind.z*uT*.8+cos(uT*.8+s*30.)*.5);
      p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition;vec4 c=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=c;float px=.016*uProj/max(c.w,.1),mn=1.2*uPx,k=1.;if(px<mn){k=px/mn;px=mn;}gl_PointSize=min(px,9.*uPx);
      if(uDepthOn>.5){vec3 z=c.xyz/c.w;vec2 u=z.xy*.5+.5;if(c.w<.2||z.z*.5+.5>texture2D(uDepth,u).r)gl_Position=vec4(2.,2.,2.,1.);}
      vec3 I=uAmb*1.3;for(int i=0;i<${NL};i++){vec3 d=uLP[i].xyz-p;I+=uLC[i]/(dot(d,d)+uLP[i].w)*.16;}vC=I*k*uSnowA*smoothstep(B.x*.5,B.x*.25,length(p.xz-cameraPosition.xz))*step(0.,p.y);}`,
    fragmentShader: `varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=1.-dot(d,d)*4.;if(r<0.)discard;gl_FragColor=vec4(vC*r,1.);}` }));
  snowMesh.frustumCulled = false; snowMesh.visible = SET.snow && SET.jahr === 'winter'; sparkScene.add(snowMesh);
}
function tickPools() {
  U.uT.value = G.t; U.uShut.value = clamp(.026 * Math.min(1, G.scale + .25), .004, .03);
  for (const k in POOLS) POOLS[k].tick();
}
