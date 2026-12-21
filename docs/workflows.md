# From a GitHub link to a working project

An operator can hand this repository to a coding agent before any local setup. Read [AGENTS.md](../AGENTS.md) first. The external coding agent can work on a checkout within its granted permissions. The assistant inside VoiceForge has a narrower role. It discusses a selected project and proposes bounded text changes.

## Reproduce the workstation

Ask the agent to reproduce the public edition at a recorded commit. Run [Quickstart](../QUICKSTART.md) and use a fresh home. Select BARROS Spatial, open its brief, then select ALPINE. Verify the first preview remains available. A new checkout starts with examples and empty conversations. The project photographs in historical captures are not installation requirements.

## Extend one capability

For a small interface change, try [Clear search](SELF-DEVELOPMENT.md). For a larger change, branch from a known working checkout. Write a failing check first. For example, to add Markdown previews, specify a single allowed source, render escaped text on a separate origin, and bind each proposal to a revision. Test rejection of an out-of-scope path, a stale edit, unsafe embedded HTML and a changed original. Recheck HTML preview and rollback. This Markdown adapter is an exercise, not a shipped capability.

## Design a different workstation

Write a fresh brief. For example, a documentary team could select three approved episode outlines while keeping raw interviews outside the library. Give each episode an ID, summary, one permitted draft and an acceptance check. Send only the chosen outline and approved context. Require the editor to inspect a proposed revision and preview it before export. Demonstrate that selecting episode two cannot reveal a line from episode one. Compare the exported outline against the approved revision and restore the previous one. Use original inputs and resolve rights before distribution.

## Choose a workflow

| Operator goal | Start with | Evidence |
| --- | --- | --- |
| Scope a build | [Handoff](handoff.md) | One audience, one outcome, excluded inputs |
| Check the machine | [Tool inventory](tools.md) | Versions and missing capabilities |
| Curate a library | [First project](first-project.md) | Only intended entries appear |
| Register a repository | [Manifest](../examples/projects.json) | Exact GitHub owner and repository open |
| Switch context | [Context builder](../src/context.ts) | Other rooms contribute metadata only |
| Dictate and review | [Speech](../QUICKSTART.md#speech-and-capture) | Operator checks transcript before Send |
| Replay an answer | [Playback](../web/speech.js) | Last sentence plays without another turn |
| Propose an edit | [Agent](../src/agent.ts) | Questions leave no pending edits |
| Test a preview | [Preview host](../src/preview.ts) | Served page matches the intended revision |
| Change the studio | [Candidate](SELF-DEVELOPMENT.md) | Separate origin and explicit promotion |
| Recover a version | [Recovery](../tools/recover.ts) | Previous UI returns and messages remain |
| Document a result | [Verification](verification.md) | Measured outcomes and failed checks |
| Transfer to another agent | [Handoff](handoff.md) | A second checkout reproduces the first result |
