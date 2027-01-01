// ============================================================
//  06 Licht und Himmel
//  Ein Himmel aus echter Lichtstreuung, dazu Wolken; aus ihm kommen
//  Umgebungslicht, Spiegelungen und Dunst. Die Sonne wirft Schatten in
//  mehreren Stufen (nah scharf, fern grob), das hellste Feuerwerk ebenso.
// ============================================================
const skyDir = V(-.42, .52, -.81).normalize(); // Richtung zu Sonne oder Mond
const LU = {
  uT: U.uT, uLP: U.uLP, uLC: U.uLC, uLN: { value: 0 }, uLK: { value: .4 }, uBK: { value: 0 }, uFogC: U.uFogC, uFogD: U.uFogD, uGlow: U.uGlow, uFogS: { value: V() },
  uSunD: { value: skyDir }, uSunE: { value: V() }, uSH: { value: Array.from({ length: 9 }, () => V()) }, uBoden: { value: V() },
  tDome: { value: null }, uDomeL: { value: 8 }, tSh: { value: null }, uSM: { value: Array.from({ length: 4 }, () => new Matrix4()) }, uSI: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
};
// Alle Helligkeiten so, dass eine weiße Fläche im Licht der Stärke 1 mit 1 leuchtet
const GLSL_LICHT = `
uniform vec3 uSunD,uSunE,uSH[9],uFogC,uFogS,uGlow,uBoden;uniform float uFogD,uT,uDomeL,uBK,uLK;uniform int uLN;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];
uniform highp sampler2DShadow tSh;uniform mat4 uSM[4];uniform vec4 uSI[4];uniform sampler2D tDome;
float lum(vec3 c){return dot(c,vec3(.25,.65,.10));}
vec2 domUV(vec3 d){float l=length(d.xz);return d.xz/max(l,1e-5)*(acos(clamp(d.y,0.,1.))*.6366198)*.49+.5;}
vec3 himmel(vec3 r,float ro){vec3 s=textureLod(tDome,domUV(r),ro*uDomeL).rgb;float w=ro*.6+.015;return mix(uBoden+uGlow*.6,s+uGlow*1.6,smoothstep(-w,w+.04,r.y));}
vec3 amb(vec3 n){return max(uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y),vec3(0.));}
// Direct3D (Chrome, Edge und Firefox unter Windows) kennt den Schattenvergleich mit fester Stufe nur über Umwege: im Eckpunktprogramm scheitert textureLod ganz
#ifdef ECKPUNKT
float ts(vec2 u,float z){return texture(tSh,vec3(u,z));}
#elif defined(D3D)
float ts(vec2 u,float z){return textureGrad(tSh,vec3(u,z),vec2(0.),vec2(0.));}
#else
float ts(vec2 u,float z){return textureLod(tSh,vec3(u,z),0.);}
#endif
float pcf(vec2 u,float z,float t){
#if PCF==0
  return ts(u,z);
#elif PCF==1
  vec2 q=u/t+.5,b=floor(q),f=q-b,w0=3.-2.*f,w1=1.+2.*f,a=(2.-f)/w0-1.,c=f/w1+1.;b=(b-.5)*t;a*=t;c*=t;
  return (w0.x*w0.y*ts(b+a,z)+w1.x*w0.y*ts(b+vec2(c.x,a.y),z)+w0.x*w1.y*ts(b+vec2(a.x,c.y),z)+w1.x*w1.y*ts(b+c,z))*.0625;
#else
  vec2 q=u/t+.5,b=floor(q),f=q-b,w0=4.-3.*f,w2=1.+3.*f,a=((3.-2.*f)/w0-2.)*t,m=(3.+f)/7.*t,c=(f/w2+2.)*t;b=(b-.5)*t;
  return (w0.y*(w0.x*ts(b+a,z)+7.*ts(b+vec2(m.x,a.y),z)+w2.x*ts(b+vec2(c.x,a.y),z))+7.*(w0.x*ts(b+vec2(a.x,m.y),z)+7.*ts(b+m,z)+w2.x*ts(b+vec2(c.x,m.y),z))+w2.y*(w0.x*ts(b+vec2(a.x,c.y),z)+7.*ts(b+vec2(m.x,c.y),z)+w2.x*ts(b+c,z)))/144.;
#endif
}
float kachel(int i,vec3 p,vec3 n,out float m){vec3 c=(uSM[i]*vec4(p+n*uSI[i].y,1.)).xyz,a=abs(c-.5);m=max(a.x,a.y);if(m>.485||a.z>.5){m=1.;return 1.;}return pcf(c.xy*.5+uSI[i].zw,c.z,uSI[i].x);}
float sonne(vec3 p,vec3 n){float s=0.,w=1.;for(int i=0;i<KASK;i++){float m,v=kachel(i,p,n,m);if(m<.5){float k=smoothstep(.485,.43,m);s+=w*k*v;w*=1.-k;if(w<.01)break;}}return s+w;}
float glanz(vec3 n,vec3 v,vec3 l,float a){vec3 h=normalize(l+v);float nh=max(dot(n,h),0.),lh=max(dot(l,h),0.),a2=a*a,d=nh*nh*(a2-1.)+1.00001;return min(a2/(d*d*max(.1,lh*lh)*(a*4.+2.)),40.);}
vec2 envB(float ro,float nv){vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*a+r.zw;}
// Feuerwerk und Flammen: gestreutes und gespiegeltes Licht
// Feuerwerk und Lampen: Die Summe läuft sanft in eine Grenze, damit der Boden auch unter vielen Bomben Zeichnung behält
void lichter(vec3 p,vec3 n,vec3 ng,vec3 v,float a,inout vec3 D,inout vec3 S){vec3 d0=vec3(0.),s0=vec3(0.);for(int i=0;i<${NL};i++){if(i>=uLN)break;vec3 l=uLP[i].xyz-p;float q=dot(l,l);vec3 c=uLC[i]*.3183/(q+uLP[i].w);l/=sqrt(q)+1e-4;float nl=max(dot(n,l),0.);
  #if KASK==3
  if(i==0&&uBK>.5&&nl>0.){float m;c*=kachel(3,p,ng,m);}
  #endif
  d0+=c*nl;s0+=c*nl*glanz(n,v,l,a);}float k=1./(1.+max(d0.r,max(d0.g,d0.b))*uLK);D+=d0*k;S+=s0*k;}
vec3 dunst(vec3 c,vec3 p,vec3 v,float D,inout float aI){float h=(p.y-cameraPosition.y)/170.;h=abs(h)<.01?1.:(1.-exp(-h))/h;float f=1.-exp(-D*uFogD*h);aI*=1.-f;return mix(c,uFogC+uGlow+uFogS*pow(max(dot(-v,uSunD),0.),5.),f);}
vec3 lichtS(vec3 p,vec3 n,vec3 ng,vec3 v,vec3 alb,float ro,float met,float oc,float sh,float haut,out float aI){
  vec3 F0=mix(vec3(.04),alb,met),dif=alb*(1.-met);float a=max(ro*ro,.0016),nv=max(dot(n,v),0.),nl=max(dot(n,uSunD),0.);
  vec3 D=uSunE*(nl*sh),S=D*glanz(n,v,uSunD,a);if(haut>0.){vec3 w=vec3(.27,.145,.10)*haut;D=uSunE*sh*max((dot(n,uSunD)+w)/(1.+w),0.);}lichter(p,n,ng,v,a,D,S);
  vec3 r=reflect(-v,n);vec2 e=envB(ro,nv);float so=clamp(pow(nv+oc,exp2(-16.*ro-1.))-1.+oc,0.,1.)*clamp(1.+1.3*dot(r,ng),0.,1.);
  vec3 I=dif*amb(n)*oc+himmel(r,ro)*(F0*e.x+e.y)*so,o=dif*D+F0*S;aI=lum(I)/(lum(I+o)+1e-4);return I+o;}
`;
const LDEF = () => Object.assign({ PCF: G.q.pcf, KASK: G.q.kask }, GPU.d3d ? { D3D: 1 } : {});
const lichtMats = []; // Programme, die bei anderer Grafikstufe neu übersetzt werden müssen
const mitLicht = m => { Object.assign(m.defines || (m.defines = {}), LDEF()); lichtMats.push(m); return m; };

