# 0014 Check effective answers against preset policies

Status: proposed

## Context

A default can be overridden. Free text cannot reliably tell an auditor whether a deviation is allowed.

## Decision

Allow presets to declare required and recommended values for the same restricted keys as defaults.
Compare normalized root answers after project overrides and stack capability checks.
Report every mismatch. Block writes on required mismatches and keep recommendations advisory.
Rules never change answers. Existing presets keep their behavior.

## Consequences

The snapshot makes audits reproducible offline. This checks configuration only.
Selecting a subset of modules does not attest that a workflow runs or a document follows an instruction.
