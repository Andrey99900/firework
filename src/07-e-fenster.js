// ============================================================
//  07e Fenster – Rahmen, spiegelnde Scheiben und dahinter ein berechnetes Zimmer
// ============================================================
const Win = {
  list: [], init() {
    const cap = 2400, g = new THREE.PlaneGeometry(1, 1); this.a = new Float32Array(cap * 4); this.attr = new THREE.InstancedBufferAttribute(this.a, 4); this.attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iW', this.attr);
    this.mesh = new THREE.InstancedMesh(g, mitLicht(new THREE.ShaderMaterial({ uniforms: WU,
      vertexShader: 'attribute vec4 iW;varying vec2 vU;varying vec4 w;varying vec3 vWP,n,t;varying vec2 sz;void main(){vU=uv;w=iW;vec3 X=instanceMatrix[0].xyz,Y=instanceMatrix[1].xyz;sz=vec2(length(X),length(Y));t=normalize(X);n=normalize(cross(X,Y));vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);vWP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      // iW: Licht, zerbrochen, Zufall, Art (0 Haus, 1 Fensterbank mit Schmuck, 2 Fernseher, 3 Kirchenfenster, 4 Schaufenster, 5 Balkontür)
      fragmentShader: GLSL_NOISE + GLSL_LICHT + `varying vec2 vU;varying vec4 w;varying vec3 vWP,n,t;varying vec2 sz;uniform float uLampK,uSchnee;uniform sampler2D uLampT;
      vec3 bunt(float h,vec3 a,vec3 b,vec3 c,vec3 d){return h<.25?a:h<.5?b:h<.75?c:d;}
      void main(){
        vec3 V=cameraPosition-vWP;float D=length(V);V/=D;const vec3 b=vec3(0.,1.,0.);float k=floor(w.w+.5),z=w.z,z2=fract(z*7.31),z3=fract(z*13.7);vec2 u=vU,q=(u-.5)*sz,e=.5*sz-abs(q);float aa=max(length(fwidth(q))*.6,.0006),nah=smoothstep(26.,8.,D);
        // Rahmen: äußerer Rahmen, Flügelholm, Sprossen
        float R=k==3.?.05:.066,m=min(e.x,e.y)-R;vec2 di=e.x<e.y?vec2(-sign(q.x),0.):vec2(0.,-sign(q.y));
        if(k<2.5){float a=abs(q.x)-.052;if(a<m){m=a;di=vec2(sign(q.x),0.);}float y=q.y-sz.y*.17,c=abs(y)-.013;if(z2<.72&&c<m){m=c;di=vec2(0.,sign(y));}}
        if(k==5.){float a=abs(q.x)-.05;if(a<m){m=a;di=vec2(sign(q.x),0.);}float c=q.y+sz.y*.5-.62;if(c<0.&&m>0.){m=-.02;di=vec2(0.);}}
        if(k==4.){float y=abs(fract(u.x*3.)-.5)-.5,a=-y*sz.x/3.-.028;if(a<m){m=a;di=vec2(sign(fract(u.x*3.)-.5)*-1.,0.);}}
        if(k==3.){float bo=length(vec2(q.x,max(0.,q.y-sz.y*.5+sz.x*.5)))-sz.x*.5;if(bo>0.)discard;if(-bo-.07<m){m=-bo-.07;di=-normalize(q);}}
        float fr=smoothstep(aa,-aa,m),sh=sonne(vWP,n),aI=0.;
        // Zimmer: Strahl gegen einen Quader hinter der Scheibe
        vec3 d=vec3(dot(-V,t),-V.y,max(dot(V,n),.03));float W=k==4.?sz.x*.5+.5:1.5+z2*.9,T=k==4.?2.3:3.2+z3,yb=k==4.?-1.25:k==5.?-1.02:-1.55,yo=k==4.?1.25:1.15;
        float tz=T/d.z,tx=d.x>0.?(W-q.x)/max(d.x,1e-4):(-W-q.x)/min(d.x,-1e-4),ty=d.y>0.?(yo-q.y)/max(d.y,1e-4):(yb-q.y)/min(d.y,-1e-4),ti=max(0.,min(tz,min(tx,ty)));vec3 h=vec3(q,0.)+d*ti;
        vec3 wa=bunt(z3,vec3(.62,.56,.45),vec3(.50,.55,.52),vec3(.66,.60,.55),vec3(.55,.42,.34)),al=wa;
        if(ti==ty)al=d.y>0.?vec3(.72,.71,.68):vec3(.22,.13,.07)*(.8+.3*vn2(h.xz*vec2(3.,22.)));
        else if(ti==tz){vec2 r=h.xy;if(k==4.){float f=fract(r.y*1.9+.1);vec2 c=floor(vec2(r.x*5.5,r.y*1.9+.1));float a=h21(c+z*31.);al=f<.10?vec3(.20,.12,.07):a>.22&&f<.35+.55*a&&fract(r.x*5.5)>.10?.10+.62*pow(.5+.5*cos(6.283*(h21(c+3.)+vec3(0.,.33,.67))),vec3(1.6)):wa*.6;}
          else{float x=r.x-(z2-.5)*1.2;if(abs(x)<.42&&abs(r.y-.25)<.30)al=abs(x)<.38&&abs(r.y-.25)<.26?mix(vec3(.10,.22,.30),vec3(.55,.40,.18),smoothstep(-.2,.3,r.y-.25+.2*vn2(r*5.))):vec3(.12,.07,.04);if(r.y<-.75&&abs(r.x+.5)<.9)al=vec3(.16,.09,.05)*(1.+.2*step(.5,fract(r.x*1.6)));}}
        vec3 tag=(amb(n)*1.1+uSunE*.12*max(dot(n,uSunD),0.)*sh)*exp(-h.z*.42)*.62,an=vec3(1.,.60,.27)*w.x*uLampK*(k==4.?1.5:1.05)*(1.-.10*h.z);if(k==4.)tag+=vec3(.20,.17,.13)*(1.-uLampK);
        if(k==2.)an=vec3(.25,.42,1.)*uLampK*(.35+.5*vn2(vec2(uT*3.1+z*50.,1.))+.25*step(.6,vn2(vec2(uT*.9+z*9.,4.))));
        vec3 I=al*(tag+an);{vec3 o=vec3(q,0.),c=vec3(0.,yo-.35,T*.5)-o;float s=max(dot(c,normalize(d)),0.),r=length(c-normalize(d)*s);if(k<1.5&&s/length(d)<ti)I=mix(I,vec3(1.,.72,.40)*(1.6*w.x*uLampK+.02)+tag*.6,smoothstep(.17,.14,r));I+=vec3(1.,.55,.2)*w.x*uLampK*exp(-r*r*7.)*.22*step(k,1.5);}
        // Vorhänge und Fensterbank
        if(k<2.5||k==5.){vec2 g=q+d.xy/d.z*.07;float br=sz.x*(.20+.13*z3),x=.5*sz.x-abs(g.x),fa=.5+.5*sin(g.x*62.+sin(g.y*2.)*1.2+z*20.),vo=smoothstep(br+.012,br-.012,x+.03*sin(g.y*1.4+z*9.));vec3 vc=bunt(z,vec3(.80,.76,.68),vec3(.62,.25,.18),vec3(.74,.72,.70),vec3(.40,.48,.42));vec3 L=amb(n)*.42+uSunE*.20*sh*max(dot(n,uSunD),0.)+an*.55;I=mix(I,vc*L*(.55+.55*fa),vo);
          if(z2>.55){float ga=smoothstep(.0,.02,-(g.y+.02*sin(g.x*30.)-sz.y*.04));I=mix(I,vec3(.82,.81,.78)*L*(.75+.25*sin(g.x*95.)),ga*.55*(1.-vo));}
          if(k==1.){vec2 s=q+d.xy/d.z*.12;s.y+=sz.y*.5-.07;if(uSchnee>.5){float ar=abs(length(s)-.36);if(s.y>0.){I=mix(I,vec3(.20,.10,.04)*L,smoothstep(.03,.018,ar));for(int i=0;i<7;i++){float a=(float(i)+.5)/7.*3.14159;vec2 f=s-vec2(cos(a),sin(a))*.42;I+=vec3(1.,.66,.28)*(exp(-dot(f,f)*3000.)*5.+exp(-dot(f,f)*260.)*.7)*(.25+.75*uLampK);}}}
            else{vec2 c=s-vec2(-.22,0.);float to=step(abs(c.x),.075-.02*(.12-c.y)*4.)*step(0.,c.y)*step(c.y,.13);float bl=smoothstep(.20,.17,length((c-vec2(0.,.27))*vec2(1.,.85))+.09*(vn2(c*34.+z*9.)-.5));I=mix(I,vec3(.05,.13,.03)*L*(.5+vn2(c*50.)),bl);I=mix(I,vec3(.42,.17,.09)*L,to);}}}
        if(k==3.){vec2 g=vec2(q.x/sz.x*4.,q.y/sz.x*4.),c=floor(g);float a=h21(c+floor(z*40.));vec3 F=bunt(a,vec3(.75,.05,.04),vec3(.04,.12,.75),vec3(.85,.45,.05),vec3(.05,.45,.15));vec2 f=abs(fract(g)-.5);float bl=smoothstep(.46,.43,max(f.x,f.y));I=F*(amb(n)*.10+vec3(1.,.75,.45)*w.x*uLampK*.8)*bl;}
        // Scheibe
        vec3 gn=normalize(n+(t*(vn2(q*1.7+z*50.)-.5)+b*(vn2(q*1.9+z*80.)-.5))*.022*(k==3.?6.:1.)),r=reflect(-V,gn);float nv=max(dot(gn,V),0.),F=.075+.925*pow(1.-nv,5.);vec3 sk=himmel(r,.02);float hz=.10+.10*vn2(vec2(atan(r.x,r.z)*7.,1.))+.05*vn2(vec2(atan(r.x,r.z)*31.,2.));sk=mix(uBoden*.75+uFogC*.10,sk,smoothstep(hz-.01,hz+.01,r.y));
        vec3 dD=vec3(0.),dS=uSunE*sh*glanz(gn,V,uSunD,.0016);lichter(vWP,gn,n,V,.02,dD,dS);vec3 gl=I*(1.-F)*.86+sk*F+dS*F*.6;
        if(w.y>.5){ // zerbrochen: Zacken am Rand, dahinter offen
          float a=atan(q.y-(z-.5)*.3,q.x+(z-.5)*.3),rd=length(q/sz*2.),kn=.50+.42*vn2(vec2(a*3.2+z*40.,2.))+.28*(vn2(vec2(a*9.,z*7.))-.5),ha=smoothstep(-.004,.004,rd-kn);gl=mix(I*.8,gl,ha);gl+=(amb(n)*.5+uSunE*sh*.25+dD)*smoothstep(.028,.0,abs(rd-kn))*ha*.6;}
        vec3 N=normalize(n+(t*di.x+b*di.y)*1.1*smoothstep(-.016,-.003,m)*nah),ho=k==3.?vec3(.22,.20,.17):bunt(fract(z*3.77+.1),vec3(.78,.77,.74),vec3(.78,.77,.74),vec3(.20,.105,.05),vec3(.62,.60,.55));if(k==4.)ho=vec3(.10,.075,.055);ho*=mix(1.,.55,smoothstep(.006,-.004,m)*smoothstep(-.012,-.004,m)*nah);
        vec3 fc=lichtS(vWP,N,n,V,ho,.42,0.,mix(.55,1.,smoothstep(0.,.05,min(e.x,e.y))),sh,0.,aI);fc+=ho*texture2D(uLampT,vWP.xz/${MAPS}.+.5).rgb*uLampK*.6;vec3 o=mix(gl,fc,fr);aI*=fr;o=dunst(o,vWP,V,D,aI);gl_FragColor=vec4(o,aI);}` })), cap);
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
