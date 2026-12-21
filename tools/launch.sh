#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
export PATH="$PWD/node_modules/.bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
data="${VF_HOME:-$HOME/Library/Application Support/VoiceForge Standalone}"
mkdir -p "$data"
if [ -r "$data/launch.url" ] && [ -r "$data/server.pid" ] && ps -p "$(cat "$data/server.pid")" -o command= | grep -q 'src/server.ts'; then
  if [ "${VF_NO_OPEN:-0}" != 1 ]; then open "$(cat "$data/launch.url")"; fi
  exit
fi
node_bin="$(command -v node)"
args=()
if [ "${VF_NO_OPEN:-0}" != 1 ]; then args+=(--open); fi
nohup "$node_bin" --experimental-strip-types src/server.ts ${args[@]+"${args[@]}"} </dev/null >>"$data/service.log" 2>&1 &
pid=$!
for _ in {1..110}; do
  if [ -r "$data/server.pid" ] && [ "$(cat "$data/server.pid")" = "$pid" ]; then exit; fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep .2
done
echo "VoiceForge did not start. Check $data/service.log" >&2
exit 1
