# Changelog

Release Please maintains this changelog and `skills/project-foundation/VERSION` together.

## [0.16.0](https://github.com/bhoudebert/project-foundation/compare/v0.15.0...v0.16.0) (2026-12-16)


### Features

* **site:** make Claude Code and Codex the recommended starting point ([#35](https://github.com/bhoudebert/project-foundation/issues/35)) ([5b81d2d](https://github.com/bhoudebert/project-foundation/commit/5b81d2d372d5172317d0361f57db725e8abf666d))

## [0.15.0](https://github.com/bhoudebert/project-foundation/compare/v0.14.0...v0.15.0) (2026-12-16)


### Features

* **presets:** support local Foundation sync and license defaults ([#32](https://github.com/bhoudebert/project-foundation/issues/32)) ([bce05ef](https://github.com/bhoudebert/project-foundation/commit/bce05ef5d15f2b0447267bdedd45f87f5415768b))

## [0.14.0](https://github.com/bhoudebert/project-foundation/compare/v0.13.0...v0.14.0) (2026-12-15)


### Features

* **init:** group preset choices and document project facts during setup ([#30](https://github.com/bhoudebert/project-foundation/issues/30)) ([6bb254c](https://github.com/bhoudebert/project-foundation/commit/6bb254c09194c1ec854cd7078d24ab6909951523))

## [0.13.0](https://github.com/bhoudebert/project-foundation/compare/v0.12.1...v0.13.0) (2026-12-15)


### Features

* **release:** automate Foundation releases and check stable or main revisions ([#28](https://github.com/bhoudebert/project-foundation/issues/28)) ([02ad675](https://github.com/bhoudebert/project-foundation/commit/02ad6754808abc8fc03922ac7362dde92ce98485))
* **site:** showcase agent instructions, team presets and project skills ([#26](https://github.com/bhoudebert/project-foundation/issues/26)) ([cdbc2b3](https://github.com/bhoudebert/project-foundation/commit/cdbc2b3f7ccbcd27c842d5e637858bc6dbb3ec20))


### Bug Fixes

* **site:** clarify project skills and preset profiles across the site ([#27](https://github.com/bhoudebert/project-foundation/issues/27)) ([6584c23](https://github.com/bhoudebert/project-foundation/commit/6584c23212ec9950de8d11c1fd10694c23451197))

## 0.12.1

- Allow retries of an approved major preset migration when the selected snapshot is unchanged.

## 0.12.0

- Require exact confirmation for major preset changes and support mandatory profile selection.
- Block snapshot changes with unresolved proposals and rebuild merge bases across profiles.
- Flag optional skills and disclosure risks. Distinguish unsupported CodeQL recommendations from disabled checks.

## 0.11.0

- Select a named preset profile with `--preset-profile`. Keep that selection across audits and updates.
- Store only effective preset data. Reject missing profiles and conflicting inherited requirements.

## 0.10.0

- Declare required and recommended answers in a preset. Audit effective values offline and block conflicting writes.
- Existing presets without answer policies keep their behavior.

## 0.9.1

- Compare an unmanaged repository with a preset using read-only audit and skill checks.
- Suggest draft answers, identify OpenSpec and existing hook managers, and flag disclosure of the preset snapshot.
- Prevent duplicate decision numbers and competing hooks. Keep exact path exclusions across audits and upgrades.

## 0.9.0

- Preview and adopt selected modules in existing repositories. Preserve local files through later upgrades.
- Audit file drift, reviewed exceptions, skill policy and optional preset freshness in text or JSON.
- Run an explicit setup and quality command in generic CI jobs. A missing gate still fails visibly.

## 0.8.1

- Report scoped checks, workflow references, hooks and tooling with sources and confidence.
- Guide the invoking agent through a source-backed review before enriching a team preset.

## 0.8.0

- Inspect an existing repository locally with `inspect` or `inspect --json`.
- Preview a reusable preset with `preset extract` even when the source has never used Foundation.
  Keep scripts, project documents and unverified skills out of the draft.

## 0.7.3

- Keep provenance unchanged on repeated upgrades and store verified Markdown bases for future core and preset updates.
- Keep independent edits in conflict proposals and preserve outstanding reviews.
- Include Foundation in `skills doctor` and update its locked project copy with `skills update project-foundation`.

## 0.7.2

- Report the installed Foundation revision from its lock and validate the proposed preset version.
- Offer verified three-way Markdown merges with `upgrade --merge-docs`.
- Preview a missing project copy with `skills add project-foundation`. Exclude agent directories from Python Ruff checks.

## 0.7.1

- Isolate downloads, check project paths with `skills doctor` and support explicit local Claude Code links.
  Add standalone Ponytail, UI UX Pro Max, GDPR and Superpowers verification skills.

## 0.7.0

- Browse a [skill catalogue](docs/skills.md) offline, extend or replace it in presets and projects,
  and preview project installations. Required skills sync only on explicit application.

## 0.6.0

- Create, export, validate, preview and tag shared engineering presets. Reuse an alias or GitHub source
  and keep the resolved version in the project. [Preset guide](docs/guides/presets.md).

## 0.5.0

- Foundation and generated projects use a [Diátaxis](https://diataxis.fr/) documentation index.
  Run `upgrade` to preview the new index and links in an existing project.

## 0.4.0

- `upgrade --set key=value` changes single answers on top of the recorded ones (`upgrade --set nix=true --apply`).
- New documentation: start here, task guides, a glossary, every generated file explained, diagrams and real screenshots, all connected and
  checked, and published on the site with a sidebar and search. A logo, a favicon and a social preview image.

## 0.3.2

- The command is called `project-foundation` (`my-skills` stays as an alias). New site, README and documentation.

## 0.3.1

- Stage only the files of a task: agents never use `git add -A` or `git commit -a`.
- `skill_in_repo` answer: the installed skill is committed with the repository by default, and its updates are changes of their own.
- `init`, `upgrade` and `status` report files git tracks although `.gitignore` ignores them.

## 0.3.0

- Branch before the first edit: the rules tell an agent to check `git branch --show-current`, branch from the default branch without
  asking, and ask once on another branch. Delivering a change is spelled out (commit, push the branch, open the pull request, never merge).
- `pre-commit` refuses a commit on the default branch (the first commit excepted); `pre-push` refuses a push to it. `ALLOW_DEFAULT_BRANCH=1`
  is the exception; `SKIP_PRE_PUSH` no longer lifts the rule.
- The generated date is frozen at `init`, so `upgrade` stops reporting the decision records as changed.

## 0.2.1

- `upgrade --config … --apply` saves the new answers, so the next `upgrade` does not offer to undo them.
- `.gitignore` is enriched on `init` and on `upgrade` (`.direnv/` and `result` with Nix, `.spec-review/` with spec-driven).

## 0.2.0

- `badges` command.

## 0.1.4

- `init` asks whether the repository is private, and keeps CodeQL only where it can run.

## 0.1.3

- CodeQL workflow gets `actions: read`, needed on private repositories.

## 0.1.2

- The skill always asks before generating, and previews before it writes.

## 0.1.1

- Empty commands and an unset layout no longer leave blank lines or a wrong layout sentence in the rules.

## 0.1.0

- First version: `init`, `status`, `upgrade`; `AGENTS.md` with adapters for Claude, Gemini and Copilot; hooks, CI, CodeQL, Dependabot,
  release-please; one project or a monorepo; optional Nix shell and spec-driven module.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./docs/start-here.md) · [Guides](./docs/guides/new-project.md) · [Concepts](./docs/concepts.md) · [Reference](./docs/cli.md) · [Glossary](./docs/glossary.md) · [All pages](./docs/README.md)

← [Roadmap](./ROADMAP.md) · [Security](./SECURITY.md) →
<!-- docs-nav:end -->
