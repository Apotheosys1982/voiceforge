# Dependency review

The lockfile pins the local Codex CLI and SDK (Apache-2.0), Inter Variable (OFL-1.1), Lucide Static (ISC with Feather portions under MIT), TypeScript and Playwright Core (Apache-2.0) and Node declarations with undici-types (MIT). Install with npm ci. Retain upstream notices when packaging dependencies. Inter and Lucide notices accompany this source. The helper requires Apple frameworks and the local system voice installation. Chrome and FFmpeg are external prerequisites for review and optional export respectively. No vendor binaries or model weights are tracked.

The gallery shows operator-approved screenshots. No license to the underlying productions or their assets is included. This publication does not add an open-source license.

Optional offline speech uses [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M), via the [sherpa-onnx quantized v1.0 archive](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models). The archive includes an Apache-2.0 license. Keep weights out of Git. The installation script pins sherpa-onnx and sherpa-onnx-core 1.13.8 and NumPy 2.5.5. The local runtime includes third-party speech and phoneme resources including eSpeak NG. Review the separate upstream redistribution terms before any packaging. This project downloads them for local use only.
