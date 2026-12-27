#!/bin/bash
# Fetch the originals listed in photos/space.tsv. Usage: photos/fetch-space.sh [output folder] [id ...]
# One file at a time, with a pause. Files already there are skipped. Stops if the server refuses.
here="$(cd "$(dirname "$0")" && pwd)"; out="${1:-$here/space-originals}"; [ $# -gt 0 ] && shift
want=" $* "; mkdir -p "$out"
while IFS=$'\t' read -r id url; do
  [ "$want" = "  " ] || [[ "$want" == *" $id "* ]] || continue
  f="$out/$id.${url##*.}"; [ -s "$f" ] && continue
  code=$(curl -s -A "calendar-art/1.0" --retry 2 --max-time 300 -o "$f.part" -w '%{http_code}' "$url")
  case "$code" in
    200) mv "$f.part" "$f"; echo "ok   $id";;
    401|403|429) echo "refused ($code) at $id, stopping" >&2; exit 1;;
    *) echo "fail $id ($code)" >&2;;
  esac
  sleep 1
done < <(tail -n +2 "$here/space.tsv" | cut -f1,8)
