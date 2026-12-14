# 0008. Verify the base before merging preset documentation

- Status: proposed
- Date: 2026-12-14

## Context

A team can change security guidance while a project fills in an unrelated section.
A file hash detects divergence but cannot distinguish those edits.

## Decision

Offer an explicit three-way merge for Markdown during preset upgrades. Render the old
snapshot with its recorded answers and accept a base only if its SHA-256 matches the
recorded template hash for that file. Use Git's line merge in temporary files. Record
the incoming template hash after a clean merge so project edits remain local.

## Consequences

This works with existing snapshots where the previous text can be reproduced.
When Git fails, the base differs or edits overlap, preserve the project file and
offer the incoming text for review. Review clean merges for semantic conflicts too.

## Alternatives considered

Saving copies of all generated documents duplicates content in provenance. Markers
for individual sections require migrations and would only handle marked regions.
