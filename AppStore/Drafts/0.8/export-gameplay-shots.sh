#!/usr/bin/env bash
set -euo pipefail
[[ $# == 2 ]] || { echo 'Usage: export-gameplay-shots.sh EXPORTED-ATTACHMENTS OUTPUT' >&2; exit 64; }
test -f "$1/manifest.json"
[[ ! -e $2 ]] || { echo 'Output already exists' >&2; exit 64; }
mkdir -p "$2"
assets=$(cd "$(dirname "$0")" && pwd)
for scene in menu opening-run; do
  source=$(python3 - "$1" "gribobas-$scene" <<'PY'
import json
import sys
from pathlib import Path

root = Path(sys.argv[1])
name = sys.argv[2]
manifest = json.loads((root / "manifest.json").read_text())
matches = set()
def visit(node):
    if isinstance(node, dict):
        suggested = node.get("suggestedHumanReadableName", "")
        filename = node.get("exportedFileName", "")
        if suggested.startswith(name) and filename and Path(filename).name == filename:
            p = root / filename
            if p.is_file() and p.suffix.lower() == ".png":
                matches.add(p)
        for value in node.values():
            visit(value)
    elif isinstance(node, list):
        for value in node:
            visit(value)
visit(manifest)
if len(matches) != 1:
    raise SystemExit(f"Expected exactly one named PNG for {name}; found {len(matches)}")
print(matches.pop())
PY
  )
  case "$scene" in menu) target=01-menu.png;; opening-run) target=02-opening-run.png;; esac
  swift "$assets/opaque.swift" "$source" "$2/$target"
done
python3 - "$2" <<'PY'
import struct
import sys
from pathlib import Path

root = Path(sys.argv[1])
def check(p):
    data = p.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise SystemExit(f"PNG header missing: {p.name}")
    width, height, depth, color = struct.unpack(">IIBB", data[16:26])
    if (width, height) not in {(1260,2736),(1290,2796),(1320,2868),(1284,2778),(1242,2688)} or (depth, color) != (8,2):
        raise SystemExit(f"Unexpected PNG dimensions or color: {p.name} {width}x{height} {depth}/{color}")
    print(f"{p.name}: {width}x{height} RGB8")
    return data, (width, height)
menu, menu_size = check(root / "01-menu.png")
game, game_size = check(root / "02-opening-run.png")
if menu_size != game_size or menu == game:
    raise SystemExit("Expected distinct menu and run PNGs from the same display")
PY
