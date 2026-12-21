#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
target="$HOME/Desktop/VoiceForge Standalone.app"
if [[ -e "$target" ]]; then echo "Existing desktop launcher preserved"; exit 1; fi
script=$(printf '%s' "$PWD/tools/launch.sh" | sed 's/\\/\\\\/g; s/"/\\"/g')
osacompile -o "$target" -e "do shell script \"/bin/bash \" & quoted form of \"$script\""
mkdir -p build/VoiceForge.iconset
node --input-type=module <<'JS'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage()
await p.setContent('<style>body{margin:0}svg{width:100vw;height:100vh}</style>'+fs.readFileSync('design/mark.svg','utf8'))
for(const size of [16,32,128,256,512])for(const scale of [1,2]){
 await p.setViewportSize({width:size*scale,height:size*scale})
 await p.screenshot({omitBackground:true,path:'build/VoiceForge.iconset/icon_'+size+'x'+size+(scale===2?'@2x':'')+'.png'})
}
await b.close()
JS
iconutil -c icns build/VoiceForge.iconset -o "$target/Contents/Resources/applet.icns"
codesign -f -s - "$target"
