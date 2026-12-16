# Documentation

![project-foundation](images/logo.svg)

`project-foundation` gives a repository one rules file that every coding agent follows, git hooks and CI that enforce it, and the
documents that explain it. Choose the question you need answered.

| Your question | Start here |
| --- | --- |
| How do I install Foundation across projects? | [Choose Claude Code or Codex](getting-started.md#1-install-the-skill-once) |
| What can I ask my agent? | [Copy a prompt for your repository](guides/working-with-agents.md) |
| How can I try this for the first time? | **Tutorial** · [Set up your first repository](getting-started.md) |
| How do I get a specific task done? | **How-to guides** · [Choose a task](#how-to-guides) |
| What does this option do? | **Reference** · [Commands and defaults](cli.md) and [generated files](generated-files.md) |
| Why does it work this way? | **Explanation** · [Start here](start-here.md) and [concepts](concepts.md) |

## How-to guides

| Guide | Use it when |
| --- | --- |
| [Organise project documentation](guides/documentation.md) | you need a first index or want to improve existing pages |
| [Share a preset](guides/presets.md) | teams need common defaults and agent instructions |
| [Start a new project](guides/new-project.md) | the repository is empty, or nearly |
| [Add it to a repository you already have](guides/existing-repository.md) | there is history, and you must lose nothing |
| [Set up a monorepo](guides/monorepo.md) | one repository, several languages |
| [Keep it up to date](guides/keep-up-to-date.md) | a new version is out, or you want to change a choice |
| [Work with Foundation in chat](guides/working-with-agents.md) | you want prompts and a guide to agent permissions |
| [Protect main on GitHub](guides/github-setup.md) | you want the rules to be binding, not advised |

## Explanation

- [Concepts](concepts.md): one rulebook, enforcement in git and CI, branch before the first edit, provenance and upgrades, monorepos.
- [Engineering](ENGINEERING.md): how the engine is built, and how to change a template.
- [Decision records](adr/README.md): why the project is shaped this way.

## Reference

- [Skill catalogue](skills.md) · Browse the bundled selection and review its sources.

- [Command reference](cli.md): every command, option, answer and environment variable.
- [Every generated file](generated-files.md): what each one is, and when it appears.
- [Glossary](glossary.md): plain definitions of the words used.
- [Troubleshooting](troubleshooting.md): the problems people actually hit.
- The stack-by-stack notes: [stacks](../skills/project-foundation/references/stacks.md),
  [GitHub settings](../skills/project-foundation/references/github-settings.md),
  [what each agent reads](../skills/project-foundation/references/agent-instructions.md).

## Contribute

[Contributing](../CONTRIBUTING.md), the [roadmap](../ROADMAP.md), the [changelog](../CHANGELOG.md), and the
[workflow this repository follows](EVOLVING.md).

The same pages are published, with search and a sidebar, at **<https://bhoudebert.github.io/project-foundation/docs/>**.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

[Start here](./start-here.md) →
<!-- docs-nav:end -->
