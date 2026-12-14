# 0004. Organise documentation by reader need

- Status: proposed
- Date: 2026-12-14

## Context

Foundation serves beginners, operators and contributors. The same person may need a guided
first run today and a precise option default tomorrow. Existing projects already have links
and their own documentation layouts.

## Decision

Use [Diátaxis](https://diataxis.fr/) in Foundation and generate a single docs/README.md
that maps tutorials, how-to guides, reference and explanation to useful project pages.
Keep the index under the normal init and upgrade rules. Authors choose paths and add pages
when a reader needs them.

## Consequences

Existing URLs survive. Maintainers review the index as part of a change and reconcile
local edits themselves. A generated project cannot teach product behaviour until an
author supplies a tested example.

## Alternatives considered

Four mandatory directories would leave empty sections in small projects. Moving existing
pages automatically would break inbound links and assume we knew each page's purpose.
