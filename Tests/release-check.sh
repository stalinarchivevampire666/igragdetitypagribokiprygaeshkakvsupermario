#!/usr/bin/env bash
# From the repository root, with Playwright and Chromium installed.
set -euo pipefail
export GRIBOBAS_VERSION=1.0.0
node Tests/game.cjs
node Tests/pwa-browser.cjs
archive=$(python3 Tests/package-local-vibe.py --version "$GRIBOBAS_VERSION")
mkdir -p dist
work=$(mktemp -d dist/qa.XXXXXXXX)
unzip -q "$archive" -d "$work"
export GRIBOBAS_HTML="$work/index.html"
git archive v0.7.0 Game Tests/package-local-vibe.py | tar -x -C "$work"
baseline=$(python3 "$work/Tests/package-local-vibe.py")
unzip -p "$baseline" index.html > "$work/stable.html"
node Tests/release-save-browser.cjs "$work/stable.html" "$GRIBOBAS_HTML"
for test in verify-08-candidate-browser refresh-cadence-browser local-vibe-browser settings-browser menu-browser layout-browser; do
  node "Tests/$test.cjs" "$GRIBOBAS_HTML"
done
node Tests/local-vibe-05.cjs "$GRIBOBAS_HTML" dist/screenshots
node Tests/visibility-browser.cjs "$GRIBOBAS_HTML" "$GRIBOBAS_VERSION"
node Tests/shop-tools-browser.cjs "$GRIBOBAS_HTML" dist/screenshots
node Tests/run-locations.cjs dist/screenshots
node Tests/soak-browser.cjs "$GRIBOBAS_HTML" "$GRIBOBAS_VERSION"
cp "$GRIBOBAS_HTML" "${archive%.zip}.html"
(cd dist && shasum -a 256 "$(basename "$archive")" "$(basename "${archive%.zip}").html" > SHA256SUMS.txt)
