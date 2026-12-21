# VoiceForge self-development · VF-SELF-003

![VoiceForge in the standalone library](gallery/mission-control.jpg)

## Use the studio

Choose VoiceForge at the top of Projects. Talk through a problem or request a specific implementation. Sending a question starts or resumes the VoiceForge Codex thread. Only use **Apply & verify** after inspecting the filenames and replacements. **Decline** dismisses a proposal. The physical source directory, GitHub repository, draft path, accepted revision and recovery command are in workspace details.

The four editable files are web/index.html, web/style.css, web/studio.js and web/speech.js. The SDK returns literal replacements with exact names. Node validates the entire set in memory before staging a new immutable tree. Edits to the server, SDK permissions, speech runtime, installed models, launcher, native bridge or recovery tools require a separate engineering release. Never accept code that bypasses approvals, changes the trust boundary or exports user data.

Select **Open candidate** to compare versions. Look for the amber Preview label and the local address. The candidate has its own process, port, access token and storage. It can render a snapshot of the self-development messages, search projects and exercise the settings and composer. It cannot submit turns, start native dictation, launch nested previews or promote itself. Preview preferences are disposable. VoiceForge always keeps the active studio's conversation and voice settings.

**Verify** checks all four served files against the selected revision. It starts Chrome to load the studio, use the library, open voice settings, type without sending and inspect the viewport. It does not judge the intended design change. Check that yourself. If a check fails, inspect the error in the conversation and use **Discard** or the previous draft in workspace details.

## Promote and recover

**Promote** asks you to type the displayed revision code. It reruns candidate checks, snapshots the previous release and studio state and atomically switches the host to the candidate's verified files. A second Chrome session checks the active address. A failed check or uncommitted handoff on startup restores the prior pointer. The temporary preview retires after successful handoff. Reopen other tabs using the launcher. The same local address preserves browser preferences. Only the trusted host writes the main state. A promotion does not modify the Git working tree or publish anything.

Use **Roll back**, open **tools/Recover VoiceForge.command** in Finder, or run the following from the checkout. The first command prints the active hash, previous hash and snapshot path. The second restores the prior UI, retaining newer messages. It works through the protected control endpoint while the host is running or takes its exclusive writer lock while offline.

```sh
node --experimental-strip-types tools/recover.ts
node --experimental-strip-types tools/recover.ts --rollback
bash tools/launch.sh
```

Keep the directory at ~/Library/Application Support/VoiceForge Standalone private. The releases directory contains hashed UI sources, versions.json and private history snapshots with conversation state and preferences. To inspect a recovery snapshot use an isolated VF_HOME and VF_PORT. Never copy stale tokens, PID files or browser credentials. The rollback command intentionally avoids overwriting newer conversations. The checkout supplies the first interface for a new home. Future self-authored releases remain local until separately reviewed and committed. Preserve the accepted hashed sources with the matching protected backend when moving machines. Never upload the entire support directory.

## Repeat the Clear search exercise

Use an empty lab directory and an unused port. Run npm ci and npm run build first as documented in QUICKSTART. To reproduce the bundled demonstration diff without spending a turn, stage the checked example before launching the lab. This does not promote it.

```sh
export VF_HOME="$(mktemp -d)" VF_PORT=46965
node --experimental-strip-types tools/stage-example.ts --stage-clear-search
bash tools/launch.sh
node tools/review-self.mjs
```

To run the live SDK exercise instead, skip the staging command. In VoiceForge discuss an accessible button for clearing the project filter. Confirm there is no pending change. Request implementation, inspect each edit and approve only the intended changes. Verify and open the candidate. Type VoiceForge into Search projects. Tab to Clear search and press Enter. Check the filter empties, focus returns and every project reappears. The comparison tool assumes this exact accessible label. A regenerated patch can differ. In the lab, approve promotion, reopen via the launcher and verify the control, thread and voice preference. Exercise independent rollback before treating the workflow as qualified.
