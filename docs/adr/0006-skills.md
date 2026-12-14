# 0006. Separate skill selection from installation

- Status: proposed
- Date: 2026-12-14

## Context

Teams need to share a selection of skills without installing all of them or requiring a central registry.
A preset can change the upstream repository behind an existing name.

## Decision

Resolve stable IDs offline from Foundation, one preset and the project. Each layer can extend or
replace the inventory. Preserve required and forbidden policies separately. Delegate explicit
project installations to the skills CLI and check its lock and installed files. Never execute
commands supplied by a catalogue. Require review of source changes before replacement.

## Consequences

Browsing, generating and upgrading remain offline for skills. GitHub repositories with compatible
skills can be used without a marketplace listing. Other installation providers need their own adapters.
Policies govern Foundation operations and cannot prevent independent installs.

## Alternatives considered

Copying repositories would duplicate provider discovery and lock handling. Installing every recommendation
would grant code access before anyone has chosen a skill.
