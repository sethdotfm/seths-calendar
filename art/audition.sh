#!/bin/bash
# audition.sh out-dir "set:scene set:scene ..." seeds [px=300] [q=.3]  ->  small trial pictures, three browsers at a time. Existing ones are kept.
# Seeds are scattered, and seed i belongs to season i mod 4, so every season gets different pictures.
cd "$(dirname "$0")/.."; D="$(cygpath -m "$PWD")"; O="$1"; mkdir -p "$O"; PX=${4:-300}; Q=${5:-.3}
one() { P="$(mktemp -d)"; set -- $1; s=$1; shift; timeout 100 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --ignore-gpu-blocklist --use-angle=vulkan --disable-gpu-watchdog --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$D/art/render.html?sets=$s&ids=1&px=$PX&q=$Q&jobs=$(echo "$*" | tr ' ' ';')" 2>/dev/null | OUT="$O" perl -MMIME::Base64 -ne 'print "$1\n" if /(REPORT.*FAILED.*)/; if (/^FILE (\w+) ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", "$ENV{OUT}/$1.webp"; print F decode_base64($2); close F }'; rm -rf "$P"; }
export -f one; export D O PX Q
for x in $2; do s=${x%%:*}; s=${s:-none}; k=${x##*:}; H=(1259D6 17944A F78A0C C8172B); L=""; for ((i=0;i<$3;i++)); do n=$(( 200000 + (i * 104729 + ${#k} * 7907 + 31) % 7000000 )); [ -s "$O/${k}_$n.webp" ] || L="$L $k,$n,${H[$((i%4))]}"; done; [ -n "$L" ] && echo "$s$L"; done | xargs -r -d '\n' -P 3 -I{} bash -c 'one "{}"'
ls "$O" | wc -l
