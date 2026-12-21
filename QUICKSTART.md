# Install and recover VoiceForge

Use macOS with Swift command-line tools, Node 22.18 or newer, npm and Google Chrome. The studio and the local example do not require an account. Sending an instruction uses your own Codex ChatGPT sign-in and allowance. Review [what is sent](SECURITY.md) first. For a registry-only exercise, skip the desktop build and follow [First project](docs/first-project.md).

```sh
git clone https://github.com/Apotheosys1982/voiceforge.git
cd voiceforge
node --experimental-strip-types tools/forge.ts doctor
npm ci --ignore-scripts --no-fund --no-audit
npm run build
npm test
bash tools/launch.sh
```

To enable Codex, check `node_modules/.bin/codex login status` privately. If needed, use `node_modules/.bin/codex login` yourself before startup. The studio checks sign-in at launch. Do not share credentials with an agent.

Use `bash tools/desktop.sh` once to install the optional VoiceForge Standalone.app shortcut. It records the absolute path of this checkout. If moving it, keep the previous launcher and archive it manually before installing another. The launcher uses the default browser. Use Chrome for window recording. Run `node tools/review.mjs` against a running instance to exercise the layout without issuing Codex requests. Use the bundled example registry for browser tests.

## State and access

The launcher reopens the running session on port 46931. If you start the service manually with `npm start`, run `bash tools/launch.sh` to open its authenticated link. Do not paste the launch URL into chat. After a service restart, open the new link. To stop the server, inspect the PID recorded in the local state directory and stop only that VoiceForge node process. Stop capture first. Restart after server changes.

The default state directory is ~/Library/Application Support/VoiceForge Standalone. Select a separate VF_HOME and VF_PORT together for a lab run. A new checkout can reconnect to local state if source digests match and the original Codex account and sessions remain available. An independent restore needs the registered builds and any locally retained project edits. Keep those and conversation records in protected storage. Never restore a stale launcher token. A fresh checkout cannot reconstruct a lost private thread.

## Speech and capture

Select the green microphone. On first use, permit VoiceForge Speech to access Speech Recognition and the microphone. Install English (US) on device if unavailable. The helper refuses cloud recognition. Speak one instruction and pause. “Open ALPINE” and “Select BARROS Spatial” are local navigation commands. For changes inspect the transcript and press Send. Escape interrupts playback and listening. Cancel task aborts a running Codex turn. Settings control installed English voices, rate and opt-in listening resumption.

For a demonstration, select Demo mode, then Record. Share a browser window containing only authorized tabs. Allow microphone recording separately. Browser capture mixes microphone and synthesized speech. Use headphones. Click Stop before leaving. Keep the downloaded WebM as the original. For a separate MP4 export with FFmpeg use `bash tools/export.sh input.webm presentation.mp4`. Confirm both voices and the shared app are present by listening and watching before showing anyone. Screen, microphone and Speech Recognition permissions are independent.

### Combined navigation and instruction

Say or type “Pull up ALPINE. Open it in another tab. In the development copy, change the playtest heading.” Return to VoiceForge to review the remaining instruction. It stays in the composer until you press Send. With a change pending, check the diff and explicitly approve or decline it. If the platform splits the utterance, issue “Open ALPINE” separately.

### Independent checks

With a separate VF_HOME and VF_PORT, start a lab service from this checkout. Wait for its launch file and the server to be ready. In a second shell with the same environment run these checks. They change the lab project selection and open development previews. They do not send Codex turns.

```sh
node tools/review.mjs
node tools/check-local.mjs
node tools/check-navigation.mjs
```

The navigation test requires the bundled ALPINE and BARROS Spatial briefs. After building and authorizing VoiceForge Speech on the test machine, `bash tools/check-speech.sh` sends an ephemeral, synthesized “Open Alpine” file to the on-device recognizer. This optional check never records audio or asks for access. An authorization error means macOS has not granted access to that particular build. Ad hoc signatures can change when rebuilt. The app's own permissions can differ from those of the terminal. A fixture cannot establish live microphone or operator acceptance.

## Local neural playback

After npm run build, run `bash tools/install-voice.sh` from this directory with uv, Python 3.12 and curl available. This optional step downloads a model and isolated inference dependencies. The installed model and environment occupied about 244 MiB in the original studio test. The script verifies the model archive and tests synthesis. Restart the studio service after installation. The model is private to the checkout. Without the optional installation, macOS voices remain usable.

Open Settings, choose a local voice and click **Test voice**. Heart is the default for new installations with Kokoro and replaces the previous Samantha default once. Explicitly saved alternatives stay selected. Change the speed to taste. Use **Replay** beside a reply to hear it in the current voice. Click **Stop** to end it or press Escape. The speaker switch mutes automatic replies. A spoken navigation confirmation has a separate Replay button below the composer.

For a browser regression, use an isolated VF_HOME and VF_PORT with a real reply over 420 characters in the selected conversation. Run `node tools/check-replay.mjs`. It checks every audio segment through completion, replays from memory, stops playback and checks that no instruction was submitted.

## Self-development

[Select VoiceForge and compare a candidate](docs/SELF-DEVELOPMENT.md). After a fresh installation, the bundled web files initialize the release store once. Use the promotion controls for later interface updates. Use an empty isolated home when testing bundled UI source changes.
