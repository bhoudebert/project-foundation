# 0018 Separate project installation from tracking and licensing

Status: proposed

## Context

Tracking skills in Git does not specify which tools to install. A license appropriate for
a new project may conflict with an established repository.

## Decision

Allow presets to opt into a local Foundation copy during explicit skill sync. Keep init and
upgrade free of skill downloads. Reuse the official locked installer and leave upgrades to
the dedicated update command. Keep the copy separate from required catalogue policy.

Allow a license identifier for new projects. Preserve adoption safeguards and retain the
previous license on preset changes unless the project explicitly chooses a new value.

## Consequences

The first sync preview may resolve a stable tag online. Older CLIs reject the additional
default keys, so upgrade Foundation before consuming a preset that uses them.
