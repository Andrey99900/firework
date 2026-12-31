// ============================================================
//  07 Welt – Winterdorf „Unterknallbach“ am See
// ============================================================
const MAPS = 320;                         // Kantenlänge der Bodenkarten in Metern
const lakeS = (x, z) => { const u = x / 250, v = (z + 200) / 140; return (Math.sqrt(u * u + v * v) - 1) * 140 + (noise2(x * .023 + 5, z * .023 + 3) - .5) * 9; }; // ungefähre Meter bis zum Ufer
groundH = (x, z) => {
  if (z > -46 && z < 124 && x > -138 && x < 138) return 0;
  const s = lakeS(x, z); if (s <= 0) return -.5 - Math.min(5, -s * .24); let h = 0; if (s < 6) { const k = 1 - s / 6; h = -.5 * k * k; }
  let d = Math.hypot(Math.max(0, Math.abs(x) - 138), Math.max(0, z - 124)); if (z < -46) d = Math.min(d, s * 1.5); if (z < -190) d = Math.max(d, s - 14);
  if (d > 0) h += sstep(0, 230, d) * (18 + 74 * fbm(x * .0075 + 3, z * .0075 + 8, 4)) + d * .045;
  return h;
};

const WU = { uLampT: { value: null }, uScorchT: { value: null }, uMaskT: { value: null }, uLampK: { value: 1 }, uFogC: U.uFogC, uFogD: U.uFogD, uGlow: U.uGlow, uT: U.uT, uLP: U.uLP, uLC: U.uLC, uSparkle: { value: 1 } };
// Gemeinsames Material: Eckpunktfarben + Laternenlicht aus der Lichtkarte + Schnee + Ruß + Dunst
function worldMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: !o.noVC, side: o.double ? THREE.DoubleSide : THREE.FrontSide, map: o.map || null, transparent: !!o.transparent });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, WU); if (o.vg) s.uniforms.uVG = o.vg;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEm;varying float vEm;varying vec3 vWP,vWN,vRaw;' + (o.gore ? `varying vec4 vG;varying vec3 vLP;varying float vFl,vSt;
      #ifdef USE_INSTANCING
        attribute vec4 iG;attribute vec3 iH;
      #else
        uniform vec4 uVG;
      #endif` : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp_=vec4(transformed,1.);vec3 wn_=objectNormal;vEm=aEm;vRaw=vec3(1.);
      #ifdef USE_COLOR
        vRaw=color;
      #endif
      #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_;mat3 im_=mat3(instanceMatrix);wn_/=vec3(dot(im_[0],im_[0]),dot(im_[1],im_[1]),dot(im_[2],im_[2]));wn_=im_*wn_;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vEm*=step(.4,instanceColor.r+instanceColor.g+instanceColor.b);
      #endif
      vWP=(modelMatrix*wp_).xyz;vWN=normalize(mat3(modelMatrix)*wn_);
      ${o.gore ? `vLP=position;vFl=step(aEm,-.5)*step(-1.5,aEm);vSt=step(-.5,aEm);
      #ifdef USE_INSTANCING
        vG=iG;if(aEm<-2.5)vColor=color;else if(aEm<-1.5)vColor=color*iH;else if(aEm<-.5)vColor=color;
      #else
        vG=uVG;
      #endif
      vEm=max(aEm,0.);` : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vEm;varying vec3 vWP,vWN,vRaw;uniform sampler2D uLampT,uScorchT,uMaskT;uniform vec3 uFogC,uGlow;uniform float uFogD,uLampK,uT,uSparkle;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];${o.gore ? 'varying vec4 vG;varying vec3 vLP;varying float vFl,vSt;' : ''}` + GLSL_NOISE);
    if (o.ground) {
      f = f.replace('#include <color_fragment>', `
        vec2 w=vWP.xz,muv=w/${MAPS}.+.5;vec2 im=step(abs(muv-.5),vec2(.499));float inM=im.x*im.y,fd0=length(vWP-cameraPosition);
        vec3 mk=texture2D(uMaskT,muv).rgb*inM;vec4 sc=texture2D(uScorchT,muv)*inM;
        float n1=fb2(w*.42),n2=vn2(w*3.1),n3=vn2(w*17.);
        vec3 snow=mix(vec3(.70,.77,.90),vec3(.90,.93,.98),n1*.8+n2*.2);
        float road=smoothstep(.40,.60,mk.r+(n1-.5)*.42+(n2-.5)*.22),cob=smoothstep(.40,.60,mk.g+(n1-.5)*.5+(n2-.5)*.12),pa=smoothstep(.25,.75,mk.b+(n1-.5)*.5+(n2-.5)*.25);
        vec3 asph=vec3(.050,.053,.062)*(.75+.5*n3);
        vec2 q=w*vec2(2.1,2.5)+(vec2(vn2(w*.7),vn2(w*.7+9.))-.5)*1.1;q.x+=mod(floor(q.y),2.)*.5+h21(vec2(floor(q.y),3.))*.35;vec2 cf=abs(fract(q)-.5);float st=smoothstep(.49,.38,max(cf.x,cf.y)+dot(cf,cf)*.2);
        float cf2=smoothstep(34.,9.,fd0);vec3 cobc=mix(vec3(.50,.54,.63),vec3(.13,.127,.135)*mix(1.,.55+.9*h21(floor(q)),cf2),mix(.74,st,cf2));cobc=mix(cobc,snow,smoothstep(.56,.78,n1+n2*.18)*.8);
        vec3 gc=mix(snow,snow*vec3(.66,.66,.72),pa*.75);gc=mix(gc,cobc,cob);gc=mix(gc,asph,road);
        float sh=smoothstep(-.06,-.4,vWP.y+(n2-.5)*.12);gc=mix(gc,vec3(.09,.085,.085)*(.6+.8*n3),sh);
        gc=mix(gc,snow*vec3(.42,.5,.55),smoothstep(12.,40.,vWP.y)*smoothstep(.45,.62,n1)*.75);
        gc=mix(gc,vec3(.13,.135,.16)*(.6+.8*fb2(vWP.xy*.35+vWP.z*.35)),smoothstep(.80,.60,vWN.y+(n1-.5)*.25));
        float me=smoothstep(.30,.55,sc.g+(n1-.5)*.35+(n2-.5)*.25),so=smoothstep(.16,.62,sc.r+(n2-.5)*.32+(n3-.5)*.18);
        gc=mix(gc,vec3(.085,.066,.048)*(.6+.7*n3),me*(1.-road)*(1.-cob*.7));gc=mix(gc,vec3(.014,.012,.012),so*.93);
        float snk=(1.-road)*(1.-cob)*(1.-me)*(1.-so)*(1.-sh);
        diffuseColor.rgb=gc;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float e=.07;vec2 p=vWP.xz;float k1=1.25,k2=4.3;
        #define BMP(P) (vn2((P)*k1)*.55+vn2((P)*k2)*.13)
        float b0=BMP(p);vec3 wn=normalize(vWN+vec3(b0-BMP(p+vec2(e,0.)),0.,b0-BMP(p+vec2(0.,e)))/e*mix(.10,.42,snk)*smoothstep(90.,20.,fd0));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);
    } else {
      f = f.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 muv=vWP.xz/${MAPS}.+.5;
        ${o.snow ? 'float sn=smoothstep(.55,.82,vWN.y+(vn2(vWP.xz*2.3)-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.98),sn);' : ''}
        ${o.soot ? 'float ss=texture2D(uScorchT,muv).r*smoothstep(3.5,.2,vWP.y);diffuseColor.rgb*=1.-.8*smoothstep(.2,.8,ss+(vn2(vWP.xy*2.+vWP.z)-.5)*.5);' : ''}
        ${o.gore ? `float nass_=0.;vec3 glut_=vec3(0.);{ // Fleischfasern, Ruß, Blut im Stoff
          float s0=vG.z*31.;vec4 g_=vG;${o.stumpf ? 'float ay=-abs(vLP.y),kb=smoothstep(-.19,-.01,ay),lf=vn2(vec2(atan(vLP.z,vLP.x)*4.5+s0,vLP.y*9.));g_.x=clamp(vG.x*(.12+kb*.42+smoothstep(.5,.8,lf)*smoothstep(-.46,-.02,ay)*.62),0.,1.);g_.y*=kb;g_.w*=kb*.6;' : ''}vec3 q=vLP*${o.hand ? '3.2' : o.stumpf ? '2.2' : '1.'}+vec3(s0,s0*.7,s0*1.3);float n1=vn2(q.xy*8.)*.5+vn2(q.zy*9.5+4.)*.5,n2=vn2(q.xz*33.)*.45+vn2(q.yx*41.)*.55,nn=n1*.74+n2*.26;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.42+.55*n2+.55*vn2(vec2(q.x*90.+q.z*70.,q.y*14.))),vFl);
          float c=smoothstep(0.,.15,g_.y*1.3-nn)*(1.-vFl*.55),fk=vn2(q.xy*71.+q.z*38.)*.5+vn2(q.zy*83.-q.x*29.)*.5,bx=g_.x*1.25-(1.-nn)+(fk-.5)*.20,b=max(smoothstep(0.,.05,bx)*(.62+.38*smoothstep(.06,.24,bx)),smoothstep(.70,.76,vn2(vec2(q.x*52.+q.z*47.,q.y*57.)))*smoothstep(-.34,-.02,bx)*step(.01,g_.x)*.9)*(1.-vFl);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.011,.010)*(.5+n2),c*.95);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.23,.007,.009),vec3(.12,.002,.004),smoothstep(.04,.3,bx))*(.5+.75*n2),b*.95);
          nass_=max(b*.75,vFl);glut_=vec3(4.5,.85,.07)*vSt*c*smoothstep(.62,.80,vn2(q.xy*24.+uT*.4)*.5+vn2(q.zy*27.)*.5)*g_.w;}` : ''}`);
    }
    f = f.replace('#include <emissivemap_fragment>', `
      vec3 lp0=texture2D(uLampT,muv).rgb;float lpl=lp0.r;
      ${o.ground ? 'float lk=1.;' : `vec2 le=vec2(.006,0.),lg=vec2(texture2D(uLampT,muv+le.xy).r-texture2D(uLampT,muv-le.xy).r,texture2D(uLampT,muv+le.yx).r-texture2D(uLampT,muv-le.yx).r);float lm=length(lg);
      float lk=(.52+.3*vWN.y+.75*dot(lg/(lm+1e-4),vWN.xz)*smoothstep(0.,.25,lm/(lpl+.02)))*exp(-max(vWP.y-3.6,0.)*.5);lk=max(lk,0.);`}
      totalEmissiveRadiance+=diffuseColor.rgb*lp0*lk*uLampK+vRaw*vEm${o.gore ? '+glut_' : ''};`);
    f = f.replace('#include <opaque_fragment>', `
      ${o.ground ? `if(fd0<26.){vec3 vd=(cameraPosition-vWP)/fd0;vec2 sg=floor(vWP.xz*85.);float hh=h21(sg),tw=fract(hh*57.+dot(vd,vec3(9.,5.,11.)));float sp=step(.988,h21(sg+7.7))*pow(tw,28.)*snk*smoothstep(26.,6.,fd0);outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse*.5)*sp*60.*uSparkle;}` : ''}
      { // Helles Licht farbtreu abfangen, damit Schnee nie zu einer weißen Fläche ausbrennt
        vec3 dd=reflectedLight.directDiffuse;float mm=max(dd.r,max(dd.g,dd.b));if(mm>.3){float q=mm-.3;outgoingLight-=dd*(1.-(.3+q/(1.+q*1.9))/mm);}}
      ${o.gore ? `if(nass_>.02){vec3 vd=normalize(cameraPosition-vWP),nf=normalize(vWN+(vec3(vn2(vLP.xy*60.),vn2(vLP.yz*60.),vn2(vLP.zx*60.))-.5)*.3),S=vec3(0.);for(int i=0;i<${NL};i++){vec3 l=uLP[i].xyz-vWP;S+=uLC[i]/(dot(l,l)+uLP[i].w)*pow(max(dot(nf,normalize(normalize(l)+vd)),0.),48.);}
        S+=(lp0*uLampK*1.1+vec3(.25,.3,.42)*.25)*pow(max(dot(reflect(-vd,nf),vec3(.2,.86,.47)),0.),14.);S*=.22;outgoingLight+=S/(1.+max(S.r,max(S.g,S.b))*4.6)*nass_;}` : ''}
      ${o.hand ? 'outgoingLight+=diffuseColor.rgb*vec3(.34,.33,.36)*(.7+.3*vWN.y)*uLampK;' : ''}
      #include <opaque_fragment>`);
    f = f.replace('#include <fog_fragment>', 'float fd_=length(vWP-cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogC+uGlow,1.-exp(-fd_*uFogD));');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'w' + (o.ground ? 'g' : '') + (o.snow ? 's' : '') + (o.soot ? 'o' : '') + (o.map ? 'm' : '') + (o.hand ? 'h' : '') + (o.gore ? 'b' : '') + (o.stumpf ? 't' : '');
  return m;
}
const matSnow = worldMat({ snow: true, soot: true }), matPlain = worldMat({ soot: true }), matProp = worldMat(), matGround = worldMat({ ground: true, noVC: true });

