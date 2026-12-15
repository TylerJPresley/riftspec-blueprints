# Agents in Riftspec Blueprints

Riftspec Blueprints is a lightweight standard for describing any subject in three layers (Vision, Structure, Detail). Edit `skills/riftspec-blueprints` directly; run `node gate.mjs` before finishing.

Overview for people: [README.md](README.md).

## Commands

- Gate (templates, links, layout, all unit tests, strict example lints, publish lint, extract lint, version sync): `node gate.mjs`
- Test (all): `npm test`
- Test (single file): `node --test tests/<name>.test.mjs` (`riftspec-blueprints-lint`, `riftspec-blueprints-tool`, `riftspec-blueprints-publish`, `riftspec-blueprints-extract`, `riftspec-blueprints-export`, `riftspec-blueprints-examples`, `version-check`, `links-check`, `gate`)
- Lint worked examples (`--strict`):
  - `node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs skills/riftspec-blueprints/references/riftspec-blueprints-example.md --strict`
  - `node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app --strict`
  - `node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs skills/riftspec-blueprints/references/riftspec-blueprints-example-library-booking.md --strict`
- Regenerate exported To-Do App example (`docs/example-exported.md`): `node skills/riftspec-blueprints/scripts/riftspec-blueprints.mjs export skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app --out docs/example-exported.md`
- Tool CLI (`condense`, `export`, `insert`, `delete`): `node skills/riftspec-blueprints/scripts/riftspec-blueprints.mjs <subcommand> ...` (reference: [docs/tool.md](docs/tool.md))
- Lint CLI (`--strict`, `--impact <id>`, `--ids`): `node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs ...` (reference: [docs/lint.md](docs/lint.md))
- Publish Inventory CLI (`--ref <path>`, `-o <file>`): `node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-inventory.mjs <blueprint.md or folder> ...` (reference: [docs/publish.md](docs/publish.md))
- Publish Lint CLI: `node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs <published-file.md>` (reference: [docs/publish.md](docs/publish.md))
- Extract Inventory CLI (`--max-files N`, `--max-bytes N`, `-o <file>`): `node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-inventory.mjs <source-path>...` (reference: [docs/extract.md](docs/extract.md))
- Extract Lint CLI: `node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs <brief-file.md>` (reference: [docs/extract.md](docs/extract.md))

Pre-flight: run `node gate.mjs` before every commit.

## Stack

Node.js LTS 22 and 24 (`engines.node` is `>=22` in `package.json`), ES modules (`.mjs`), zero external dependencies, built-in `node:test` runner. CI runs `node gate.mjs` on Node 22 and 24 (`.github/workflows/gate.yml`).

## Map

- `skills/riftspec-blueprints/` — Single home of the distribute-ready skill and the only source:
  - `SKILL.md` — Skill entry point and step-by-step file loader instructions
  - `LICENSE` — MIT
  - `references/` — Core guide (`riftspec-blueprints-guide.md`), per-layer guides (`riftspec-blueprints-guide-layer-{1,2,3}.md`), worked examples (`riftspec-blueprints-example.md`, `riftspec-blueprints-example-todo-app/`, `riftspec-blueprints-example-library-booking.md`), extraction guide and 4 lazy playbooks (`riftspec-blueprints-extract-{guide,docs,codebase,infra,conversations}.md`), and publishing guide (`riftspec-blueprints-publish-guide.md`)
  - `assets/` — Full template (`riftspec-blueprints-template.md`), per-layer cuts (`riftspec-blueprints-template-layer-{1,2,3}.md`), and extraction brief template (`riftspec-blueprints-extract-brief-template.md`)
  - `scripts/riftspec-blueprints-lint.mjs` — Blueprint linter (`--strict`, `--impact`, `--ids`)
  - `scripts/riftspec-blueprints.mjs` — Blueprint tool (`condense`, `export`, `insert`, `delete`)
  - `scripts/riftspec-blueprints-extract-inventory.mjs` & `scripts/riftspec-blueprints-extract-lint.mjs` — Extraction source inventory scanner and Intent Extraction Brief linter
  - `scripts/riftspec-blueprints-publish-inventory.mjs` & `scripts/riftspec-blueprints-publish-lint.mjs` — Publishing coverage inventory and prose/Word-safety linter
