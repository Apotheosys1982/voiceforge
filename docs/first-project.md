# Create a private project library

The library is an editorial decision. Choose a project when it has an owner, a clear question and a safe preview. Leave early experiments outside the manifest. VoiceForge never needs an account-wide repository crawl.

From a checkout with Node 22.18 or later, choose a new sibling directory. These commands work before installing the desktop dependencies.

```sh
node --experimental-strip-types tools/forge.ts doctor
node --experimental-strip-types tools/forge.ts init ../field-library "Field Notes"
node --experimental-strip-types tools/forge.ts catalog ../field-library
```

Edit `../field-library/brief.html` and `projects.json`. Define the first result and how to observe it. Add another self-contained HTML file and a second row if desired. [The two bundled briefs](../examples/projects.json) illustrate the format. Keep the registry and state outside the public checkout.

| Field | Contract |
| --- | --- |
| id | Stable lowercase letter followed by up to 48 lowercase letters, digits or hyphens. Never recycle an ID for a different project. |
| name | Unique spoken name using English letters, digits, spaces or hyphens. Spaces, case and hyphens do not distinguish commands. VoiceForge is reserved. |
| description | Short, approved context, up to 600 characters. All selected project descriptions enter the library context on Send. |
| entry | Relative self-contained HTML file inside the manifest directory. Use simple names such as `notes/first.html`. No symlinks or parent traversal. |
| repository | Optional plain `https://github.com/OWNER/REPO` link. Opens in a browser. No credential, clone, fetch or push is implied. |

After setup, record the library once and verify it. Transfer only the approved manifest, named pages and receipt to a fresh directory. Check the receipt against a trusted copy and repeat verify there. A hash detects changed bytes, not authorship. Keep new revisions in separate directories.

```sh
node --experimental-strip-types tools/forge.ts record ../field-library
node --experimental-strip-types tools/forge.ts verify ../field-library
```

After [building](../QUICKSTART.md), start a separate installation on an unused port. Keep these variables for later sessions. Change the state path for a different library.

```sh
export VF_HOME="$HOME/Library/Application Support/Field Notes Studio"
export VF_PORT=46942
export VF_PROJECTS="$(cd ../field-library && pwd)/projects.json"
bash tools/launch.sh
```

The custom library replaces the examples. VoiceForge stays available. Choose Field Notes and open the app. With an authorized account, ask “What is the first outcome?” Check the absence of an edit. Then request a heading change, inspect the proposal and decide whether to apply it. Compare both versions. The development copy stays under `VF_HOME/work`. To preserve an accepted edit for another operator, review that copy and explicitly export it as the next library revision. Recording the original directory does not capture development copies, conversations, credentials or live state.
