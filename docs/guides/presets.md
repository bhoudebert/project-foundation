# Share engineering conventions with a preset

Use a preset when several repositories need the same defaults, instructions or policies.
Each project keeps a copy in `.project-foundation.json`. A contributor needs no local alias
or access to the preset repository to work with those files.

During terminal init, two or more applicable preset choices for Nix, release automation,
spec-driven development, agent PRs, repository skills and attribution appear together.
Accept the group or choose to customize settings individually. Visibility and CodeQL remain
separate. Piped interviews retain the individual prompts for scripted answers. With an agent, review the summary and answer only the open questions.

**[Ask your agent](../getting-started.md)**

```prompt
Use project-foundation to draft a reusable preset from this repository.
Separate shared conventions from project details. Show proposed defaults,
skill sources and any private information before writing or publishing.
```

## Include Foundation and choose a license

Upgrade the CLI before using these fields. Foundation 0.14.0 and earlier reject them.
For example, set these defaults in your preset:

```json
{ "defaults": { "license": "MIT", "install_foundation": true, "skill_in_repo": true } }
```

Preview `skills sync --agent claude-code` in the new Git repository. This includes the official
Foundation copy alongside required catalogue entries. A missing copy uses the locked commit
if available, otherwise the preview resolves stable online. Review before repeating with
`--apply`. An installed Foundation copy keeps its revision until an explicit update.
Codex reads the shared copy. The Claude option creates local links. Git tracking is independent.

A project answer can override either preference. Adoption skips license creation unless explicitly
requested. Preset upgrades preserve the previous project license. Review existing text separately,
especially when switching away from MIT. Foundation does not remove existing license files.

## Build a personal skill catalogue

Use one repository such as `my-foundation` to version the tools you want to reuse.
From the parent directory, run `project-foundation preset init my-foundation --target ./my-foundation --yes`.
To start empty, set `catalog` to `{ "mode": "replace" }` in its `foundation.json`.

Add your own sources under `catalog.skills`. Replace the example owner, repository and skill
with an actual GitHub source before installing anything. For reproducible installs add a
`ref` containing the reviewed 40-character commit SHA to the skill definition.

```json
{
  "name": "my-foundation",
  "version": "1.0.0",
  "defaults": {},
  "catalog": {
    "mode": "replace",
    "skills": {
      "invoice-review": { "source": "your-org/your-skills", "skill": "invoice-review" }
    }
  },
  "skills": { "required": ["invoice-review"] }
}
```

Validate the preset and try it with a new project.

```sh
project-foundation preset validate --target ./my-foundation
project-foundation init --preset ./my-foundation --target ./app
project-foundation skills sync --target ./app
```

Check the proposed sources. Add `--apply` to the last command to install required skills
locally in the project. Recommended skills remain opt-in. The built-in catalogue lists
available sources and installs nothing by itself. Use `extend` to keep those entries.

A repository records one preset. If a team preset is already in use, add project-specific
skills to `foundation.skills.json` with the team's agreement. This file is shared by the
repository. It cannot redirect required skills. Keep personal-only choices out of shared settings.

## Choose a preset profile

Define as many profiles as needed for different services, audiences or departments.
Choose one profile per project. For a service that is also public, define a dedicated
profile or use project overrides allowed by team policy. Profiles do not stack.
Keep shared rules in the base preset. Put audience-specific text and skills in named profiles.
For example, save this as `./standards/foundation.json` with Foundation 0.11.0 or later.

```json
{
  "name": "engineering",
  "version": "1.0.0",
  "defaults": { "default_branch": "main" },
  "profiles": {
    "internal": { "instructions": "Follow the internal review process." },
    "opensource": {
      "instructions": "Write contributor documentation in English.",
      "skills": { "recommended": ["frontend-design"] }
    }
  }
}
```

Preview the public profile and initialize a project using your existing answers.

```sh
project-foundation preset preview --target ./standards --preset-profile opensource
project-foundation init --target ./app --config answers.json --preset ./standards --preset-profile opensource
project-foundation audit --target ./app
```

The project records the profile name, source and effective preset. Review the shared catalogue,
base instructions and source path before publishing. Other profiles are omitted from this snapshot.
Switching profiles cannot erase previous commits or remove locally edited files.

