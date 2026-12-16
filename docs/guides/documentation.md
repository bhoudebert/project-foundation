# Organise project documentation

Use [Diátaxis](https://diataxis.fr/) to help a reader find the right page in Foundation or a project it manages.

**[Ask your agent](../getting-started.md)**

```prompt
Use project-foundation to audit the docs by reader task. Identify stale
instructions and missing links. Propose an index from local files only.
Do not fetch external documentation or change files.
```

## Connect the index

1. After `init`, open `docs/README.md`. In an older project, [preview the upgrade](keep-up-to-date.md)
   and review the proposed files before applying it.
2. Keep any existing index and URLs. Map the links you already have to the four needs below.
   If your README predates Foundation, link the index from it and check that the getting-started link points to a real section.
3. Pick one question from a recent support request. Write the smallest page that answers it and link it from the index.

## Choose a page for the question

For example, consider the different reasons someone might ask about upgrades.

| Need | What to write | Example |
| --- | --- | --- |
| Tutorial | Lead a beginner through a safe exercise with an observable result. | Initialise a practice repository, run `upgrade` and see that nothing needs updating. |
| How-to guide | Give a working user the steps and a success check. | [Update a repository with local edits](keep-up-to-date.md). |
| Reference | Record exact syntax, defaults and effects. | [Look up what `--apply` writes](../cli.md). |
| Explanation | Describe the reasons and trade-offs behind the behaviour. | [Understand why Foundation records hashes](../concepts.md). |

## Review the change

Follow the link from the project README. Run the steps in a clean checkout and compare the result
with the page. Link to the reference for details that would interrupt an exercise.
When behaviour changes, review the affected pages in the same pull request.

In Foundation itself, register new pages in `docs/nav.json`, run `npm run docs` and then `npm test`.

<!-- docs-nav:start -->
---
**Documentation:** [Start here](../start-here.md) · [Guides](./new-project.md) · [Concepts](../concepts.md) · [Reference](../cli.md) · [Glossary](../glossary.md) · [All pages](../README.md)

← [Start a new project](./new-project.md) · [Share engineering conventions with a preset](./presets.md) →
<!-- docs-nav:end -->
