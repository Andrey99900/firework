// Misst für jede Tageszeit Sonne, Himmelslicht und Dunst aus der gebackenen Himmelskarte und gibt die Tabelle HIMMELSLICHT für src/06-licht.js aus.
// Nur nötig, wenn sich TIMES oder der Himmel ändern. Im Spiel selbst wird nichts zurückgelesen: Manche Browser verfälschen das zum Schutz vor Wiedererkennung.
import {game} from './shot.mjs';
const k=process.argv[2]||'tag abend daemmerung nacht',g=await game({w:320,h:180,store:{settings:{q:'medium',fassung:2,qFest:true,autoRes:false}}}),{ev}=g;
await ev(`window.messen=k=>{const e=TIMES[k],W=32,H=16,a0=(90-e.az)*Math.PI/180,h0=e.h*Math.PI/180,S=V(Math.cos(h0)*Math.cos(a0),Math.sin(h0),-Math.cos(h0)*Math.sin(a0));setTime(k);if(Himmel.ganz)Himmel.ganz();
  const rt=new THREE.WebGLRenderTarget(W+1,H,{depthBuffer:false,type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),m=fsMat(GLSL_LUFT+\`uniform sampler2D tD;uniform float uL,uK;vec2 domUV(vec3 d){float l=length(d.xz);return d.xz/max(l,1e-5)*(acos(clamp(d.y,0.,1.))*.6366198)*.49+.5;}
    void main(){vec2 p=floor(vUv*vec2(33.,16.));if(p.x>31.5){gl_FragColor=vec4(zurSonne(vec3(0.,RE+2.,0.))*uK*.31831,1.);return;}float a=(p.x+.5)/32.*6.2831853,y=(p.y+.5)/16.,r=sqrt(1.-y*y);gl_FragColor=vec4(textureLod(tD,domUV(vec3(cos(a)*r,y,sin(a)*r)),uL).rgb,1.);}\`,{tD:{value:Himmel.rt.texture},uL:{value:Math.log2(Himmel.rt.width/26)},uK:{value:e.K*Math.PI},uS:{value:S},uTr:{value:e.trueb}},{blending:THREE.NoBlending});
  pass(m,rt,false);const b=new Float32Array((W+1)*H*4);renderer.readRenderTargetPixels(rt,0,0,W+1,H,b);renderer.setRenderTarget(null);const px=(x,y)=>[0,1,2].map(j=>b[(y*(W+1)+x)*4+j]);
  const L=Array.from({length:9},()=>[0,0,0]),dw=TAU/(W*H),up=[0,0,0],hor=[0,0,0],horS=[0,0,0],sa=Math.atan2(S.z,S.x);let nh=0,ns=0;
  for(let i=0;i<W;i++)for(let j=0;j<H;j++){const a=(i+.5)/W*TAU,y=(j+.5)/H,r=Math.sqrt(1-y*y),x=Math.cos(a)*r,z=Math.sin(a)*r,c=px(i,j),B=[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
    for(let q=0;q<9;q++)for(let t=0;t<3;t++)L[q][t]+=c[t]*B[q]*dw;for(let t=0;t<3;t++)up[t]+=c[t]*y*dw/Math.PI;if(j<2){const w=Math.max(0,Math.cos(a-sa))**4;if(w>.5){ns++;for(let t=0;t<3;t++)horS[t]+=c[t];}else{nh++;for(let t=0;t<3;t++)hor[t]+=c[t];}}}
  const f=v=>v.map(x=>+x.toPrecision(4));return{sonne:f(e.K&&e.h>0?px(W,0):[0,0,0]),oben:f(up),dunst:f(hor.map(x=>x/nh)),dunstS:f(horS.map(x=>x/ns)),ku:f(L.flat())};};1`);
for(const t of k.split(' ')){console.log('  '+(t+':').padEnd(12)+JSON.stringify(await ev(`messen('${t}')`)).replace(/"/g,'').replace(/([:,{])(?=[^\s])/g,(m,c)=>c===','?', ':c===':'?': ':'{ ').replace(/}$/,' },').replace(/0\./g,'.'));}
await g.end();