To change profiles, preview `project-foundation preset switch ./standards --target ./app --preset-profile internal`.
Review the diff, repeat with `--apply`, then review skill changes separately.
When profiles are optional, omit the profile on an explicit switch to return to the base.

## Migrate a project across major versions

Use Foundation 0.12.0 or later. To prevent a project from inheriting the base alone,
set `"profile_required": true` next to `profiles` in the preset. Validate the preset,
then preview each named profile separately. A project with no saved profile must choose one.

For a project moving from 1.2.0 to 2.0.0, preview the exact release and audience first.
Here `team` is a registered alias pointing at the tagged repository.

```sh
project-foundation preset switch team@2.0.0 --preset-profile internal
```

Check the proposed policies, local overrides and skill list. If the choice is correct, run

```sh
project-foundation preset switch team@2.0.0 --preset-profile internal --accept-major 2.0.0 --apply
project-foundation skills check
project-foundation audit
```

If a previous proposal blocks the switch, compare each named `.upstream` with its local file.
Keep the edits you need, remove only the reviewed proposal, then run `project-foundation upgrade --apply`
offline and repeat the preview. Review any new proposals after applying.

Before publishing a formerly private repository, review local edits, Git history, skill files,
the lockfile and the effective snapshot including its source and Markdown bases. An optional
skill may still be useful. Remove it manually only after reviewing its use.
A clean audit does not certify publication safety.

## Set required and recommended answers

Use Foundation 0.10.0 or later. For example, save this as `foundation.json` in your preset directory.

```json
{
  "name": "engineering",
  "version": "1.0.0",
  "defaults": { "default_branch": "main", "header_max": 90 },
  "policies": {
    "required": { "default_branch": "main" },
    "recommended": { "header_max": 90 }
  }
}
```

A project choosing a header limit of 80 gets a recommendation and can continue.
A project choosing branch `trunk` must resolve the conflict before writing.
Review both with `project-foundation audit --preset ./standards --config answers.json`
from an unmanaged repository. After adoption use `project-foundation audit`.

Rules compare exact effective values, including limits. Pair a rule with a matching default
to supply that value automatically. A rule alone never changes project answers.
A stack without a supported CodeQL language resolves `codeql` to false even if requested.
Use these checks for configuration. Review actual CI execution and documentation language separately.

## Try it locally

From a parent directory, create a preset next to your project.

```sh
project-foundation preset init team --target ./standards --yes
```

Edit `standards/foundation.json`. For example, give agents a documentation rule and
set a team-wide default for commit headers.

```json
{
  "name": "team",
  "version": "1.0.0",
  "defaults": { "header_max": 80, "release_please": false },
  "instructions": "Write project documentation in French. Cite the ticket in each pull request.",
  "templates": { "SUPPORT.md": "# Support for @@project_name@@\n\nUse the team help desk.\n" }
}
```

```sh
project-foundation preset validate --target ./standards
project-foundation preset preview --target ./standards
project-foundation init --preset ./standards --target ./app --dry-run
```

Check the rendered instructions and support page. Run the last command again without
`--dry-run` to generate the project. The instruction guides future writing. It does not
translate existing files or enforce a ticket check in CI.

For an existing Foundation project, preview `project-foundation preset switch ./standards --target ./app`.
Repeat with `--apply` after review. Explicit answers already recorded in the project take priority.
Local paths are absolute in the snapshot. Switch to a shared source before distributing the project.

## Start from a project you already like

From the parent directory, inspect an existing project. It can be a plain working
directory with no Foundation metadata. Review the evidence before extracting anything.

```sh
project-foundation inspect --target ./app
project-foundation preset extract team --from ./app --target ./standards
```

Check the proposed JSON against the team's actual conventions. For example, a detected
`flake.nix` proposes Nix. If only this project needs it, remove that default from the
draft after creation. A check such as `make check` is a lead to investigate in this
project. Foundation never runs the target or adds the command to the preset.

When the preview looks right, create the draft outside the source.

```sh
project-foundation preset extract team --from ./app --target ./standards --apply
project-foundation preset validate --target ./standards
project-foundation preset preview --target ./standards
```

