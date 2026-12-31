// ============================================================
//  07c Wasser – der See spiegelt die Welt, am Ufer sieht man bis auf den Grund
// ============================================================
const Water = {
  init() {
    this.cam = new THREE.PerspectiveCamera(); this.mtx = new Matrix4(); this.plane = new THREE.Plane(); const f = coarse ? 1 : 2;
    const g = new THREE.PlaneGeometry(560, 330, 70 * f, 48 * f).rotateX(-Math.PI / 2), p = g.attributes.position, t = new Float32Array(p.count); for (let i = 0; i < p.count; i++) t[i] = WATER - groundH(p.getX(i), p.getZ(i) - 200); g.setAttribute('aTief', new THREE.BufferAttribute(t, 1));
    const ix = g.index.array, I = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(t[ix[i]], t[ix[i + 1]], t[ix[i + 2]]) > -.25) I.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(I); // über Land braucht es kein Wasser
    const u = this.u = Object.assign({ uRef: { value: null }, uM: { value: this.mtx }, uK: { value: 0 }, uWind: U.uWind }, LU);
    this.mesh = new THREE.Mesh(g, mitLicht(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor,
      vertexShader: 'attribute float aTief;varying float vTi;varying vec3 vWP;varying vec4 vR;uniform mat4 uM;void main(){vTi=aTief;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vR=uM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: GLSL_NOISE + GLSL_LICHT + `varying float vTi;varying vec3 vWP;varying vec4 vR;uniform sampler2D uRef;uniform float uK;uniform vec3 uWind;
      vec2 welle(vec2 p,float a,float k,float s,float t){vec2 d=vec2(cos(a),sin(a));return d*cos(dot(d,p)*k+t*s)*k;}
      // Neigung: ein paar lange Wellen und Windkräusel aus Rauschen
      vec2 neig(vec2 p,float D){float t=uT;vec2 g=(welle(p,.6,.9,1.1,t)*.012+welle(p,2.1,1.5,1.5,t)*.007+welle(p,-.4,2.3,1.9,t)*.0045+welle(p,1.3,3.7,2.6,t)*.0026)*(.6+.8*vn2(p*.06+t*.05));
        float bo=.45+.9*vn2(p*.035-uWind.xz*t*.05);const float e=.07;vec2 q=p*1.7+vec2(t*.55,t*.32),r=p*4.6-vec2(t*.8,-t*.55);float b=vn2(q)+.42*vn2(r);vec2 h=vec2(vn2(q+vec2(e*1.7,0.))+.42*vn2(r+vec2(e*4.6,0.))-b,vn2(q+vec2(0.,e*1.7))+.42*vn2(r+vec2(0.,e*4.6))-b)/e;return g+h*.030*bo/(1.+D*.010);}
      void main(){vec2 p=vWP.xz;vec3 v=cameraPosition-vWP;float D=length(v);v/=D;vec2 g=neig(p,D);vec3 n=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(n,v),.02),fr=.02+.98*pow(1.-nv,5.);fr=mix(fr,fr*.72,smoothstep(0.,.25,1.-v.y)*.5);
        vec3 r=reflect(-v,n);r.y=abs(r.y)+.01;r=normalize(r);vec3 R;
        if(uK>.5){vec2 uv=vR.xy/vR.w,o=vec2(n.x,n.z)*vec2(.55,1.5)/(1.+D*.012);R=vec3(0.);float w=0.;for(int i=0;i<5;i++){float f=float(i)-2.,k=exp(-f*f*.25);R+=min(texture2D(uRef,clamp(uv+o*(.7+.15*f)+vec2(0.,f*.0035),vec2(.002),vec2(.998))).rgb,vec3(30.))*k;w+=k;}R/=w;}
        else R=himmel(r,.12);
        float sh=sonne(vWP,vec3(0.,1.,0.)),ti=max(vTi,0.);vec3 A=amb(vec3(0.,1.,0.)),K=vec3(.010,.034,.030)*(A+uSunE*max(uSunD.y,0.)*sh)*1.25+uGlow*.02; // eingestrahltes Licht färbt das tiefe Wasser
        vec3 S=vec3(0.);float a=.05+.05*min(D*.01,1.);S+=uSunE*sh*glanz(n,v,uSunD,a*.5)*.05*(1.+D*.004);
        for(int i=0;i<${NL};i++){if(i>=uLN)break;vec3 l=uLP[i].xyz-vWP;float d2=dot(l,l);vec3 h=normalize(l/sqrt(d2)+v);S+=uLC[i]/(d2+400.)*pow(max(dot(normalize(vec3(n.x*2.2,1.,n.z*2.2)),h),0.),180.)*mix(1.1,.45,uK);}
        float schaum=smoothstep(.16,.0,ti+.05*sin(uT*.9+vn2(p*.7)*6.)-.03)*smoothstep(.35,.7,vn2(p*3.1+vec2(uT*.25,-uT*.2))*.6+vn2(p*9.)*.4)*step(.001,vTi+.05);
        float tr=1.-exp(-ti*1.15/max(nv,.25)*.6);vec3 c=R*fr+S+K*(1.-fr)*tr;float al=1.-(1.-fr)*(1.-tr);vec3 w=vec3(.75)*(A+uSunE*max(uSunD.y,0.)*sh);c=mix(c,w,schaum*.55);al=mix(al,1.,schaum*.55);
        float x=1.;vec3 o=dunst(c,vWP,v,D,x);al=1.-(1.-al)*x;if(vTi<-.02)discard;gl_FragColor=vec4(o,al);}` })));
    this.mesh.position.set(0, WATER, -200); this.mesh.renderOrder = -5; scene.add(this.mesh);
    renderHooks.reflect = () => this.reflect();
  },
  quality() { if (this.rt) { this.rt.dispose(); this.rt = null; } this.u.uK.value = 0; if (G.q.reflect) { this.rt = mkRT(Math.max(256, viewW * G.q.reflect), Math.max(160, viewH * G.q.reflect), { depthBuffer: true }); this.u.uRef.value = this.rt.texture; } },
  frustum: new THREE.Frustum(), kasten: Array.from({ length: 8 }, (_, i) => new THREE.Box3(V(-280 + i * 70, WATER - .2, -365), V(-210 + i * 70, WATER + .2, -50))),
  diesseits(weg) { // vom Land aus spiegelt sich nur, was jenseits des Ufers steht; alles andere bleibt weg
    const Z = -50; for (const o of scene.children) {
      if (!o.visible) continue; const e = o.matrixWorld.elements, g = o.geometry; if (g && !g.boundingSphere && g.attributes.position) g.computeBoundingSphere(); const b = g && g.boundingSphere; if (o.isInstancedMesh && b) { const A = o.instanceMatrix.array, r = b.radius + b.center.length(); let i = 0; while (i < o.count && A[i * 16 + 14] - r > Z) i++; if (i < o.count) continue; } else if (o.isMesh) { if (!o.frustumCulled || !b || e[2] * b.center.x + e[6] * b.center.y + e[10] * b.center.z + e[14] - b.radius * 1.3 < Z) continue; } else if (!o.isGroup || e[14] < Z + 9) continue;
      o.visible = false; weg.push(o);
    }
  },
  reflect() {
    if (!this.rt) return; const cp = _va.setFromMatrixPosition(camera.matrixWorld), y = WATER; if (cp.y < y) { this.u.uK.value = 0; return; }
    this.frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!this.kasten.some(k => this.frustum.intersectsBox(k))) return;
    const c = this.cam, fw = V(0, 0, -1).transformDirection(camera.matrixWorld), up = V(0, 1, 0).transformDirection(camera.matrixWorld);
    c.position.set(cp.x, 2 * y - cp.y, cp.z); c.up.set(up.x, -up.y, up.z); c.lookAt(cp.x + fw.x, 2 * y - cp.y - fw.y, cp.z + fw.z); c.far = camera.far; c.near = camera.near; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
    this.mtx.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = this.plane.set(_vb.set(0, 1, 0), -y).applyMatrix4(c.matrixWorldInverse), q = new THREE.Vector4(), cl = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements;
    q.x = (Math.sign(cl.x) + P[8]) / P[0]; q.y = (Math.sign(cl.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14]; cl.multiplyScalar(2 / cl.dot(q)); P[2] = cl.x; P[6] = cl.y; P[10] = cl.z + 1; P[14] = cl.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const weg = [this.mesh, snowMesh, ...Gras.ringe, ...camera.children].filter(o => o.visible); for (const o of weg) o.visible = false; Stapel.spiegel(true); if (cp.z > -50) this.diesseits(weg);
    U.uDepthOn.value = 0; const px = U.uPx.value, pr = U.uProj.value; U.uProj.value = this.rt.height * .5 * camera.projectionMatrix.elements[5]; U.uPx.value = Math.max(.8, this.rt.height / 720); const rs = U.uRes.value.clone(); U.uRes.value.set(this.rt.width, this.rt.height);
    renderer.setRenderTarget(this.rt); renderer.clear(true, true, false); renderer.render(scene, c); Stapel.spiegel(false); renderer.render(sparkScene, c);
    U.uRes.value.copy(rs); U.uPx.value = px; U.uProj.value = pr; U.uDepthOn.value = 1; for (const o of weg) o.visible = true; this.u.uK.value = 1;
  },
};