// ---- Lichtkarte der Laternen und Fenster ----
const LampMap = {
  items: [], dirty: true,
  init() {
    this.rt = new THREE.WebGLRenderTarget(640, 640, { type: THREE.HalfFloatType, depthBuffer: false }); WU.uLampT.value = this.rt.texture;
    this.cam = new THREE.OrthographicCamera(-MAPS / 2, MAPS / 2, MAPS / 2, -MAPS / 2, -1, 1); this.sc = new THREE.Scene();
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthTest: false, vertexShader: 'varying vec2 u;varying vec3 c;void main(){u=position.xy;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;varying vec3 c;void main(){float d=length(u);if(d>1.)discard;float a=1.-d;gl_FragColor=vec4(c*(a*a*.75+pow(a,5.)*.6),1.);}' }), 1400);
    this.m.setColorAt(0, new Color(0, 0, 0)); this.m.frustumCulled = false; this.sc.add(this.m);
  },
  add(x, z, r, I, c = [1, .56, .2]) { const l = { x, z, r, I, c, on: true }; this.items.push(l); this.dirty = true; return l; },
  off(l) { if (l && l.on) { l.on = false; this.dirty = true; } },
  tick() {
    if (!this.dirty) return; this.dirty = false; let n = 0; const c = new Color();
    for (const l of this.items) if (l.on && n < 1400) { this.m.setMatrixAt(n, _m.makeScale(l.r, l.r, 1).setPosition(l.x, l.z, 0)); this.m.setColorAt(n++, c.setRGB(l.c[0] * l.I, l.c[1] * l.I, l.c[2] * l.I)); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; renderer.setRenderTarget(this.rt); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.render(this.sc, this.cam);
  },
};
// ---- Brandspuren: Ruß (R) und geschmolzener Schnee (G) dauerhaft im Boden ----
const Scorch = {
  q: [], wipe: true,
  init() {
    const s = coarse ? 1024 : 2048; this.rt = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false }); WU.uScorchT.value = this.rt.texture; this.sc = new THREE.Scene();
    this.mat = new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthTest: false, uniforms: { p: { value: new THREE.Vector4() }, s: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: GLSL_NOISE + 'varying vec2 u;uniform vec4 p;uniform float s;void main(){float a=atan(u.y,u.x),d=length(u),n=fb2(u*3.+s),ry=vn2(vec2(a*5.+s,1.5))*.45;gl_FragColor=vec4(smoothstep(1.,.15,d+(n-.5)*.8+ry*.6-.15)*p.x,smoothstep(1.,.55,d*1.15+(n-.5)*.6)*p.y,0.,1.);}' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.mesh.frustumCulled = false; this.sc.add(this.mesh);
  },
  add(x, z, r, soot = 1, melt = 1) { if (Math.abs(x) < MAPS / 2 && Math.abs(z) < MAPS / 2) this.q.push([x, z, r, soot, melt]); },
  tick() {
    if (!this.q.length && !this.wipe) return; renderer.setRenderTarget(this.rt); if (this.wipe) { renderer.setClearColor(0, 0); renderer.clear(true, false, false); this.wipe = false; }
    for (const [x, z, r, a, b] of this.q.splice(0, 60)) { this.mesh.position.set(x, z, 0); this.mesh.scale.set(r, r, 1); this.mat.uniforms.p.value.set(a, b, 0, 0); this.mat.uniforms.s.value = Math.random() * 50; renderer.render(this.sc, LampMap.cam); }
  },
};
const lampFlip = m => m; // Karten: u = x, v = z

