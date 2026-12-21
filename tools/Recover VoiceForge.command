#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node --experimental-strip-types tools/recover.ts
printf '\nType ROLLBACK to restore the previous interface, or press Return to cancel. '
read -r answer
if [ "$answer" = ROLLBACK ]; then
  node --experimental-strip-types tools/recover.ts --rollback
  bash tools/launch.sh
fi
