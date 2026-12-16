# Start here

Start by [installing the skill for Claude Code or Codex](getting-started.md).
Tell your agent what you want to build and review its plan before it writes files.
The same CLI is available directly for scripts and terminal sessions.

## The problem, in one picture

AI coding assistants now work on your code: Claude Code, Codex, Gemini CLI, GitHub Copilot. Each one reads a **different file** to
learn how your project works. Without shared rules, each one guesses: how to name a branch, how to word a commit, whether to run the
tests, whether it may change `main` directly.

![Four coding agents, each reading its own file, all leading to one AGENTS.md](images/one-trail.svg)

**One file holds the rules.** Agents read `AGENTS.md` directly or follow a pointer from their own file.
A versioned preset lets you reuse those conventions in another repository.

## What project-foundation does

The skill guides your agent through four steps. The CLI handles file generation.

1. **Looks** at the repository: which languages it uses, where it lives on GitHub.
2. **Asks** only what it cannot see, such as the project name or whether the repository is private.
3. **Previews** every file it would write. Nothing is written yet.
4. **Writes** the files, and never overwrites one that already exists.

![The questions project-foundation asks, with the answers it proposes](images/init-session.png)

*That is the real output of the command, not a mock-up.*

## What you end up with

| You get | In plain words |
| --- | --- |
| **The rules file** | `AGENTS.md`: how to branch, commit, test and deliver. Every assistant follows it. |
| **Guards on your machine** | small scripts (git hooks) that refuse a badly worded commit, a commit on `main`, or a push to it |
| **Checks on GitHub** | a workflow that runs your tests on every pull request, plus one check, `Quality gate`, that you can make mandatory |
| **Housekeeping** | weekly dependency updates, a security scan, an optional automatic release |
| **Documents** | `CONTRIBUTING.md` with a drawing of the whole workflow, templates for pull requests and issues, a place for design decisions |

About forty files in all, [each one explained](generated-files.md).

## Is it for me?

| If you… | Then |
| --- | --- |
| are starting a new project | run it first: the rules are there from the first commit ([guide](guides/new-project.md)) |
| have a repository with scattered or no rules | add it without losing anything: existing files are never touched ([guide](guides/existing-repository.md)) |
| use more than one AI assistant | this is exactly the case: one rulebook for all of them |
| keep several languages in one repository | it handles that ([guide](guides/monorepo.md)) |
| only want a README template | this is more than you need |
| do not use GitHub | the files assume GitHub (workflows, templates, links) |

## Try a read-only prompt

After [installing the skill](getting-started.md), open an existing repository in a fresh session.

```prompt
Use project-foundation to inspect this repository. Show me which conventions
we already have and what you would add. Do not change any files or settings.
```

See [more prompts](guides/working-with-agents.md) or [run the CLI](getting-started.md#use-the-cli-directly).

## What a default CLI init does

- **Preserves existing files.** One that exists is skipped and listed. `.gitignore` only gains lines it lacks.
- **Leaves Git history and settings alone.** It does not commit, push or touch GitHub; it lists the commands for you to run.
- **Renders locally.** Rendering works offline. A remote preset uses Git when selected or refreshed. No model takes part in writing the files.
- **Records its work.** It records its answers and a fingerprint of every file, so a later `upgrade` can tell your edits from its own.

## Where next

- [Quickstart](getting-started.md): from zero to a repository that follows the rules.
- [How your agents will behave](guides/working-with-agents.md): what the rules make an assistant do.
- [Concepts](concepts.md): why the files are shaped this way.
- [Troubleshooting](troubleshooting.md): the first things that go wrong.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

← [Documentation](./README.md) · [Getting started](./getting-started.md) →
<!-- docs-nav:end -->
