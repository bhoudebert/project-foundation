# 0012. Adopt modules without taking ownership of existing files

- Status: proposed
- Date: 2026-12-14

## Context

An established repository can already have working CI, hooks and instructions.
Inspection alone cannot decide which of these a team wants Foundation to maintain.

## Decision

Preview locally and require an explicit module selection to apply. Record the
union of adopted modules in existing provenance. Create missing files exclusively.
Existing files remain project-owned, including append-only files on later upgrades.
Require an explicit answer file before the first write. Never execute inferred checks.

Audit the recorded scope offline by default. Keep accepted differences in Git
with a reason and both local and expected hashes. A change to either side
requires another review. Skill policies and pending merges cannot be waived
with a file exception.

## Consequences

Adoption is incremental. Existing managed projects use upgrade. Text comparison
cannot prove semantic compliance, execution of tests or GitHub branch settings.
Review the diff, including the selected modules and exceptions, before merging.
