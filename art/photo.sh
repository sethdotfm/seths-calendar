#!/bin/bash
# photo.sh  ->  pool/photo_*.webp at review size. Run photos/fetch.sh first for the Ansel Adams photographs.
cd "$(dirname "$0")/.."; mkdir -p pool; P="$(mktemp -d)"
J="${1:-sethWinter:photo_seth_winter;sethSpring:photo_seth_spring;sethSummer:photo_seth_summer;sethAutumn:photo_seth_autumn;photo_earthrise;$(cut -f1 photos/adams.tsv | sed 's/^/photo_adams_/' | paste -sd';')}"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$(cygpath -m "$PWD")/art/photo.html?fmt=webp&px=1000&jobs=$J" 2>/dev/null |
perl -MMIME::Base64 -ne 'print "$1\n" if /(REPORT.*)/; if (/^FILE (\w+) ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", "pool/$1.webp"; print F decode_base64($2); close F }'
rm -rf "$P"
