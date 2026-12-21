# Evidence and recovery

Record the commit, platform, commands, expected observations and actual outcomes in a local receipt. Keep secrets, real conversations and authenticated URLs out. The published [BLACKBOX](../BLACKBOX.json) covers the named checks only.

## Clean checkout

Follow [Quickstart](../QUICKSTART.md). Run `npm test` and `npm run build` separately. The unit checks include literal replacements, revision conflicts, independent releases, contact between rooms limited to metadata, speech segmentation and a library round trip. Then open a fresh state directory. Use the examples, with a free port.

```sh
unset VF_PROJECTS
export VF_HOME="$(mktemp -d)" VF_PORT=46965
node --experimental-strip-types tools/stage-example.ts --stage-clear-search
VF_NO_OPEN=1 bash tools/launch.sh
node tools/review.mjs
node tools/check-navigation.mjs
node tools/check-local.mjs
node tools/review-self.mjs
```

Check that navigation preserves the remaining instruction without sending it. The service rejects an invalid bearer or origin. Both briefs serve the expected bytes. The separate candidate has a keyboard-accessible Clear search button, cannot send and leaves the active interface unchanged. The lab tools use browser automation. They do not perform a model turn or prove a human approved a change. Stop the lab process as described in Quickstart.

## Transfer test

Follow [First project](first-project.md). In a fresh directory, verify the original receipt, then change only the copied brief and require verification to fail. Restore from the approved original. Keep each library in its own state directory. Running `npm test` repeats this scenario without touching a real studio.

## Known failure modes

| Symptom | Inspect | Recovery |
| --- | --- | --- |
| Wrong project opens | Spoken names, IDs and startup manifest | Choose unique names, restart with the correct home and port |
| Old UI after rebuilding | Active revision pointer | Use a new lab home for source testing. Never delete operator state to refresh a UI |
| Source changed or stale approval | Original and working digests | Preserve the draft, compare files and start a new reviewed revision |
| Reply cuts off | Last submitted passage and voice availability | Run the [replay check](../QUICKSTART.md#local-neural-playback) and verify the final sentence |
| Header obscures the workspace | Narrow viewport, selected project and version strip | Check 320 px and 390 px layouts as well as desktop |
| Bad candidate | Active revision and recovery record | Discard before promotion or use [independent rollback](SELF-DEVELOPMENT.md#promote-and-recover) |

Before claiming production readiness, test on the target machine with a real operator, live speech permissions, a permitted SDK request, human review and the intended rollback path. Never treat a saved screenshot as proof of those steps.
