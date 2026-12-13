#!/usr/bin/env bash
# Elle çalıştırılır: npm run release:data -- <sürüm>
set -euo pipefail
version="${1:?kullanım: npm run release:data -- <sürüm>}"
src="dist/tiles"
[ -f "$src/manifest.json" ] || { echo "$src/manifest.json yok; önce npm run compile" >&2; exit 1; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
archive="$tmp/data-$version.tar.gz"
tar -czf "$archive" -C "$src" .
gh release create "data-$version" "$archive" --title "Veri $version" --notes "Derlenmiş karo verisi $version"
echo "$version" > DATA_VERSION
echo "DATA_VERSION güncellendi: $version (commit etmeyi unutma)"
