// ============================================================
//  04 Darstellung – HDR-Puffer, Verdeckung, Bloom, Endbild
// ============================================================
const canvas = $('#view');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { BOOT.fail('Dein Browser stellt gerade keine 3D-Grafik bereit. Meist ist die Hardwarebeschleunigung ausgeschaltet: Schalte sie in den Einstellungen des Browsers ein und starte ihn neu, oder nimm einen anderen Browser.', 'nochmal'); throw e; }
renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = false; // Schatten rechnet das Spiel selbst (Datei 06)
const GPU = (() => { let n = ''; try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); n = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); } catch (e) { /* unbekannt */ } return { name: n, d3d: /Direct3D|D3D1?[19]/i.test(n), ohne: /SwiftShader|llvmpipe|softpipe|Basic Render|Software/i.test(n), klein: /Intel(?!.*\bArc\b)|Mali|Adreno|PowerVR|Vega|Radeon(\(TM\))? Graphics/i.test(n) }; })();
// Erster Besuch: ohne echte Grafikkarte (der Prozessor malt selbst) auf der untersten Stufe anfangen, mit eingebauter Grafik auf der mittleren
if (!store.get('settings', null) && SET.q === 'high' && (GPU.ohne || GPU.klein)) { SET.q = GPU.ohne ? 'low' : 'medium'; G.q = QUALITY[SET.q]; }
const scene = new THREE.Scene(), sparkScene = new THREE.Scene(), smokeScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(SET.fov, 1, .06, 2400); camera.rotation.order = 'YXZ'; scene.add(camera);