// ---- Straßen, Plätze, Trampelpfade ----
const ROADS = { main: -8, west: -34, east: 34, back: 96 };
function buildMask() {
  const S = coarse ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), k = S / MAPS; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.setTransform(k, 0, 0, k, S / 2, S / 2); g.lineCap = 'round';
  const R = seeded(5), line = (col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  // Marktplatz und Kirchhof
  g.fillStyle = 'rgb(0,235,0)'; g.fillRect(-31, -4, 62, 58); g.beginPath(); g.arc(0, 62, 17, 0, TAU); g.fill();
  const street = (w, pts) => { line('rgb(105,0,40)', w, pts); for (const o of [-1.15, 1.15]) { const hz = pts[0][1] === pts[1][1]; line('rgb(235,0,0)', 1.0, pts.map(p => hz ? [p[0], p[1] + o] : [p[0] + o, p[1]])); } };
  street(7.5, [[-160, ROADS.main], [160, ROADS.main]]); street(5.5, [[ROADS.west, -8], [ROADS.west, 122]]); street(5.5, [[ROADS.east, -8], [ROADS.east, 122]]); street(5.5, [[-160, ROADS.back], [160, ROADS.back]]);
  // Pfade: Wiese, Ufer, Steg
  g.globalCompositeOperation = 'lighter'; const path = (w, pts) => line('rgb(0,0,150)', w, pts);
  path(5, [[0, -8], [0, -22], [2, -40], [0, -52]]); path(3, [[-62, -53], [-30, -49], [0, -51], [24, -50], [62, -54]]); path(2.4, [[0, -26], [-26, -34], [-40, -46]]); path(2.4, [[2, -30], [30, -36], [24, -52]]); g.fillStyle = 'rgb(0,0,95)'; g.beginPath(); g.ellipse(0, -30, 21, 11, 0, 0, TAU); g.fill();
  for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(0,0,120,.5)'; g.beginPath(); g.arc(R() * 130 - 65, -14 - R() * 36, .3 + R() * .8, 0, TAU); g.fill(); }
  // Kanten in einem einzigen Durchgang weichzeichnen
  let o = c; if ('filter' in g) { o = document.createElement('canvas'); o.width = o.height = S; const h = o.getContext('2d'); h.filter = 'blur(' + (k * .35).toFixed(1) + 'px)'; h.drawImage(c, 0, 0); }
  const t = new THREE.CanvasTexture(o); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; WU.uMaskT.value = t;
}

