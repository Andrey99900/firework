import fs from 'fs';
const files=['01-core.js','02-audio.js','03-physics.js','04-render.js','05-particles.js','06-light-sky.js','07-world.js','08-village.js','09-effects.js'];
const js=files.map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');
const main=`
resize(true);LampMap.init();Scorch.init();buildMask();buildPools();buildSnow();buildTerrain();Water.init();Win.init();Trees.build();Debris.init();buildVillage();
LM.build();Water.quality();setTime(new URLSearchParams(location.search).get('t')||'nacht');
WU.uLampK.value=ENV.lamp;
window.K={G,THREE,camera,scene,renderer,burst,boom,Shots,LM,PH,POOLS,U,FXV,RT,Houses,church,Trees,Win,step(n,dt=1/60){for(let i=0;i<n;i++){G.dt=dt;G.t+=dt;G.real+=dt;runTimers();Shots.tick();PH.step(dt);PH.events.length=0;Debris.tick(dt);for(const h of Houses)h.tick(dt);church.tick(dt);Trees.tick(dt);LM.tick(dt);tickFx(dt,dt);tickPools();}},
draw(){camera.updateMatrixWorld();const e=camera.matrixWorld.elements,l=Math.hypot(e[0],e[2]);camR.x=e[0]/l;camR.z=e[2]/l;WU.uLampK.value=ENV.lamp;LampMap.tick();Scorch.tick();LM.tick(0.001);tickPools();renderFrame();},
look(x,y,z,yaw,pitch=0,fov=75){camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0);camera.fov=fov;camera.updateProjectionMatrix();}};
window.__ready=true;
`;
const html=`<!DOCTYPE html><html><body style="margin:0;background:#000"><canvas id="view" style="width:100vw;height:100vh;display:block"></canvas>
<script>window.__boot={fail(m){console.error(m)}}</script><script type="module">
${js}
${main}
</script></body></html>`;
fs.writeFileSync('test/world.html',html);
