#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
app="build/VoiceForge Speech.app"
mkdir -p "$app/Contents/MacOS" build/icons
cp native/Info.plist "$app/Contents/"
swiftc native/Speech.swift -o "$app/Contents/MacOS/VoiceForgeSpeech"
codesign --force --sign - "$app"
cp node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2 build/inter.woff2
for name in chevrons-left panel-left monitor-play settings search git-branch circle-check arrow-up-right paperclip folder volume-2 volume-x mic mic-off arrow-up corner-down-left square x history rotate-ccw circle stop-circle check circle-stop file-text pause play; do
  if [ -f "node_modules/lucide-static/icons/$name.svg" ]; then cp "node_modules/lucide-static/icons/$name.svg" build/icons; fi
done
"$app/Contents/MacOS/VoiceForgeSpeech" --probe
