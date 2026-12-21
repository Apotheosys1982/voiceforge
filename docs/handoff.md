# BARROS repository handoff

Use this as a working document in the receiving project. Keep sensitive details in the operator’s own workspace. A public handoff should be possible with a URL and a task.

## Copy into an agent

> Read AGENTS.md at https://github.com/Apotheosys1982/voiceforge. My goal is [reproduce the workstation, extend a feature, or design a different tool] for [audience and machine]. Include only [projects]. Keep [excluded material] outside the library. Check available tools first. Build one reviewable interaction in a separate workspace, test isolation and recovery, and return the steps another agent needs. Tell me what was measured and what still needs my judgment. Ask before sending private content, spending money or publishing.

## Build the next repository around the handoff

| Artifact | Question the receiving agent must be able to answer |
| --- | --- |
| README and real captures | What does the operator actually experience? |
| AGENTS and workflows | Which task should I run first and which actions require approval? |
| Architecture and decisions | Which boundaries must survive a rewrite and what failed previously? |
| Tool inventory and lockfiles | What can run here, what is optional and what is still missing? |
| Original example and starter command | Can I exercise one complete path without the author's data? |
| Capability registry | Which claim maps to which file and which test? |
| Verification receipt | What was observed, on what machine, and what remains untested? |
| Recovery procedure | Can I reconstruct an approved revision without the active interface? |

## Return this record

```text
Goal and selected path
Source URL and exact revision
Runtime, tool versions and missing dependencies
Approved inputs and exclusions
Editable boundary and unchanged originals
Commands to reproduce from a fresh checkout
Observable result and evidence location
Rejected action and recovery outcome
Open limitations, rights and operator decisions
Next independent check
```

A useful test is to give the repository URL and one new brief to an agent without any earlier conversation. It should produce a reviewable first result, identify what it cannot establish and leave the next agent a reproducible record.
