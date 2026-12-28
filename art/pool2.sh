#!/bin/bash
# pool2.sh px quality [part/parts]  ->  pool/<id>.webp for the second round (data/pool2.txt: id scene seed colour set). Skips pictures that exist.
cd "$(dirname "$0")/.."; mkdir -p pool; export D="$(cygpath -m "$PWD")" PX=${1:-1000} Q=${2:-.8}; part=${3:-1/1}
one() { P="$(mktemp -d)"; set -- $1; s=$1; shift; timeout 200 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --ignore-gpu-blocklist --use-angle=vulkan --disable-gpu-watchdog --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$D/art/render.html?sets=$s&ids=1&px=$PX&q=$Q&jobs=$(echo "$*" | tr ' ' ';')" 2>/dev/null | perl -MMIME::Base64 -ne 'print "$1\n" if /(REPORT.*FAILED.*)/; if (/^FILE (\w+) ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", "pool/$1.webp"; print F decode_base64($2); close F }'; rm -rf "$P"; }
export -f one
awk -v p="${part%/*}" -v n="${part#*/}" 'NR % n == p % n' data/pool2.txt | while read -r id k n h s; do [ -s "pool/$id.webp" ] || echo "$s $k,$n,$h"; done | awk '{ if ($1 != s || c == 10) { if (l) print l; l = $1; s = $1; c = 0 } l = l " " $2; c++ } END { if (l) print l }' | xargs -r -d '\n' -P 2 -I{} bash -c 'one "{}"'
awk '{print $1}' data/pool2.txt | while read -r id; do [ -s "pool/$id.webp" ] || echo "$id"; done | wc -l | sed 's/$/ still missing/'
