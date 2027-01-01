// ============================================================
//  04b Stoffe – alle Oberflächen werden beim Start auf der Grafikkarte
//  berechnet und in zwei Texturstapeln abgelegt:
//    A: Farbe (als Wurzel, halbiert) + Höhe,   N: Neigung x/y, Rauheit, Verdeckung
//  Jeder Stoff ist kachelbar. t = Kantenlänge einer Kachel in Metern,
//  tief = Höhenunterschied in Millimetern, den die Höhenspur abdeckt.
// ============================================================
const GLSL_STOFF = `
precision highp float;precision highp int;
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
uint hu(ivec2 p,int s){return pcg(uint(p.x)+pcg(uint(p.y)+pcg(uint(s))));}
float h1(ivec2 p,int s){return float(hu(p,s))/4294967296.;}
vec2 h2(ivec2 p,int s){uint a=hu(p,s);return vec2(float(a),float(pcg(a)))/4294967296.;}
vec3 h3(ivec2 p,int s){uint a=hu(p,s),b=pcg(a);return vec3(float(a),float(b),float(pcg(b)))/4294967296.;}
int md(int a,int b){return ((a%b)+b)%b;}
vec2 dirv(float h){h*=6.2831853;return vec2(cos(h),sin(h));}
// Gradientenrauschen mit Periode P, etwa -1..1
float gn(vec2 p,ivec2 P,int s){vec2 i=floor(p),f=p-i;ivec2 I=ivec2(i);vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  ivec2 a=ivec2(md(I.x,P.x),md(I.y,P.y)),b=ivec2(md(I.x+1,P.x),md(I.y+1,P.y));
  return 1.5*mix(mix(dot(dirv(h1(a,s)),f),dot(dirv(h1(ivec2(b.x,a.y),s)),f-vec2(1,0)),u.x),mix(dot(dirv(h1(ivec2(a.x,b.y),s)),f-vec2(0,1)),dot(dirv(h1(b,s)),f-vec2(1,1)),u.x),u.y);}
float fb(vec2 u,ivec2 F,int o,float g,int s){float a=1.,r=0.,n=0.;for(int i=0;i<o;i++){r+=a*gn(u*vec2(F),F,s+i*17);n+=a;a*=g;F*=2;}return r/n;}
float fb(vec2 u,int f,int o,float g,int s){return fb(u,ivec2(f),o,g,s);}
// Zellen: x Abstand zur Mitte, y Abstand zur Kante, z Zufall der Zelle; m = Vektor zur Mitte
vec3 vo(vec2 p,ivec2 P,float j,int s,out vec2 m,out ivec2 id){vec2 i=floor(p),f=p-i;ivec2 I=ivec2(i);float d=9.;m=vec2(0);id=ivec2(0);ivec2 G=ivec2(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 g=ivec2(x,y),q=ivec2(md(I.x+x,P.x),md(I.y+y,P.y));vec2 r=vec2(g)+.5+(h2(q,s)-.5)*j-f;float e=dot(r,r);if(e<d){d=e;m=r;id=q;G=g;}}
  float b=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 g=G+ivec2(x,y),q=ivec2(md(I.x+g.x,P.x),md(I.y+g.y,P.y));vec2 r=vec2(g)+.5+(h2(q,s)-.5)*j-f,e=r-m;if(dot(e,e)>1e-5)b=min(b,dot(.5*(m+r),normalize(e)));}
  return vec3(sqrt(d),b,h1(id,s+5));}
vec3 vo(vec2 p,ivec2 P,float j,int s){vec2 m;ivec2 id;return vo(p,P,j,s,m,id);}
float sq(float x){return x*x;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
// Halme und Blätter: mehrere Lagen gebogener Streifen, die höchste gewinnt.
// lang, breit in Zellen; form 0 = Halm, 1 = Blatt; gibt Höhe, Zufall, Lauf 0..1, quer -1..1
vec4 halme(vec2 u,int F,int lagen,float lang,float breit,float form,float richt,int s){
  vec4 b=vec4(0.);float top=-1.;for(int L=0;L<lagen;L++){vec2 p=u*float(F)+vec2(float(L)*.37,float(L)*.61);vec2 c=floor(p);
    for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 q=ivec2(md(int(c.x)+x,F),md(int(c.y)+y,F));vec3 r=h3(q,s+L*7),r2=h3(q,s+L*7+3);
      float a=richt>0.?(r.z-.5)*richt:r.z*6.2831853;vec2 d=vec2(cos(a),sin(a)),w=p-c-vec2(x,y)-r.xy;float l=lang*(.65+.7*r2.x),t=dot(w,d)/l;if(t<0.||t>1.)continue;
      float o=dot(w,vec2(-d.y,d.x))-(r2.y-.5)*.9*l*t*t,br=breit*(form>.5?pow(max(sin(3.14159*pow(t,.8)),0.),.75)*(.75+.5*r2.z):(1.-t*t*.92)),k=o/br;if(abs(k)>1.)continue;
      float z=float(L)/float(lagen)*.62+t*(1.2-t*.75)*.55*(.6+.6*r2.z)-k*k*.10*(form>.5?-.7:1.);if(z>top){top=z;b=vec4(z,r2.z,t,k);}}}
  return top<0.?vec4(0.,0.,0.,9.):b;}
`;
// Farben linear, als Reflexionsgrad gemessen gedacht; einfärbbare Stoffe liegen um 1
const STOFFE = {
  // --- Gegenstände und Bauteile ---
  glatt: { t: 1, f: `float n=fb(u,5,3,.5,1),f=fb(u,70,2,.5,2);h=.10*f+.12*n;c=vec3(1.+.03*n);r=.44+.05*f+.05*n;` },
  putz: { t: 2.2, weit: 1, f: `float n=fb(u,5,4,.5,1),k=fb(u,80,3,.6,2);vec3 v=vo(u*150.,ivec2(150),.95,4);vec3 w=vo(u*62.,ivec2(62),1.,9);
    h=1.5*k+1.5*ss(.62,.05,v.x)+1.4*ss(.5,.1,w.x)*step(.5,w.z)+3.4*n;c=vec3(.985+.09*n+.05*k-.06*ss(.25,.7,v.x));c*=mix(vec3(1.),vec3(.95,.93,.88),ss(.1,.6,fb(u,3,3,.5,21)));r=.93;` },
  holz: { t: 1.5, faser: 1, f: `vec2 w=u;float tk=0.,kn=0.;for(int i=0;i<4;i++){vec2 K=h2(ivec2(i,3),8),d=(fract(u-K+.5)-.5)*vec2(3.2,13.);float g=exp(-dot(d,d)*2.2);tk+=g*(i%2==0?2.6:-2.6)*sign(d.y+.001)*(1.-exp(-abs(d.y)*2.));kn=max(kn,ss(.42,.16,length(d)));}
    float wa=fb(u,ivec2(2,6),3,.5,1),t=u.y*24.+2.3*wa+tk,ri=fract(t),ring=ri*ri*ri*.9+ss(.985,1.,ri)*-.9,f1=fb(u,ivec2(5,150),3,.6,3),f2=fb(u,ivec2(12,330),2,.6,5),cr=ss(.52,.70,fb(u,ivec2(3,46),2,.4,7))*ss(-.05,.25,fb(u,ivec2(4,5),2,.5,12));
    h=.55*f1+.35*f2-.30*ring-2.6*cr-.8*kn;float s=1.13-.46*ring+.16*f1+.10*f2+.10*wa;c=vec3(s)*mix(vec3(1.),vec3(1.05,.96,.84),ring);c=mix(c,c*vec3(.42,.33,.27),kn*.8);c*=1.-.72*cr;r=.70+.08*f1-.05*ring;` },
  ziegel: { t: 2, weit: 1, f: `vec2 p=u*vec2(8.,26.);float row=floor(p.y);p.x+=.5*mod(row,2.);ivec2 id=ivec2(md(int(floor(p.x)),8),int(row));vec2 f=fract(p)-.5,b=(.5-abs(f))*vec2(250.,76.9)+2.2*vec2(fb(u,30,2,.5,1),fb(u,30,2,.5,2));
    float e=min(b.x,b.y)-5.2,m=ss(0.,2.2,e),ed=ss(0.,7.,e),R=h1(id,1),R2=h1(id,2),n=fb(u,60,3,.6,3),g=fb(u,150,2,.6,4);vec3 bc=mix(vec3(.33,.095,.050),vec3(.215,.062,.038),R);bc=mix(bc,vec3(.40,.17,.095),ss(.80,.95,R2));bc=mix(bc,vec3(.085,.045,.040),ss(.10,.02,R2));bc*=.95+.35*n+.22*g;
    c=mix(vec3(.37,.345,.31)*(.95+.2*g),bc,m);h=m*(6.+1.6*ed+1.2*n+.8*g+2.*(R-.5))+(1.-m)*(1.2*g+.8);r=mix(.95,.86,m);` },
  dach: { t: 2.4, weit: 1, f: `vec2 p=u*vec2(8.,7.);float row=floor(p.y);ivec2 id=ivec2(md(int(floor(p.x)),8),int(row));vec2 f=fract(p);float R=h1(id,1),R2=h1(id,2);float x=f.x,w=.5+.5*cos((x-.12)*12.566371),pr=pow(w,1.35)*.85+.15*w;pr*=x<.62&&x>.37?.62:1.;
    float lo=ss(0.,.045,f.y),n=fb(u,40,3,.6,3),g=fb(u,170,2,.6,4),gap=ss(.0,.022,min(x,1.-x));h=pr*20.+(1.-f.y)*15.*lo+(R-.5)*2.5+.5*g-7.*(1.-gap)-6.*(1.-lo);
    c=vec3(.93+.32*(R-.5)+.14*n+.07*g);c=mix(c,vec3(.52,.53,.44),ss(.30,.62,fb(u,22,3,.6,6)+.35*(fb(u,4,2,.5,7)))*.55);c*=mix(.62,1.,gap)*(.80+.20*ss(0.,.10,f.y));r=.80+.08*g;` },
  stein: { t: 3.2, weit: 1, f: `vec2 p=u*vec2(4.,8.);float row=floor(p.y);float R0=h1(ivec2(int(row),0),3);p.x+=.5*mod(row,2.)+.22*sin(6.2831853*(p.x/4.+R0))*(R0-.3);ivec2 id=ivec2(md(int(floor(p.x)),4),int(row));vec2 f=fract(p)-.5,b=(.5-abs(f))*vec2(800.,400.)+5.*vec2(fb(u,20,3,.5,1),fb(u,20,3,.5,2));
    float e=min(b.x,b.y)-4.5,m=ss(0.,5.,e),ed=ss(0.,26.,e),R=h1(id,1),n=fb(u,26,4,.55,3),g=fb(u,130,2,.6,4),k=fb(vec2(u.x*.7+u.y*.7,u.y),ivec2(10,90),2,.5,6);
    c=vec3(.93+.30*(R-.5)+.20*n+.08*g)*mix(vec3(1.),vec3(1.06,.98,.86),h1(id,7));c=mix(vec3(.62,.60,.56),c,m);c*=.88+.12*ed;h=m*(9.+5.*ed+3.*n+1.*g+1.1*k)+(1.-m)*2.*g;r=.92;` },
  beton: { t: 2, weit: 1, f: `float n=fb(u,4,5,.55,1),g=fb(u,110,3,.6,3);vec3 v=vo(u*52.,ivec2(52),1.,4);float po=ss(.13,.05,v.x)*step(.62,v.z);h=.8*g+1.6*n-2.2*po;c=vec3(.97+.22*n+.09*g)*(1.-.35*po);c=mix(c,c*vec3(.82,.80,.75),ss(.05,.5,fb(u,ivec2(6,2),4,.5,9))*.7);r=.88+.04*g;` },
  metall: { t: 1, faser: 1, f: `float n=fb(u,6,3,.5,1),k=fb(u,ivec2(6,260),2,.6,3),s2=ss(.62,.72,fb(u,ivec2(160,4),2,.5,5));h=.10*n+.04*k+.05*s2;c=vec3(1.+.05*n+.03*k-.06*s2);r=.36+.07*n+.08*k+.10*s2;` },
  stoff: { t: .55, f: `vec2 w=u+.045*vec2(fb(u,3,2,.5,1),fb(u,3,2,.5,2));float a=fb(w,ivec2(4,3),2,.4,3),b=fb(w+.3,ivec2(3,5),2,.4,6),fo=sq(1.-min(1.,abs(a)*2.6))*.8+sq(1.-min(1.,abs(b)*2.8))*.6;vec2 t=u*210.;float ck=mod(floor(t.x)+floor(t.y),2.),we=ck>.5?sin(fract(t.x)*3.14159):sin(fract(t.y)*3.14159);
    h=.75*fo+.20*we;c=vec3(.93+.10*we+.05*fb(u,60,2,.5,8));r=.96;` },
  strick: { t: .25, f: `vec2 p=u*vec2(38.,46.);float x=fract(p.x)-.5,ax=abs(x),y=fract(p.y+ax*1.15)-.5;float d=length(vec2((ax-.25)*3.4,y*1.7)),l=ss(1.,.15,d),fz=fb(u,150,2,.6,4);h=2.1*sqrt(l)+.35*fz;c=vec3(.60+.42*l+.10*fz);r=.96;` },
  haut: { t: .13, f: `vec3 v=vo(u*70.,ivec2(70),1.,1),w=vo(u*120.+.3,ivec2(120),1.,5);float n=fb(u,4,4,.55,3),f=fb(u,60,2,.6,7);h=.055*ss(0.,.16,v.y)+.025*ss(0.,.2,w.y)+.12*n-.05*ss(.13,.05,w.x)*step(.6,w.z);
    c=mix(vec3(1.05,1.,.97),vec3(1.02,.90,.87),ss(-.35,.45,n))*(.98+.05*f)*(.95+.05*ss(0.,.12,v.y));r=.50+.07*f;` },
  haar: { t: .15, f: `float a=fb(u+vec2(.020*fb(u,ivec2(2,3),2,.5,9),0.),ivec2(46,2),3,.62,1),b=fb(u,ivec2(130,4),2,.5,4);h=.55*a+.30*b;c=vec3(.84+.46*a+.22*b);r=.64+.12*b;` },
  plane: { t: .6, f: `float n=fb(u,3,2,.5,1);vec2 t=u*170.;float ck=mod(floor(t.x)+floor(t.y),2.),we=ck>.5?sin(fract(t.x)*3.14159):sin(fract(t.y)*3.14159);h=.16*we+.9*n;c=vec3(.97+.03*we+.05*n);r=.80;` },
  leder: { t: .30, f: `vec3 v=vo(u*64.+.6*vec2(fb(u,8,2,.5,1),fb(u,8,2,.5,2)),ivec2(64),1.,3);float n=fb(u,5,3,.5,4);h=.42*ss(0.,.22,v.y)+.5*n;c=vec3(.88+.14*ss(0.,.2,v.y)+.10*n);r=.52-.10*ss(.1,.3,v.y)+.08*n;` },
  rinde: { t: 1.1, f: `vec2 w=u+.022*vec2(fb(u,ivec2(6,3),3,.5,1),0.);vec3 v=vo(w*vec2(13.,4.),ivec2(13,4),.95,3);float g=1.-min(1.,abs(fb(w,ivec2(12,3),4,.55,5))*2.4),f=fb(u,ivec2(50,14),3,.6,7),pl=ss(.02,.30,v.y);h=17.*pl*(.7+.5*v.z)-9.*g*g+2.6*f;
    c=mix(vec3(.052,.038,.028),mix(vec3(.225,.185,.150),vec3(.165,.128,.100),v.z),sat_(pl*(.75+.5*f)));c=mix(c,vec3(.16,.19,.10),ss(.25,.6,fb(u,5,4,.55,9))*.45);r=.95;` },
  karton: { t: .5, f: `float n=fb(u,8,3,.5,1),f=fb(u,ivec2(40,150),2,.6,2);h=.06*f+.16*n;c=vec3(.985+.03*n+.03*f);r=.56+.06*f+.05*n;` },
  stroh: { t: .9, f: `vec4 g=halme(u,20,7,2.4,.085,0.,1.3,3);float k=1.-g.w*g.w;vec3 a=mix(vec3(.62,.42,.14),vec3(.80,.62,.29),g.y);c=g.w>1.5?vec3(.13,.075,.022):a*(.40+.60*g.x)*(.62+.38*k);h=g.w>1.5?0.:g.x*24.+k*2.5;r=.78;` },
  laub: { t: 1.1, weit: 1, f: `vec4 g=halme(u,15,8,1.05,.30,1.,0.,5);float rib=ss(.10,.0,abs(g.w)),ve=.5+.5*sin((g.z*2.6-abs(g.w)*.75)*22.);vec3 a=mix(vec3(.040,.105,.020),vec3(.105,.205,.036),g.y*g.y);a=mix(a,vec3(.17,.19,.045),ss(.93,1.,g.y));c=g.w>1.5?vec3(.010,.016,.006):a*(.24+.90*g.x)*(1.+.35*rib)*(.92+.10*ve);h=g.w>1.5?0.:g.x*46.-1.2*rib+.4*ve;r=.50+.1*g.y;` },
  rost: { t: 1, f: `float n=fb(u,5,5,.6,1),g=fb(u,60,3,.6,4),m=ss(-.12,.22,n+.4*g);c=mix(vec3(.055,.052,.050),mix(vec3(.23,.085,.030),vec3(.12,.045,.020),ss(-.4,.5,g)),m)*(1.+.3*g);h=.6*g+1.1*m+n;r=.82+.12*g;` },
  // --- Untergrund, doppelt so fein ---
  asphalt: { t: 2.4, b: 1, f: `vec2 m;ivec2 id;vec3 v=vo(u*210.,ivec2(210),.95,1,m,id),w=vo(u*96.+.4,ivec2(96),1.,6);float a=ss(.03,.24,v.y),n=fb(u,5,4,.5,3),R=v.z,big=ss(.05,.22,w.y)*step(.72,w.z);
    vec3 st=mix(vec3(.060,.060,.062),vec3(.185,.180,.170),R*R);st=mix(st,vec3(.20,.165,.135),step(.93,R));c=mix(vec3(.034,.034,.036),st,a*.80);c=mix(c,vec3(.15,.148,.142)*(.75+.5*w.z),big*.55);c*=1.+.20*n;h=a*1.5*(.55+.6*R)+big*.7+1.5*n;r=.90-.12*a*R;` },
  pflaster: { t: 2.6, b: 1, auch: 1, f: `vec2 q=u*20.;q.x+=.42*sin(6.2831853*u.y*5.)*.9;vec2 m;ivec2 id;vec3 v=vo(q,ivec2(20),.52,2,m,id);float n=fb(u,46,4,.55,3),g=fb(u,190,2,.6,5),e=v.y-.055+.035*n,s=ss(0.,.055,e),d=1.-sq(1.-ss(0.,.34,e));vec3 R=h3(id,9);
    vec3 st=mix(vec3(.205,.200,.198),vec3(.300,.285,.262),R.x);st=mix(st,vec3(.235,.180,.150),step(.86,R.y));st=mix(st,vec3(.110,.112,.120),step(.88,R.z));st*=.92+.42*n+.35*g;float mo=ss(.02,.45,fb(u,5,4,.55,12));vec3 fu=mix(vec3(.105,.088,.066),vec3(.052,.078,.026),mo)*(1.+.5*g);
    c=mix(fu,st,s);h=s*(4.+13.*d+1.4*n+(R.x-.5)*4.)+(1.-s)*(1.2+1.4*g+2.*mo);r=mix(.96,.74+.12*n,s);` },
  platten: { t: 2, weit: 1, b: 1, auch: 1, f: `vec2 p=u*4.;float row=floor(p.y);p.x+=.5*mod(row,2.);ivec2 id=ivec2(md(int(floor(p.x)),4),int(row));vec2 f=fract(p)-.5;float e=min(.5-abs(f.x),.5-abs(f.y))*500.-3.4+.9*fb(u,40,2,.5,1),m=ss(0.,1.6,e),ed=ss(0.,8.,e),n=fb(u,5,5,.55,3),g=fb(u,170,2,.6,5);vec3 R=h3(id,4),v=vo(u*230.,ivec2(230),1.,8);
    vec3 pl=vec3(.345,.335,.315)*(.86+.24*R.x+.24*n+.10*g+.10*(v.z-.5));pl=mix(pl,pl*vec3(.70,.68,.62),ss(.1,.6,fb(u,3,4,.55,14))*.7);c=mix(mix(vec3(.080,.070,.055),vec3(.050,.070,.028),ss(0.,.4,fb(u,6,3,.5,15))),pl,m);h=m*(5.+1.7*ed+.5*g+.35*ss(.6,.2,v.x)+(R.y-.5)*2.2)+(1.-m)*g;r=mix(.96,.88,m);` },
  rasen: { t: 2.2, weit: 1, b: 1, auch: 1, f: `vec4 g=halme(u,58,10,2.1,.105,0.,0.,3);float n=fb(u,4,4,.55,2);vec3 a=mix(vec3(.052,.105,.018),vec3(.118,.198,.036),g.y);a=mix(a,vec3(.235,.215,.085),ss(.90,.97,g.y));vec3 e=vec3(.050,.040,.022);
    c=g.w>1.5?e*.45:mix(e*.6,a*(.42+.95*g.x)*(1.-.25*abs(g.w)),ss(.02,.35,g.x));c*=1.+.22*n;h=g.w>1.5?0.:g.x*26.;r=.80;` },
  erde: { t: 2.6, weit: 1, b: 1, auch: 1, f: `float n=fb(u,6,6,.58,1),k=fb(u+.03*vec2(n),24,4,.6,3),g=fb(u,150,2,.6,5);vec2 m;ivec2 id;vec3 v=vo(u*34.,ivec2(34),1.,7,m,id);float st=step(.80,v.z)*ss(.0,.10,.30*(.6+.6*h1(id,3))-v.x);
    vec3 er=mix(vec3(.060,.039,.024),vec3(.142,.098,.062),ss(-.4,.6,k+.5*g));c=mix(er*(1.+.25*n),mix(vec3(.19,.175,.155),vec3(.27,.235,.195),h1(id,4)),st);h=16.*n+13.*k+2.6*g+st*7.*sqrt(max(0.,1.-v.x*v.x*7.));r=.96-.12*st;` },
  kies: { t: 1.5, weit: 1, b: 1, auch: 1, f: `vec2 m,m2;ivec2 id,i2;vec3 v=vo(u*46.,ivec2(46),1.,2,m,id),w=vo(u*92.+.37,ivec2(92),1.,6,m2,i2);float d=ss(.0,.30,v.y),d2=ss(.0,.26,w.y),n=fb(u,120,2,.6,4),up=step(.30,v.z);vec3 R=h3(id,9),Q=h3(i2,9);
    vec3 a=mix(vec3(.20,.192,.18),vec3(.42,.385,.33),R.x);a=mix(a,vec3(.24,.165,.12),step(.84,R.y));vec3 b=mix(vec3(.15,.142,.13),vec3(.33,.30,.255),Q.x);float A=up*d,H1=A*(9.+7.*R.z)*sqrt(d),H2=d2*5.*sqrt(d2);c=H1>H2?a*(.42+.62*d):b*(.30+.62*d2);c*=1.+.20*n;h=max(H1,H2)+.35*n;r=.84;` },
  schnee: { t: 2.8, weit: 1, b: 1, auch: 1, f: `float n=fb(u,4,5,.52,1),k=fb(u,38,3,.6,3),g=fb(u,230,2,.7,5);h=22.*n+3.2*k+1.0*g;c=mix(vec3(.80,.85,.93),vec3(.90,.92,.95),ss(-.4,.4,n+.4*k))*(1.+.03*g);r=.70+.10*g;` },
  fels: { t: 16, b: 1, f: `vec2 w=u+.05*vec2(fb(u,3,4,.5,1),fb(u,3,4,.5,2));float a=fb(w,3,7,.55,3),b=1.-abs(fb(w,5,6,.55,6))*2.,st=fb(vec2(w.x+w.y,w.y*2.-w.x),ivec2(4,26),4,.6,9),g=fb(u,90,3,.6,12);h=700.*a+520.*b*b+150.*st+30.*g;
    c=mix(vec3(.155,.148,.140),vec3(.305,.290,.268),ss(-.4,.6,a+.45*st+.3*g))*(.72+.45*ss(-.2,.8,b));c=mix(c,vec3(.24,.19,.14),ss(.15,.6,fb(u,4,4,.5,15))*.45);r=.93;` },
};
// Name → Platz im Stapel; Untergrund liegt in einem eigenen, feineren Stapel (STOFF_NB), einiges davon zusätzlich im normalen
const STOFF_NR = {}, STOFF_NB = {}; for (const k in STOFFE) { const s = STOFFE[k]; if (s.b) STOFF_NB[k] = Object.keys(STOFF_NB).length; if (!s.b || s.auch) STOFF_NR[k] = Object.keys(STOFF_NR).length; }
const Stoffe = {
  u: { tSA: { value: null }, tSN: { value: null }, tBA: { value: null }, tBN: { value: null } }, fertig: false,
  init() {
    const a = this.na = Object.keys(STOFF_NR).length, b = this.nb = Object.keys(STOFF_NB).length, hi = SET.q === 'high' || SET.q === 'ultra', S = hi ? 512 : 256, B = hi ? 1024 : 512, max = renderer.capabilities.getMaxAnisotropy();
    const mk = (s, n) => { const t = new THREE.WebGLArrayRenderTarget(s, s, n, { depthBuffer: false }), x = t.texture; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.type = THREE.UnsignedByteType; x.format = THREE.RGBAFormat; x.colorSpace = THREE.NoColorSpace; x.anisotropy = Math.min(max, hi ? 8 : 4); x.generateMipmaps = false; return t; };
    this.rt = { SA: mk(S, a), SN: mk(S, a), BA: mk(B, b), BN: mk(B, b) }; for (const k in this.rt) this.u['t' + k].value = this.rt[k].texture; this.S = S; this.B = B;
    // Alle Programme zuerst anstoßen, damit der Treiber sie nebeneinander übersetzt
    this.mats = {}; const sc = new THREE.Scene(); for (const k in STOFFE) { const m = this.mats[k] = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: GLSL_STOFF + `#define sat_(x) clamp(x,0.,1.)
      in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec2 u=vUv;vec3 c=vec3(1.);float h=0.,r=.8;{${STOFFE[k].f}}o0=vec4(max(c,vec3(0.)),h);o1=vec4(clamp(r,.04,1.),0.,0.,1.);}` }); const q = new THREE.Mesh(fsTri, m); q.frustumCulled = false; sc.add(q); }
    this.sc = sc; this.tmp = {}; for (const s of new Set([S, B])) { const t = new THREE.WebGLRenderTarget(s, s, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); for (const x of t.textures) x.wrapS = x.wrapT = THREE.RepeatWrapping; this.tmp[s] = t; }
    try { renderer.setRenderTarget(this.tmp[S]); renderer.compile(sc, fsCam); } catch (e) { /* wird beim ersten Zeichnen übersetzt */ } renderer.setRenderTarget(null);
    this.mA = fsMat('uniform sampler2D t;uniform float k;void main(){vec4 a=texture2D(t,vUv);gl_FragColor=vec4(sqrt(clamp(a.rgb*.5,0.,1.)),clamp(a.a*k+.5,0.,1.));}', { t: { value: null }, k: { value: 1 } }, { blending: THREE.NoBlending });
    // Neigung aus der Höhe in Millimetern, Verdeckung aus dem Horizont in acht Richtungen
    this.mN = fsMat(`uniform sampler2D t,t2;uniform float mm,n;float H(vec2 o){return texture2D(t,vUv+o/n).a;}
      void main(){float h=H(vec2(0.));vec2 g=vec2(H(vec2(1.,0.))-H(vec2(-1.,0.)),H(vec2(0.,1.))-H(vec2(0.,-1.)))*.375+vec2(H(vec2(1.,1.))-H(vec2(-1.,1.))+H(vec2(1.,-1.))-H(vec2(-1.,-1.)),H(vec2(1.,1.))-H(vec2(1.,-1.))+H(vec2(-1.,1.))-H(vec2(-1.,-1.)))*.0625;g/=mm;
        float oc=0.;for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 d=vec2(cos(a),sin(a));float m=0.;for(int j=1;j<=6;j++){float q=float(j*j)*.8+1.;m=max(m,(H(d*q)-h)/(q*mm));}oc+=m/sqrt(1.+m*m);}
        vec3 N=normalize(vec3(-g,1.));gl_FragColor=vec4(N.xy*.5+.5,texture2D(t2,vUv).r,clamp(1.-oc/12.*1.15,0.,1.));}`, { t: { value: null }, t2: { value: null }, mm: { value: 1 }, n: { value: 512 } }, { blending: THREE.NoBlending });
  },
  // Einen Stoff nach dem anderen backen, dazwischen darf der Ladebalken weiterlaufen
  async backen(fort) {
    const L = [...Object.keys(STOFF_NR).map(k => [k, 0]), ...Object.keys(STOFF_NB).map(k => [k, 1])], ac = renderer.autoClear; let i = 0; for (const [k, b] of L) {
      const s = STOFFE[k], N = b ? this.B : this.S, t = this.tmp[N], z = (b ? STOFF_NB : STOFF_NR)[k], A = b ? this.rt.BA : this.rt.SA, Nn = b ? this.rt.BN : this.rt.SN, letzt = z === (b ? this.nb : this.na) - 1;
      fsMesh.material = this.mats[k]; renderer.setRenderTarget(t); renderer.render(fsScene, fsCam);
      this.mA.uniforms.t.value = t.textures[0]; this.mA.uniforms.k.value = 1 / 64; A.texture.generateMipmaps = Nn.texture.generateMipmaps = letzt; fsMesh.material = this.mA; renderer.setRenderTarget(A, z); renderer.render(fsScene, fsCam);
      this.mN.uniforms.t.value = t.textures[0]; this.mN.uniforms.t2.value = t.textures[1]; this.mN.uniforms.mm.value = s.t * 1000 / N; this.mN.uniforms.n.value = N; fsMesh.material = this.mN; renderer.setRenderTarget(Nn, z); renderer.render(fsScene, fsCam);
      if (++i % 4 === 0) { if (fort) fort(i / L.length); renderer.setRenderTarget(null); await gpuRuhe(); }
    }
    renderer.setRenderTarget(null); renderer.autoClear = ac; for (const k in this.mats) this.mats[k].dispose(); for (const k in this.tmp) this.tmp[k].dispose(); this.mA.dispose(); this.mN.dispose(); this.mats = this.tmp = this.sc = null; this.fertig = true;
  },
};
