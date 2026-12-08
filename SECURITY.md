# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.2.x | Yes |

Riftspec Blueprints is a draft before 1.0. Fixes go into the latest 0.2.x release.

## Reporting a vulnerability

Report a vulnerability privately through GitHub's private vulnerability reporting: open the repository's Security tab, choose Report a vulnerability, and describe the problem. Please do not open a public issue for it.

## What is in scope

- `skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs`, `skills/riftspec-blueprints/scripts/riftspec-blueprints.mjs`, `skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-inventory.mjs`, and `skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs`, the CLI scripts inside the skill, run on your machine and read or update the Markdown files you give them.

The Markdown standard (the guide, template and examples) has no runtime, so it has nothing to exploit. A wrong or misleading statement in it is a normal issue.
