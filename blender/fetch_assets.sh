#!/usr/bin/env bash
# Downloads the CC0 MakeHuman source files the pipeline reads. Usage: bash fetch_assets.sh && export MH_ASSETS=$PWD/assets
set -e; cd "$(dirname "$0")"; mkdir -p assets/mh; B=https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data
for f in 3dobjs/base.obj rigs/default.mhskel targets/macrodetails/caucasian-female-young.target targets/macrodetails/universal-female-young-averagemuscle-minweight.target; do curl -sfo "assets/mh/$(basename $f)" "$B/$f"; done
for f in rigs/default_weights.mhw targets/armslegs/l-hand-fingers-length-incr.target targets/armslegs/l-hand-fingers-diameter-decr.target; do mkdir -p "assets/mhrepo/makehuman/data/$(dirname $f)"; curl -sfo "assets/mhrepo/makehuman/data/$f" "$B/$f"; done
