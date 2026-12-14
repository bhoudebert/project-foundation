# 0010. Separate repository evidence from reusable defaults

- Status: proposed
- Date: 2026-12-14

## Context

Teams want to start a preset from a repository that predates Foundation.
Its scripts, business documents and installed tools may be specific to that project.

## Decision

Inspect local evidence without running project code, contacting services or
requiring Foundation provenance. Expose a structured report. Extract only
allowlisted positive signals with evidence. A matching skill lock can suggest
a recommendation. Missing evidence leaves the choice open.

Preview the validated manifest and require an explicit destination outside
the source and an explicit apply to create it. Keep export for recorded answers.

## Consequences

The draft needs human review. Custom workflows may be missed. Source files,
arbitrary instructions and commands never become template content automatically.
