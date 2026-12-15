# Engineering

How `project-foundation` is built, and how to change it.

## Skill inventory

`scripts/lib/catalog.mjs` folds the bundled catalogue, recorded preset and optional project file
into one inventory. A separate policy pass determines selection. Inventory changes do not change
the template hash. The docs builder reads the bundled JSON directly. The installer in `scripts/lib/project-skills.mjs` stages downloads outside
the checkout and imports verified files only. See [ADR 0006](adr/0006-skills.md) and
[ADR 0007](adr/0007-project-skills.md).

## Adoption and audits

`scripts/lib/adoption.mjs` consumes the same rendered plan as init. A separate
list of preserved paths prevents upgrades from taking over project files, including
append-only files. Accepted differences store digests and reasons. Audit compares
the current plan and repository without applying changes. A digest covers bytes,
or the link text for a symbolic link. Exact exclusions filter the plan before adoption, audit and upgrade.
The pre-adoption audit uses an explicit preset without storing it. See
[ADR 0012](adr/0012-adoption.md) and [ADR 0013](adr/0013-preflight.md).

## Local inspection

`scripts/lib/inspect.mjs` collects local evidence separately from the interactive
interview. The CLI exposes the report as text or JSON. Preset extraction takes only
candidate defaults and matching catalogue recommendations into the existing manifest
validator. The findings module matches selected declarations and workflow lines.
Its confidence ratings are for human and agent review only. See [ADR 0010](adr/0010-inspect.md)
and [ADR 0011](adr/0011-inspection-evidence.md).

## Preset resolution

[ADR 0016](adr/0016-safe-migrations.md) adds migration checks before the upgrade write loop.
A source or profile switch rebuilds Markdown bases from verified target content.
Stored answers preserve intent while audit reports effective CodeQL availability.

[ADR 0015](adr/0015-preset-profiles.md) records the selected preset profile alongside
the effective data so offline consumers use the same rules as initialization.

[ADR 0014](adr/0014-answer-policies.md) defines how preset policies compare normalized
answers before writes and during offline audit. Skill policies remain separate.

`scripts/lib/presets.mjs` reads one data file from disk or a tagged Git commit using a temporary
bare repository. No remote working tree is checked out. The planner overlays defaults and renders
approved Markdown replacements before hashing. Provenance separates explicit overrides from
effective answers so inherited defaults can change. See [ADR 0005](adr/0005-presets.md).

## Overview

A command (`skills/project-foundation/scripts/foundation.mjs`) turns an answers file into files. It does four things and nothing
else: it **looks** (stacks, git remote), **asks** (an interview that builds the answers), **renders** (templates plus the answers)
and **records** (what it wrote, with hashes, so a later `upgrade` can tell a template change from your edit). It is also an agent
skill: `SKILL.md` tells an agent how to drive the same command.

```mermaid
flowchart TD
  A["answers (interview or --config)"] --> B["loadVariables: profile defaults, component variables, derived blocks"]
  B --> C["plan: manifest entries x variables = files in memory"]
  C --> D["init: write, skip, merge .gitignore, never overwrite"]
  D --> E[".project-foundation.json"]
  E --> F["upgrade: plan again, compare hashes"]
  C --> F
```

## Layout

```
skills/project-foundation/
  SKILL.md                 what an agent reads when the skill triggers
  VERSION                  the version recorded in every repository it generates
  scripts/foundation.mjs   the command: init, status, upgrade, badges, list, version
  scripts/lib/render.mjs   the template engine
  scripts/lib/answers.mjs  answers to variables, and the blocks of text built from the components (derive)
  scripts/lib/interview.mjs  detection and the questions
  scripts/lib/releases.mjs  stable tag and main revision selection for the Foundation skill
  scripts/lib/badges.mjs   README badges
  assets/profiles.json     the stacks: commands, tool names, ecosystems, release types
  assets/manifest.json     which template becomes which file, in which module, under which condition
  assets/templates/        the templates (spec-driven/scripts is vendored code, copied raw)
  references/              documents an agent loads when it needs detail
tests/                     renders every stack, a monorepo, the options, upgrade and the command line
site/                      the site; scripts/build-site.mjs builds it from the real tool
```

## Template syntax

`@@name@@` is a variable; an unknown name is an error. `@@#if name@@ … @@/if@@` and `@@#unless name@@ … @@/unless@@` are blocks, nestable;
a tag alone on its line removes the line. The delimiters were chosen so that GitHub Actions' `${{ }}` and shell's `[[ ]]` need no
escaping. A removed block can leave blank lines; the renderer collapses three newlines to two, and a test fails on a heading or table
that touches the text before it.

