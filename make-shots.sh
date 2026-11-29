#!/usr/bin/env bash
# Regenerate the judge's screenshots: serve game/ locally, fail on any console error or external
# request (judge-check.mjs), shoot each scene of shots.json at 1280x800, and save each as a JPEG
# under 256 KiB in screenshots/, named as shots.json names it.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
raw="${LULLOCK_RAW_SHOTS:-$(mktemp -d)}"
rm -rf "$raw"
mapfile -t names < <(node -e 'for (const s of require(process.argv[1])) console.log(s.name)' "$here/shots.json")
mapfile -t paths < <(node -e 'for (const s of require(process.argv[1])) console.log("/" + s.query)' "$here/shots.json")
node "$HOME/.makefun/judge-check.mjs" "$here/game" "${paths[@]}" --shots "$raw" --size 1280x800 --wait 1500
rm -f "$here"/screenshots/*
for i in "${!names[@]}"; do
  python3 -I -c '
import sys
from PIL import Image
image = Image.open(sys.argv[1]).convert("RGB")
image.save(sys.argv[2], "JPEG", quality=88, optimize=True, progressive=True)
' "$raw/$(printf '%02d' $((i + 1))).png" "$here/screenshots/${names[$i]}"
done
ls -l "$here/screenshots"