- `tests/` — Unit and integration test suites (`*.test.mjs`) for the linter, tool, export concat output, prose publishing scripts, extraction scripts/playbooks, worked examples manifest, version check, link check, and gate
- `scripts/version-check.mjs` — Verifies version consistency across the repository (run by `gate.mjs`)
- `scripts/links-check.mjs` — Verifies relative links and heading anchors across all Markdown files (run by `gate.mjs`)
- `docs/lint.md` — Reference documentation for `riftspec-blueprints-lint.mjs`
- `docs/tool.md` — Reference documentation for `riftspec-blueprints.mjs` (`condense`, `export`, `insert`, `delete`)
- `docs/extract.md` — Reference documentation for the `EXTRACT` workflow and extraction scripts
- `docs/example-extract-brief.md` — Worked multi-source Intent Extraction Brief generated via the `EXTRACT` workflow
- `docs/publish.md` — Reference documentation for the `PUBLISH` workflow and publishing scripts
- `docs/example-published.md` — Worked prose-first publication output generated via the `PUBLISH` workflow
- `docs/example-exported.md` — Exported single-document concatenated output of the To-Do App example
- `gate.mjs` — Root repository quality gate

## Conventions

- **Skill folder layout (`layoutCheck` in `gate.mjs`):** `skills/riftspec-blueprints/` holds exclusively `SKILL.md`, `LICENSE`, `references/`, `assets/`, and `scripts/`. No extra files or subdirectories are permitted, and `name` in `SKILL.md` frontmatter must equal `riftspec-blueprints`.
- **Template cuts (`templateProblems` in `gate.mjs`):** `skills/riftspec-blueprints/assets/riftspec-blueprints-template.md` is the master template. Each `riftspec-blueprints-template-layer-{1,2,3}.md` file is a row-for-row cut of its matching `## Layer N:` section in the full template. Always edit `riftspec-blueprints-template.md` first, then update the matching layer cut so `node gate.mjs` passes.
- **Single source of version (`scripts/version-check.mjs`):** The `Version:` line in `skills/riftspec-blueprints/references/riftspec-blueprints-guide.md` is the single source of truth and must match the top released heading in `CHANGELOG.md`, `package.json` (`version`), and `skills/riftspec-blueprints/SKILL.md` (`metadata.version`). Also keep the version in `README.md` and `CITATION.cff` synced when releasing (not checked mechanically by `version-check.mjs`).
- **Worked examples & docs parity:** Every worked example in `skills/riftspec-blueprints/references/` is registered in `tests/riftspec-blueprints-examples.test.mjs` (`MANIFEST`) and must lint with `0` warnings under `--strict`. When changing a guide rule, template, or the To-Do App example, update the matching examples, `README.md`, `docs/lint.md`, `docs/tool.md`, `docs/publish.md`, `docs/example-exported.md`, and `docs/example-published.md` in the same change.
- **Markdown link & command integrity (`linksCheck` in `gate.mjs`):** Every relative link and `#anchor` in every `.md` file must resolve, and every fenced `node <path>.mjs` command in `README.md` and `CONTRIBUTING.md` must point to an existing file relative to the repo root.

## Boundaries

### Always

- Run `node gate.mjs` before finishing.
- Edit `skills/riftspec-blueprints` directly.
- Fix the code when a test fails; a failing test signals a real problem.

### Ask first

- Changing the standard's rules or topics (propose it as a standard change issue first; build agreement before coding).
- Changing the licence.
- Adding a file to the skill folder.

### Never

- Add a dependency.
- Commit secrets.
- Change or delete a test assertion to get green.

## PR review guidelines

Flag:

- `node gate.mjs` failing or not run.
- A changed or deleted test assertion.
- A change to the standard's rules or topics with no "Standard change" issue.
- A file added to `skills/riftspec-blueprints/` beyond `SKILL.md`, `LICENSE`, `references/`, `assets/` and `scripts/`.
- A guide change with no matching update to the worked examples and README.
- A new dependency, or a secret.
- A lint-script change with no test.
- AI assistance not disclosed in the pull request.

Ignore:

- Wording preferences that change no rule.
- Line wrapping.

Git, changelog, dependencies and review rules: [CONTRIBUTING.md](CONTRIBUTING.md).

Licenses allowed: MIT
