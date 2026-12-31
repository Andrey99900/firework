#!/bin/bash
# d.sh <port> <befehl> [text]   Befehle: start | ev | run | shot | ende
curl -s --max-time 170 --noproxy '*' --data-binary "$3" "http://127.0.0.1:$1/$2"
