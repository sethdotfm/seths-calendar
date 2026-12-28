#!/bin/bash
# Downloads the museum photographs listed in museums.tsv (all marked CC0 / public domain by the museum) from the museums' own servers.
#   bash photos/fetch-museums.sh            every original that is missing
#   bash photos/fetch-museums.sh id id ...  only these
# Originals go to photos/museums/full/<id>.jpg (.tif for a few from Cleveland), which should stay out of git.
# The crops in museums.tsv are fractions of the frame, so they fit both the review copies and the originals.
# One file at a time with a pause. When a site says to wait, it waits as long as it is told. A refusal (403) stops that museum for this run.
cd "$(dirname "$0")" || exit 1; mkdir -p museums/full; want=" $* "; stop=" "
while IFS=$'\t' read -r id title maker year inst rights page url rest; do
  [ "$id" = id ] && continue; [ "$want" != "  " ] && [[ "$want" != *" $id "* ]] && continue
  host="$(cut -d/ -f3 <<< "$url")"; [[ "$stop" == *" $host "* ]] && { echo "$id skipped, $host refused earlier"; continue; }
  case "$url" in *.tif) ext=tif;; *) ext=jpg;; esac
  out="museums/full/$id.$ext"; [ -s "$out" ] && continue
  for try in 1 2 3 4; do
    code=$(curl -s -L -g -D "$out.head" -o "$out.tmp" -w '%{http_code}' --max-time 600 -A "calendar-art/1.0" "$url" < /dev/null)
    wait=$(tr -d '\r' < "$out.head" 2>/dev/null | sed -nE 's/^retry-after: *([0-9]+)$/\1/Ip' | tail -1); rm -f "$out.head"
    if [ "$code" = 200 ] && [ -s "$out.tmp" ]; then mv "$out.tmp" "$out"; echo "$id"; break; fi
    rm -f "$out.tmp"
    [ "$code" = 403 ] && { echo "$id refused (403), leaving $host alone"; stop="$stop$host "; break; }
    [ "$code" = 429 ] || [ "$code" = 503 ] || { echo "$id failed ($code)"; break; }
    [ $try = 4 ] && { echo "$id: $host is still busy, leaving it alone"; stop="$stop$host "; break; }
    echo "$id: asked to wait ${wait:-60} s"; sleep "${wait:-60}"
  done
  sleep 3
done < <(tr -d '\r' < museums.tsv)
