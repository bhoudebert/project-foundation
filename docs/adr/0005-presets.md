# 0005. Record a resolved preset in project provenance

- Status: proposed
- Date: 2026-12-14

## Context

Teams want to share conventions while contributors need a working checkout without access to a private upstream.

## Decision

Resolve one optional JSON preset from a directory or a versioned Git source. Save its source, revision,
content and explicit project answers with the generated file hashes. Resolve aliases only on selection.
Use the snapshot offline. Refresh explicitly and review changes through the existing upgrade planner.

## Consequences

The snapshot travels with the repository. Only include material safe for its audience. Git credentials
stay with Git. Project answers take priority over defaults. This is configuration, not access control.

## Alternatives considered

A global alias alone makes builds machine dependent. Multiple inheritance adds ordering rules and
conflicts. A remote checkout on every invocation costs network access and makes ordinary work fragile.