const GLSL_NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float fb2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn2(p);p=p*2.03+7.3;a*=.5;}return s/.9375;}`;
// Ungültige Zahlen durch Schwarz ersetzen. Ein einziger solcher Bildpunkt würde sonst vom Weichzeichner über das ganze Bild verteilt
const GLSL_REIN = `
vec3 rein(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u?vec3(0.):c;}`;

// Uniforms, die sich mehrere Programme teilen
const NL = 12; // Lichter für Rauch, Himmel, Wasser
const U = {
  uT: { value: 0 }, uWind: { value: G.wind }, uRes: { value: new THREE.Vector2(1, 1) }, uProj: { value: 700 }, uShut: { value: .02 }, uEmb: { value: 32 },
  uDepth: { value: null }, uDepthOn: { value: 1 }, uNear: { value: .06 }, uFar: { value: 2400 },
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: NL }, () => V()) },
  uFogC: { value: new Color(.006, .009, .02) }, uFogD: { value: .0024 }, uGlow: { value: V() }, uAmb: { value: V(.03, .04, .075) }, uPx: { value: 1 },
};

const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new THREE.Scene();
const fsTri = new THREE.BufferGeometry(); fsTri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); fsTri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const fsMesh = new THREE.Mesh(fsTri); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsMat = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: 'varying vec2 vUv;' + frag, uniforms, depthTest: false, depthWrite: false, ...o });
function pass(mat, target, clear = true) { fsMesh.material = mat; renderer.setRenderTarget(target); if (clear) renderer.clear(true, false, false); renderer.render(fsScene, fsCam); }

// Manche Browser (Firefox mit Schutz vor Wiedererkennung, Tor, LibreWolf) liefern beim Zurücklesen von Bildern Zufallszahlen. Einmal an einer einfarbigen Fläche prüfen
const leseEcht = () => { if (leseEcht.ja === undefined) { const t = mkRT(4, 4, { type: THREE.UnsignedByteType }), b = new Uint8Array(64), alt = renderer.getRenderTarget(); pass(fsMat('void main(){gl_FragColor=vec4(.2,.4,.6,.8);}', {}, { blending: THREE.NoBlending }), t, false); renderer.readRenderTargetPixels(t, 0, 0, 4, 4, b); renderer.setRenderTarget(alt); t.dispose(); leseEcht.ja = b.every((v, i) => Math.abs(v - [51, 102, 153, 204][i % 4]) < 12); if (!leseEcht.ja) BOOT.notiz('Browser verfälscht zurückgelesene Bilder'); } return leseEcht.ja; };

const RT = {};
const mkRT = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, ...o });
let resScale = 1, viewW = 1, viewH = 1;
function resize(force) {
  const q = G.q, w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, q.dpr) * q.res * resScale, W = Math.max(320, Math.round(w * k)), H = Math.max(180, Math.round(h * k));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (!force && W === viewW && H === viewH && RT.main) return; viewW = W; viewH = H;
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  for (const k in RT) if (k !== 'refl') { if (Array.isArray(RT[k])) RT[k].forEach(r => r.dispose()); else { if (RT[k].depthTexture) RT[k].depthTexture.dispose(); RT[k].dispose(); } delete RT[k]; }
  RT.main = mkRT(W, H, { depthBuffer: true, samples: q.msaa }); RT.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  RT.spark = mkRT(W, H); RT.smoke = mkRT(W / q.smokeDiv, H / q.smokeDiv);
  RT.bloom = []; let bw = W >> 1, bh = H >> 1; for (let i = 0; i < q.bloom && bw > 4 && bh > 4; i++) { RT.bloom.push(mkRT(bw, bh)); bw >>= 1; bh >>= 1; }
  RT.streak = [mkRT(W >> 3, H >> 2), mkRT(W >> 3, H >> 2)];
  RT.ldr = mkRT(W, H, { type: THREE.UnsignedByteType }); if (q.ao) RT.ao = [0, 1].map(() => mkRT(W / q.ao, H / q.ao, { type: THREE.UnsignedByteType }));
  U.uDepth.value = RT.main.depthTexture; U.uRes.value.set(W, H); U.uPx.value = Math.max(1, H / 720); if (U.uSD) U.uSD.value = W / RT.smoke.width;
}

const mBright = fsMat(GLSL_REIN + `uniform sampler2D tA,tS,tM;uniform vec2 px,uTh;
  vec3 g(vec2 u){vec4 m=texture2D(tM,u);vec3 a=texture2D(tA,u).rgb;float l=max(a.r,max(a.g,a.b));a*=smoothstep(uTh.x,uTh.y,l);vec3 m2=m.rgb;float k=max(m2.r,max(m2.g,m2.b));m2*=smoothstep(.5,1.8,k);
    vec3 c=a*(1.-m.a)+m2+texture2D(tS,u).rgb*(1.-.3*m.a);c=clamp(rein(c),vec3(0.),vec3(60.));return c/(1.+.04*max(c.r,max(c.g,c.b)));}
  void main(){vec3 c=g(vUv)*.4+(g(vUv+px*vec2(1,1))+g(vUv+px*vec2(-1,1))+g(vUv+px*vec2(1,-1))+g(vUv+px*vec2(-1,-1)))*.15;gl_FragColor=vec4(c,1.);}`,
  { tA: { value: null }, tS: { value: null }, tM: { value: null }, px: { value: new THREE.Vector2() }, uTh: { value: new THREE.Vector2(.55, 1.6) } });
const mDown = fsMat(`uniform sampler2D tA;uniform vec2 px;
  void main(){vec2 u=vUv;vec3 e=texture2D(tA,u).rgb;
    vec3 a=texture2D(tA,u+px*vec2(-2,2)).rgb,b=texture2D(tA,u+px*vec2(0,2)).rgb,c=texture2D(tA,u+px*vec2(2,2)).rgb,d=texture2D(tA,u+px*vec2(-2,0)).rgb,f=texture2D(tA,u+px*vec2(2,0)).rgb,g=texture2D(tA,u+px*vec2(-2,-2)).rgb,h=texture2D(tA,u+px*vec2(0,-2)).rgb,i=texture2D(tA,u+px*vec2(2,-2)).rgb,
      j=texture2D(tA,u+px*vec2(-1,1)).rgb,k=texture2D(tA,u+px*vec2(1,1)).rgb,l=texture2D(tA,u+px*vec2(-1,-1)).rgb,m=texture2D(tA,u+px*vec2(1,-1)).rgb;
    gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);}`, { tA: { value: null }, px: { value: new THREE.Vector2() } });
const mUp = fsMat(`uniform sampler2D tA;uniform vec2 px;uniform float k;
  void main(){vec2 u=vUv;vec3 c=texture2D(tA,u).rgb*4.;c+=(texture2D(tA,u+px*vec2(1,0)).rgb+texture2D(tA,u+px*vec2(-1,0)).rgb+texture2D(tA,u+px*vec2(0,1)).rgb+texture2D(tA,u+px*vec2(0,-1)).rgb)*2.;
    c+=texture2D(tA,u+px*vec2(1,1)).rgb+texture2D(tA,u+px*vec2(-1,1)).rgb+texture2D(tA,u+px*vec2(1,-1)).rgb+texture2D(tA,u+px*vec2(-1,-1)).rgb;gl_FragColor=vec4(c/16.*k,1.);}`,
  { tA: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
const mStreak = fsMat(`uniform sampler2D tA;uniform vec2 px;uniform float thr;
  void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)*.045);vec3 s=texture2D(tA,vUv+px*float(i)).rgb;c+=max(s-thr,vec3(0.))*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`, { tA: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } });
// Umgebungsverdeckung: wo Flächen aufeinandertreffen, kommt weniger Himmelslicht an (nach McGuire)
const mAO = fsMat(GLSL_NOISE + `uniform sampler2D tD;uniform vec2 uTan,px;uniform float uN,uF,uP,uR;
  float lz(vec2 u){return uN*uF/(uF-texture2D(tD,u).x*(uF-uN));}
  vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*uTan*z,z);}
  void main(){vec3 p=vp(vUv);float key=clamp(p.z/220.,0.,1.);vec3 pk=vec3(1.,floor(key*255.)/255.,fract(key*255.));if(p.z>200.){gl_FragColor=vec4(pk,1.);return;}
    vec3 a=p-vp(vUv-vec2(px.x,0.)),b=vp(vUv+vec2(px.x,0.))-p,c=p-vp(vUv-vec2(0.,px.y)),d=vp(vUv+vec2(0.,px.y))-p;vec2 ra=px*3.;vec3 dx=vUv.x<ra.x?b:vUv.x>1.-ra.x?a:abs(a.z)<abs(b.z)?a:b,dy=vUv.y<ra.y?d:vUv.y>1.-ra.y?c:abs(c.z)<abs(d.z)?c:d,n=normalize(cross(dx,dy));if(n.z>0.)n=-n;
    float sum=0.,ph=ign(gl_FragCoord.xy)*6.2831853,bias=.012+p.z*.0025;float R=uR*(.26+.74*smoothstep(1.,9.,p.z))*(1.+p.z*.02),R2=R*R,rp=min(R*uP/p.z,uP*.16);
    for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,an=t*31.4159+ph;vec2 u=vUv+vec2(cos(an),sin(an))*t*rp*px;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec3 v=vp(u)-p;float vv=dot(v,v),vn=dot(v,n)-bias,f=max(R2-vv,0.);sum+=f*f*f*max(vn/(vv+.012*R2),0.);}
    float A=.20+.80*max(0.,1.-sum*(5.*1.15/14.)*R/(R2*R2*R2)); // ganz schwarz wird es nie, Nachbarflächen werfen Licht zurück
    pk.x=mix(A,1.,smoothstep(120.,200.,p.z));gl_FragColor=vec4(pk,1.);}`,
  { tD: { value: null }, uTan: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, uN: { value: .06 }, uF: { value: 2400 }, uP: { value: 500 }, uR: { value: 1.05 } }, { blending: THREE.NoBlending });
const mAOB = fsMat(`uniform sampler2D tA;uniform vec2 d;float k(vec4 q){return q.g+q.b/255.;}
  void main(){vec4 c=texture2D(tA,vUv);float z=k(c),s=c.r*.2,w=.2;for(int i=1;i<=5;i++){float g=.2*exp(-float(i*i)*.06);for(int j=-1;j<=1;j+=2){vec4 q=texture2D(tA,vUv+d*float(i*j));float x=g*max(0.,1.-abs(k(q)-z)*(26./(z+.004)));s+=q.r*x;w+=x;}}gl_FragColor=vec4(s/w,c.gb,1.);}`, { tA: { value: null }, d: { value: new THREE.Vector2() } }, { blending: THREE.NoBlending });
const mFinal = fsMat(GLSL_NOISE + GLSL_REIN + `
  uniform sampler2D tA,tS,tM,tB,tK,tO;uniform float uExpo,uAsp,uTime,uCA,uFlash,uSat,uFade,uAO,uKon;uniform vec4 uShock[4];uniform vec4 uHole;uniform vec3 uTint;uniform vec2 uRes;
  vec3 film(vec3 x){ // Filmkurve nach Uchimura: gerade Mitte, sanfte Lichter, satte Schwärzen
    const float m=.22,l=.4,l0=(1.-m)*l,S0=m+l0,C2=1./(1.-S0);vec3 w0=1.-smoothstep(0.,m,x),w2=step(S0,x),w1=1.-w0-w2;
    return m*pow(max(x,1e-6)/m,vec3(uKon))*w0+x*w1+(1.-(1.-S0)*exp(-C2*(x-S0)))*w2;}
  void main(){
    vec2 u=vUv,A=vec2(uAsp,1.);float ring=0.;vec3 holeC=vec3(1.);
    for(int i=0;i<4;i++){vec4 s=uShock[i];if(s.w>0.){vec2 d=(u-s.xy)*A;float r=length(d),x=(r-s.z)/(.018+s.z*.1),e=exp(-x*x);u-=d/(r+1e-4)*e*s.w/A;ring+=e*s.w;}}
    if(uHole.z>0.){vec2 d=(u-uHole.xy)*A;float r=length(d),R=uHole.z;float b=R*R*2.2/max(r,R*.25);float sw=uHole.w*R*R/(r*r+R*R*.4);float c=cos(sw),s=sin(sw);vec2 d2=mat2(c,-s,s,c)*d;u=uHole.xy+d2/A*(1.-b/max(r,1e-4)*smoothstep(R*7.,0.,r));holeC=vec3(smoothstep(R*.92,R*1.04,r));}
    vec2 q=(u-.5);float r2=dot(q,q);vec2 ca=q*r2*uCA+q*ring*.35;
    vec4 m=texture2D(tM,u),a4=texture2D(tA,u);vec3 a=vec3(texture2D(tA,u+ca).r,a4.g,texture2D(tA,u-ca).b),s=vec3(texture2D(tS,u+ca).r,texture2D(tS,u).g,texture2D(tS,u-ca).b);
    a*=1.-(1.-texture2D(tO,u).r)*clamp(a4.a,0.,1.)*uAO;
    vec3 c=a*(1.-m.a)+m.rgb+s*(1.-.3*m.a);
    c*=holeC;c+=texture2D(tB,u).rgb*.62;c+=texture2D(tK,u).rgb*vec3(.55,.75,1.)*.5;
    if(uHole.z>0.){vec2 d=(vUv-uHole.xy)*A;float r=length(d)/uHole.z;c+=vec3(1.,.55,.2)*exp(-pow((r-1.12)*9.,2.))*2.6+vec3(.4,.6,1.)*exp(-pow((r-1.3)*3.5,2.))*.35;}
    c=rein(c)*uTint*uExpo;
    float l=max(c.r,max(c.g,c.b));c+=max(l-1.1,0.)*.045;                  // sehr helles Licht läuft ins Weiße
    c*=1.-r2*.42;c=film(c);
    float g=dot(c,vec3(.25,.6,.15));c=max(mix(vec3(g),c,uSat),0.);
    c=mix(c,vec3(1.,.985,.95),uFlash);c*=uFade;
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
    gl_FragColor=vec4(c,1.);}`,
  { tA: { value: null }, tS: { value: null }, tM: { value: null }, tB: { value: null }, tK: { value: null }, tO: { value: null }, uExpo: { value: 1 }, uAsp: { value: 1 }, uTime: { value: 0 }, uCA: { value: .004 }, uFlash: { value: 0 }, uSat: { value: 1.08 }, uFade: { value: 1 }, uAO: { value: 1 }, uKon: { value: 1.2 }, uTint: { value: V(1, 1, 1) }, uHole: { value: new THREE.Vector4() }, uRes: { value: U.uRes.value }, uShock: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) } });
// Kantenglättung am fertigen Bild, danach leicht nachgeschärft und mit feinem Korn versehen
const mGlatt = fsMat(GLSL_NOISE + `uniform sampler2D tA;uniform vec2 px;uniform float uTime,uScharf;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){vec3 m=texture2D(tA,vUv).rgb,a=texture2D(tA,vUv+px*vec2(-1.,-1.)).rgb,b=texture2D(tA,vUv+px*vec2(1.,-1.)).rgb,c=texture2D(tA,vUv+px*vec2(-1.,1.)).rgb,d=texture2D(tA,vUv+px).rgb;
    float lm=L(m),la=L(a),lb=L(b),lc=L(c),ld=L(d),mi=min(lm,min(min(la,lb),min(lc,ld))),ma=max(lm,max(max(la,lb),max(lc,ld)));vec3 o=m;
    if(ma-mi>max(.035,ma*.10)){vec2 r=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float q=max((la+lb+lc+ld)*.03125,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+q),-8.,8.)*px;
      vec3 A=.5*(texture2D(tA,vUv+r*(1./3.-.5)).rgb+texture2D(tA,vUv+r*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(tA,vUv-r*.5).rgb+texture2D(tA,vUv+r*.5).rgb);float lB=L(B);o=lB<mi||lB>ma?A:B;}
    else{vec3 w=(a+b+c+d)*.25;o=clamp(m+(m-w)*uScharf,min(m,min(min(a,b),min(c,d)))-.03,max(m,max(max(a,b),max(c,d)))+.03);}
    o+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.013;gl_FragColor=vec4(o,1.);}`, { tA: { value: null }, px: { value: new THREE.Vector2() }, uTime: { value: 0 }, uScharf: { value: .35 } });
const weissT = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();

const FXV = { flash: 0, expo: 1, load: 0, shocks: [], hole: null, ca: .004 };
const _pv = V();
function toScreen(p, o) { _pv.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse); const z = -_pv.z; if (z < .1) return false; _pv.applyMatrix4(camera.projectionMatrix); o.x = _pv.x * .5 + .5; o.y = _pv.y * .5 + .5; o.z = z; return true; }
function shock(p, speed, max, str) { FXV.shocks.push({ x: p.x, y: p.y, z: p.z, r: .5, speed, max, str }); if (FXV.shocks.length > 4) FXV.shocks.shift(); }

const renderHooks = { vorher: null, reflect: null, schatten: null };
function renderFrame() {
  const q = G.q; U.uProj.value = viewH * .5 * camera.projectionMatrix.elements[5]; U.uNear.value = camera.near; U.uFar.value = camera.far;
  if (renderHooks.vorher) renderHooks.vorher(); if (renderHooks.schatten) renderHooks.schatten(); if (renderHooks.reflect) renderHooks.reflect();
  // 1 Welt
  renderer.setRenderTarget(RT.main); renderer.clear(true, true, false); renderer.render(scene, camera);
  if (RT.ao) { const u = mAO.uniforms, [a, b] = RT.ao, P = camera.projectionMatrix.elements; u.tD.value = RT.main.depthTexture; u.uTan.value.set(1 / P[0], 1 / P[5]); u.px.value.set(1 / viewW, 1 / viewH); u.uN.value = camera.near; u.uF.value = camera.far; u.uP.value = viewH * .5 * P[5]; pass(mAO, a, false); mAOB.uniforms.tA.value = a.texture; mAOB.uniforms.d.value.set(1 / a.width, 0); pass(mAOB, b, false); mAOB.uniforms.tA.value = b.texture; mAOB.uniforms.d.value.set(0, 1 / a.height); pass(mAOB, a, false); }
  // 2 Rauch in kleiner Auflösung, 3 Funken in voller
  U.uDepthOn.value = 1;
  renderer.setRenderTarget(RT.smoke); renderer.clear(true, false, false); renderer.render(smokeScene, camera);
  renderer.setRenderTarget(RT.spark); renderer.clear(true, false, false); renderer.render(sparkScene, camera);
  // 4 Bloom
  const B = RT.bloom, tx = t => mBright.uniforms; tx().tA.value = RT.main.texture; tx().tS.value = RT.spark.texture; tx().tM.value = RT.smoke.texture; tx().px.value.set(.75 / viewW, .75 / viewH); pass(mBright, B[0]);
  for (let i = 1; i < B.length; i++) { mDown.uniforms.tA.value = B[i - 1].texture; mDown.uniforms.px.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); pass(mDown, B[i]); }
  mStreak.uniforms.tA.value = B[2].texture; mStreak.uniforms.thr.value = 2.2; mStreak.uniforms.px.value.set(1.6 / RT.streak[0].width, 0); pass(mStreak, RT.streak[0]); mStreak.uniforms.tA.value = RT.streak[0].texture; mStreak.uniforms.thr.value = 0; mStreak.uniforms.px.value.set(5 / RT.streak[0].width, 0); pass(mStreak, RT.streak[1]);
  const W = [1, .82, .74, .7, .66, .6, .5]; for (let i = B.length - 1; i > 0; i--) { mUp.uniforms.tA.value = B[i].texture; mUp.uniforms.px.value.set(1 / B[i].width, 1 / B[i].height); mUp.uniforms.k.value = W[i]; pass(mUp, B[i - 1], false); }
  // 5 Endbild
  const f = mFinal.uniforms, s = {}; f.tA.value = RT.main.texture; f.tS.value = RT.spark.texture; f.tM.value = RT.smoke.texture; f.tB.value = B[0].texture; f.tK.value = RT.streak[1].texture; f.tO.value = RT.ao ? RT.ao[0].texture : weissT;
  f.uAsp.value = camera.aspect; f.uTime.value = G.real; f.uExpo.value = FXV.expo; f.uFlash.value = SET.flash ? FXV.flash : FXV.flash * .15; f.uCA.value = FXV.ca; f.uSat.value = 1.08 * (FXV.sat === undefined ? 1 : FXV.sat); f.uFade.value = FXV.fade === undefined ? 1 : FXV.fade;
  for (let i = 0; i < 4; i++) { const h = FXV.shocks[i], o = f.uShock.value[i]; if (h && toScreen(h, s)) { const k = 1 - h.r / h.max; o.set(s.x, s.y, h.r / s.z * camera.projectionMatrix.elements[5] * .5, h.str * k * k * Math.min(1, 14 / s.z + .15)); } else o.w = 0; }
  const H = FXV.hole; if (H && H.r > 0 && toScreen(H, s)) f.uHole.value.set(s.x, s.y, H.r / s.z * camera.projectionMatrix.elements[5] * .5, H.spin); else f.uHole.value.z = 0;
  pass(mFinal, RT.ldr, false); const g = mGlatt.uniforms; g.tA.value = RT.ldr.texture; g.px.value.set(1 / viewW, 1 / viewH); g.uTime.value = G.real; pass(mGlatt, null, false);
}
function tickFx(dt, rdt) {
  FXV.flash = Math.max(0, FXV.flash - rdt * (FXV.flash > .4 ? 2.4 : 1.1)); FXV.ca = damp(FXV.ca, .004, 3, rdt);
  if (!(FXV.flash >= 0)) FXV.flash = 0; if (!(FXV.load >= 0)) FXV.load = 0; // nie ein ungültiger Wert: er bliebe für immer und machte alles weiß
  for (const h of FXV.shocks) h.r += h.speed * dt; FXV.shocks = FXV.shocks.filter(h => h.r < h.max);
}
