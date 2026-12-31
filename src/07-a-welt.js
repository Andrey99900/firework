// ============================================================
//  07a Weltmaterial – ein Grundprogramm für alles Feste: gebackene Stoffe,
//  Sonne mit Schatten, Himmelslicht, Feuerwerkslicht, Laternen, Witterung
// ============================================================
const MAPS = 320;                         // Kantenlänge der Bodenkarten in Metern
const WU = Object.assign({ uLampT: { value: null }, uScorchT: { value: null }, uMaskT: { value: null }, uKratT: { value: null }, uLampK: { value: 1 }, uSchnee: { value: 0 }, uWind: U.uWind, uTk: { value: Object.keys(STOFF_NR).map(k => 1 / STOFFE[k].t) } }, LU, Stoffe.u);
const HAUT = STOFF_NR.haut;
// ---- Eckpunkte ----
const WELT_V = `
attribute float aEm;attribute vec3 aT;varying vec3 vWP,vWN,vC;varying float vEm;varying vec3 vT;
#ifdef TOENUNG
uniform vec3 uTint;
#endif
#ifdef MAP
varying vec2 vU;
#endif
#if defined(TRI)||defined(GORE)
varying vec3 vLP,vLN;
#endif
#ifdef BRETT
varying vec2 vQ;
#endif
#ifdef GORE
varying vec4 vG;varying float vFl,vSt;
  #ifdef USE_INSTANCING
  attribute vec4 iG;attribute vec3 iH;
  #else
  uniform vec4 uVG;
  #endif
#endif
void main(){
  vec4 p=vec4(position,1.);vec3 n=normal;vEm=aEm;vT=aT;vC=vec3(1.);
  #ifdef USE_COLOR
  vC=color;
  #endif
  #if defined(TRI)||defined(GORE)
  vLP=position;vLN=normal;
  #ifdef BRETT
  { vec3 g=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vLP=position*g+vec3(instanceMatrix[3].x*.37,0.,instanceMatrix[3].z*.53);vQ=vec2(step(g.y,max(g.x,g.z))*step(g.y,1.2),step(g.z,g.x));}
  #endif
  #endif
  #ifdef MAP
  vU=uv;
  #endif
  #ifndef GORE
  float fest=step(aEm,-.005);vEm=max(vEm,0.);
  #else
  float fest=0.;
  #endif
  #ifdef USE_INSTANCING_COLOR
  float ts=instanceColor.r+instanceColor.g+instanceColor.b;vC*=mix(instanceColor,vec3(1.),fest*step(.13,ts));vEm*=step(.4,ts);
  #endif
  #ifdef TOENUNG
  vC*=mix(uTint,vec3(1.),fest);
  #endif
  #ifdef GORE
  vFl=step(aEm,-.5)*step(-1.5,aEm);vSt=step(-.5,aEm);
    #ifdef USE_INSTANCING
    vG=iG;if(aEm<-2.5)vC=color;else if(aEm<-1.5)vC=color*iH;else if(aEm<-.5)vC=color;
    #else
    vG=uVG;
    #endif
  vEm=max(aEm,0.);
  #endif
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))+1e-9;n=im*n;
  #endif
  p=modelMatrix*p;vWP=p.xyz;vWN=normalize(mat3(modelMatrix)*n+1e-7);gl_Position=projectionMatrix*viewMatrix*p;}`;
