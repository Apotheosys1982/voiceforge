<p align="center"><sub>BARROS &nbsp; / &nbsp; OBSIDIAN EDITION &nbsp; / &nbsp; v0.2.1</sub></p>

<h1 align="center">VoiceForge</h1>

[![VoiceForge v0.2.1](docs/surface/release.svg)](https://github.com/Apotheosys1982/voiceforge/releases/tag/v0.2.1) · [**Open the public tour**](https://barros-voiceforge.netlify.app/) · [Mobile view](docs/surface/mobile.webp) · [Verification](docs/surface/BLACKBOX.json)

Browse a project, inspect the search interface and compare desktop and compact views. The public tour uses captured examples. Run the kit locally for voice and project controls.

![VoiceForge public view](docs/surface/desktop.webp)

The tour has no microphone, private workspace, agent or execution access. The local workstation remains separate.

<p align="center">
  <strong>Voice-directed mission control for the projects you choose.</strong><br>
  One macOS workstation. A separate Codex conversation for each project.<br>
  Review a change, open the result and keep the original intact.
</p>

<p align="center">
  <a href="docs/gallery/obsidian.jpg"><img src="docs/gallery/obsidian.jpg" width="100%" alt="VoiceForge Obsidian with the original BARROS project library and self-development workspace"></a>
</p>

<p align="center">
  <a href="QUICKSTART.md"><img src="docs/badges/setup.svg" alt="Start with the quickstart"></a>
  <a href="ARCHITECTURE.md"><img src="docs/badges/architecture.svg" alt="Explore the architecture"></a>
  <a href="BLACKBOX.json"><img src="docs/badges/receipt.svg" alt="Inspect the BLACKBOX verification record"></a>
</p>

## Give this repository to your agent

Copy this into a coding agent that can read files and run commands.

```text
Read AGENTS.md at https://github.com/Apotheosys1982/voiceforge.
My goal is [reproduce VoiceForge, extend it, or build a different workstation].
My audience is [who]. Include only [selected projects].
Check my tools first. Start with the examples if I have supplied no files.
Build one interaction in isolation. Test project boundaries and recovery.
Return the working result, evidence, limitations and a handoff for the next agent.
Ask before sharing private files, incurring costs or publishing.
```

[Agent instructions](AGENTS.md) · [13 workflows](docs/workflows.md) · [Create a library](docs/first-project.md) · [Handoff template](docs/handoff.md)

## Choose what deserves a workspace

An experiment can sit in a folder for months. Once it has a purpose, a reviewable surface and a next decision, give it a place in the library. VoiceForge reads a list you curate. It never needs to inventory your entire machine or GitHub account.

| Engineering decision | What the operator experiences |
| --- | --- |
| One stable project ID per conversation | Switch projects and resume the right thread. Other rooms share catalog context without sharing their transcripts. |
| Speech and intent are separate | Review dictation before sending. Replay answers locally with a macOS voice or optional Kokoro. |
| AI proposes exact changes | Ask questions freely. Inspect a concrete replacement before it reaches the development copy. |
| Keep a way back | Open the preview beside the original, check the result and restore the previous revision. |

The opening image shows the original BARROS installation. [The standalone edition](docs/gallery/mission-control.jpg) includes VoiceForge itself and two editable example briefs. It needs no private project files.

## BARROS Spatial · From repository to workspace

Select **BARROS Spatial**. **GitHub** opens the public agent kit with its Blender starter and production workflows. **Open brief** opens a local HTML exercise. This distinction lets an operator plan work and test an edit without giving the studio write access to a repository.

[![VoiceForge with the BARROS Spatial brief selected and an unsent checklist request](docs/gallery/spatial-studio.jpg)](docs/gallery/spatial-studio.jpg)

| [Explore the Spatial repository](https://github.com/Apotheosys1982/barros-spatial-agent-kit) | [Inspect the local project brief](examples/spatial.html) |
| --- | --- |
| [![Public BARROS Spatial GitHub README and agent guide](docs/gallery/spatial.jpg)](https://github.com/Apotheosys1982/barros-spatial-agent-kit) | [![Running local Spatial brief with three steps for making a reproducible asset](docs/gallery/spatial-brief.jpg)](docs/gallery/spatial-brief.jpg) |

## ALPINE · One instruction, one visible change

> Move the speed indicator to the upper-right corner, at least 145 pixels left of Pause using fixed positioning. Keep the other controls in place.

**01 &nbsp; / &nbsp; Review the proposal.** In the original [ALPINE](https://github.com/Apotheosys1982/alpine) integration, the Codex SDK returned a proposed stylesheet change. VoiceForge displayed the replacement before applying it to an isolated copy.

[![VoiceForge showing the ALPINE request, CSS diff and approval controls](docs/gallery/alpine-review.jpg)](docs/gallery/alpine-review.jpg)

**02 &nbsp; / &nbsp; Check the ride.** The speed readout moved from 37 to 1,181 pixels from the left edge, while its top stayed at 23 pixels. Rollback restored the original stylesheet byte for byte.

[![ALPINE in Free Descent with the speed readout now at upper right beside Pause](docs/gallery/alpine-result.jpg)](docs/gallery/alpine-result.jpg)

This historical test used typed input and automated approval in a test workspace. [Evidence and limitations](BLACKBOX.json) · [Capture sources](docs/gallery/README.md)

## Develop VoiceForge inside VoiceForge

Select **VoiceForge** and [try the Clear search exercise](docs/SELF-DEVELOPMENT.md#repeat-the-clear-search-exercise). A separate process serves the candidate. Inspect it with the active studio still open. Promotion requires explicit confirmation. A recovery command works independently of the browser interface.

## Start locally

```sh
git clone https://github.com/Apotheosys1982/voiceforge.git
cd voiceforge
node --experimental-strip-types tools/forge.ts doctor
node --experimental-strip-types tools/forge.ts catalog
```

Use Node 22.18 or later for the kit. Follow [Quickstart](QUICKSTART.md) for the macOS studio. Local previews need no account. Sending an instruction shares the selected context with Codex using your own sign-in and allowance.

[Security](SECURITY.md) · [Capabilities](CAPABILITIES.yaml) · [Verification](docs/verification.md) · [Changelog](CHANGELOG.md) · [Dependency notices](docs/DEPENDENCIES.md)

---

<sub>John Barros · BARROS &nbsp; / &nbsp; <a href="docs/badges/sources.txt">ShieldCN badge sources</a> · <a href="docs/gallery/README.md">Studio export and capture credits</a></sub>

## Public presentation

[Open VoiceForge](https://barros-voiceforge.netlify.app/) · [Install identity and release notes](presentation/RELEASE.md)

[![Public preview for VoiceForge](presentation/files/barros-card-945f52f5ae.jpg)](https://barros-voiceforge.netlify.app/)
