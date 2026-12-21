#!/bin/bash
set -eu
test "$#" = 2 || { echo "Pass the recording and a new .mp4 path"; exit 2; }
ffmpeg -nostdin -n -hide_banner -loglevel error -i "$1" -map 0:v:0 -map '0:a?' -vf 'scale=trunc(iw/2)*2:trunc(ih/2)*2' -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -movflags +faststart "$2"
