#!/usr/bin/env bash
# Unsigned simulator build only. Optional install/launch uses a booted simulator.
set -euo pipefail

cd "$(dirname "$0")/.."
if [[ ${1:-} != "" && ${1:-} != "--launch" ]] || [[ $# -gt 1 ]]; then
  echo "usage: $0 [--launch]" >&2
  exit 2
fi
if [[ $(uname -s) != Darwin ]] || ! command -v xcodebuild >/dev/null; then
  echo 'Native preflight not run: macOS with full Xcode is required.' >&2
  exit 77
fi

xcodebuild -version
echo "Simulator SDK: $(xcrun --sdk iphonesimulator --show-sdk-version)"
echo "Device SDK (for separate distribution check): $(xcrun --sdk iphoneos --show-sdk-version)"
derived=$(mktemp -d "${TMPDIR:-/tmp}/grib-ios.XXXXXXXX")
xcodebuild -project TipaGribok.xcodeproj -scheme TipaGribok \
  -configuration Release -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$derived" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build

app="$derived/Build/Products/Release-iphonesimulator/TipaGribok.app"
plist="$app/Info.plist"
test -f "$plist"
plutil -lint "$app/PrivacyInfo.xcprivacy"
test "$(plutil -extract CFBundleShortVersionString raw "$plist")" = 1.0.0
test "$(plutil -extract CFBundleVersion raw "$plist")" = 1
test "$(plutil -extract UISupportedInterfaceOrientations.0 raw "$plist")" = UIInterfaceOrientationPortrait
test -s "$app/Assets.car"
id=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$plist")
executable=$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$plist")
test -x "$app/$executable"
for file in index.html art.js forest.js game.js bold.ttf OFL.txt icon.png manifest.webmanifest service-worker.js; do
  test -s "$app/Game/$file"
  cmp "Game/$file" "$app/Game/$file"
done
printf 'Verified simulator executable and 9 unchanged Game resources: %s (%s)\n' "$app" "$id"

if [[ ${1:-} == "--launch" ]]; then
  count=$(xcrun simctl list devices booted | grep -c '(Booted)' || true)
  if [[ "$count" != 1 ]]; then
    echo 'Start exactly one iPhone simulator before using --launch.' >&2
    exit 2
  fi
  xcrun simctl install booted "$app"
  xcrun simctl launch booted "$id"
  echo 'Launch requested. Manually verify the game screen, taps, background/resume and saved progress.'
else
  echo 'Compile and bundle checks only. The app has not been installed or launched.'
fi
