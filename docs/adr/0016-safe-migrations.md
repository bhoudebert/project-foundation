# 0016 Review preset migrations before writing

Status: proposed

## Context

A new major release can move existing conventions into a profile. Pending merge proposals
belong to a particular snapshot, and switching profiles can leave private content behind.

## Decision

Require the target version as explicit consent for a major change within one preset.
Allow authors to require profile selection. Refuse snapshot changes while managed files
have adjacent proposals. Report disclosure risks and skills leaving policy without deleting them.
Compare optional CodeQL recommendations only where a supported component exists.

## Consequences

The effective snapshot remains usable offline. Public release still needs manual review
of local edits, Git history, source addresses and installed skills.
