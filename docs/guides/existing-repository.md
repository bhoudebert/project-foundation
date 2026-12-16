# Add it to a repository you already have

**Use this when** the repository has history, files and maybe its own CONTRIBUTING, CI or hooks. You want the shared rules without
losing anything.

**[Ask your agent](../getting-started.md)**

```prompt
Use project-foundation to inspect this repository. Identify the existing
hooks, CI and agent rules. Propose the smallest useful set of modules.
List conflicts and files you would preserve. Make no changes.
```

## Check an organization preset before adoption

From an unmanaged repository, compare a local preset without writing files.

```sh
project-foundation inspect --answers
project-foundation audit --preset ../standards --json
project-foundation skills check --preset ../standards
```

A provisional audit exits 1 even if all the estimated paths exist. Complete the draft
in a separate answers file and repeat with `--config ../answers.json` for precise results.
A plain skill check without a recorded preset cannot verify organization rules.

Review the preset before applying it to a public repository. Foundation stores its
entire snapshot and source in the project record. A private GitHub source still exposes
the snapshot to readers of the project. Local sources also record an absolute path.
Use a preset approved for the audience or stop at the read-only comparison.

If an ADR number already exists, review the decision and exclude the proposed seed.
For example, preview this selection before adding `--apply`.

```sh
project-foundation adopt --preset ../standards --config ../answers.json --modules decisions \
  --exclude docs/adr/0002-conventional-commits-and-automated-releases.md
```

Repeat `--exclude` for each path. Foundation omits the corresponding seed links in
its generated decision index and engineering page. Review other references manually.
Use exclusions for paths you want to leave unmanaged. Use accepted exceptions
for files that should be reviewed again when their contents change.

Keep your current hook manager by omitting the hooks module. If you need only its
CI scripts, exclude each competing hook and `scripts/setup-hooks.sh` during adoption.
Check dependencies before excluding files. No Git settings are changed.

## Adopt a few modules at a time

Start on a dedicated branch in an existing repository. Inspect it and preview
the likely changes. Use `list` to see module names.

```sh
project-foundation inspect
project-foundation list
project-foundation adopt --modules agent-instructions,decisions
```

For a precise preview, provide the real project identity and reviewed commands.
Here is an example `answers.json` for a project that already uses Make.

```json
{
  "profile": "other",
  "project_name": "Billing",
  "project_slug": "billing",
  "owner": "example",
  "repo": "billing",
  "description": "Invoice processing",
  "quality_cmd": "make check"
}
```

Review the command before using it. It may run in generated hooks and CI.
For a team preset, add `--preset ../standards` to both commands on first adoption.

```sh
project-foundation adopt --config answers.json --modules agent-instructions,decisions
project-foundation adopt --config answers.json --modules agent-instructions,decisions --apply
project-foundation audit
```

Review the Git diff and the new `.project-foundation.json`. Existing files stay
project-owned, even when identical to the template. An existing AGENTS.md will
not gain new team instructions automatically. Compare it with the preset, merge
the relevant rules manually or document a deliberate exception. For example,
if AGENTS.md differs and the team has reviewed the local policy, run:

```sh
project-foundation adopt --modules agent-instructions --accept 'AGENTS.md=Reviewed local policy' --apply
project-foundation audit --json
```

An exception expires when either the local content or the expected template
changes. Missing files and skill violations need separate attention. Use
`skills sync` to preview required installations. With a recorded preset,
`audit --check-remote` checks for new versions. Ordinary audits work offline.

To add CI later, preview `adopt --modules ci,hooks` and repeat with `--apply`.
Generated CI uses the commit check scripts from hooks. Review the workflows
before pushing. Adoption leaves Git settings alone. The community module
only generates a license if you explicitly select MIT. Use `upgrade` for
subsequent template or configuration changes.

## Alternative workflow with init

For the full initial setup, follow the steps below. Repositories already
created with init can use audit and upgrade directly.

## What is guaranteed

- An existing file is **never overwritten**. It is skipped and listed, so you can merge by hand.
- `.gitignore` only **gains** the lines it lacks. Your lines stay where they are.
- Your README is never replaced.
- Nothing is committed. You review everything with `git status` and `git diff` first.

## 1. Work on a branch

```bash
git switch main && git pull
git switch -c chore/project-foundation
```

The rules this project installs ask every agent to branch before editing; do the same.

## 2. Preview, and read the skipped list

```bash
npx github:bhoudebert/project-foundation init --dry-run
```

Three lists matter:

| List | Meaning |
| --- | --- |
| **would be created** | new files |
| **would be merged into** | `.gitignore` (and `.env.example` with spec-driven): lines are appended |
| **already exist and were left alone** | your files. Decide what to do with each one after the run |

## 3. Generate

```bash
npx github:bhoudebert/project-foundation init
```

It detects your stacks from your manifests (`package.json`, `Cargo.toml`, `pom.xml`, `build.gradle`, `pyproject.toml`, `go.mod`) and
your owner and repository from `git remote`. If it finds stacks in several folders, it treats the repository as a
[monorepo](monorepo.md) and asks you to name each component.

## 4. Reconcile the files it left alone

For each skipped file, compare it with what the templates would give you: copy the template's content (in a scratch repository, or from
the [file list](../generated-files.md)) and merge what you want. Typical cases:

- **Your `README.md`**: keep it. Add the badges with `project-foundation badges --apply` if you like.
- **Your CI workflow**: keep yours, or replace it with the generated `ci.yml` (one job per component and one required check,
  `Quality gate`). Re-run with `--force` only on a file you have not changed.
- **Your hooks** (husky, lefthook, a `pre-commit` config): the generated hooks live in `.githooks/` and are installed by
  `sh scripts/setup-hooks.sh`, which sets `core.hooksPath`. Choose one mechanism; do not run both.

## 5. Make the gate real

The gate is the one command CI and the pre-push hook run. For an existing project it is probably a script you already have. If the
generated command does not fit, set the right one:

```bash
project-foundation upgrade --set quality_cmd="make check"           # preview
project-foundation upgrade --set quality_cmd="make check" --apply   # write, and save the answer
```

(See [change a choice later](keep-up-to-date.md#change-a-choice-later).)

## 6. Check what git tracks

```bash
project-foundation status
```

It tells you if git tracks files that `.gitignore` ignores (a committed `.direnv/`, `.spec-review/`, build output) and gives the
`git rm --cached` command to stop tracking them.

## 7. Commit, push, open the pull request

```bash
sh scripts/setup-hooks.sh
git add -A
git commit -m "chore: bootstrap project foundation"
git push -u origin chore/project-foundation
```

Then [protect main](github-setup.md).

## If something goes wrong

- **The gate fails**: expected until the project's own commands match; see [Troubleshooting](../troubleshooting.md).
- **A tool "is not found" in the pre-push hook**: the hook runs in git's environment; enter your dev shell or virtualenv first.
- **You want to undo it**: delete the files listed in `.project-foundation.json`. Nothing else was changed.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](../start-here.md) · [Guides](./new-project.md) · [Concepts](../concepts.md) · [Reference](../cli.md) · [Glossary](../glossary.md) · [All pages](../README.md)

← [Share engineering conventions with a preset](./presets.md) · [Set up a monorepo with several stacks](./monorepo.md) →
<!-- docs-nav:end -->
