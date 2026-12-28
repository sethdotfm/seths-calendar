#!/bin/bash
# pool.sh px quality < list  ->  pool/<id>.webp, four browsers at a time on the GPU. Skips pictures that exist.
cd "$(dirname "$0")/.."; mkdir -p pool; D="$(cygpath -m "$PWD")"
one() { P="$(mktemp -d)"; timeout 280 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --ignore-gpu-blocklist --use-angle=vulkan --disable-gpu-watchdog --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$D/art/render.html?ids=1&px=$2&q=$3&jobs=$1" 2>/dev/null | perl -MMIME::Base64 -ne 'print "$1\n" if /(REPORT.*)/; if (/^FILE (\w+) ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", "pool/$1.webp"; print F decode_base64($2); close F }'; rm -rf "$P"; }
export -f one; export D
while read -r id s d h; do [ -s "pool/$id.webp" ] || echo "$s,$d,$h"; done | xargs -r -n 12 | tr ' ' ';' | xargs -r -P 4 -I{} bash -c "one '{}' $1 $2"