function buildTerrain() {
  const N = coarse ? 150 : 230, ext = 620, P = [], Nn = [], I = [], f = u => Math.sign(u) * (Math.abs(u) * 90 + Math.pow(Math.abs(u), 2.4) * (ext - 90));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = f(i / N * 2 - 1), z = f(j / N * 2 - 1); P.push(x, groundH(x, z), z); const e = 1.2, a = groundH(x + e, z) - groundH(x - e, z), b = groundH(x, z + e) - groundH(x, z - e), l = Math.hypot(a, 2 * e, b); Nn.push(-a / l, 2 * e / l, -b / l); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, matGround); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  // Bergkette rundherum: gezackte Grate aus Rauschen, Schnee auf den flachen Flanken
  const seg = coarse ? 150 : 260, lay = 8, Q = [], QN = [], C = [], pts = [];
  for (let l = 0; l <= lay; l++) for (let i = 0; i <= seg; i++) { const a = (i % seg) / seg * TAU, t = l / lay, cx = Math.cos(a), cz = Math.sin(a), r = 545 + 390 * t + (hash2(i % seg, l) - .5) * 26, nx = cx * r * .0085 + 40, nz = cz * r * .0085 + 40; const rid = 1 - Math.abs(fbm(nx, nz, 5) * 2 - 1), big = Math.pow(fbm(cx * 2.6 + 9, cz * 2.6 + 4, 3), 1.7), north = .7 + .75 * Math.max(0, -cz); pts.push(V(cx * r, -8 + sstep(0, .8, t) * (55 + 330 * big * north) * (.45 + .75 * Math.pow(rid, 1.7)) + (hash2(i % seg + 7, l) - .5) * 9 * t, cz * r)); }
  const tri = (a, b, c) => { const n = _va.copy(b).sub(a).cross(_vb.copy(c).sub(a)).normalize(); if (n.y < 0) n.negate(); const k = sstep(.38, .72, n.y + (hash2(a.x | 0, a.z | 0) - .5) * .22), h = sstep(-5, 60, a.y); for (const p of [a, b, c]) { Q.push(p.x, p.y, p.z); QN.push(n.x, n.y, n.z); for (let j = 0; j < 3; j++) C.push(lerp([.10, .115, .15][j], [.74, .81, .94][j], k * (.35 + .65 * h))); } };
  for (let l = 0; l < lay; l++) for (let i = 0; i < seg; i++) { const o = l * (seg + 1) + i, a = pts[o], b = pts[o + 1], c = pts[o + seg + 1], d = pts[o + seg + 2]; tri(a, b, c); tri(b, d, c); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(QN, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const mm = new THREE.Mesh(mg, worldMat({ double: true })); mm.frustumCulled = false; scene.add(mm);
}

// ---- See mit echter Spiegelung ----
const Water = {
  init() {
    this.cam = new THREE.PerspectiveCamera(); this.mtx = new Matrix4(); this.plane = new THREE.Plane();
    const u = this.u = { uRef: { value: null }, uM: { value: this.mtx }, uK: { value: 0 }, uT: U.uT, uFogC: U.uFogC, uFogD: U.uFogD, uGlow: U.uGlow, uLP: U.uLP, uLC: U.uLC, uSunD: { value: skyDir }, uSunC: { value: V() }, uDeep: { value: V(.004, .009, .017) } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(560, 330, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u,
      vertexShader: 'varying vec3 vWP;varying vec4 vR;uniform mat4 uM;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vR=uM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: GLSL_NOISE + `varying vec3 vWP;varying vec4 vR;uniform sampler2D uRef;uniform float uK,uT,uFogD;uniform vec3 uFogC,uGlow,uSunD,uSunC,uDeep;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];
      float wv(vec2 p){return vn2(p*.42+vec2(uT*.32,uT*.18))+vn2(p*1.25-vec2(uT*.5,-uT*.22))*.42+vn2(p*3.4+vec2(-uT*.7,uT*.6))*.13;}
      void main(){vec2 p=vWP.xz;vec3 tv=cameraPosition-vWP;float D=length(tv);vec3 v=tv/D;float e=.16,b=wv(p);vec2 g=vec2(wv(p+vec2(e,0.))-b,wv(p+vec2(0.,e))-b)/e;float am=.13/(1.+D*.014);vec3 n=normalize(vec3(-g.x*am,1.,-g.y*am));
        float fr=.05+.95*pow(1.-max(dot(n,v),0.),4.2);vec3 r=uFogC*1.1+uGlow;
        if(uK>.5){vec2 uv=vR.xy/vR.w,o=n.xz*vec2(.32,1.1);r=vec3(0.);float w=0.;for(int i=0;i<6;i++){float f=float(i)-2.5,k=exp(-f*f*.18);r+=texture2D(uRef,clamp(uv+o*(.55+.18*float(i))+vec2(0.,f*.0065),vec2(.002),vec2(.998))).rgb*k;w+=k;}r/=w;}
        vec3 c=mix(uDeep+uGlow*.4,r,clamp(fr*1.05+.10,0.,1.));
        vec3 s=vec3(0.);for(int i=0;i<${NL};i++){vec3 l=uLP[i].xyz-vWP;float d2=dot(l,l);vec3 h=normalize(l/sqrt(d2)+v);s+=uLC[i]/(d2+400.)*pow(max(dot(normalize(vec3(n.x*2.2,1.,n.z*2.2)),h),0.),180.);}
        c+=s*mix(1.1,.45,uK);c+=uSunC*pow(max(dot(n,normalize(uSunD+v)),0.),420.)*1.6;
        c=mix(c,uFogC+uGlow,1.-exp(-D*uFogD));gl_FragColor=vec4(c,1.);}` }));
    this.mesh.position.set(0, WATER, -200); scene.add(this.mesh);
    renderHooks.reflect = () => this.reflect();
    envHooks.push(e => { u.uSunC.value.set(e.sun[0] * e.sunI, e.sun[1] * e.sunI, e.sun[2] * e.sunI); const d = e === TIMES.tag ? [.02, .055, .08] : [.004, .009, .017]; u.uDeep.value.set(...d); });
  },
  quality() { if (this.rt) { this.rt.dispose(); this.rt = null; } this.u.uK.value = 0; if (G.q.reflect) { this.rt = mkRT(Math.max(256, viewW * G.q.reflect), Math.max(160, viewH * G.q.reflect), { depthBuffer: true }); this.u.uRef.value = this.rt.texture; } },
  frustum: new THREE.Frustum(),
  reflect() {
    if (!this.rt) return; const cp = _va.setFromMatrixPosition(camera.matrixWorld), y = WATER; if (cp.y < y) { this.u.uK.value = 0; return; }
    this.frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!this.frustum.intersectsObject(this.mesh)) return;
    const c = this.cam, fw = V(0, 0, -1).transformDirection(camera.matrixWorld), up = V(0, 1, 0).transformDirection(camera.matrixWorld);
    c.position.set(cp.x, 2 * y - cp.y, cp.z); c.up.set(up.x, -up.y, up.z); c.lookAt(cp.x + fw.x, 2 * y - cp.y - fw.y, cp.z + fw.z); c.far = camera.far; c.near = camera.near; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
    this.mtx.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = this.plane.set(_vb.set(0, 1, 0), -y).applyMatrix4(c.matrixWorldInverse), q = new THREE.Vector4(), cl = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements;
    q.x = (Math.sign(cl.x) + P[8]) / P[0]; q.y = (Math.sign(cl.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14]; cl.multiplyScalar(2 / cl.dot(q)); P[2] = cl.x; P[6] = cl.y; P[10] = cl.z + 1; P[14] = cl.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.mesh.visible = false; const hand = camera.children.map(o => { const v = o.visible; o.visible = false; return v; }), au = renderer.shadowMap.autoUpdate, sn = snowMesh.visible; renderer.shadowMap.autoUpdate = false; snowMesh.visible = false;
    U.uDepthOn.value = 0; const px = U.uPx.value, pr = U.uProj.value; U.uProj.value = this.rt.height * .5 * camera.projectionMatrix.elements[5]; U.uPx.value = Math.max(.8, this.rt.height / 720); const rs = U.uRes.value.clone(); U.uRes.value.set(this.rt.width, this.rt.height);
    renderer.setRenderTarget(this.rt); renderer.clear(true, true, false); renderer.render(scene, c); renderer.render(sparkScene, c);
    U.uRes.value.copy(rs); U.uPx.value = px; U.uProj.value = pr; U.uDepthOn.value = 1; this.mesh.visible = true; camera.children.forEach((o, i) => o.visible = hand[i]); renderer.shadowMap.autoUpdate = au; snowMesh.visible = sn; this.u.uK.value = 1;
  },
};

// ---- Tannen ----
const Trees = {
  list: [], anim: [],
  build() {
    const geo = [0, 1].map(v => { const m = new MB(), R = seeded(31 + v), n = v ? 5 : 6; m.cyl(.13, .24, 1.6, 0, .8, 0, 0x3a2a1e, [0, 0, 0], 0, 6);
      for (let i = 0; i < n; i++) { const k = i / n, r = (v ? 2.5 : 2.05) * (1 - k * .84), y = 1.1 + k * 6.6, h = 2.5 - k * .9; const g = flat(new THREE.ConeGeometry(r, h, 9, 2)); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const a = Math.atan2(p.getZ(j), p.getX(j)), e = p.getY(j) < -h * .4 ? 1 : 0; const w = 1 + .16 * Math.sin(a * 9 + i) * e; p.setX(j, p.getX(j) * w); p.setZ(j, p.getZ(j) * w); p.setY(j, p.getY(j) - e * .16 * (1 + Math.cos(a * 4 + i * 2))); } g.computeVertexNormals();
        m.add(g, [1, 1, 1], new Matrix4().makeRotationY(i * 1.3 + v).setPosition((R() - .5) * .12, y + h / 2, (R() - .5) * .12)); const s = m.C.length - p.count * 3, gr = [.028, .085, .055]; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / h + .5, f = sstep(.12, .5, t + (hash2(j, i) - .5) * .1); for (let c = 0; c < 3; c++) m.C[s + j * 3 + c] = lerp(gr[c] * (.7 + .5 * hash2(j, i + 5)), [.80, .86, .95][c], f); } }
      return m.geo(); });
    const R = seeded(9), spots = [], ok = (x, z) => { for (const s of spots) if ((s[0] - x) ** 2 + (s[1] - z) ** 2 < 9) return false; return true; };
    for (let i = 0; i < 9000 && spots.length < (coarse ? 380 : 780); i++) { const a = R() * TAU, r = 120 + Math.pow(R(), .8) * 330, x = Math.cos(a) * r, z = Math.sin(a) * r + 10; const s = lakeS(x, z); if (s < 9 || (Math.abs(x) < 134 && z > -45 && z < 119) || Math.abs(x) > 128 && Math.abs(z - ROADS.main) < 6 && Math.abs(x) < 170) continue; if (noise2(x * .025, z * .025) < .38) continue; if (ok(x, z)) spots.push([x, z]); }
    [[-58, -50], [-66, -47], [-71, -40], [60, -49], [68, -44], [74, -38], [-20, 58], [20, 60], [-14, 86], [15, 87], [-122, 24], [-118, 40], [-126, 52], [120, 30], [126, 44], [117, 56], [-100, 34], [100, 38], [-84, 40], [84, 44], [-72, 50], [70, 34], [-66, 28], [66, 58], [-108, 62], [110, 68], [92, 58], [-90, 60]].forEach(p => spots.push(p));
    this.mesh = geo.map((g, v) => { const l = spots.filter((_, i) => i % 2 === v), m = new THREE.InstancedMesh(g, matPlain, l.length); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); l.forEach(([x, z], i) => { const t = { x, z, y: groundH(x, z) - .1, ry: R() * TAU, s: .85 + R() * .8, m, i, down: 0, dx: 0, dz: 0, burnt: 0, near: Math.abs(x) < 140 && z > -60 && z < 124 }; if (t.near) { t.body = PH.add(new Body({ x, y: 4 * t.s, z, hx: .24, hy: 4 * t.s, hz: .24 })); t.body.tree = t; } this.list.push(t); this.put(t); m.setColorAt(i, new Color(1, 1, 1)); }); return m; });
  },
  put(t) { const q = _qa.setFromAxisAngle(_vb.set(0, 1, 0), t.ry); if (t.down) q.premultiply(new Quaternion().setFromAxisAngle(V(t.dz, 0, -t.dx), t.down)); t.m.setMatrixAt(t.i, _m.compose(_va.set(t.x, t.y, t.z), q, V(t.s, t.s, t.s))); t.m.instanceMatrix.needsUpdate = true; },
  // Druckwelle legt Bäume um
  blast(x, z, r, pow) { for (const t of this.list) { if (t.fall) continue; const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz); if (d > r) continue; t.dx = dx / (d || 1); t.dz = dz / (d || 1); t.fall = { v: .2 + pow * (1 - d / r) * 2, max: 1.45 - Math.random() * .12 }; this.anim.push(t); if (t.body) { PH.remove(t.body); t.body = null; } if (d < r * .7) { t.m.setColorAt(t.i, new Color(.16, .13, .12)); t.m.instanceColor.needsUpdate = true; } for (let i = 0; i < 4; i++) emitM(t.x + rnd(-1, 1), t.y + rnd(2, 6), t.z + rnd(-1, 1), t.dx * 5, 1, t.dz * 5, rnd(1.5, 3), .8, 3, .8, .85, .95, .4); } },
  tick(dt) { if (!this.anim.length) return; this.anim = this.anim.filter(t => { t.fall.v += Math.sin(t.down + .12) * 2.6 * dt; t.down = Math.min(t.fall.max, t.down + t.fall.v * dt); this.put(t); if (t.down >= t.fall.max) { if (t.near) Snd.play('thud', { pos: t, gain: .8, rate: .6 }); return false; } return true; }); },
  reset() { this.anim.length = 0; for (const t of this.list) { if (t.fall) { t.fall = null; t.down = 0; this.put(t); t.m.setColorAt(t.i, new Color(1, 1, 1)); t.m.instanceColor.needsUpdate = true; if (t.near && !t.body) { t.body = PH.add(new Body({ x: t.x, y: 4 * t.s, z: t.z, hx: .24, hy: 4 * t.s, hz: .24 })); t.body.tree = t; } } } },
};

// ---- Fenster (instanziert, zerbrechlich) ----
const Win = {
  list: [], init() {
    const cap = 2400, g = new THREE.PlaneGeometry(1, 1); this.a = new Float32Array(cap * 4); this.attr = new THREE.InstancedBufferAttribute(this.a, 4); this.attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iW', this.attr);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uLP: U.uLP, uLC: U.uLC, uFogC: U.uFogC, uFogD: U.uFogD, uGlow: U.uGlow, uAmb: U.uAmb, uK: WU.uLampK },
      vertexShader: 'attribute vec4 iW;varying vec2 u;varying vec4 w;varying vec3 p,n;varying vec2 sz;void main(){u=uv;w=iW;vec4 q=instanceMatrix*vec4(position,1.);sz=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));p=(modelMatrix*q).xyz;n=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      // iW: Licht, zerbrochen, Zufall, Art (0 Haus, 1 Schwibbogen, 2 Fernseher, 3 Kirchenfenster, 4 Schaufenster)
      fragmentShader: GLSL_NOISE + `varying vec2 u;varying vec4 w;varying vec3 p,n;varying vec2 sz;uniform float uT,uFogD,uK;uniform vec3 uFogC,uGlow,uAmb;uniform vec4 uLP[${NL}];uniform vec3 uLC[${NL}];
      void main(){vec2 e=min(u,1.-u)*sz;float fr=1.-smoothstep(.06,.075,min(e.x,e.y));vec2 c=abs(u-.5)*sz;float k=floor(w.w+.5);
        if(k<2.5)fr=max(fr,max(1.-smoothstep(.018,.03,c.x),1.-smoothstep(.018,.03,abs(u.y-.62)*sz.y)));if(k>3.5)fr=max(fr,1.-smoothstep(.02,.03,abs(fract(u.x*3.)-.5)*sz.x/3.));
        vec3 warm=mix(vec3(1.,.50,.16),vec3(1.,.70,.36),w.z),in_=warm*(.35+.65*u.y)*(1.+.12*vn2(u*5.+w.z*30.));
        if(k<1.5){float cu=smoothstep(.17,.30,abs(u.x-.5));in_*=mix(1.,.42+.2*sin(u.x*95.),cu);}
        if(k==1.){vec2 q=(u-vec2(.5,.1))*vec2(sz.x/sz.y,1.);in_*=.45;float ar=abs(length(q)-.38);in_*=1.-.75*smoothstep(.03,.015,ar)*step(0.,q.y);for(int i=0;i<7;i++){float a=(float(i)+.5)/7.*3.14159;vec2 f=q-vec2(cos(a),sin(a))*.44;in_+=vec3(1.,.72,.3)*(exp(-dot(f,f)*2600.)*5.+exp(-dot(f,f)*260.)*.8);}}
        if(k==2.)in_=vec3(.25,.42,1.)*(.35+.5*vn2(vec2(uT*3.1+w.z*50.,1.))+.25*step(.6,vn2(vec2(uT*.9+w.z*9.,4.))))*(.5+.5*u.y);
        if(k==3.){vec2 g=floor(u*vec2(4.,9.));float h=h21(g+floor(w.z*40.));vec3 a=h<.25?vec3(.9,.06,.05):h<.5?vec3(.05,.16,.95):h<.75?vec3(1.,.55,.06):vec3(.08,.7,.2);vec2 f=abs(fract(u*vec2(4.,9.))-.5);in_=a*.85*smoothstep(.5,.44,max(f.x,f.y));fr=max(1.-smoothstep(.05,.07,min(e.x,e.y)),step(1.,length(vec2((u.x-.5)*2.,max(0.,u.y-.72)*3.5))));if(fr>.5)discard;}
        if(k==4.){in_=vec3(1.,.72,.42)*(.5+.5*u.y);float sh=step(.30,u.y)*step(u.y,.33)+step(.62,u.y)*step(u.y,.65);in_*=1.-.7*sh;float it=step(.45,h21(floor(vec2(u.x*22.,u.y*3.05))+w.z*9.))*step(fract(u.y*3.05),.62)*step(.12,fract(u.x*22.));vec3 ic=.5+.5*cos(6.28*(h21(floor(vec2(u.x*22.,u.y*3.05)))+vec3(0.,.33,.67)));in_=mix(in_,ic*.8,it*.75);}
        float br=w.y;vec3 v=normalize(cameraPosition-p),r=reflect(-v,n);vec3 gl=vec3(0.),li=uAmb;for(int i=0;i<${NL};i++){vec3 l=uLP[i].xyz-p;float d2=dot(l,l);l/=sqrt(d2);gl+=uLC[i]/(d2+250.)*(pow(max(dot(r,l),0.),70.)*.75);li+=uLC[i]/(d2+20.)*max(dot(n,l),0.)*.3;}
        float fz=pow(1.-max(dot(n,v),0.),3.);vec3 glass=in_*w.x*1.55*uK+uFogC*(.4+fz)+gl+uGlow*.5;
        if(br>.5){float a=atan(u.y-.5-(w.z-.5)*.3,u.x-.5+(w.z-.5)*.3),rd=length((u-.5)*2.);float edge=.55+.42*vn2(vec2(a*3.2+w.z*40.,2.))+.25*(vn2(vec2(a*9.,w.z*7.))-.5);float has=step(edge,rd);glass=mix(in_*w.x*.55*uK+vec3(.004),glass*.8+li*.12,has);glass+=li*.5*smoothstep(.03,.0,abs(rd-edge))*has;}
        vec3 fc=(k==3.?vec3(.12):vec3(.55,.52,.47))*(li*.9+in_*w.x*.10*uK);vec3 o=mix(glass,fc,fr);
        o=mix(o,uFogC+uGlow,1.-exp(-length(cameraPosition-p)*uFogD));gl_FragColor=vec4(o,1.);}` }), cap);
    this.mesh.count = 0; this.mesh.frustumCulled = false; scene.add(this.mesh);
  },
  add(m, lit, kind, house) { const i = this.list.length; this.mesh.setMatrixAt(i, m); this.a.set([lit, 0, Math.random(), kind], i * 4); const e = m.elements, w = { i, x: e[12], y: e[13], z: e[14], nx: e[8], nz: e[10], w: Math.hypot(e[0], e[1], e[2]), h: Math.hypot(e[4], e[5], e[6]), lit, broken: false, gone: false, house, m: m.clone() }; this.list.push(w); this.mesh.count = this.list.length; return w; },
  smash(w, power = 1) {
    if (w.broken || w.gone) return false; w.broken = true; this.a[w.i * 4 + 1] = 1; if (Math.random() < .45) this.a[w.i * 4] = 0; this.attr.needsUpdate = true;
    Debris.glass(w.x, w.y, w.z, w.nx, w.nz, w.w, w.h, power); stats.glass++; addDamage(280 + rnd(140) | 0, w, 'Fenster'); return true;
  },
  hide(w) { if (w.gone) return; w.gone = true; this.mesh.setMatrixAt(w.i, _m.makeScale(0, 0, 0)); this.mesh.instanceMatrix.needsUpdate = true; },
  reset() { for (const w of this.list) { w.broken = w.gone = false; this.mesh.setMatrixAt(w.i, w.m); this.a[w.i * 4 + 1] = 0; this.a[w.i * 4] = w.lit; } this.attr.needsUpdate = true; this.mesh.instanceMatrix.needsUpdate = true; },
};
