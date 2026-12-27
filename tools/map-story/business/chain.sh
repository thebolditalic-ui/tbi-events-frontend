#!/bin/sh
# chain.sh story ... : website photos, then a real browser for the ones with few, then Instagram
for s in "$@"; do python3 grab.py $s; timeout 700 node render.js $s 3; python3 norm.py $s; python3 ig.py $s 6; echo "DONE $s"; done
