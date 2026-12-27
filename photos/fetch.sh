#!/bin/bash
# Downloads the Ansel Adams photographs (public domain, US National Archives series 79-AA) from Wikimedia Commons.
#   bash photos/fetch.sh         1920 px copies, enough to review
#   bash photos/fetch.sh full    the originals, for print. Wikimedia limits these: if it says wait, wait 10 minutes and run it again.
# One file at a time with a pause. When the site says to wait, it waits as long as it is told, and gives up after six refusals.
cd "$(dirname "$0")"; mkdir -p adams; full="$1"
tr -d '\r' < adams.tsv | while IFS=$'\t' read -r id season size url; do
  if [ "$full" = full ]; then out="adams/$id.jpg"; mark="adams/$id.full"; [ -e "$mark" ] && continue; else out="adams/$id.jpg"; [ -s "$out" ] && continue; url="$(sed -E 's#/commons/(./../)(.*)$#/commons/thumb/\1\2/1920px-\2#' <<< "$url")"; fi
  for try in 1 2 3 4 5 6; do
    code=$(curl -s -D "$out.head" -o "$out.tmp" -w '%{http_code}' --max-time 60 -A "seths-calendar/1.0" "$url")
    wait=$(tr -d '\r' < "$out.head" | sed -nE 's/^retry-after: *([0-9]+)$/\1/Ip' | tail -1); rm -f "$out.head"
    if [ "$code" = 200 ]; then mv "$out.tmp" "$out"; [ "$full" = full ] && touch "$mark"; echo "$id"; break; fi
    rm -f "$out.tmp"; [ "$code" = 429 ] || { echo "$id failed ($code)"; break; }
    [ $try = 6 ] && { echo "$id refused six times, stopping"; exit 1; }; echo "$id: asked to wait ${wait:-60} s"; sleep "${wait:-60}"
  done
  sleep 8
done
