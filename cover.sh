#!/bin/bash
# cover.sh out.png ["px=2646&tilt=.8&r=.0345"]
D="$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")"; P="$(mktemp -d)"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --dump-dom "file:///$D/cover.html?$2" 2>/dev/null | OUT="$1" perl -MMIME::Base64 -ne 'if (/FILE ([A-Za-z0-9+\/=]+)/) { open F, ">:raw", $ENV{OUT}; print F decode_base64($1); print "cover ok\n" }'; rm -rf "$P"
