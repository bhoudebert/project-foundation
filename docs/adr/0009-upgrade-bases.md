# 0009. Keep verified Markdown bases across engine updates

- Status: proposed
- Date: 2026-12-14

## Context

A new renderer cannot always reproduce an older template. A digest alone then
cannot support the three-way merge in [ADR 0008](0008-preset-merge.md).

## Decision

Keep one generated Markdown base per managed page in project provenance.
Check its digest before use. Store only generated text, never local edits.
Retain existing proposals until reviewed and put conflict markers only in
the sidecar. Skip provenance writes when the effective state has not changed.

Update the repository skill separately through the isolated installer. Resolve
the official main branch to a commit and verify the downloaded lock against it.

## Consequences

Provenance grows with managed Markdown. Existing installations may need one
manual review before their first verified base is available. Offline template
upgrades remain possible. Checking for a new skill revision requires GitHub.