// ---- Schattenkarte: vier Kacheln, 0–2 Sonne nah bis fern, 3 hellstes Feuerwerk ----
const tiefeMat = (o = {}) => new THREE.ShaderMaterial({ uniforms: o.uniforms || {}, vertexShader: `${o.vor || ''}\nvoid main(){vec4 q=vec4(position,1.);${o.form || ''}\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\n${o.nach || 'gl_Position=projectionMatrix*modelViewMatrix*q;'}}`, fragmentShader: o.frag || 'void main(){}', side: THREE.DoubleSide, colorWrite: false, blending: THREE.NoBlending, polygonOffset: true, polygonOffsetFactor: 1.4, polygonOffsetUnits: 3 });
const matTiefe = tiefeMat();
const Schatten = {
  RAD: [13, 46, 170], VOR: [8, 28, 90], cams: [], alt: [], n: 0, blitz: null, bn: -9,
  build() {
    if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.rt = null; }
    const s = G.q.shadow * 2; this.S = s; const d = new THREE.DepthTexture(s, s, G.q.shadow > 1024 ? THREE.UnsignedIntType : THREE.UnsignedShortType); d.magFilter = d.minFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare;
    this.rt = new THREE.WebGLRenderTarget(s, s, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: d, generateMipmaps: false }); LU.tSh.value = d; this.alt.length = 0;
    for (let i = 0; i < 4; i++) { const c = this.cams[i] || (this.cams[i] = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900)); c.layers.set(1); LU.uSI.value[i].set(1 / s, 0, (i & 1) * .5, (i >> 1) * .5); LU.uSM.value[i].set(0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 1); }
    this.rt.scissorTest = true; const old = renderer.getRenderTarget(); this.rt.viewport.set(0, 0, s, s); this.rt.scissor.set(0, 0, s, s); renderer.setRenderTarget(this.rt); renderer.clear(true, true, false); renderer.setRenderTarget(old);
  },
  neu() { this.alt.length = 0; },
  stelle(i, dir, x, z, r) { // Kamera auf Rasterpunkte setzen, damit Kanten beim Gehen nicht flimmern
    const c = this.cams[i], T = G.q.shadow, tex = 2 * r / T; c.position.set(0, 0, 0); c.up.set(0, 1, 0); if (Math.abs(dir.y) > .98) c.up.set(0, 0, 1); c.lookAt(-dir.x, -dir.y, -dir.z); c.updateMatrixWorld(); const e = c.matrixWorld.elements;
    const px = Math.round((x * e[0] + z * e[2]) / tex) * tex, py = Math.round((x * e[4] + z * e[6]) / tex) * tex, pz = x * e[8] + z * e[10]; c.position.set(px * e[0] + py * e[4] + (pz + 430) * e[8], px * e[1] + py * e[5] + (pz + 430) * e[9], px * e[2] + py * e[6] + (pz + 430) * e[10]);
    c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); c.updateMatrixWorld(); LU.uSM.value[i].set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); LU.uSI.value[i].y = tex * (1.3 + G.q.pcf * .9);
  },
  render() {
    const e = camera.matrixWorld.elements, cx = e[12], cz = e[14]; let fx = -e[8], fz = -e[10]; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; this.n++; const tun = [];
    for (let i = 0; i < G.q.kask; i++) {
      const k = G.q.kask === 2 ? i + (i ? .35 : 0) : i, r = G.q.kask === 2 ? [15, 80][i] : this.RAD[i], v = G.q.kask === 2 ? [8, 40][i] : this.VOR[i], x = cx + fx * v, z = cz + fz * v, a = this.alt[i], w = a ? Math.hypot(a.x - x, a.z - z) / r : 9, alter = a ? this.n - a.n : 999;
      if (w > [.02, .06, .12][i] || alter >= [G.q.pcf ? 1 : 2, G.q.pcf ? 4 : 12, 70][i]) { this.stelle(i, skyDir, x, z, r); this.alt[i] = { x, z, n: this.n }; tun.push(i); }
    }
    if (!this.blitz) this.bn = -9; else if (G.q.kask === 3 && this.n - this.bn > 1) { const b = this.blitz; this.bn = this.n; this.stelle(3, b.dir, b.x, b.z, 80); tun.push(3); }
    if (!tun.length) return; const T = G.q.shadow, sw = [];
    const weit = []; scene.traverseVisible(o => { if (o.castShadow && o.isMesh) { sw.push(o, o.material); o.material = o.userData.tiefe || matTiefe; o.layers.enable(1); if (o.nurWeit) weit.push(o); } });
    renderer.setRenderTarget(null); for (const i of tun) { const X = (i & 1) * T, Y = (i >> 1) * T; this.rt.viewport.set(X, Y, T, T); this.rt.scissor.set(X, Y, T, T); renderer.setRenderTarget(this.rt); renderer.clear(false, true, false); Stapel.schatten(this.cams[i], i); for (const o of weit) o.visible = i === G.q.kask - 1; renderer.render(scene, this.cams[i]); renderer.setRenderTarget(null); }
    for (const o of weit) o.visible = true; for (let i = 0; i < sw.length; i += 2) { sw[i].material = sw[i + 1]; sw[i].layers.disable(1); }
  },
};
renderHooks.schatten = () => { if (Schatten.rt) Schatten.render(); Stapel.ohne(); };

