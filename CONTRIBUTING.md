# Contributing to Riftspec Blueprints

Thank you for helping. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities as in [SECURITY.md](SECURITY.md).

## Proposing a change

- Issue first for changes to the standard's rules or topics (use the "Standard change" issue template to propose the idea and build agreement).
- Direct pull request for small fixes (a typo, an example correction, improving the wording of a guide topic).
- Complete the pull request checklist, [.github/pull_request_template.md](.github/pull_request_template.md). It is the checklist for people and agents.
- Issues and pull requests are triaged and reviewed as time allows; there is no fixed timeline.

## Git

Trunk-based. Every change is a short-lived branch from `main`, merged by pull request (the repo owner may commit small maintenance fixes directly to `main`).

- Commits: Use conventional types (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`). One coherent change per commit. Each commit builds and passes all checks (`node gate.mjs` must pass). A bug fix carries its regression test in the same commit. A pushed commit is corrected with a new commit, never force-pushed.
- Changelog: Update [CHANGELOG.md](CHANGELOG.md) when you add a feature or fix a bug.
- When you change the guide or To-Do App example: Update the worked examples, README, `docs/extract.md`, `docs/example-extract-brief.md`, `docs/example-exported.md`, `docs/example-published.md`, and `docs/publish.md` so they agree. When you change a lint or inventory script, add a test. Every example must lint with 0 warnings.

## Standards

Exact build, test, lint, extract, and publish commands: see [AGENTS.md](AGENTS.md).

Testing: run `npm test` to run every test.

A bug fix includes a regression test in the same commit. When adding or changing an example, run the examples test to confirm all checks pass.

Documents: check documents with the lint script. When you add or change an example, add or update its entry in the test's MANIFEST. A new example writes every list as a Markdown ordered list (`1.`, `2.`, `3.`), cites items by their full id (`vision-3.1`, `detail.ledger-7.2`), and its Layer 2 paths and Layer 3 rules say which scenario they realize with `Realizes`, and only the idea example may omit Layer 3. Edit the full template first, then the matching cut; the gate's `templates` check compares them.

Dependencies: none. All scripts run on Node.js 22+ only.

Style: the skill folder holds only `SKILL.md`, `LICENSE`, `references/` (the guides and examples), `assets/` (the templates) and `scripts/` (the lint, tool, extraction, and publishing scripts). Nothing is generated or copied from elsewhere.

## AI-assisted contributions

AI-assisted pull requests are accepted. Disclose AI assistance in the pull request. A human verifies generated work before it is submitted. Agents follow [AGENTS.md](AGENTS.md).

## Licensing

Everything in this project is MIT. Contributions are accepted under MIT (see [LICENSE](LICENSE)). The project uses no CLA or DCO.
