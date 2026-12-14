# 0013. Separate provisional checks from recorded compliance

- Status: proposed
- Date: 2026-12-14

## Context

An established project may have its own decision numbers and hook manager.
A local skill check has no way to infer an unrecorded organization's policy.

## Decision

Allow a read-only comparison with an explicit preset before adoption. Label
inferred comparisons and never report them as clean. Record exact exclusions
on first adopting a module. Apply the same exclusions to audits and upgrades.
Block conflicting new decision numbers and competing hook installations before
writing. Keep draft answers separate from approved configuration.

## Consequences

Excluded paths are outside management, unlike digest-bound exceptions. Review
dependencies and existing references when choosing exclusions. A preset snapshot
remains visible to everyone who can read the receiving repository.