const LM = {
  list: [],
  build() { Schatten.build(); for (const m of lichtMats) { Object.assign(m.defines, LDEF()); m.needsUpdate = true; } },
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
      const d2 = (l.x - cx) ** 2 + (l.y - cy) ** 2 + (l.z - cz) ** 2, e = l.cur / (d2 + 260); if (!(e >= 0)) { l.on = false; l.cur = l.w = 0; continue; } l.w = e; load += e;
      const g = l.cur / (d2 + 5200) * .0026; gl.x += l.c[0] * g; gl.y += l.c[1] * g; gl.z += l.c[2] * g;
    }
    const L = this.list.filter(l => l.cur > .02).sort((a, b) => b.w - a.w);
    // Das hellste Licht am Himmel wirft Schatten und steht dafür an erster Stelle
    let b = null; if (G.q.kask === 3) for (const l of L) if (l.y > 9 && l.cur / ((l.x - cx) ** 2 + l.y * l.y + (l.z - cz) ** 2) > .02 * ENV.blitz) { b = l; break; }
    if (b) { L.splice(L.indexOf(b), 1); L.unshift(b); const look = camera.getWorldDirection(_va), fx = cx + look.x * 32, fz = cz + look.z * 32; Schatten.blitz = { x: fx, z: fz, dir: V(b.x - fx, b.y, b.z - fz).normalize() }; } else Schatten.blitz = null; LU.uBK.value = b ? 1 : 0;
    for (let i = 0; i < NL; i++) { const l = L[i], p = U.uLP.value[i], c = U.uLC.value[i]; if (l) { p.set(l.x, Math.max(l.y, .4), l.z, l.soft + .6); const I = Math.min(l.cur, 90000); c.set(l.c[0] * I, l.c[1] * I, l.c[2] * I); } else { p.set(0, -999, 0, 1); c.set(0, 0, 0); } } LU.uLN.value = Math.min(L.length, G.q.lights + 1);
    FXV.load = damp(FXV.load, load, load > FXV.load ? 12 : 2.2, dt); FXV.expo = ENV.expo / (1 + Math.min(FXV.load, 8) * .055);
  },
};

