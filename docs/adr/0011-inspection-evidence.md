# 0011. Explain repository observations before proposing team rules

- Status: proposed
- Date: 2026-12-14

## Context

Three unrelated repositories produced the same branch-only draft. A nested test
script or a workflow step can help a reviewer without being a portable default.

## Decision

Extend the local report with attributed findings. Distinguish declarations from
textual hints and corroborated checks. Keep script bodies, workflow arguments and
hook contents out of the report. The invoking agent reviews relevant evidence,
separates local exceptions and proposes short team rules with sources.

## Consequences

The CLI stays offline and deterministic. No new model or YAML dependency is
needed. Matching is intentionally partial. A reviewer must confirm applicability
before adding instructions to the draft. The extraction boundary in
[ADR 0010](0010-inspect.md) stays in place.
