#!/bin/bash
# Rebuilds Farm Finder data.json from current sources. Prints CHANGED or UNCHANGED, or FAIL:<source>.
set -u
W=/tmp/wfdata; rm -rf $W /tmp/build; mkdir -p $W/gh $W/wiki $W/npm /tmp/build /home/user/farmfinder
P=/mnt/project-files/farm-finder
cp $P/nodes.txt /tmp/build/nodes.txt
fail(){ echo "FAIL:$1"; exit 1; }
curl -sf -o $W/drops.json https://raw.githubusercontent.com/WFCD/warframe-drop-data/gh-pages/data/all.slim.json || fail "official drop tables (WFCD warframe-drop-data)"
curl -sf https://raw.githubusercontent.com/WFCD/warframe-drop-data/gh-pages/data/info.json > $W/info.json || true
for f in Resources Gear Misc Warframes Primary Secondary Melee Archwing Arch-Gun Arch-Melee Sentinels SentinelWeapons Pets Railjack Components; do
  curl -sf -o $W/gh/$f.json https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json/$f.json || fail "WFCD items ($f)"; done
T=$(curl -sf https://registry.npmjs.org/@wfcd/items/latest | python3 -I -c "import json,sys;print(json.load(sys.stdin)['dist']['tarball'])") || fail "WFCD npm (relics)"
curl -sf -o $W/npm/items.tgz "$T" && tar xzf $W/npm/items.tgz -C $W/npm || fail "WFCD npm tarball"
for m in Module-Blueprints-data Module-Resources-data; do
  curl -sf -o $W/wiki/$m.json https://raw.githubusercontent.com/420gaming420/wf-wiki-module-data/dev/json/$m.json || fail "wiki module mirror ($m)"; done
python3 -I $P/build.py > /tmp/build/log.txt 2>&1 || { cat /tmp/build/log.txt; fail "build"; }
NEW=$(sha256sum /home/user/farmfinder/data.json | cut -d' ' -f1)
OLD=$(cat $P/data.sha256 2>/dev/null)
tail -3 /tmp/build/log.txt
if [ "$NEW" = "$OLD" ]; then echo UNCHANGED; else echo "CHANGED $NEW"; fi
