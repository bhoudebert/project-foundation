# 0007. Isolate skill downloads and scope changes to a checkout

- Status: proposed
- Date: 2026-12-14

## Context

Developers use multiple agents with different discovery paths. An installer may discover other
agents on the machine. Team configuration must never select global destinations.

## Decision

Stage a single named skill in a temporary directory. Verify the provider lock and content before
copying only the selected directory and merging its lock entry at the Git root. Keep the shared
project path as the default. Allow an explicit repository-local Claude Code link. Never install
plugins, activate hooks or use a personal installation to satisfy project requirements.

## Consequences

The shared directory is visible to any agent that reads it. Discovery does not prove runtime
compatibility. Linking requires symlink support. Global inventories and plugin configuration
remain outside Foundation.

## Alternatives considered

Running the provider directly inside the checkout delegates destination choice and existing
agent settings to it. Copying an entire plugin would introduce unrequested behavior.
