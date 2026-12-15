# How this project evolves

Every change goes through the same path, whoever makes it, a person or a coding agent. The path exists so that each change
is designed before it is coded, and explained before it is released.

```
idea ─▶ decision ─▶ code + tests ─▶ docs ─▶ PR ─▶ release
        (ADR)                                   (review) 
```

## 1. Idea

Ideas live in `ROADMAP.md` or an issue. Before building, talk it through: who is it for, when is it used, what does the
user do, what does the system do. A feature that cannot be described in those terms is not ready.

## 2. Decision: an ADR when the shape of the system changes

A new data store, a new execution path, a new dependency or service, a rule that cuts across features, a choice between real
alternatives: write a record in `docs/adr/` from `template.md`, with the alternatives that lost. Small changes inside an
existing shape need no record. Read the existing records before changing what they cover; an accepted record is
superseded by a new one, never rewritten.

## 3. Code and tests

- **One implementation, every entry point.** Logic lives in plain modules; command lines, servers and agents are thin entry
  points over it.
- **Rules in code.** Anything that must always hold is enforced in the code, never only in a prompt or a document.
- **Tests with the code.** Deterministic logic gets unit tests. Tests never call a paid or external service for real.
  `npm test` must pass.
- **Verify for real** where it matters, and say what was and was not verified.

## 4. Docs

The README when the overview changes; `docs/ENGINEERING.md` when the architecture changes; `AGENTS.md` or
`CONTRIBUTING.md` when the way of working changes; `ROADMAP.md`: remove what is done, add what was learnt.

## 5. Pull request

Conventional Commits, one concern per commit, in the order of this path (`docs(adr)`, `feat`, `test`,
`docs`). The pull request title is a Conventional Commit too: it becomes the commit on `main`. The template's checklist
mirrors this document. The maintainer reviews and merges.

## 6. Release

On a push to main, Release Please reads the squash commits since the last release.
A feature increments the minor version. A fix or performance improvement increments
the patch. Breaking changes increment the minor before 1.0.0 and the major afterwards.
A documentation-only change does not start a release.

1. Review the proposed version, changelog, skill VERSION, manifest and npm metadata in the release PR.
2. Wait for the required checks and squash-merge with the proposed release title.
3. Check the Release workflow on main and the [GitHub releases](https://github.com/bhoudebert/project-foundation/releases)
   for the matching `vX.Y.Z` tag and release notes. The package stays private on npm.

The baseline is the last manual version, 0.12.1. The bootstrap SHA limits the first changelog
to subsequent commits. The initial comparison link expects a historical `v0.12.1` tag at
`ec915fc6648a4670b0ee34116d1bc8844ec2075b`. Verify that tag before relying on the link.

### Repository setup

For automatic checks on release PRs, configure the Actions secret `RELEASE_PLEASE_TOKEN`
with a credential scoped to this repository with contents, pull requests and issues write access.
The fallback GitHub Actions token requires permission to create pull requests and may
leave required workflows waiting. After correcting permissions, rerun Release from
Actions on main. Keep required checks enabled.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

← [Engineering](./ENGINEERING.md) · [Architecture decision records](./adr/README.md) →
<!-- docs-nav:end -->
