#!/bin/bash
# Downloads the photographs listed in masters.tsv from the Library of Congress and Wikimedia Commons.
#   bash photos/fetch-masters.sh         review copies in photos/masters (missing ones only)
#   bash photos/fetch-masters.sh full    the originals, for print, in photos/masters/full. Several GB with the TIFFs.
#   bash photos/fetch-masters.sh full "id id"   only these ids
# Library of Congress files are TIFFs; a review copy of one needs PowerShell (pwsh) on Windows to shrink it.
# One file at a time with a pause. When a site says to wait, it waits as long as it is told, and gives up after six refusals.
cd "$(dirname "$0")" || exit 1
full="$1"; only=" $2 "; out="${OUT:-masters}"; [ "$full" = full ] && out="$out/full"; mkdir -p "$out"
tr -d '\r' < masters.tsv | tail -n +2 | cut -f1,8 | while IFS=$'\t' read -r id url; do
  [ "$only" != "  " ] && [[ "$only" != *" $id "* ]] && continue
  ext="${url##*.}"; shrink=
  if [ "$full" = full ]; then file="$out/$id.$ext"
  else file="$out/$id.jpg"
    case "$url" in
      *upload.wikimedia.org*) url="$(sed -E 's#/commons/(./../)(.*)$#/commons/thumb/\1\2/1920px-\2#' <<< "$url")";;
      *) shrink=1;;
    esac
  fi
  [ -s "$file" ] && continue
  for try in 1 2 3 4 5 6; do
    code=$(curl -s -D "$file.head" -o "$file.tmp" -w '%{http_code}' --max-time 900 -A "calendar-art/1.0" "$url")
    wait=$(tr -d '\r' < "$file.head" | sed -nE 's/^retry-after: *([0-9]+)$/\1/Ip' | tail -1); rm -f "$file.head"
    if [ "$code" = 200 ]; then
      if [ -n "$shrink" ]; then
        SRC="$file.tmp" DST="$file" pwsh -NoProfile -Command 'Add-Type -AssemblyName System.Drawing
          $i=[Drawing.Image]::FromFile((Resolve-Path -LiteralPath $env:SRC).Path); $k=[math]::Min(1.0,2400/[math]::Max($i.Width,$i.Height))
          $b=New-Object Drawing.Bitmap ([int]($i.Width*$k)),([int]($i.Height*$k)); $g=[Drawing.Graphics]::FromImage($b); $g.InterpolationMode="HighQualityBicubic"
          $g.DrawImage($i,0,0,$b.Width,$b.Height); $c=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq "image/jpeg"}
          $e=New-Object Drawing.Imaging.EncoderParameters 1; $e.Param[0]=New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality),([long]88)
          $b.Save((Join-Path (Get-Location) $env:DST),$c,$e); $i.Dispose()' </dev/null && rm -f "$file.tmp"
      else mv "$file.tmp" "$file"; fi
      [ -s "$file" ] && echo "$id" || echo "$id failed (could not convert)"; break
    fi
    rm -f "$file.tmp"; case "$code" in 429|503) ;; *) echo "$id failed ($code)"; break;; esac
    [ $try = 6 ] && { echo "$id refused six times, stopping"; exit 1; }; echo "$id: asked to wait ${wait:-60} s"; sleep "${wait:-60}"
  done
  sleep 8
done
