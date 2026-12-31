#!/bin/bash
# nah.sh <port> <bild> "<x,y,z>" "<ziel x,y,z>" [fov]   Nahaufnahme: Kamera frei setzen, ohne Spieler
cd "$(dirname "$0")/.."; IFS=, read -r x y z <<< "$3"; IFS=, read -r a b c <<< "$4"
./test/d.sh $1 ev "window.__pc=window.__pc||placeCamera;placeCamera=()=>{camera.position.set($x,$y,$z);camera.fov=${5:-30};camera.updateProjectionMatrix();camera.lookAt($a,$b,$c);camera.updateMatrixWorld();};1" >/dev/null
./test/d.sh $1 shot "$2"; ./test/d.sh $1 ev "placeCamera=window.__pc;camera.fov=SET.fov;camera.updateProjectionMatrix();PL.fov=SET.fov;1" >/dev/null
