#!/bin/bash
# modell.sh <port> <bild> "<dateien>" "<js-ausdruck -> liste [geometrie,x,y,z,dreh,farbe,material]>" "<x,y,z,yaw,pitch[,fov]>"
# Lädt Quelldateien in einen eigenen Bereich des laufenden Spiels, stellt das Modell auf und macht ein Bild
cd "$(dirname "$0")/.."; T=test/modell_$1.js
{ echo "(()=>{"; for f in $3; do cat "$f"; done; echo "; if(window.__m){for(const m of window.__m)scene.remove(m);} window.__m=[]; const t0=performance.now(), L=$4; let i=0; for(const [g,x,y,z,ry,tint,mat] of L){const m=new THREE.InstancedMesh(g,mat||matProp,1); m.setMatrixAt(0,new Matrix4().makeRotationY(ry||0).setPosition(x,y,z)); m.setColorAt(0,new Color(...(tint||[1,1,1]))); m.castShadow=true; m.receiveShadow=true; m.frustumCulled=false; scene.add(m); window.__m.push(m);} return (performance.now()-t0|0)+' ms, Dreiecke '+L.map(l=>(l[0].index?l[0].index.count:l[0].attributes.position.count)/3|0).join(' ');})()"; } > $T
curl -s --max-time 100 --noproxy '*' --data-binary @$T "http://127.0.0.1:$1/ev"; echo
IFS=, read -r x y z a p f <<< "$5"; ./test/d.sh $1 shot "$2|PL.x=$x;PL.y=$y;PL.z=$z;PL.yaw=$a;PL.pitch=$p;${f:+camera.fov=$f;camera.updateProjectionMatrix();}"
