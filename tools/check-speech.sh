#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
lab=$(mktemp -d)
trap 'rm -f "$lab/test.aiff" "$lab/result.json"; rmdir "$lab"' EXIT
/usr/bin/say -v Samantha -r 145 -o "$lab/test.aiff" 'Open Alpine'
/usr/bin/open -W -n --stdout "$lab/result.json" "$PWD/build/VoiceForge Speech.app" --args --check-speech "$lab/test.aiff"
node -e '
const result=JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"))
console.log(result)
if(result.status!=="recognized"||result.text.toLowerCase().replace(/[^a-z]/g,"")!=="openalpine") process.exitCode=1
' "$lab/result.json"
