#!/usr/bin/env bash
set -euo pipefail
usage(){ echo "Usage: $0 preflight UDID | build UDID REPO | shot UDID FILE.png"; }
[[ $# -ge 2 ]] || { usage; exit 64; }
op=$1; udid=$2
[[ $udid =~ ^[0-9A-Fa-f]{8}(-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}$ ]] || { echo 'Pass the exact simulator UUID from xcrun simctl list devices booted.' >&2; exit 64; }
command -v xcrun >/dev/null || { echo 'Xcode Simulator is required (macOS, Xcode selected).' >&2; exit 69; }
xcrun simctl list devices booted | grep -F "$udid" | grep -Fq '(Booted)' || { echo 'Simulator is not booted.' >&2; exit 69; }
bundle=com.stalinarchivevampire666.tipagribok
case "$op" in
preflight)
  xcodebuild -version
  xcrun simctl list devices booted | grep -F "$udid"
  ;;
build)
  [[ $# == 3 && -f "$3/TipaGribok.xcodeproj/project.pbxproj" ]] || { usage; exit 64; }
  work=$(mktemp -d)
  xcodebuild -project "$3/TipaGribok.xcodeproj" -scheme TipaGribok -configuration Debug -destination "id=$udid" -derivedDataPath "$work" CODE_SIGNING_ALLOWED=NO build
  xcrun simctl install "$udid" "$work/Build/Products/Debug-iphonesimulator/TipaGribok.app"
  xcrun simctl status_bar "$udid" override --time "9:41" --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState unplugged --batteryLevel 100
  xcrun simctl launch "$udid" "$bundle"
  ;;
shot)
  [[ $# == 3 && $3 == *.png && ! -e $3 ]] || { usage; exit 64; }
  out=$3; mkdir -p "$(dirname "$out")"; tmp=$(mktemp -d)
  xcrun simctl io "$udid" screenshot --type=png "$tmp/source.png"
  # Preserve native display dimensions; flatten any opaque capture alpha for Connect.
  swift "$(cd "$(dirname "$0")" && pwd)/opaque.swift" "$tmp/source.png" "$tmp/rgb.png"
  dim=$(sips -g pixelWidth -g pixelHeight "$tmp/rgb.png" | awk '/pixelWidth/{w=$2} /pixelHeight/{h=$2} END{print w "x" h}')
  case "$dim" in 1260x2736|1290x2796|1320x2868|1284x2778|1242x2688) ;; *) echo "Unsupported portrait dimensions: $dim" >&2; exit 65;; esac
  mv -n "$tmp/rgb.png" "$out"
  printf '%s %s\n' "$dim" "$out"
  ;;
*) usage; exit 64;;
esac
