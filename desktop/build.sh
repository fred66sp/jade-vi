#!/usr/bin/env bash
# Compila el frontend de escritorio y Jade-VI.exe para Windows AMD64 desde WSL.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
desktop_dir="$repo_root/desktop"
dist_dir="$desktop_dir/dist"
public_dir="$repo_root/public"
icon="$desktop_dir/assets/windows/jade-vi.ico"
manifest="$desktop_dir/assets/windows/wails.exe.manifest"
syso="$desktop_dir/rsrc_windows_amd64.syso"
out="$desktop_dir/bin/Jade-VI.exe"

cleanup() {
	rm -f "$syso" "$icon"
}
trap cleanup EXIT

rm -rf "$dist_dir"
rm -f "$syso" "$icon"
(
	cd "$repo_root"
	npm run build:desktop
)

node "$desktop_dir/verify-dist.mjs" "$dist_dir" "$public_dir"

python3 "$desktop_dir/make-icon.py" "$public_dir/favicon.svg" "$icon"
python3 - "$icon" "$manifest" <<'PY'
import struct
import sys
from pathlib import Path

icon = Path(sys.argv[1])
manifest = Path(sys.argv[2])
data = icon.read_bytes()
if len(data) < 6:
    raise SystemExit(f"ICO inválido: {icon}")
reserved, kind, count = struct.unpack("<HHH", data[:6])
if (reserved, kind, count) != (0, 1, 7):
    raise SystemExit(f"ICO inesperado: cabecera {(reserved, kind, count)}")
sizes = []
offset = 6 + 16 * count
for index in range(count):
    width, height, _, _, planes, bits, length, start = struct.unpack(
        "<BBBBHHII", data[6 + index * 16 : 6 + (index + 1) * 16]
    )
    if start != offset or len(data) < start + length or data[start : start + 8] != b"\x89PNG\r\n\x1a\n":
        raise SystemExit(f"entrada ICO inválida en {icon}")
    if (width, height, planes, bits) not in {(0, 0, 1, 32), (16, 16, 1, 32), (24, 24, 1, 32), (32, 32, 1, 32), (48, 48, 1, 32), (64, 64, 1, 32), (128, 128, 1, 32), (256, 256, 1, 32)}:
        raise SystemExit(f"tamaño ICO inesperado: {(width, height)}")
    sizes.append(256 if width == 0 else width)
    offset += length
if sorted(sizes) != [16, 24, 32, 48, 64, 128, 256] or offset != len(data):
    raise SystemExit(f"tamaños ICO inesperados: {sizes}")
text = manifest.read_text(encoding="utf-8")
for required in ("permonitorv2,permonitor", "asInvoker", 'uiAccess="false"'):
    if required not in text:
        raise SystemExit(f"manifiesto sin {required!r}: {manifest}")
if "requireAdministrator" in text or 'uiAccess="true"' in text:
    raise SystemExit(f"manifiesto con privilegios elevados: {manifest}")
print(f"Recursos nativos validados: icono {len(data)} bytes ({sizes}), manifiesto DPI por monitor")
PY

mkdir -p "$desktop_dir/bin"
(
	cd "$desktop_dir"
	go tool go-winres make \
		--in assets/windows/winres.json \
		--out "$desktop_dir/rsrc" \
		--arch amd64
	if [ ! -s "$syso" ]; then
		echo "go-winres no generó $syso" >&2
		exit 1
	fi
	GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build \
		-tags production \
		-trimpath \
		-ldflags="-H=windowsgui" \
		-o "$out" .
)

echo "Generado $out ($(stat -c '%s' "$out") bytes)"