// ---- Tageszeiten ----
// h = Sonnenhöhe in Grad, az = Himmelsrichtung (0 Nord zum See, 90 Ost), K = Sonnenstärke, dunst = Trübung, wolk = Bewölkung
const TIMES = {
  tag:        { name: 'Tag', h: 44, az: 312, K: 2.9, trueb: 1.25, wolk: .42, him: 1.7, expo: .76, glut: 3.4, lamp: 0, star: 0, bloom: [2.6, 4.7], fog: .00050, kon: 1.09, blitz: 14 },
  abend:      { name: 'Abendsonne', h: 11, az: 262, K: 3.2, trueb: 1.5, wolk: .44, him: 1.5, ms: [.006, .016, .040], expo: 1.12, glut: 2.2, lamp: .22, star: 0, bloom: [1.9, 4], fog: .0009, kon: 1.10, blitz: 7 },
  daemmerung: { name: 'Dämmerung', h: -3.2, az: 276, K: 38, trueb: 1.3, wolk: .42, ms: [.018, .040, .092], expo: 1.15, glut: 1.25, lamp: .85, star: .35, bloom: [.8, 2], fog: .0011, kon: 1.12, mond: .16, blitz: 1.6 },
  nacht:      { name: 'Nacht', h: 31, az: 333, K: 0, trueb: 1, wolk: .40, expo: 1.42, glut: 1, lamp: 1, star: 1, bloom: [.55, 1.6], fog: .0016, kon: 1.08, top: [.0040, .0084, .0255], hor: [.0160, .0255, .0560], mond: .42, blitz: 1 },
};
const ENV = { expo: 1.2, lamp: 1, cur: null, blitz: 1 };
const GLSL_LUFT = `
const float RE=6371e3,RA=6431e3;const vec3 bR=vec3(5.80e-6,13.56e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);uniform vec3 uS;uniform float uTr;
vec2 rsi(vec3 o,vec3 d,float r){float b=dot(o,d),h=b*b-dot(o,o)+r*r;if(h<0.)return vec2(1.,-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 rho(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3));}
vec3 durch(vec3 o){return exp(-(bR*o.x+vec3(4.4e-6*uTr)*o.y+bO*o.z));}
vec3 zurSonne(vec3 p){vec2 g=rsi(p,uS,RE);float b=g.y>g.x&&g.x>0.?smoothstep(6e4,0.,g.y-g.x):1.;float t=rsi(p,uS,RA).y;vec3 o=vec3(0.);for(int i=0;i<9;i++){float a=float(i)/9.,c=float(i+1)/9.,x0=a*a*t,x1=c*c*t;o+=rho(max(length(p+uS*(x0+x1)*.5)-RE,0.))*(x1-x0);}return durch(o)*b;}
// Himmelslicht in Richtung d, je Stärke 1 der Sonne außerhalb der Luft
vec3 luft(vec3 d){vec3 p=vec3(0.,RE+300.,0.);float t=rsi(p,d,RA).y;float m=dot(d,uS),pR=.0597*(1.+m*m),g=.80,pM=.1194*(1.-g*g)*(1.+m*m)/((2.+g*g)*pow(1.+g*g-2.*g*m,1.5));vec3 o=vec3(0.),L=vec3(0.);
  for(int i=0;i<26;i++){float a=float(i)/26.,c=float(i+1)/26.,x0=a*a*t,x1=c*c*t,ds=x1-x0;vec3 q=p+d*(x0+x1)*.5,r=rho(max(length(q)-RE,0.));o+=r*ds;vec3 T=durch(o-r*ds*.5),s=zurSonne(q);
    L+=T*ds*(s*(bR*r.x*pR+4.0e-6*uTr*r.y*pM)+pow(s,vec3(.35))*(bR*r.x+4.0e-6*uTr*r.y)*.0796*.30);}
  return L;}`;
