# Roadmap

Ideas, not promises. When an idea is done, remove it and record what was learnt; when one is added, say who it is for and
when it would be used. An idea that cannot be described in those terms is not ready to build.

## Next

- **Reuse an existing quality command.** When adopting a repository, let teams keep a working
  check such as `make check` across CI, hooks and agent instructions, including unrecognized stacks.
- **More stack profiles.** Evaluate .NET, PHP with Composer and Ruby with Bundler for teams
  starting projects. Check detection, installation, test commands, CI and dependency updates
  against a working example for each profile.

- **The spec reviewer for other stacks.** It assumes a `src/` layout and TypeScript test titles. Java, Rust and Python projects that
  want spec-driven development need configurable roots and test-title patterns.
- **Spec-driven for monorepos**, once the reviewer knows layouts.
- **A second agent's native skill format**, if one of Codex, Gemini or Copilot documents its own.

## Later

- A scheduled workflow that opens a pull request when a newer version of the skill exists (for organisations that keep many repositories).
- Additional CI providers for teams hosting outside GitHub.

## Not now

- **A generator that keeps every agent file in sync.** One import line per tool is less machinery than a generator ([ADR 0003](docs/adr/0003-one-agent-instruction-file.md)).
- **A model in the generating path.** The files must be the same every time and checkable by a test.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./docs/start-here.md) · [Guides](./docs/guides/new-project.md) · [Concepts](./docs/concepts.md) · [Reference](./docs/cli.md) · [Glossary](./docs/glossary.md) · [All pages](./docs/README.md)

← [Contributing](./CONTRIBUTING.md) · [Changelog](./CHANGELOG.md) →
<!-- docs-nav:end -->
