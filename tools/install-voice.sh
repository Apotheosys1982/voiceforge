#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -x build/voice-env/bin/python ]]; then
  uv venv --python 3.12 build/voice-env
fi
py=build/voice-env/bin/python
uv pip install --python "$py" --only-binary=:all: numpy==2.5.5 sherpa-onnx==1.13.8 sherpa-onnx-core==1.13.8
if [[ ! -f build/kokoro-int8-multi-lang-v1_0/.verified ]]; then
  "$py" tools/download-voice.py
fi
echo '{"text":"Welcome to Voice Forge.","speaker":3,"rate":180}' | "$py" native/voice.py >/dev/null
