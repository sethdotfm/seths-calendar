#!/bin/bash
# render.sh out-folder px quality "scene,date,hex;scene,date,hex"  -> out-folder/scene.png, on the GPU
D="$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")"; P="$(mktemp -d)"; mkdir -p "$1"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --ignore-gpu-blocklist --use-angle=vulkan --disable-gpu-watchdog --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$D/render.html?px=$2&q=$3&jobs=$4" 2>/dev/null |
OUT="$1" perl -MMIME::Base64 -e 'while (<STDIN>) { if (/(REPORT.*)/) { print "$1\n"; $n++ } elsif (/^FILE (\w+) ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", "$ENV{OUT}/$1.png" or die; print F decode_base64($2); close F } } print "FAILED\n" unless $n;'
rm -rf "$P"