const mDome = fsMat(GLSL_NOISE + GLSL_REIN + GLSL_LUFT + `
  precision highp sampler3D;uniform sampler3D tN;uniform int uSt;uniform float uK,uW,uNa,uMo,uHi;uniform vec3 uTop,uHor,uMD,uMS; // uMS: mehrfach gestreutes Blau nach Sonnenuntergang
  float rm(float x,float a,float b,float c,float d){return c+clamp((x-a)/(b-a),0.,1.)*(d-c);}
  float dichte(vec3 p,float h,bool fein){vec2 w=p.xz*.00011;float cv=clamp(uW+(fb2(w*1.1+3.7)-.5)*.95,0.,1.),pr=smoothstep(0.,.10,h)*smoothstep(1.,.25,h);if(cv<.05)return 0.;
    vec4 n=textureLod(tN,p*vec3(.000088,.00016,.000088),0.);float b=max(rm(n.r*pr,1.-cv,1.,0.,1.)*cv-.03,0.)*1.12;if(b<=0.||!fein)return b;vec4 k=textureLod(tN,p*.00062+.37,0.);return clamp(rm(b,(1.-k.g)*.44,1.,0.,1.),0.,1.);}
  float hg(float m,float g){return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.0796;}
  void main(){
    vec2 q=(vUv-.5)/.49;float r=length(q);float th=min(r,1.)*1.5707963;vec3 d=vec3(q.x/max(r,1e-5)*sin(th),cos(th),q.y/max(r,1e-5)*sin(th));d.y=max(d.y,.0025);d=normalize(d);
    vec3 S=uNa>.5?uMD:uS,c=uNa>.5?mix(uHor,uTop,pow(clamp(d.y*1.7,0.,1.),.55)):luft(d)*uK*uHi+uMS*(.62+.38*d.y)*(1.+.5*max(dot(d,uS),0.));float m=dot(d,S);
    vec3 sl=uNa>.5?vec3(.62,.74,1.)*uMo*.30:zurSonne(vec3(0.,RE+2600.,0.))*uK;
    if(uNa>.5)c+=vec3(.62,.74,1.)*uMo*(pow(max(m,0.),42.)*.10+pow(max(m,0.),7.)*.035);
    float A=0.;vec3 C=vec3(0.);
    { // hohe Schleierwolken
      float t=8200./max(d.y,.02);vec2 w=d.xz*t*.00006;w+=.35*vec2(fb2(w*2.),fb2(w*2.+9.));float z=smoothstep(.52,.95,fb2(vec2(w.x*2.2+w.y*.8,w.y*7.)+4.))*smoothstep(.04,.30,d.y)*.34;c=mix(c,c*.5+sl*(.055+.10*hg(m,.75)*6.),z*(uNa>.5?.5:1.));A=z*.6;}
    if(d.y>.022){ // Haufenwolken: Strahl durch die Wolkenschicht, je Schritt fünf Proben zum Licht
      const float H0=1500.,DH=1650.;float t0=H0/d.y,t1=(H0+DH)/d.y;t0=min(t0,46000.);t1=min(t1,t0+15000.);float st=(t1-t0)/float(uSt),t=t0+st*ign(gl_FragCoord.xy),T=1.;vec3 am=(uNa>.5?uTop*2.2+uHor*.6:(luft(vec3(0.,1.,0.))*1.5+luft(normalize(vec3(-S.x,.35,-S.z)))*.6)*uK*uHi*1.12+uMS*1.1);
      float P=mix(hg(m,.62),hg(m,-.18),.42)*4.2;vec3 L=vec3(0.);float dist=0.,ww=0.;
      for(int i=0;i<uSt;i++){vec3 p=d*t;float h=(p.y-H0)/DH,D=dichte(p,h,true);if(D>.004){float e=0.,a=55.;for(int j=0;j<5;j++){vec3 l=p+S*a;e+=dichte(l,(l.y-H0)/DH,j<2)*a*.9;a*=1.75;}float s=.026,B=max(exp(-e*s*.55),.55*exp(-e*s*.12))*(1.-.62*exp(-D*9.)*(1.-max(m,0.)*.8));
          vec3 li=sl*B*P+am*(.30+.70*h)*(.75+.25*D);float dT=exp(-D*st*s);L+=T*(1.-dT)*li;dist+=T*(1.-dT)*t;ww+=T*(1.-dT);T*=dT;if(T<.02)break;}t+=st;}
      if(ww>.001){float f=exp(-dist/ww/32000.)*smoothstep(.022,.085,d.y);C=L/ww;A=max(A,ww*f);c=mix(c,C,ww*f);}}
    gl_FragColor=vec4(rein(c),clamp(A,0.,1.));}`, { tN: { value: null }, uSt: { value: 16 }, uS: { value: V(0, 1, 0) }, uMD: { value: V(0, 1, 0) }, uMS: { value: V() }, uTr: { value: 1 }, uK: { value: 1 }, uHi: { value: 1 }, uW: { value: .5 }, uNa: { value: 0 }, uMo: { value: 0 }, uTop: { value: V() }, uHor: { value: V() } }, { blending: THREE.NoBlending });
