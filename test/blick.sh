#!/bin/bash
# blick.sh <port> <name> "x,z,yaw,pitch[,y]" ["code davor"]   Ein Bild von einem Standpunkt, ohne Anzeigen
IFS=, read -r x z ya pi y <<< "$3"
./test/d.sh $1 shot "$2|PL.x=$x;PL.z=$z;PL.yaw=$ya;PL.pitch=$pi;PL.y=${y:-0};PL.vx=PL.vz=0;$([ -n "$y" ] && echo 'PL.fly=true;' || echo 'PL.fly=false;')$4"
