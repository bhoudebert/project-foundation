# Getting started

Set up a small task app with Claude Code or Codex. You will review a plan, run a test and
leave the repository ready for a teammate. For a repository with history, start with
[read-only inspection](guides/existing-repository.md). For shell automation, jump to
[the CLI path](#use-the-cli-directly).

## 1. Install the skill once

You need Git, Node 22 or later with npm, and an agent with terminal access in the same environment.
For your personal machine, choose **one** command below. Review the installer’s source and
destination before accepting. The example pins [v0.15.0](https://github.com/bhoudebert/project-foundation/releases/tag/v0.15.0).
You can substitute a newer [published tag](https://github.com/bhoudebert/project-foundation/releases).

**Claude Code**

```bash
npx skills@1.11.0 add bhoudebert/project-foundation@v0.15.0 --skill project-foundation --agent claude-code --global
```

**Codex**

```bash
npx skills@1.11.0 add bhoudebert/project-foundation@v0.15.0 --skill project-foundation --agent codex --global
```

**What changes on your machine?** `--global` installs the Foundation skill for your user
account across projects. Claude Code uses `~/.claude/skills/` and Codex uses
`~/.agents/skills/` by default. This does not install a global `project-foundation`
shell command or the skills listed by a team preset. A remote agent needs access to its
own copy in its execution environment.

**Prefer one repository?** Run the same command from its root without `--global`.
Review the skill directory and `skills-lock.json` before committing. For a shared
Codex and Claude setup, see [project skills](guides/working-with-agents.md#share-project-skills).

## 2. Open a fresh agent session

Open a new project folder in Claude Code or Codex. Paste the following prompt.

```prompt
Use project-foundation to set up a private React task app with TypeScript.
Ask only for missing decisions. Preview the files and project skills
before writing anything. Do not push.
```

Expect a summary of the detected stack, missing repository details and proposed files.
Look for `AGENTS.md`, the workflow files and a quality command. An empty folder has
no application yet. Ask for a runnable example when you approve the plan.

## 3. Approve and verify

After reviewing the scope, continue in the same session.

```prompt
Apply the plan we reviewed. Add a minimal task list and a test for adding
a task. Run the quality gate. Document the result and show me the diff.
Keep all project skills local. Do not push or change GitHub settings.
```

Check the reported test result, the working tree and `.project-foundation.json`.
If you requested a preset, verify its source and version in that file. Keep the record
with the project so a future session can reuse it. Ask the agent to explain any failed
or skipped checks. You can now [work with your agent](guides/working-with-agents.md)
or [configure GitHub](guides/github-setup.md).

## Use the CLI directly

Skip this path if the agent already initialized your repository. For a terminal interview
use Git and Node 22+. The optional GitHub CLI can detect visibility when logged in.
Run the preview first. Review the file list before running the second command.

```bash
npx github:bhoudebert/project-foundation init --dry-run
npx github:bhoudebert/project-foundation init
```

To keep `project-foundation` on your shell PATH, run `npm link` in a trusted clone.
This separate developer option changes your npm environment.

It looks first: the stacks (a `package.json`, `Cargo.toml`, `pom.xml`, `build.gradle`, `pyproject.toml` or `go.mod`, at the root or
in component folders), your git remote and, with `gh`, whether the repository is public. Then it asks only the rest:

| Question | Why it matters |
| --- | --- |
| Project name, description, owner, repository | the documents and the CI links |
| Is the repository private? | CodeQL is free on a public repository and needs the paid GitHub Code Security on a private one |
| A Nix dev shell? | adds `flake.nix` and `.envrc` |
| Release automation? | release-please opens the release pull request |
| Spec-driven development? | adds `openspec/` and a reviewer that checks specs against code (TypeScript layouts) |
| Should agents open pull requests themselves? | the rules either say "push the branch and run `gh pr create`" or "stop after the commit" |
| Commit the installed skill into the repository? | every contributor gets the skill, and its updates are changes of their own |
| Forbid attribution trailers? | the commit hook rejects `Co-authored-by` and "Generated with" lines |

It prints your answers and asks to confirm before writing. Pass `--config answers.json` to skip the questions
([the answers file](cli.md#the-answers-file)).

## 4. Make the gate real

The generated CI and the pre-push hook run one command, your **quality gate**: `npm run quality`, `./mvnw -B verify`,
`cargo clippy …`, `ruff check . && pytest`, `go vet ./… && go test ./…`. In an empty repository none of that exists yet, so right
after `init` the gate fails, and so does the pre-push hook. That is correct. Give the project its manifest and a first test
([a minimal manifest for each stack](../skills/project-foundation/references/stacks.md)), or skip the hook once with
`SKIP_PRE_PUSH=1 git push`.

## 5. Finish the documents

Every `<!-- … -->` comment in the generated Markdown asks for something only you know: the product status, what a newcomer gets
wrong in this codebase, what the software reaches. Fill the ones you can answer. `grep -rn "<!--" --include="*.md" .` lists them.
A few are meant to stay: the Claude-only and Gemini-only notes under the import line, and the hints in the pull request template.

## 6. Install the hooks, and commit

```bash
sh scripts/setup-hooks.sh
git switch -c chore/project-foundation
git status --short
git add AGENTS.md .project-foundation.json
# Stage the remaining reviewed files by name before committing.
git commit -m "chore: bootstrap project foundation"
```

Commit `.project-foundation.json`: it is what lets `upgrade` tell a change in the templates from your own edit. Open the pull request.

## 7. What only you can change on GitHub

`init` writes files only. These are yours to set, and the commands are in
[`references/github-settings.md`](../skills/project-foundation/references/github-settings.md):

- Branch protection on the default branch, with `Quality gate` and `conventional-title` as required checks.
- Squash merging only, with the pull request title as the commit title.
- Permission for GitHub Actions to create release pull requests if you use release-please.
- Code scanning: use the generated `codeql.yml`, and do not also enable "default setup".

Some of this depends on your plan: on a private repository, branch protection needs a paid plan and CodeQL needs GitHub Code Security.

## Next

[Concepts](concepts.md) explains why the files are shaped this way. [Troubleshooting](troubleshooting.md) covers the first things
that go wrong.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

← [Start here](./start-here.md) · [Start a new project](./guides/new-project.md) →
<!-- docs-nav:end -->
