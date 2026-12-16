# Command reference

Prefer chat? [Install the Foundation skill](getting-started.md) or [choose a prompt](guides/working-with-agents.md).

```
project-foundation <command> [options]
```

`my-skills` is an alias of the same command. Every command works on the current folder, or on `--target <folder>`. Without
installing anything: `npx github:bhoudebert/project-foundation <command>`. From a clone: `node skills/project-foundation/scripts/foundation.mjs <command>`.

## Preset profiles

Use `--preset-profile NAME` with `preset preview`, `preset switch SOURCE` or an explicit
`--preset SOURCE` on init, adopt, pre-adoption audit, skills check or skills doctor.
Omitting the flag on initial selection uses the base unless `profile_required` is true.
This optional top-level boolean requires at least one named profile when true.
Validation and release still operate on the whole preset. Refresh retains the recorded name
and fails if it disappears. Audit JSON exposes `presetProfile`. The language answer `profile` stays independent.

In `foundation.json`, `profiles` maps names to one-level objects. Names start with an ASCII letter or digit
and allow up to 80 additional letters, digits, underscores or hyphens.
Profile defaults and templates override base entries by key. Project answers still override defaults.
Instructions append. Skill lists combine by policy. Answer rules may add constraints but cannot
contradict inherited rules. Define the catalogue at the base. Validation checks every profile.
See [a working example](guides/presets.md#choose-a-preset-profile).

## Preset migration safeguards

An upgrade or switch across major versions of the same named preset requires
`--accept-major X.Y.Z` with `--apply`. The value must match the exact target version.
Repeating the command with the same confirmation is allowed when the recorded preset snapshot
is identical. A different profile or edited snapshot cannot reuse that confirmation at the same
version. Unresolved proposals still return exit code 1.
Preview first without either flag. A change to the recorded snapshot is blocked while
a managed file has an adjacent `.upstream` proposal. See [migration steps](guides/presets.md#migrate-a-project-across-major-versions).

Audit JSON reports `effectiveCodeql` separately from the requested value. An unsupported
stack makes a positive recommendation inapplicable. Required rules remain binding.
Audit and skill checks advise reviewing optional or excluded skills with local files
or lock entries, including unrelated optional installations. These notices do not fail checks.
Forbidden skills and changed sources still fail. Disclosure notes identify local source paths
and potentially private GitHub names without looking up repository visibility.

## Preset answer policies

The optional `policies` object in `foundation.json` accepts `required` and `recommended` maps.
Each accepts boolean `release_please`, `codeql`, `dependabot`, `spec_driven`, `no_attribution`,
`nix`, `agent_opens_prs`, `skill_in_repo`, positive integer `header_max` and `body_max`,
and string `default_branch`. Each key may appear at one level and must agree with any preset default.
A mismatch in effective answers appears in audit JSON under `violations` (exit 1) or `notes` (advisory).
Required mismatches stop init, adoption writes, preset switches and upgrades.
Preset validation checks the schema. Preview reports mismatches for the example or supplied configuration.
See [the example](guides/presets.md#set-required-and-recommended-answers).

## Skills

Browse the [bundled catalogue](skills.md) without a project. Inside a repository, Foundation
reads its recorded preset and optional `foundation.skills.json` at the project root.
The same two fields are allowed at the top level of a preset's `foundation.json`.

```json
{
  "catalog": {
    "mode": "extend",
    "exclude": ["pdf"],
    "skills": {
      "frontend-design": { "source": "acme/design", "skill": "frontend-design" },
      "erp": { "source": "acme/internal-skills", "skill": "erp" }
    }
  },
  "skills": {
    "required": ["erp"],
    "recommended": ["frontend-design"],
    "excluded": ["systematic-debugging"],
    "forbidden": ["webapp-testing"]
  }
}
```

This example replaces the design source and adds ERP. Substitute your own repositories.
Omit either field when you only need inventory or policy. IDs use lowercase letters, digits,
underscores and hyphens. The provider accepts GitHub `owner/repo`, with a compatible standalone SKILL.md. The temporary home can limit access to
private repositories that rely on credentials in a personal Git configuration. Add `ref` with a full 40-character commit for reproducible selection.
An unpinned definition follows the repository on first install. Commit `skills-lock.json` to
share the resolved revision. Keep credentials out of configuration.

| Command | Result |
| --- | --- |
| `skills doctor` | Report project copies and Claude link state. Does not inspect personal skills or plugins. |
| `skills catalog` or `skills list` | Show effective IDs, policy, origin, source and local state. |
| `skills info <id>` | Inspect an entry, including which layer it replaced. |
| `skills check [--preset <source>]` | Report the active policy and required count. Exit 1 for missing required skills, source changes or forbidden installations. Before a preset is recorded, check an explicit preset without saving it. The same option works with `skills doctor`. |
| `skills add <id> ...` | Preview specific installations. |
| `skills add project-foundation [--channel stable\|main]` | Restore a missing copy at its locked commit or resolve stable for a new installation. An explicit channel overrides the restore pin. This reserved ID stays outside catalogue policy. |
| `skills update project-foundation [--channel stable\|main]` | Resolve the highest stable vX.Y.Z tag by default or explicitly select main and preview the revision for a clean, locked project installation. With `--apply`, verify the resolved commit before replacement. |
| `skills sync` | Preview required skills plus a repository copy when `install_foundation` is true. |

Use `--target <project>` to select a repository. Only `add`, `update` and `sync` with `--apply` install skills.
Use the Git repository root. Foundation stages each named skill with `npx --yes skills@1.11.0 add`
in a temporary workspace with a temporary home. It verifies the source, requested commit and
content hash before importing that skill directory and merging its version 2 lock entry.
The download uses the network. Review each source as code with agent permissions.
A changed source, upstream name or pinned revision needs the exact `--accept-source` argument
shown in the preview. Review the diff before committing. A provider failure can leave earlier
installs in place. Check the lock and rerun the preview. Restore a missing optional entry with `skills add <id> --apply`.

### Project agent paths

The default destination is `.agents/skills/<id>`. Codex, Gemini CLI and GitHub Copilot
share it. The provider uses its Codex layout inside the temporary workspace to obtain this
directory. This does not install Codex. The optional `--agent` values are `codex`, `gemini-cli`,
`github-copilot` and `claude-code`. Selecting a shared path does not limit discovery to one agent.

```sh
project-foundation skills doctor
project-foundation skills add ponytail --agent claude-code
project-foundation skills add ponytail --agent claude-code --apply
```

For Claude Code this adds a relative link under `.claude/skills/` to the same repository copy.
An existing managed copy can be linked without a download. The filesystem must support symlinks.
Review any occupied path yourself. The flag also works with `skills sync`. Foundation never
installs global skills or plugins. A shared file path does not guarantee that an agent supports
every tool, dependency or instruction mentioned in the skill.

### Inheritance and policy

- Foundation supplies available skills. A preset and then a project extend the inventory by default.
  Each redefinition replaces a whole entry. `catalog.exclude` removes inherited IDs.
  `"mode": "replace"` starts that layer with an empty inventory.
- Policies accumulate independently. `required` joins sync, `recommended` appears during setup,
  `excluded` hides a suggestion while allowing explicit add, and `forbidden` blocks installation
  by ID through Foundation. Replacing the inventory cannot redirect or discard a required skill.
- `init`, `status` and `upgrade` report policy without installing. Status also returns 1 for skill drift.
  Removing an entry never uninstalls files. Review obsolete installations separately. Enforcement
  covers project IDs managed through Foundation. Global installations and other installers are outside its scope.

## Adoption and audit

Both commands accept `--target <directory>` and `--json`. See the
[existing repository guide](guides/existing-repository.md) for a worked example.

| Command or flag | Behavior |
| --- | --- |
| `adopt` | Preview a repository without Foundation metadata or extend one previously adopted. No writes by default. |
| `--preset <source>` | Resolve a team preset on first adoption. A remote source requires network access. |
| `--config <answers.json>` | Use init answers. Required on first apply. Without it the initial preview estimates paths with placeholder identity and a provisional profile. |
| `--modules <names>` | Comma-separated enabled modules from `list`. Required on apply. Later selections extend the recorded scope. |
| `--exclude <path>` | Repeatable on adopt for exact generated paths of a newly selected module. Exclusions persist across adopt, audit and upgrade. No glob expansion. |
| `--accept 'path=reason'` | Repeatable on adopt. Record a file exception only on apply. Use a public reason suitable for Git. |
| `--apply` | Create absent files in newly selected modules and save provenance. No automatic skill installation or hook activation. |
| `audit` | Read-only comparison against the installed templates, recorded answers and saved preset. Also works on projects created by init. |
| `audit --preset <source> [--config <file>] [--modules <list>]` | Compare an unmanaged repository without writing. Without config, the comparison is provisional and exits 1. After adoption use the recorded scope. |
| `audit --check-remote` | Explicitly check the saved preset source for changes. Requires a recorded preset. |

The JSON fields `preflight` and `provisional` distinguish pre-adoption checks and inferred
answers. Inferred previews include `suggestedAnswers`. The `excluded` list reports paths
outside management. New ADRs with occupied numbers and competing hook installations block apply.

Audit exits 0 for no actionable findings, 1 for differences and 2 for command errors.
`review`, `missing`, `required` and `violations` describe actionable findings. These
include pending merges, changed core templates, source drift and forbidden skills.
`match`, `accepted`, `recommended` and overridden preset keys are informational.
A preserved file can also appear under review. Link exceptions cover the pointer only.
The report does not verify link targets, execute checks or inspect remote branch settings.
Preview and apply report their actions separately from audit status.
A locally customized document can trigger exit 1 for review even with no violations.
Missing recommendations alone do not contribute. The text summary counts causes and `--json` lists the paths.

## Repository inspection

`inspect [--target <directory>] [--json | --answers]` reads the local working tree. The default
directory is the current one. It runs no project commands and makes no network calls.

| Report field | Meaning |
| --- | --- |
| `managed`, `stacks` | Presence of Foundation metadata and profile hints from manifests up to three levels down |
| `hookManagers` | Configuration or package hints for simple-git-hooks, Husky, Lefthook or pre-commit. Presence does not establish activation. |
| `checks`, `review` | Root check candidates and files for manual review |
| `findings` | Scoped observations with kind, value, file, optional line, confidence and reason. A matching root script or target can also include a workflow location in `corroboratedBy`. |
| `defaults`, `evidence` | Candidate preset settings and the relative file supporting each one |
| `recommended` | Installed catalogue skills matching the bundled source, name and pinned commit in a v2 lock |
| `warnings` | Skipped oversized inputs, malformed JSON or a truncated workflow scan |

`--answers` prints only a draft JSON configuration. Fill in null fields and check
the identity, component names, stack and command before use. An OpenSpec directory
suggests spec-driven mode for a single Node project. This hint stays out of preset extraction.

A scope of `.` means the root. Component checks use relative directories. A workflow with
working-directory settings has unknown scope (`null`). Review its directory hints separately.
The scanner looks for common checks in package scripts, Makefiles and Justfiles up to three
levels deep. It recognizes selected literal workflow commands, Git hooks and tool configuration
files. It does not evaluate expressions, follow reusable workflows or verify that hooks run.

High confidence indicates an explicit setting or a root check also referenced in CI.
Medium indicates a declaration or file presence. Low indicates a textual hint.
Confidence describes the observation. Decide separately whether the rule belongs on the team.

Defaults can come from the loose origin HEAD ref, a Nix flake, Dependabot configuration,
CodeQL init and release-please action references, a locked repository copy of Foundation,
and enforced Commitlint header and body limits in JSON. Workflow matching is textual.
The scanner checks the first 100 conventional YAML filenames in sorted order, skips
symlinks and limits file reads to 512 KiB each. Review the results. Absence of evidence
leaves a setting unspecified and the normal Foundation defaults still apply.

`preset extract <name> --from <directory> --target <directory> [--apply]` previews
a version 1.0.0 manifest. Only defaults and recommendations transfer. With `--apply`
it creates a new `foundation.json` outside the source and refuses to replace an existing
file. It does not initialize Git, publish a tag or install skills. Use
[the preset guide](guides/presets.md) for a complete example.

## Presets

[Share a preset](guides/presets.md) for a complete example. A source is a directory
(`./path`, `../path` or absolute), `github:owner/repository` or a registered alias.
Append `@X.Y.Z` to select an exact Git tag `vX.Y.Z`. Tagged sources use the highest stable tag
by default. Untagged local directories use the working file.

| Command | Effect |
| --- | --- |
| `preset init [name]` | Create foundation.json. Use `--yes` for defaults or answer the terminal questions. |
| `preset export [name] --from <project>` | Preview reusable recorded settings. Add `--apply` to write. |
| `preset validate`, `preset preview` | Render a sample Node project or supply `--config <answers.json>`. Preview prints paths, agent rules and custom pages. |
| `preset release [major\|minor\|patch]` | Preview a local Git release. With `--apply`, tag the current version or commit and tag a bump. |
| `preset add <alias> <source> [--org <owner>]` | Register a source locally and optionally suggest it during interactive init. |
| `preset list` | Show aliases and organization associations under `PROJECT_FOUNDATION_HOME` (default `~/.config/project-foundation`). |
| `init --preset <source>` | Resolve once and record the snapshot and project overrides. |
| `preset switch <source>` | Preview attaching or replacing the preset. Add `--apply` to write. |
| `status --check-remote` | Compare the stored snapshot with the latest version at its source. |
| `upgrade --check-remote` | Refresh the preset alongside core templates. |
| `upgrade --merge-docs` | Attempt a Git three-way merge for managed Markdown using verified core or preset bases. Combine with a refresh flag to fetch a new preset. Preview unless `--apply` is set. |
| `upgrade --preset-only` | Refresh only the preset. Core templates must already be current, as for switch. |
| `upgrade --core-only` | Use the recorded preset offline, the default. |

Use `--target` for the preset directory during authoring and the project directory during consumption.
Upgrades preview unless given `--apply`. Explicit project settings win over preset defaults, which
win over built-in defaults. Passing `--config` replaces project answers. Use `--set` for a single change.

In `foundation.json`, supply a simple `name`, a stable `version` and a `defaults` object.
Supported defaults are `default_branch`, positive integer `header_max` and `body_max`, and booleans
`release_please`, `codeql`, `dependabot`, `spec_driven`, `no_attribution`, `nix`, `agent_opens_prs`
and `skill_in_repo`. Two additional defaults are available outside policy checks.
`install_foundation` is a boolean and `license` is a single identifier such as MIT, Apache-2.0
or Proprietary (1–80 characters, starting with a letter or digit, then letters, digits, dots,
plus signs or hyphens). Only MIT generates license text. Optional `instructions` appends text to AGENTS.md. Optional `templates` maps
destinations to Markdown strings with template variables. Allowed destinations are `SECURITY.md`,
`SUPPORT.md`, `CONTRIBUTING.md`, `docs/README.md` and `.github/pull_request_template.md`.

## `init`

Looks at the repository, asks what it cannot see, and writes the files.

| Option | Meaning |
| --- | --- |
| `--config <file>` | use these answers and skip the questions (what an agent does) |
| `--dry-run` | list what would be written; write nothing |
| `--modules a,b` | only these modules (see `list`) |
| `--force` | overwrite files that exist |
| `--yes` | do not ask for confirmation |
| `--interactive` | ask even with no terminal attached; answers are read from standard input |

Writes `.project-foundation.json` and refuses to run in a repository that already has one: use `upgrade`. Without `--config` and
without a terminal it stops with a message, so a script never hangs.

## `status`

Says which skill version generated the repository, and whether the templates changed since. It also reports files git tracks although
`.gitignore` ignores them. Exit code 1 when the templates changed.

## `upgrade`

Compares the generated files with the current templates. See [Provenance and upgrades](concepts.md#provenance-and-upgrades).

| Option | Meaning |
| --- | --- |
| `--apply` | write the safe changes; leave `<file>.upstream` next to a conflicting file |
| `--set key=value` | change one answer on top of the recorded ones; repeatable (`--set nix=true`); `true`, `false` and numbers are read as such |
| `--config <file>` | render with these answers instead of the recorded ones; with `--apply` they are saved |

Without `--apply` nothing is written. Exit code 1 when a conflict is left to merge.

## `badges`

Prints a row of README badges that can say something true, or writes it with `--apply` between `<!-- badges:start -->` and
`<!-- badges:end -->` under the first title (a later run replaces the block).

| Visibility | Badges |
| --- | --- |
| public | CI, CodeQL (if kept), latest release (if release-please is on), licence |
| private, or unknown | the licence only: the others cannot be drawn for people without access |

`--public` or `--private` states the visibility; otherwise the saved answers are used, then `gh`.

## `list` and `version`

`list` prints the modules and the files each can write.
`version` prints the skill version offline. Add `--json` for `version` and `sourceSha` (null if unknown).
`version --check-remote [--channel stable|main] [--json]` compares the running installation's
recorded commit with the latest stable tag (default) or main. It does not check local edits.
JSON adds `remote` (channel, ref, sha) and `matches`. Exit 0 means equal, 1 means different
or unknown (null), 2 means an error such as a missing tag. No automatic fallback occurs.

## The answers file

A JSON file with the answers `init` would otherwise ask for. A single project:

```json
{
  "project_name": "Acme Billing",
  "project_slug": "acme-billing",
  "description": "Invoicing for small shops.",
  "owner": "acme",
  "repo": "acme-billing",
  "profile": "java-maven"
}
```

A monorepo, with `components` instead of `profile`:

```json
{
  "project_name": "Acme Platform",
  "project_slug": "acme-platform",
  "description": "API, workers and web app.",
  "owner": "acme",
  "repo": "platform",
  "components": [
    { "name": "api", "path": "services/api", "profile": "rust" },
    { "name": "worker", "path": "services/worker", "profile": "python", "owner": "data-team" },
    { "name": "web", "path": "web", "profile": "node" }
  ]
}
```

**Required:** `project_name`, `project_slug`, `description`, `owner`, `repo`, and `profile` or `components`.
**Profiles:** `node`, `java-maven`, `java-gradle`, `rust`, `python`, `go`, `other`.

**Options** (all optional; true or false unless stated):

| Answer | Default | Meaning |
| --- | --- | --- |
| `maintainer_handle` | the owner | CODEOWNERS and the code of conduct contact |
| `license` | `MIT` | only MIT text is generated |
| `default_branch` | `main` | |
| `release_please` | `true` | release-please workflow and config |
| `codeql` | `true` | CodeQL workflow; left out when the stack has no CodeQL language |
| `dependabot` | `true` | |
| `nix` | `false` | `flake.nix`, `.envrc`, `.direnv/` and `result` in `.gitignore` |
| `spec_driven` | `false` | `openspec/` and the spec reviewer; refused for a monorepo |
| `no_attribution` | `true` | the commit hook rejects attribution trailers |
| `agent_opens_prs` | `true` | agents push their branch and open the pull request |
| `install_foundation` | opt-in | Include the official project copy during explicit skills sync. Init and upgrade never download skills. |
| `skill_in_repo` | `true` | the installed skill is committed; `false` ignores `.agents/` and `.claude/skills/` |
| `header_max`, `body_max` | `100`, `120` | commit header and body line limits |
| `scopes_example` | per profile | the example scopes shown in CONTRIBUTING |

A **component** takes `name` (kebab-case: it is a commit scope and a CI job name), `path`, `profile`, an optional `owner`, and any
profile value to override it for this component: `runtime_version`, `setup_cmd`, `build_cmd`, `lint_cmd`, `format_cmd`,
`format_check_cmd`, `test_cmd`, `quality_cmd`, `precommit_cmd`, `dependabot_ecosystem`, `codeql_language`, `release_type`,
`src_dir`, `test_dir`, `test_globs`, `gitignore_extra`, `indent_size`, `label`, `nix_packages`. In a single project the same
overrides go at the root.

`quality_cmd` is the one that matters: it must run everything CI should require of the component.

## Environment variables

| Variable | Where | Effect |
| --- | --- | --- |
| `PROJECT_FOUNDATION_NO_GH` | the command | never call `gh` to ask whether the repository is private |
| `ALLOW_DEFAULT_BRANCH=1` | the generated hooks | a one-off exception to "no commit or push on the default branch" |
| `SKIP_PRE_PUSH=1` | the generated pre-push hook | skip the quality gate once (the default-branch rule still applies) |

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | done, or nothing to do |
| 1 | a conflict is left to merge (`upgrade`), the templates changed (`status`), or you declined the confirmation (`init`) |
| 2 | an error: a missing answer, an unknown profile, a repository already set up, a bad option |

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

← [Concepts](./concepts.md) · [Skill catalogue](./skills.md) →
<!-- docs-nav:end -->
