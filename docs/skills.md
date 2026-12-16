# Skill catalogue

[Install Foundation](getting-started.md) to manage project skills in chat.

```prompt
Use project-foundation to list required, recommended and available skills.
Compare them with local installations. Show sources and proposed changes.
Do not install anything.
```

Browse these project skills offline. A team preset or project can change this list.
Run `project-foundation skills catalog` in your repository to see the effective selection.

## Review a skill

```sh
project-foundation skills info react-best-practices
project-foundation skills add react-best-practices
```

Review the source and commit. Repeat the add command with `--apply` to install for this project.
See [skill configuration](cli.md#skills) for exclusions, required skills and source changes.

## Bundled skills

Each source links to the selected revision. Skills use the shared project directory. Request a Claude Code link with `--agent claude-code`.
Review the upstream terms and any tools a skill requires before use.

### frontend-design

Build a user interface from a design brief.

Design · html, css · Apache-2.0

[anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0) · `frontend-design` · `c82f95bc9d`

### react-best-practices

Review React and Next.js rendering and loading performance.

Frontend · react, next · MIT

[vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97) · `vercel-react-best-practices` · `18e8440f8e`

### webapp-testing

Exercise a local web application with Playwright.

Testing · playwright · Apache-2.0

[anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0) · `webapp-testing` · `c82f95bc9d`

### systematic-debugging

Trace a failure to its cause before proposing a fix.

Engineering · debugging · MIT

[obra/superpowers](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195) · `systematic-debugging` · `522986dabe`

### test-driven-development

Start with a failing test and verify the change that makes it pass.

Engineering · testing · MIT

[obra/superpowers](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195) · `test-driven-development` · `522986dabe`

### pdf

Read, combine and extract content from PDF files.

Documents · pdf · Apache-2.0

[anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0) · `pdf` · `c82f95bc9d`

### ponytail

Prefer the smallest change that solves a task. Standalone instructions only.

Engineering · simplicity · MIT

[DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail/tree/5cc61361772831d090f2f4c37129580d3be692ff) · `ponytail` · `5cc6136177`

### ui-ux-pro-max

Search design patterns and build a design system. Its search scripts require Python 3.

Design · ui · MIT

[nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/dc798091282c826f85948d65968ac75492e62b9d) · `ui-ux-pro-max` · `dc79809128`

### gdpr-compliant

Review data handling and retention decisions. Engineering guidance only, without legal certification.

Privacy · gdpr · MIT

[github/awesome-copilot](https://github.com/github/awesome-copilot/tree/1db13942ffcb54ad2ebe87ce36d0683a898050e1) · `gdpr-compliant` · `1db13942ff`

### verification-before-completion

Verify outcomes before reporting a change as complete.

Engineering · verification · MIT

[obra/superpowers](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195) · `verification-before-completion` · `522986dabe`

<!-- docs-nav:start -->
---
**Documentation:** [Start here](./start-here.md) · [Guides](./guides/new-project.md) · [Concepts](./concepts.md) · [Reference](./cli.md) · [Glossary](./glossary.md) · [All pages](./README.md)

← [Command reference](./cli.md) · [Every generated file](./generated-files.md) →
<!-- docs-nav:end -->
