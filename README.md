<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo.svg" width="96" alt="Foundation logo">
  </picture>
</p>

<h1 align="center">project-foundation</h1>

<p align="center"><strong>One standard. Every AI agent.</strong><br>
Claude, Codex, Gemini and Copilot follow it. Git and CI hold them to it.</p>

<p align="center">

<!-- badges:start -->
[![CI](https://github.com/bhoudebert/project-foundation/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/bhoudebert/project-foundation/actions/workflows/ci.yml) [![CodeQL](https://github.com/bhoudebert/project-foundation/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/bhoudebert/project-foundation/actions/workflows/codeql.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
<!-- badges:end -->

</p>

<p align="center">
  <a href="docs/start-here.md"><strong>Start here</strong></a> ·
  <a href="docs/getting-started.md">Quickstart</a> ·
  <a href="docs/README.md">Documentation</a> ·
  <a href="docs/cli.md">Reference</a> ·
  <a href="docs/glossary.md">Glossary</a> ·
  <a href="https://bhoudebert.github.io/project-foundation/">Site</a>
</p>

---

AI coding assistants read **different files** to learn how your project works, so without shared rules each one guesses how to name
a branch, word a commit, run the tests, or whether it may change `main`. `project-foundation` gives the repository **one** rulebook,
`AGENTS.md`, and the guards that make it binding. [Require or recommend project settings](docs/guides/presets.md#set-required-and-recommended-answers). Share defaults through versioned team presets and choose skills for each repository.

<p align="center"><img src="docs/images/one-trail.svg" alt="Claude Code, Codex, Gemini CLI and GitHub Copilot each read their own file; every file leads to one AGENTS.md" width="860"></p>

![Claude Code](https://img.shields.io/badge/Claude_Code-0b0c0e?style=flat-square&logo=claude&logoColor=white)
![Codex](https://img.shields.io/badge/Codex-0b0c0e?style=flat-square)
![Gemini CLI](https://img.shields.io/badge/Gemini_CLI-0b0c0e?style=flat-square&logo=googlegemini&logoColor=white)
![GitHub Copilot](https://img.shields.io/badge/GitHub_Copilot-0b0c0e?style=flat-square&logo=githubcopilot&logoColor=white)

**Bring your own stack.** Share team rules across repositories and configure each project’s
build and test commands independently. [Profiles and overrides](docs/cli.md) give you a starting point.

## Start with your coding agent

We recommend using Claude Code or Codex for your first project. Describe the outcome in
your own words. The agent inspects the folder, explains the choices and runs the CLI for you.

**Install Foundation once for your account.** Choose one command with Node 22+ and Git.
These examples pin v0.15.0. Omit `--global` at the repository root for a project-only install.

**Claude Code**

```bash
npx skills@1.11.0 add bhoudebert/project-foundation@v0.15.0 --skill project-foundation --agent claude-code --global
```

**Codex**

```bash
npx skills@1.11.0 add bhoudebert/project-foundation@v0.15.0 --skill project-foundation --agent codex --global
```

Open a fresh agent session in your project folder. Adapt this prompt to your stack.

```text
Use project-foundation to set up a private React task app with TypeScript.
Ask only for missing decisions. Preview the files and project skills
before writing anything. Do not push.
```

The personal install makes Foundation available across folders. Team skills are installed
separately inside each repository. See the [walkthrough](docs/getting-started.md) and
[prompts for existing projects and presets](docs/guides/working-with-agents.md).

### Run the CLI directly

For a terminal interview without an agent, preview from your repository.

```bash
npx github:bhoudebert/project-foundation init --dry-run
```

Review the plan, then repeat without `--dry-run`. For automation, use an
[answers file](docs/cli.md#the-answers-file).

## Choose your path

| You are… | Go to |
| --- | --- |
| **New to this** | [Start here](docs/start-here.md): the idea in plain words, then the [quickstart](docs/getting-started.md) |
| **Choosing agent skills** | [Browse the catalogue](docs/skills.md) and [configure team recommendations](docs/cli.md#skills) |
| **Starting from an existing repository** | [Inspect it and extract a preset](docs/guides/presets.md#start-from-a-project-you-already-like) with evidence from local checks, hooks and CI |
| **Migrating existing projects** | [Review major changes and pending proposals](docs/guides/presets.md#migrate-a-project-across-major-versions) before switching profiles |
| **Different audiences within one team** | [Choose a preset profile](docs/guides/presets.md#choose-a-preset-profile) for internal or open-source projects |
| **Sharing team standards** | [Create, version and reuse a preset](docs/guides/presets.md) |
| **Starting a project** | [Start a new project](docs/guides/new-project.md) |
| **Adding it to an existing repository** | [Compare a preset before adoption and review local differences](docs/guides/existing-repository.md) |
| **Keeping several languages in one repository** | [Set up a monorepo](docs/guides/monorepo.md) |
| **Wondering what your agents will do** | [How your agents will behave](docs/guides/working-with-agents.md) |
| **Someone who reads every sentence** | [Concepts](docs/concepts.md), the [command reference](docs/cli.md), [every generated file](docs/generated-files.md) |

## What you get

About forty files, depending on your answers. [Each one is explained](docs/generated-files.md).

| | |
| --- | --- |
| **Agent rules** | `AGENTS.md` as the single source; `CLAUDE.md` and `GEMINI.md` import it; a short digest for Copilot; per-component files in a monorepo |
| **Workflow** | `CONTRIBUTING.md` with the drawing from need to release, pull request and issue templates, decision records |
| **Enforcement** | tool-neutral shell hooks and the same checks in CI, with one required check, `Quality gate` |
| **Automation** | Dependabot, CodeQL, release-please when you want it |
| **Community files** | `SECURITY`, `SUPPORT`, `CODE_OF_CONDUCT`, `LICENSE`, `ROADMAP` |
| **Options** | a Nix dev shell with direnv; spec-driven development with a drift reviewer |

<details>
<summary>See the files it writes for a Node project</summary>
<p align="center"><img src="docs/images/generated-tree.png" alt="The list of files project-foundation init would create" width="520"></p>
</details>

## Enforced, not advised

An instruction is a request; a hook or a required check is a rule. Hooks can be skipped on one machine, so CI checks the same things,
and GitHub branch protection (which you switch on) is the final rule.

<p align="center"><img src="docs/images/enforcement.svg" alt="Five layers from git hooks to branch protection, and whether each can be skipped" width="860"></p>

An agent is also told to **check the branch before its first edit**: on `main` it branches without asking, on another branch it asks
once, it stages only its own files, opens the pull request and never merges. [How agents behave](docs/guides/working-with-agents.md)

## Kept up to date, without losing your edits

The CLI, skill and website share a [release version](docs/EVOLVING.md#6-release).
The default branch may include changes since the latest tag. Use a commit SHA to
identify an exact build. Presets have their own versions.

`init` records its answers and a fingerprint of every file it wrote. `upgrade` later compares that record, your files and the new
templates: files you did not touch are updated, files you edited are never overwritten, and when both changed the new version lands
next to yours as `<file>.upstream`.

<p align="center"><img src="docs/images/lifecycle.svg" alt="init records the files; upgrade compares three things and updates, keeps or sets aside each file" width="860"></p>

```bash
project-foundation status                            # which version made this; did the templates change since
project-foundation upgrade                           # what differs; nothing is written
project-foundation upgrade --set nix=true --apply    # change a choice, update the files, save the answer
```

## Questions people ask

**Does it overwrite my files?** No. A file that exists is skipped and listed; `.gitignore` only gains lines.
**Do contributors need the skill?** No. The rules, hooks and CI are plain files in the repository.
**Is a model involved?** Not in generating: it is a Node script with no runtime dependencies. Selecting or refreshing a GitHub preset uses Git over HTTPS. Explicit skill installation uses npx.
**Does it change GitHub settings?** No. It lists the commands and you run them.

More in the [site](https://bhoudebert.github.io/project-foundation/) and in [Troubleshooting](docs/troubleshooting.md).

## Contributing

This repository follows the rules it generates. Read [CONTRIBUTING.md](CONTRIBUTING.md), then:

```bash
sh scripts/setup-hooks.sh   # once per clone
npm test                    # the quality gate
```

## Licence

[MIT](LICENSE).
