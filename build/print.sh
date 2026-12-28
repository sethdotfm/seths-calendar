#!/bin/bash
# print.sh <print folder> <name> <url>  ->  <print folder>/raw/<name>.pdf: one part of the print file, straight from Chrome.
P="$(mktemp -d)"; O="$(cygpath -m "$1")/raw/$2.pdf"; rm -f "$O"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="$(cygpath -m "$P")" --allow-file-access-from-files --disable-pdf-tagging --no-pdf-header-footer --virtual-time-budget=60000 --print-to-pdf="$O" "$3" 2>&1 | grep -E "written|rror" | grep -v -iE "gpu|gcm|registration|usb" ; rm -rf "$P"