Review `standards/foundation.json` before versioning. If defaults are empty, add the
conventions you want by hand. Keep only team-wide instructions and check every
recommended skill. Repeat validation and preview after editing. The source project
stays independent of Foundation. For limits, see [Repository inspection](../cli.md#repository-inspection).

### Ask your agent to review a draft

A draft with just a branch name can still come from a project with extensive conventions.
Use the Foundation skill in your current agent session. Try this request before sharing the preset.

> Inspect ./app and propose a team preset. Review the contribution guide, agent rules and
> relevant checks. Show the evidence for each suggestion, separate local exceptions and
> list conflicting rules. Show me the proposed instructions without editing any files.

For example, if the contribution guide requires validation and CI calls a package-specific
validator, consider sharing “Run the relevant checks and report the results in the pull request.”
Keep the exact command in the project's instructions. Review the proposed wording and add
approved rules to `instructions` in the draft. Validate and preview again. The CLI alone
does not interpret prose or append these rules.

### Export recorded settings from a Foundation project

Use export when the recorded setup answers are what you want to share.

```sh
project-foundation preset export team --from ./app --target ./exported
```

Inspect the proposed defaults. Repeat with `--apply` to create the file. Export reads recorded
answers only. Add reusable instructions and Markdown manually. Keep customer information and
credentials out of the preset. Everyone who can read the receiving repository can read the snapshot.

## Share a skill selection

Add `"skills": { "recommended": ["systematic-debugging"] }` alongside `defaults`.
Run `preset preview` to check the resolved sources. See [catalogue inheritance](../cli.md#skills)
for private skills and replacement rules. After adopting the preset, run `skills check` and
`skills sync` in the receiving project. Only apply the reviewed selections.

## Release and share

Commit `foundation.json` at the root of a dedicated Git repository. From its clean root, run

```sh
project-foundation preset release
project-foundation preset release --apply
```

The first release creates the annotated local tag `v1.0.0` on your commit. Publish the reviewed commit
and tag through your normal Git workflow. For a subsequent release, commit your changes on a
release branch and preview `preset release minor`. With `--apply` this commits the version bump
and tags it locally. If your team squash-merges, update the version in the PR and run
`preset release --apply` on the merged commit instead. Never move a published tag.

## Use it in another repository

Replace the example owner and repository with your own. For private repositories configure
Git HTTPS authentication first. Foundation relies on Git's credential helper.

```sh
project-foundation preset add team github:acme/standards --org acme
project-foundation preset list
project-foundation init --preset team@1.0.0
```

The alias is optional. You can pass `github:acme/standards` directly. Without a version the
highest stable release wins. With an organization association, interactive `init` offers the
preset when the GitHub origin matches. Automated runs should specify the source explicitly.

## Update without repeating the name

From a branch in the project, check and preview the latest release.

```sh
project-foundation status
project-foundation status --check-remote
project-foundation upgrade --preset-only
project-foundation upgrade --preset-only --apply
```

When local and team edits touch different lines of a Markdown page, try
`project-foundation upgrade --preset-only --merge-docs` before applying. Repeat with
`--apply` and review the merged text. If Foundation cannot reproduce the original
page exactly, Git cannot merge it cleanly, or a proposal is pending, use the manual workflow below.

After updating, run `project-foundation skills sync` to review new requirements.
Repeat with `--apply` to install them locally. If the preset omits Foundation and you want it, separately
preview `project-foundation skills add project-foundation`. Add `--agent claude-code`
to either command for project-local Claude links. In Python projects, activate the
project environment before pushing so the hook can find Ruff and pytest.

Review the Git diff, including the snapshot. An exit code of 1 from the remote status check
means changes are available. For conflicts, the new snapshot is recorded on apply and the
proposed content goes beside the local file as `.upstream`. Merge the changes you want, remove the reviewed
proposal and run an offline `upgrade --apply` to acknowledge it. Review the diff before committing.
A disabled module's existing files stay in place. Review whether to retire them separately.

Use `upgrade --core-only` for installed templates with the stored preset. Use
`upgrade --check-remote` to preview both together. A plain `upgrade` never contacts the
preset source. To change source or intentionally return to an earlier release, use
`preset switch team@1.0.0` and review before repeating with `--apply`.

See the [command reference](../cli.md) for all supported fields.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](../start-here.md) · [Guides](./new-project.md) · [Concepts](../concepts.md) · [Reference](../cli.md) · [Glossary](../glossary.md) · [All pages](../README.md)

← [Organise project documentation](./documentation.md) · [Add it to a repository you already have](./existing-repository.md) →
<!-- docs-nav:end -->
