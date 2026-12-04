#!/bin/sh
# Renders the fictional README screenshots (assets/readme/{menubar,dock,windows,settings}-{light,dark}.jpg).
# Usage: sh scripts/readme-shots/capture.sh
set -eu

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"

PORT=5199
BASE="http://127.0.0.1:$PORT/scripts/readme-shots/index.html"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT="$ROOT/assets/readme"
TMP=$(mktemp -d)
SERVER_PID=""

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -rf "$TMP"
}
trap cleanup EXIT INT TERM

[ -x "$CHROME" ] || { echo "Google Chrome not found at: $CHROME" >&2; exit 1; }

echo "==> Extracting app icons"
swift scripts/readme-shots/extract-icons.swift
echo "==> Extracting wallpapers"
swift scripts/readme-shots/extract-wallpapers.swift

echo "==> Starting Vite on port $PORT"
node_modules/.bin/vite --config scripts/readme-shots/vite.config.ts --port "$PORT" --strictPort >"$TMP/vite.log" 2>&1 &
SERVER_PID=$!

i=0
until curl -sf -o /dev/null "$BASE"; do
  i=$((i + 1))
  if [ "$i" -gt 120 ] || ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "Vite did not come up:" >&2
    cat "$TMP/vite.log" >&2
    exit 1
  fi
  sleep 0.5
done

shot() { # shot <url> <png> [width height scale]; default 1200x750 at 2x
  w=${3:-1200}; h=${4:-750}; dsf=${5:-2}
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --lang=en-US \
    --user-data-dir="$TMP/chrome-profile" --no-first-run --no-default-browser-check \
    --force-device-scale-factor="$dsf" --window-size="$w,$h" --virtual-time-budget=8000 \
    --screenshot="$2" "$1" >/dev/null 2>&1
}

# Warm-up: the first load makes Vite pre-bundle dependencies and reload the page; that shot is thrown away.
echo "==> Warming up"
shot "$BASE?scene=menubar&theme=light" "$TMP/warmup.png" || true

mkdir -p "$OUT"
for scene in menubar dock windows settings; do
  for theme in light dark; do
    png="$TMP/$scene-$theme.png"
    jpg="$OUT/$scene-$theme.jpg"
    echo "==> $scene / $theme"
    if [ "$scene" = dock ]; then
      # Dock scene: 600x375 CSS px at 4x, so the overlays stay legible in a 400px README thumbnail.
      shot "$BASE?scene=$scene&theme=$theme" "$png" 600 375 4
    elif [ "$scene" = settings ]; then
      # Settings window on its Accounts page (two Claude accounts side by side).
      shot "$BASE?scene=$scene&theme=$theme&page=accounts" "$png"
    else
      shot "$BASE?scene=$scene&theme=$theme" "$png"
    fi
    [ -s "$png" ] || { echo "No screenshot for $scene/$theme" >&2; exit 1; }
    sips -s format jpeg -s formatOptions 85 --resampleWidth 1600 "$png" --out "$jpg" >/dev/null
  done
done

echo "==> Done"
ls -l "$OUT"/menubar-*.jpg "$OUT"/dock-*.jpg "$OUT"/windows-*.jpg "$OUT"/settings-*.jpg