// ---- Bildpunkte ----
const GLSL_KNOPF = `
precision highp sampler2DArray;
vec3 nkarte(vec3 N,vec3 p,vec2 uv,vec3 m){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,N),f=cross(N,a),T=e*c.x+f*d.x,B=e*c.y+f*d.y;float i=inversesqrt(max(dot(T,T),dot(B,B))+1e-24);return normalize(T*i*m.x+B*i*m.y+N*m.z);}
vec3 nz(vec2 q){q=q*2.-1.;return vec3(q,sqrt(max(.04,1.-dot(q,q))));}`;
const WELT_F = GLSL_NOISE + GLSL_LICHT + GLSL_KNOPF + `
varying vec3 vWP,vWN,vC;varying float vEm;varying vec3 vT;uniform sampler2DArray tSA,tSN;uniform sampler2D uLampT,uScorchT,uKratT;uniform float uLampK,uSchnee;uniform float uTk[${Object.keys(STOFF_NR).length}];
#ifdef MAP
varying vec2 vU;uniform sampler2D uMap;
#endif
#if defined(TRI)||defined(GORE)
varying vec3 vLP,vLN;
#endif
#ifdef BRETT
varying vec2 vQ;
#endif
#ifdef GORE
varying vec4 vG;varying float vFl,vSt;
#endif
#ifdef LEUCHT
uniform float uLe;
#endif
void main(){
  vec2 muv=vWP.xz/${MAPS}.+.5;
  #ifdef LIEGT
  if(vWP.y<.4&&texture2D(uKratT,muv).r>.05)discard;
  #endif
  vec3 V=cameraPosition-vWP;float D=length(V);V/=D;vec3 G=normalize(vWN);
  #ifdef DOPPELT
  if(!gl_FrontFacing)G=-G;
  #endif
  float ly=floor(vT.z+.02),art=floor((vT.z-ly)*4.+.5);vec3 N=G,A;vec4 M;
  #ifdef BRETT
  { vec3 a=abs(vLN);bool o=a.y>.6;vec2 q=o?(vQ.y>.5?vLP.xz:vLP.zx):a.x>a.z?vLP.zy:vLP.xy;if(!o&&vQ.x<.5)q=q.yx; // q.x läuft mit der Faser
    float kt=uTk[int(ly)],b=q.y/.135,f=fract(b);vec3 u=vec3(q.x*kt+floor(b)*.37,q.y*kt,ly);A=texture(tSA,u).rgb*(.84+.28*h21(vec2(floor(b),3.)))*mix(.32,1.,smoothstep(0.,.05,min(f,1.-f)));M=texture(tSN,u);N=nkarte(G,vWP,u.xy,nz(M.xy));}
  #elif defined(TRI)
  { vec3 w=pow(abs(normalize(vLN)),vec3(5.));w/=w.x+w.y+w.z;vec3 q=vLP*uTk[int(ly)];
    #ifdef GORE
    q*=vT.x;
    #endif
    A=vec3(0.);M=vec4(0.);vec3 nn=vec3(0.);
    if(w.x>.06){vec3 u=vec3(q.zy,ly);vec4 m=texture(tSN,u);A+=texture(tSA,u).rgb*w.x;M+=m*w.x;nn+=nkarte(G,vWP,q.zy,nz(m.xy))*w.x;}
    if(w.y>.06){vec3 u=vec3(q.xz,ly);vec4 m=texture(tSN,u);A+=texture(tSA,u).rgb*w.y;M+=m*w.y;nn+=nkarte(G,vWP,q.xz,nz(m.xy))*w.y;}
    if(w.z>.06){vec3 u=vec3(q.xy,ly);vec4 m=texture(tSN,u);A+=texture(tSA,u).rgb*w.z;M+=m*w.z;nn+=nkarte(G,vWP,q.xy,nz(m.xy))*w.z;}
    float s=step(.06,w.x)*w.x+step(.06,w.y)*w.y+step(.06,w.z)*w.z;A/=s;M/=s;N=normalize(nn+1e-6);}
  #else
  A=texture(tSA,vT).rgb;M=texture(tSN,vT);N=nkarte(G,vWP,vT.xy,nz(M.xy));
  #endif
  vec3 alb=2.*A*A*vC;float ro=M.b,oc=M.a,met=art==2.?1.:0.,lack=0.;
  #ifdef MAP
  alb*=texture2D(uMap,vU).rgb;
  #endif
  if(art==1.)ro*=.42;else if(art==2.)ro=clamp(ro*.95,.12,1.);else if(art==3.){ro=.34;met=.0;lack=1.;N=G;alb=vC;}
  #ifdef WETTER
  { // Spritzwasser am Sockel, Laufspuren, Ruß
    float s=dot(vWP.xz,vec2(-G.z,G.x)),up=smoothstep(.4,.8,G.y);float n1=vn2(vec2(s*.9,vWP.y*.7)),n2=vn2(vec2(s*9.,vWP.y*.35));
    float dr=smoothstep(.9,.0,vWP.y+n1*.5)*.38+smoothstep(.62,.95,n2)*(1.-up)*.15*smoothstep(.5,2.,vWP.y);alb*=mix(vec3(1.),vec3(.56,.50,.42),dr);alb*=.94+.12*n1;
    float ss=texture2D(uScorchT,muv).r*smoothstep(3.5,.2,vWP.y);alb*=1.-.86*smoothstep(.2,.8,ss+(vn2(vWP.xy*2.+vWP.z)-.5)*.5);}
  #endif
  float haut=0.,nass=0.;vec3 glut=vec3(0.);
  #ifdef GORE
  if(abs(ly-${HAUT}.)<.5)haut=1.;
  { // Fleischfasern, Ruß, Blut im Stoff
    float s0=vG.z*31.;vec4 g=vG;
    #ifdef STUMPF
    float ay=-abs(vLP.y),kb=smoothstep(-.19,-.01,ay),lf=vn2(vec2(atan(vLP.z,vLP.x)*4.5+s0,vLP.y*9.));g.x=clamp(vG.x*(.12+kb*.42+smoothstep(.5,.8,lf)*smoothstep(-.46,-.02,ay)*.62),0.,1.);g.y*=kb;g.w*=kb*.6;
    #endif
    vec3 q=vLP*GOREM+vec3(s0,s0*.7,s0*1.3);float n1=vn2(q.xy*8.)*.5+vn2(q.zy*9.5+4.)*.5,n2=vn2(q.xz*33.)*.45+vn2(q.yx*41.)*.55,nn=n1*.74+n2*.26;
    alb=mix(alb,alb*(.42+.55*n2+.55*vn2(vec2(q.x*90.+q.z*70.,q.y*14.))),vFl);
    float c=smoothstep(0.,.15,g.y*1.3-nn)*(1.-vFl*.55),fk=vn2(q.xy*71.+q.z*38.)*.5+vn2(q.zy*83.-q.x*29.)*.5,bx=g.x*1.25-(1.-nn)+(fk-.5)*.20,b=max(smoothstep(0.,.05,bx)*(.62+.38*smoothstep(.06,.24,bx)),smoothstep(.70,.76,vn2(vec2(q.x*52.+q.z*47.,q.y*57.)))*smoothstep(-.34,-.02,bx)*step(.01,g.x)*.9)*(1.-vFl);
    alb=mix(alb,vec3(.013,.011,.010)*(.5+n2),c*.95);alb=mix(alb,mix(vec3(.165,.005,.006),vec3(.085,.0018,.003),smoothstep(.04,.3,bx))*(.5+.75*n2),b*.95);haut*=1.-max(b,c);
    nass=max(b*.45,vFl);ro=mix(ro,.27+.18*n2,nass);N=normalize(mix(N,normalize(G+(vec3(vn2(vLP.xy*60.),vn2(vLP.yz*60.),vn2(vLP.zx*60.))-.5)*.5),nass));
    glut=vec3(4.5,.85,.07)*vSt*c*smoothstep(.62,.80,vn2(q.xy*24.+uT*.4)*.5+vn2(q.zy*27.)*.5)*g.w;}
  #endif
  #ifdef SCHNEE
  if(uSchnee>.01){float sn=smoothstep(.45,.75,G.y+(vn2(vWP.xz*2.3)-.5)*.35)*uSchnee;alb=mix(alb,vec3(.80,.84,.92),sn);ro=mix(ro,.75,sn);met*=1.-sn;lack*=1.-sn;N=normalize(mix(N,G,sn*.8));}
  #endif
  #ifdef STUDIO
  float sh=1.;
  #else
  float sh=dot(G,uSunD)>-.25?sonne(vWP,G):0.;
  #endif
  float aI;vec3 o=lichtS(vWP,N,G,V,alb,ro,met,oc,sh,haut,aI);
  if(lack>.5){ // Klarlack: spiegelt scharf über der Farbe
    vec3 r=reflect(-V,G);float f=.04+.96*pow(1.-max(dot(G,V),0.),5.);vec3 sp=himmel(r,.03)*f*sh_(r,G);o=o*(1.-f)+sp+uSunE*sh*max(dot(G,uSunD),0.)*f*glanz(G,V,uSunD,.0025);aI*=.6;}
  // Laternen und Fensterlicht aus der Lichtkarte, Richtung aus dem Gefälle
  vec3 lp=texture2D(uLampT,muv).rgb*uLampK;if(lp.r>.0005){vec2 le=vec2(.006,0.),lg=vec2(texture2D(uLampT,muv+le.xy).r-texture2D(uLampT,muv-le.xy).r,texture2D(uLampT,muv+le.yx).r-texture2D(uLampT,muv-le.yx).r)*uLampK;float lm=length(lg);
    float lk=max((.52+.3*N.y+.75*dot(lg/(lm+1e-4),N.xz)*smoothstep(0.,.25,lm/(lp.r+.02)))*exp(-max(vWP.y-3.6,0.)*.5),0.);o+=alb*lp*lk*(1.-met*.6);}
  o+=vC*(vEm>2.5?vEm*(.015+.985*uLampK):vEm*(1.+uSunE.g*.6))+glut; // über 2,5: Lampen, die mit der Straßenbeleuchtung angehen
  #ifdef LEUCHT
  o+=alb*uLe*uLampK;
  #endif
  #ifdef HAND
  o+=alb*vec3(.34,.33,.36)*(.7+.3*N.y)*uLampK*.8;
  #endif
  #ifdef STUDIO
  gl_FragColor=vec4(o,1.);
  #else
  o=dunst(o,vWP,V,D,aI);gl_FragColor=vec4(o,aI);
  #endif
}`;
// Optionen: map, noVC, tint, hand, gore, stumpf, vg, double, soot (Witterung, im Winter Schnee), schnee, liegt (wird von Kratern ausgeschnitten), leucht, studio (eigene Lichtwerte), tri
function worldMat(o = {}) {
  const d = {}; if (o.map) d.MAP = 1; if (o.gore) { d.GORE = 1; d.GOREM = o.hand ? '3.2' : o.stumpf ? '2.2' : '1.'; } if (o.stumpf) d.STUMPF = 1; if (o.soot) d.WETTER = 1; if (o.hand) d.HAND = 1; if (o.double) d.DOPPELT = 1; if (o.liegt) d.LIEGT = 1; if (o.leucht) d.LEUCHT = 1; if (o.studio) d.STUDIO = 1; if (o.gore || o.tri || o.brett) d.TRI = 1; if (o.brett) d.BRETT = 1; if (o.soot || o.schnee) d.SCHNEE = 1; if (o.tint) d.TOENUNG = 1;
  const u = Object.assign({}, WU, o.studio || {}); if (o.tint) u.uTint = { value: V(...o.tint) }; if (o.map) u.uMap = { value: o.map }; if (o.vg) u.uVG = o.vg; if (o.leucht) u.uLe = { value: o.leucht };
  const m = new THREE.ShaderMaterial({ vertexShader: WELT_V, fragmentShader: WELT_F.replace('sh_(r,G)', 'clamp(1.+1.3*dot(r,G),0.,1.)'), uniforms: u, defines: d, vertexColors: !o.noVC, side: o.double ? THREE.DoubleSide : THREE.FrontSide }); m.map = o.map || null; m.opt = o; return mitLicht(m);
}
const matPlain = worldMat({ soot: true }), matProp = worldMat(), matDraussen = worldMat({ schnee: true }), matLiegt = worldMat({ soot: true, liegt: true }), matBrett = worldMat({ schnee: true, brett: true });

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
// ---- Brandspuren: Ruß (R) und zerstörte Grasnarbe oder Schnee (G) dauerhaft im Boden ----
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
