# 0017 Ship the CLI and skill together

Status: proposed

## Context

The skill and CLI run the same code. Manual edits left the npm metadata behind the
skill version. The site reads the skill file and standalone installations lack package.json.

## Decision

Use one root Release Please package with the simple strategy and the skill VERSION file.
Keep package metadata in sync with explicit JSON paths, verified in the quality gate.
Start at 0.12.1 and inspect commits after its manual bump. A maintainer merges the
release PR before the workflow publishes a vX.Y.Z tag and GitHub release.

## Consequences

The main branch may contain unreleased changes. Use commit IDs to identify exact code.
Preset versions and historical project provenance remain independent. No npm publishing
or automatic updates to developer machines are involved.

## Alternatives

Separate packages would require coordinating identical releases. Writing versions on
every push would bypass the review of the proposed release and changelog.

## Revision checks

Keep the plain version command offline and machine-readable. An explicit remote check
compares commit IDs because the version alone cannot distinguish changes on main.
The stable channel resolves numeric release tags, peeling annotated tags. If no tag
exists, a user can explicitly choose main. A network failure never authorizes a fallback.
Use GitHub's built-in workflow token and keep a reviewed manual release path available.
