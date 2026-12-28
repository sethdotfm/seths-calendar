#!/bin/bash
# select.sh [limit]  ->  data/pool.js, the list the review page shows: everything in data/pool.txt and data/photos.txt, minus look-alikes
cd "$(dirname "$0")/.."; D="$(cygpath -m "$PWD")"; P="$(mktemp -d)"
{ echo 'const LIST = ['; tr -d '\r' < data/photos.txt 2>/dev/null | awk 'NF{printf "[\"%s\",\"%s\"],\n",$1,$2}'; awk '{s=$4=="1259D6"?"winter":$4=="17944A"?"spring":$4=="F78A0C"?"summer":"autumn"; printf "[\"%s\",\"%s\"],\n",$1,s}' data/pool.txt; echo '];'; } > art/list.js
timeout 110 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --virtual-time-budget=600000 --dump-dom "file:///$D/art/select.html?same=${1:-.8}" 2>/dev/null | perl -ne 'BEGIN{open J,">data/pool.js.new"} s/^.*<body>//; s/&lt;/</g; s/&gt;/>/g; s/&amp;/&/g; if(/^JS (.*)/){print J "$1\n"} elsif(/^(REPORT|DONE)/){print}' 2>/dev/null
grep -q '^];' data/pool.js.new && mv data/pool.js.new data/pool.js || echo "select FAILED"; rm -rf art/list.js "$P"
