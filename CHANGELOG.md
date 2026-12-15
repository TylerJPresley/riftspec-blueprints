# Changelog

This changelog records releases of Riftspec Blueprints. The `Version:` line of `skills/riftspec-blueprints/references/riftspec-blueprints-guide.md` is the single source of the version, and the owner chooses release tags.

## Unreleased

## 0.6.0

- Added the `EXTRACT` workflow to `skills/riftspec-blueprints/` alongside `AUTHOR`, `BUILD`, and `PUBLISH` for reverse-engineering and synthesizing existing docs, codebases, infrastructure/schemas, and conversations into a cited, untrusted-until-triaged Intent Extraction Brief before `AUTHOR`.
- Added zero-dependency `riftspec-blueprints-extract-inventory.mjs` (deterministic `S1..SN` Source Inventory with SHA-256 digests, inferred families, env var names only, hard-coded limits, bounded `L<n>` Markdown/HTML doc section outlines with HTML comment/entity/multiline handling, suppression secret-prefix stripping, `requirements*.txt` manifest classification, and strict secret/symlink/binary/size guards) and `riftspec-blueprints-extract-lint.mjs` (17 mechanical checks including `[invalid-source-hash]`, `[code-only-vision-observed]`, `[dangling-source]`, `[contradiction-single-source]`, `[missing-triage-coverage]`, prose-safe `[untriaged-pending]`, `[secret-leak]`, and optional YAML frontmatter tolerance).
- Added `assets/riftspec-blueprints-extract-brief-template.md`, `references/riftspec-blueprints-extract-guide.md`, 4 disjoint lazy source playbooks (`references/riftspec-blueprints-extract-{docs,codebase,infra,conversations}.md`, each `<= 3072` bytes) dispatched from a thin `## EXTRACT` table in `SKILL.md`, worked multi-source example `docs/example-extract-brief.md`, reference guide `docs/extract.md`, and unit tests (`tests/riftspec-blueprints-extract.test.mjs`) wired into `gate.mjs`.
- Hardened repository quality checks: preserved inline-code text in GitHub-compatible heading anchors in `scripts/links-check.mjs`, added isolated `TMPDIR` temp-leak detection to `gate.mjs`, and added mechanical `README.md` and `CITATION.cff` version verification to `scripts/version-check.mjs`.

## 0.5.0

- Refined Layer 3 default handling across `riftspec-blueprints-guide.md` and `SKILL.md`: separated safe routine Layer 3 construction defaults (proposed explicitly as reviewable Decisions with `Reason:` for owner accept/veto, or applied when the owner delegates routine defaults) from missing intent, security/permission choices, and owner-only facts (always left `Not supplied:` and asked).
- Enhanced `How to interview` and `The question log` in `riftspec-blueprints-guide.md`: added atomic row tags (`[owner-decision]`, `[owner-fact]`, `[security]`, `[routine-default]`), `### Verified Baseline` opening and program/artifact-over-docs precedence for existing projects, 2–3 structural approaches with checkable limits before locking greenfield Layer 2 Structure, three distinct chat buckets, routine-default delegation handling, throwaway option when foundational choices stall, and explicit definitions for `changed` (`yes`, `no`, `pending`) in `questions.md`.
- Clarified in `SKILL.md` (`BUILD`) that projects using Riftspec Agent Framework follow its Stage 2–5 planning, verification, and review lifecycle rather than coding ad hoc directly from Layer 3.

## 0.4.0

- Replaced `"Ask one block per layer"` in `riftspec-blueprints-guide.md` (`How to interview`)—along with matching single-plane pacing updates in `SKILL.md` (`BUILD`) and `riftspec-blueprints-guide-layer-3.md`—with single-plane chat pacing: park the full open agenda in `questions.md`, show a one-line focus/queue count, size each turn to reply effort (`1–2` heavy trade-offs or `~3–5` tightly coupled quick checks on one plane), never mix layers/parts, and never smuggle multiple unrelated sub-questions under one numbered item.
- Fixed documentation drift: corrected the Layer 2 part-name rule in `docs/lint.md` (`letters and digits`, no underscores), moved `Install` and `Usage` ahead of the file table in `README.md` with clickable guide links and single-plane starter prompts, and updated `AGENTS.md` / `CONTRIBUTING.md` publish CLI and parity checklists.

## 0.3.0

- Renamed Layer 1 Topic 2 from `Target audience` to `Actors and outsiders` across the linter, tool, templates, guides, worked examples, exported example, and tests so the heading matches the `(actor)` and `(outsider)` entries inside it.
- Removed the Claude plugin marketplace manifest and switched install docs to manual `skills/riftspec-blueprints/` copy.

## 0.2.1

- Added append-only / deprecation guidance for external citations in `riftspec-blueprints-guide.md` and `README.md`, and sharpened README positioning around the continuous requirements dependency graph, Mermaid diagram support, and explicit boundaries.

## 0.2.0

- Renamed the single-file blueprint concatenation subcommand in `riftspec-blueprints.mjs` from `publish` to `export` (and moved its To-Do App output to `docs/example-exported.md`) so **export** consistently means concatenated blueprint output and **publish** means human-readable prose publication.
- Added the `PUBLISH` workflow to `skills/riftspec-blueprints/` with prose-first publishing guide (`riftspec-blueprints-publish-guide.md`), side-by-side To-Do App worked publication example (`docs/example-published.md`), zero-dependency `riftspec-blueprints-publish-inventory.mjs` and `riftspec-blueprints-publish-lint.mjs` scripts, and `docs/publish.md`.
- Renamed `riftspec-blueprints-example-rfp.md` to `riftspec-blueprints-example-library-booking.md` so the open-means example uses neutral domain naming.

## 0.1.0

Initial public beta release of Riftspec Blueprints.

- Three-layer specification standard (`Vision`, `Structure`, `Detail`), templates, and worked examples.
- Zero-dependency advisory linter (`riftspec-blueprints-lint.mjs`) with `--strict`, `--ids`, and `--impact`.
- Zero-dependency stack tool (`riftspec-blueprints.mjs`) with `condense`, `publish`, `insert`, and `delete`.
- Portable agent skill (`skills/riftspec-blueprints/`) and plugin marketplace manifest.