// Aus der fertigen Himmelskarte abgelesen (node test/licht.mjs): Sonne, Himmelslicht auf eine waagerechte Fläche, Dunst am Horizont und zur Sonne hin, neun Kugelfunktionen je Farbe.
// Fest eingetragen, weil manche Browser zum Schutz vor Wiedererkennung verfälschen, was ein Spiel von der Grafikkarte zurückliest. Schon ein Ausreißer machte sonst alles weiß
const HIMMELSLICHT = {
  tag:        { sonne: [2.656, 2.371, 1.973], oben: [.2975, .3952, .5887], dunst: [.6627, .8881, .9931], dunstS: [.921, 1.157, 1.25], ku: [.6791, .9022, 1.245, .4566, .6067, .9036, -.1743, -.1739, -.1836, -.1944, -.1991, -.2116, -.1955, -.1991, -.2149, -.1945, -.1953, -.2082, .02641, .08465, .1219, .1863, .19, .1934, .2694, .3225, .3158] },
  abend:      { sonne: [2.338, 1.577, .8137], oben: [.2423, .2847, .3819], dunst: [.6293, .6995, .6137], dunstS: [2.153, 1.718, 1.146], ku: [.6962, .7498, .8467, .3719, .437, .5862, .03296, .02775, .02364, -.3558, -.2607, -.1754, -.1852, -.145, -.1125, .003236, .006345, .01162, -.1552, -.07315, -.02201, -.103, -.08324, -.06193, .5696, .4851, .3376] },
  daemmerung: { sonne: [0, 0, 0], oben: [.0884, .08873, .1457], dunst: [.1846, .09461, .08988], dunstS: [.7411, .3117, .1825], ku: [.2174, .1755, .249, .1357, .1362, .2237, -.0065, -.002929, -.002168, -.1051, -.05873, -.05094, -.0328, -.02758, -.03674, -.0009815, -.0005178, -.0001385, .01916, .006574, -.007042, .005351, .002449, .002714, .09209, .02974, -.008589] },
  nacht:      { sonne: [0, 0, 0], oben: [.007307, .01252, .03144], dunst: [.01274, .02071, .0471], dunstS: [.01675, .02537, .05304], ku: [.01586, .02624, .06279, .01122, .01921, .04827, -.00436, -.005184, -.006933, -.002205, -.002634, -.003565, -.002163, -.002571, -.003443, -.004452, -.005303, -.007113, .003853, .005083, .008199, .003108, .003688, .004918, .003461, .004877, .008542] },
};
const Himmel = {
  auf: null, stand: '', // laufender Auftrag für die große Karte; Tageszeit, die gerade gebacken ist
  rauschen() { // 3D-Rauschen für die Wolken: R weiche Ballen, G feine Zellen
    const N = 64, t = new THREE.WebGL3DRenderTarget(N, N, N, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType }); const x = t.texture; x.minFilter = x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping; x.generateMipmaps = false;
    const m = fsMat(`uniform float z;uint pc(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
      vec3 h3(ivec3 p,int F,int s){p=((p%F)+F)%F;uint a=pc(uint(p.x)+pc(uint(p.y)+pc(uint(p.z)+pc(uint(s))))),b=pc(a);return vec3(float(a),float(b),float(pc(b)))/4294967296.;}
      float wo(vec3 q,int F,int s){q*=float(F);ivec3 c=ivec3(floor(q));vec3 f=fract(q);float d=9.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec3 g=ivec3(i,j,k);vec3 r=vec3(g)+h3(c+g,F,s)-f;d=min(d,dot(r,r));}return 1.-min(sqrt(d),1.);}
      float gr(vec3 q,int F,int s){q*=float(F);ivec3 c=ivec3(floor(q));vec3 f=fract(q),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int i=0;i<2;i++){ivec3 g=ivec3(i,j,k);vec3 w=mix(1.-u,u,vec3(g));r+=w.x*w.y*w.z*dot(h3(c+g,F,s)*2.-1.,f-vec3(g));}return r;}
      void main(){vec3 q=vec3(vUv,z);float p=0.,a=.5;int F=4;for(int i=0;i<4;i++){p+=a*gr(q,F,i+3);a*=.55;F*=2;}p=clamp(p*1.15+.5,0.,1.);float w=wo(q,4,20)*.625+wo(q,8,21)*.25+wo(q,16,22)*.125,k=wo(q,6,30)*.6+wo(q,12,31)*.28+wo(q,24,32)*.12;
        float b=clamp((p-(w-1.))/(2.-w),0.,1.);b=mix(b,w,.35);gl_FragColor=vec4(smoothstep(.10,.92,b),k,p,1.);}`, { z: { value: 0 } }, { blending: THREE.NoBlending });
    for (let i = 0; i < N; i++) { m.uniforms.z.value = (i + .5) / N; fsMesh.material = m; renderer.setRenderTarget(t, i); renderer.render(fsScene, fsCam); } renderer.setRenderTarget(null); m.dispose(); mDome.uniforms.tN.value = x;
  },
  // Sofort eine kleine Karte, die große entsteht danach Kachel für Kachel: So rechnet die Grafikkarte nie lange am Stück
  backen(e, name) {
    const u = mDome.uniforms, s = G.q.dome, a = (90 - e.az) * Math.PI / 180, h = e.h * Math.PI / 180, S = V(Math.cos(h) * Math.cos(a), Math.sin(h), -Math.cos(h) * Math.sin(a)), na = !e.K, tief = e.h < 0; this.licht(e, HIMMELSLICHT[name], S, na, tief);
    if (this.stand === name && this.rt && this.rt.width === s) return; this.stand = name; // die Jahreszeit ändert nur das Licht vom Boden
    if (!u.tN.value) this.rauschen(); u.uS.value.copy(S); u.uMD.value.copy(na ? S : skyDir); u.uTr.value = e.trueb; u.uK.value = e.K * Math.PI; u.uW.value = e.wolk; u.uHi.value = e.him || 1; u.uMS.value.set(...(e.ms || [0, 0, 0])); u.uNa.value = na ? 1 : 0; u.uMo.value = e.mond || 0; if (na) { u.uTop.value.set(...e.top); u.uHor.value.set(...e.hor); }
    const mk = n => mkRT(n, n, { minFilter: THREE.LinearMipmapLinearFilter }); if (!this.klein) this.klein = mk(256); this.kachel(this.klein, 0, 1, 16); this.glaetten(this.klein); this.zeig(this.klein);
    if (!this.rt || this.rt.width !== s) { if (this.rt) this.rt.dispose(); this.rt = mk(s); } this.auf = { i: 0, n: s > 1024 ? 8 : 4 };
  },
  kachel(rt, i, n, schritte) { const k = rt.width / n; rt.scissor.set(i % n * k, (i / n | 0) * k, k, k); rt.scissorTest = true; rt.texture.generateMipmaps = i === n * n - 1; mDome.uniforms.uSt.value = schritte; pass(mDome, rt, false); rt.scissorTest = false; },
  zeig(rt) { LU.tDome.value = rt.texture; LU.uDomeL.value = Math.log2(rt.width) - 3.2; },
  tick(m = 1) { const a = this.auf; if (!a) return false; const ende = a.n * a.n; for (; m > 0 && a.i < ende; m--) this.kachel(this.rt, a.i++, a.n, G.q.wolk); if (a.i < ende) return true; this.glaetten(this.rt); this.zeig(this.rt); this.auf = null; return false; },
  ganz() { while (this.tick(4)); },
  glaetten(rt) { // Körnung der Wolkenproben über vier mal vier Punkte mitteln. Die Karte braucht dafür schon ihre kleinen Stufen, sonst liest die Grafikkarte nur Schwarz
    const s = rt.width, t = mkRT(s, s), m = this.mG || (this.mG = fsMat('uniform sampler2D t;uniform float p;void main(){gl_FragColor=(texture2D(t,vUv+vec2(-p,-p))+texture2D(t,vUv+vec2(p,-p))+texture2D(t,vUv+vec2(-p,p))+texture2D(t,vUv+vec2(p,p)))*.25;}', { t: { value: null }, p: { value: 0 } }, { blending: THREE.NoBlending }));
    m.uniforms.p.value = 1 / s; m.uniforms.t.value = rt.texture; pass(m, t, false); m.uniforms.t.value = t.texture; m.uniforms.p.value = .5 / s; rt.texture.generateMipmaps = true; pass(m, rt, false); m.uniforms.t.value = null; t.dispose(); renderer.setRenderTarget(null);
  },
  // Umgebungslicht, Dunst- und Bodenfarbe aus der Tabelle
  licht(e, w, S, na, tief) {
    const mond = e.mond || 0, dir = tief || na ? (na ? S : V(-.45, .55, -.70).normalize()) : S; skyDir.copy(dir); const E = LU.uSunE.value; if (tief || na) E.set(.60 * mond, .75 * mond, 1 * mond); else E.set(...w.sonne); // Mond statt Sonne, wenn sie untergegangen ist
    const alb = SET.jahr === 'winter' ? [.62, .66, .74] : [.115, .125, .070], bo = [0, 1, 2].map(k => alb[k] * (w.oben[k] + [E.x, E.y, E.z][k] * Math.max(0, dir.y) * .75)); LU.uBoden.value.set(...bo);
    const L = Array.from({ length: 9 }, (_, i) => w.ku.slice(i * 3, i * 3 + 3)), W = 32, H = 16, dw = TAU / (W * H); // untere Halbkugel: Licht, das der Boden zurückwirft
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { const a = (i + .5) / W * TAU, y = -(j + .5) / H, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r; [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)].forEach((B, q) => { for (let k = 0; k < 3; k++) L[q][k] += bo[k] * B * dw; }); }
    const Y = [.282095, .488603, .488603, .488603, 1.092548, 1.092548, .315392, 1.092548, .546274], A = [1, 2 / 3, 2 / 3, 2 / 3, .25, .25, .25, .25, .25], pl = na ? .006 : 0; LU.uSH.value.forEach((v, i) => v.set(...L[i].map(x => x * Y[i] * A[i]))); LU.uSH.value[0].add(_va.set(pl * .8, pl, pl * 1.7));
    const s0 = LU.uSH.value[0], hor = w.dunst.slice(), horS = w.dunstS.map((v, k) => Math.max(0, v - hor[k])); if (tief) [s0.x, s0.y, s0.z].forEach((v, k) => { hor[k] = hor[k] * .4 + v * .6; horS[k] *= .75; }); U.uFogC.value.setRGB(...hor); LU.uFogS.value.set(...horS); U.uAmb.value.set(s0.x * 1.1 + E.x * .30, s0.y * 1.1 + E.y * .30, s0.z * 1.1 + E.z * .30); this.sun = w.sonne;
  },
};
const mSky = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: Object.assign({ uStar: { value: 1 }, uNa: { value: 0 }, uAur: { value: 0 }, uSunD: { value: V(0, 1, 0) }, uSunC: { value: V() }, uMD: { value: skyDir }, uMo: { value: 1 } }, { uT: U.uT, uLP: U.uLP, uLC: U.uLC, uGlow: U.uGlow, uFogC: U.uFogC, uFogS: LU.uFogS, tDome: LU.tDome }),
  vertexShader: 'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vec4 p=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: GLSL_NOISE + `
  varying vec3 vP;uniform sampler2D tDome;uniform vec3 uMD,uSunD,uSunC,uGlow,uFogC,uFogS;uniform float uStar,uT,uNa,uAur,uMo;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];
  void main(){
    vec3 d=normalize(vP);float y=max(d.y,0.),l=length(d.xz);vec4 t=textureLod(tDome,d.xz/max(l,1e-5)*(acos(clamp(d.y,0.,1.))*.6366198)*.49+.5,0.);vec3 c=t.rgb;float cl=t.a;
    if(uStar>.01){ // Sterne in drei Größen
      vec3 s=d*190.;vec3 i=floor(s);float h=h21(i.xy+i.z*37.1);vec3 f=fract(s)-.5;float tw=.7+.3*sin(uT*(1.+h*4.)+h*90.);
      float mw=exp(-pow(dot(d,normalize(vec3(.55,.35,.75)))*3.2,2.));float st=smoothstep(.985-mw*.012,1.,h)*smoothstep(.45,.0,length(f))*tw;
      vec3 sc=mix(vec3(1.,.8,.6),vec3(.6,.78,1.),h21(i.yz));c+=sc*st*uStar*1.15*(1.-cl)*(1.-cl)*smoothstep(.0,.18,y);
      c+=vec3(.05,.06,.1)*mw*uStar*.30*(.5+fb2(d.xy*7.+d.z*5.))*smoothstep(.0,.4,y)*(1.-cl);
    }
    if(uMo>.01){float m=dot(d,uMD),r=acos(clamp(m,-1.,1.)),disk=smoothstep(.0245,.0232,r);vec3 a=normalize(cross(uMD,vec3(0,1,0))),b=cross(a,uMD);vec2 mp=vec2(dot(d,a),dot(d,b))*70.;c=mix(c,vec3(1.,.96,.86)*(1.25-.75*smoothstep(.42,.7,fb2(mp*1.4+3.)))*uMo,disk*smoothstep(-.02,.06,d.y)*(1.-cl*.85));}
    float ms=dot(d,uSunD);c+=uSunC*(smoothstep(.999915,.999945,ms)*70.+pow(max(ms,0.),5200.)*3.+pow(max(ms,0.),420.)*.16)*(1.-smoothstep(.15,.9,cl))*smoothstep(-.012,.004,d.y);
    if(uAur>.01&&d.y>.02){vec3 A=vec3(0.);for(int i=0;i<5;i++){float fi=float(i);vec2 p=d.xz/(d.y+.12)*(1.+fi*.055);p.x+=vn2(p*.7+uT*.02)*1.6;float w=vn2(vec2(p.x*1.7+uT*.03,p.y*.45));float band=pow(1.-abs(w-.5)*2.,14.);float ray=.55+.45*vn2(vec2(p.x*16.,uT*.35+fi));A+=mix(vec3(.05,1.,.42),vec3(.55,.12,1.),fi/4.)*band*ray;}c+=A*.16*uAur*smoothstep(.02,.25,d.y)*(1.-smoothstep(.62,.95,d.y));}
    // Leuchten der Atmosphäre um jede Explosion
    vec3 g=vec3(0.);for(int i=0;i<${NL};i++){vec3 q=uLP[i].xyz-cameraPosition;float r2=dot(q,q);float k=dot(d,q)/sqrt(r2);float e=1./(r2+900.);g+=uLC[i]*e*(exp((k-1.)*46.)*.030+exp((k-1.)*7.)*.0085)*(1.+cl*3.2);}
    c+=g+uGlow*.5*exp(-y*6.);c=mix(c,uFogC+uGlow+uFogS*pow(max(ms,0.),5.),exp(-max(d.y,0.)*24.)*.8);
    gl_FragColor=vec4(c,0.);}`,
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mSky); skyMesh.scale.setScalar(2000); skyMesh.frustumCulled = false; skyMesh.renderOrder = 5; scene.add(skyMesh); // zuletzt, nur wo nichts davor steht

const envHooks = [];
function setTime(name) {
  const k = TIMES[name] ? name : 'tag', e = TIMES[k]; SET.time = k; ENV.cur = e; ENV.expo = e.expo * (SET.jahr === 'winter' && e.h > 0 && e.K ? .74 : 1); LU.uLK.value = e.expo / 3.2; ENV.lamp = e.lamp; ENV.blitz = e.blitz; ENV.nacht = !e.K; mBright.uniforms.uTh.value.set(...e.bloom); mFinal.uniforms.uKon.value = e.kon;
  Himmel.backen(e, k); U.uFogD.value = e.fog; U.uSnowA.value = k === 'tag' || k === 'abend' ? .5 : 1; Schatten.neu();
  const s = mSky.uniforms, a = (90 - e.az) * Math.PI / 180, h = e.h * Math.PI / 180; s.uSunD.value.set(Math.cos(h) * Math.cos(a), Math.sin(h), -Math.cos(h) * Math.sin(a)); s.uSunC.value.set(...(e.K && e.h > 0 ? Himmel.sun : [0, 0, 0])); s.uStar.value = e.star; s.uMo.value = e.star; s.uAur.value = SET.aurora && e.star ? 1 : 0;
  U.uGlut.value = e.glut; U.uSonE.value.copy(LU.uSunE.value); U.uSonD.value.copy(skyDir); for (const f of envHooks) f(e, k);
}
