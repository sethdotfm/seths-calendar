#!/bin/bash
# masters.sh jobs-file px [parallel]  ->  ../masters/<id>.webp, larger than print size so that edges come out smooth. Skips pictures that exist.
# One job a line: set id scene seed colour
cd "$(dirname "$0")/.."; mkdir -p ../masters; export D="$(cygpath -m "$PWD")" PX=${2:-3200}
one() { P="$(mktemp -d)"; set -- $1; s=$1; shift; timeout 280 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --ignore-gpu-blocklist --use-angle=vulkan --disable-gpu-watchdog --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$D/art/render.html?sets=$s&ids=1&px=$PX&q=1&wq=.96&jobs=$(echo "$*" | tr ' ' ';')" 2>/dev/null | perl -MMIME::Base64 -ne 'print "$1\n" if /(REPORT.{0,120})/; if (/^FILE (\w+) ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", "../masters/$1.webp"; print F decode_base64($2); close F }'; rm -rf "$P"; }
export -f one
while read -r s id k n h; do [ -s "../masters/$id.webp" ] || echo "$s $k,$n,$h"; done < "$1" | awk '{ if ($1 != s || c == 4) { if (l) print l; l = $1; s = $1; c = 0 } l = l " " $2; c++ } END { if (l) print l }' | xargs -r -d '\n' -P "${3:-3}" -I{} bash -c 'one "{}"'
