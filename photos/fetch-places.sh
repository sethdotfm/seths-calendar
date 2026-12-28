#!/bin/bash
# Downloads the US federal photographs listed in places.tsv from the institutions' own servers (National Park Service, USGS, Library of Congress).
#   bash photos/fetch-places.sh            every original that is missing
#   bash photos/fetch-places.sh id id ...  only these
# Originals go to photos/places/full/<id>.<jpg|tif|png>, which should stay out of git.
# The crops in places.tsv are fractions of the frame, so they fit both the review copies and the originals.
# Two files (urchin, boxwork-shards) carry a rotation flag; their crops are measured on the upright picture.
# One file at a time with a pause. A refusal (403, 429, 503) stops that server for this run.
cd "$(dirname "$0")" || exit 1; mkdir -p places/full; want=" $* "; stop=" "
while IFS=$'\t' read -r id title maker year inst rights page url rest; do
  [ "$id" = id ] && continue; [ "$want" != "  " ] && [[ "$want" != *" $id "* ]] && continue
  host="$(cut -d/ -f3 <<< "$url")"; [[ "$stop" == *" $host "* ]] && { echo "$id skipped, $host refused earlier"; continue; }
  ext="$(tr 'A-Z' 'a-z' <<< "${url##*.}")"; out="places/full/$id.$ext"; [ -s "$out" ] && continue
  code=$(curl -s -L -g -o "$out.tmp" -w '%{http_code}' --max-time 900 -A "calendar-art/1.0" "$url" < /dev/null)
  if [ "$code" = 200 ] && [ -s "$out.tmp" ]; then mv "$out.tmp" "$out"; echo "$id"; else
    rm -f "$out.tmp"; echo "$id failed ($code)"; case "$code" in 403|429|503) stop="$stop$host ";; esac; fi
  sleep 3
done < <(tr -d '\r' < places.tsv)