## Components

A single project is a monorepo with one component at the root, so there is one code path. A manifest entry with
`"for_each": "component"` is rendered once per component, with the component's variables over the root's. Blocks of text built from
all components (`components_table`, `ci_jobs`, `dependabot_updates`, `codeql_matrix`, `release_packages_json`, `quality_functions`, …)
are made in `derive()`: when a root file lists the components, add the block there, not as a loop in a template.

## Provenance

`init` writes `.project-foundation.json`: skill version, source commit (when the skill runs from a git checkout), a hash of the
templates, the answers (with the date, frozen), and a SHA-256 per generated file. `upgrade` renders again with the recorded answers
and sorts each file by comparing three hashes: recorded, current, new. `.gitignore` and `.env.example` are merged, never hashed.

## Tests

```bash
npm test                                   # the quality gate
YAML_NODE_PATH=/path/to/node_modules npm test   # also parses the generated workflows (needs the `yaml` package)
```

They render every profile with and without spec-driven, a five-stack monorepo and the Nix shell; check that nothing is left
unrendered, that JSON and shell scripts parse, that the Markdown is tidy, that the agent files fit their limits (Codex 32 KiB, Copilot
4,000 characters) and that links between generated files resolve; run the commit check against accepted and rejected messages; and run
the hooks and `quality.sh` in real git repositories.

## The site

`node scripts/build-site.mjs` runs the engine and the generated hooks in a throwaway repository and puts what they print on the page:
the file tree and counts behind each switch (computed for all 32 combinations), a refused commit, a refused message and a refused push. It fails when
two numbers on the page disagree. The agent examples come from those generated files.
`site/src/profiles.mjs` resolves a sample local team preset for three profiles and renders its effective policies, skills
and file counts. Switching views in the browser never runs commands or contacts a provider. `.github/workflows/pages.yml` builds and publishes it.

## The documentation

The Markdown is the source, and it is one connected guide:

- `docs/nav.json` lists the pages in reading order. `node scripts/docs.mjs write` writes, at the end of each listed page, a generated block
  (documentation links, previous and next), and builds `docs/generated-files.md` from the manifest and `assets/descriptions.json`, so a file
  the tool writes cannot go undocumented.
- `node scripts/docs.mjs check` (part of `npm test`) fails when those are out of date, or when a link, an anchor or an image in any
  Markdown file does not resolve.
- `scripts/build-docs-site.mjs` renders the same pages on the site (sidebar, "on this page", search, previous and next) with `marked`,
  the one dev dependency, used only by the site build.
- `scripts/build-images.mjs` renders the real output of the tool to PNG for the docs (needs Chromium; the PNGs are committed). The three
  diagrams and the logo are hand-written SVG in `docs/images/`.

After editing a page, run `npm run docs`.

## Changing something

1. Edit the template, and `profiles.json` or `manifest.json` if the set of files or commands changes.
2. Run `npm test`.
3. If a rule changes, change it in every place that states it, in one commit.
4. Choose the PR title for the intended version change. [Release Please](EVOLVING.md#6-release) handles the bump.

The root release manifest tracks the released version. The simple strategy writes
`skills/project-foundation/VERSION`, shared by the standalone CLI and site build.
Explicit JSON paths update the root npm package and lockfile, leaving dependencies unchanged.
The version in `.project-foundation.json` records the generator used on this repository.
It remains historical. See [ADR 0017](adr/0017-release-please.md).

## Key decisions

- [0001](adr/0001-record-architecture-decisions.md) Record architecture decisions
- [0002](adr/0002-conventional-commits-and-automated-releases.md) Conventional Commits and automated releases
- [0003](adr/0003-one-agent-instruction-file.md) One agent instruction file for every agent

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

← [The optional spec-driven module](../skills/project-foundation/references/spec-driven.md) · [How this project evolves](./EVOLVING.md) →
<!-- docs-nav:end -->
## Preset upgrade provenance

An installed project copy reads its upstream commit from the Foundation entry in
`skills-lock.json`. Without a matching commit, the revision is unknown. A source
checkout can report its own HEAD. Core and preset Markdown merges verify the stored
generated text against the recorded digest. Older projects can use a verified
reconstruction. The incoming template becomes the next base after a clean merge.
See [ADR 0008](adr/0008-preset-merge.md) and [ADR 0009](adr/0009-upgrade-bases.md).
