# What an agent needs

Run `node --experimental-strip-types tools/forge.ts doctor` from the checkout. It checks local tools without inspecting credentials. It does not install anything. Use the lockfile for exact JavaScript package versions.

| Task | Dependency | Smallest meaningful check |
| --- | --- | --- |
| Curate or transfer a library | Node.js 22.18+ | Initialize, record and verify a disposable project |
| Compile the workstation | macOS, Swift command-line tools, npm | `npm run build` type-checks and probes the signed speech helper |
| Inspect an interaction | Installed Google Chrome and locked Playwright Core | Use [a lab session](verification.md) |
| Send a reviewed turn | Project-local Codex CLI and SDK, operator sign-in | Ask one harmless question and inspect the response without applying an edit |
| Dictate | Apple Speech, US English on device, microphone permission | Compare a spoken request with the draft before sending |
| Play a complete response | macOS system voice or optional Kokoro | Listen through the final sentence and press Replay |
| Optional neural playback | uv, Python 3.12, curl and downloaded weights | Follow [local playback](../QUICKSTART.md#local-neural-playback) only with download authority |
| Export a browser recording | FFmpeg | Review the exported file with sound before sharing |

Tool discovery alone proves neither execution nor permission. If a dependency is missing, report the affected step. The registry CLI and example HTML can be inspected without a service account. [Dependency notices](DEPENDENCIES.md) cover package and model provenance.
