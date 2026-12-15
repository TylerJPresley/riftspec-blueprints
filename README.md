# Riftspec Blueprints

**AI agents:** start with [AGENTS.md](AGENTS.md) for commands, project map and rules.

Version: `0.5.0` (Public Beta) · License: [MIT](LICENSE) · Website: <https://riftspec.com/blueprints/> · Feedback: [GitHub Issues](https://github.com/TylerJPresley/riftspec-blueprints/issues)

A lightweight requirements dependency graph in plain Markdown: describe any subject in three zoom layers (Vision, Structure, Detail), mark unknowns explicitly, and cascade changes mechanically.

## Table of Contents

- [Background](#background)
  - [What Riftspec Blueprints is and the problem it solves](#what-riftspec-blueprints-is-and-the-problem-it-solves)
  - [The three layers](#the-three-layers)
  - [How the layers work together](#how-the-layers-work-together)
  - [One document or separate files](#one-document-or-separate-files)
- [Install](#install)
- [Usage](#usage)
  - [With an agent](#with-an-agent)
  - [By hand](#by-hand)
- [The standard's files](#the-standards-files)
- [Worked examples](#worked-examples)
- [Contributing](#contributing)
- [License](#license)

## Background

### What Riftspec Blueprints is and the problem it solves

Riftspec Blueprints solves the problem that documents for a project usually grow without a shape. Vision, the parts, the rules and the fine points end up mixed together, new ideas pile onto whatever page is nearest, and the next person or model cannot tell what is settled or where to look.

Riftspec Blueprints describes any subject in three layers: Vision (why it exists), Structure (its parts and where they meet), and Detail (how one part does its job). Use it for spec-driven development, technical proposals, software documentation, project steering, standards, policies, and ideas. Treat the blueprint as a **living steering wheel**, not a one-time upfront freeze: whenever requirements move, you edit the blueprint first and run `--impact <id>` so downstream paths and rules cascade mechanically.

Each layer has a fixed home for each kind of content—including per-layer `Decisions` (with mandatory `Reason:`) and optional Mermaid diagrams (lint-checked for `Title:` and keys)—so humans and models know where to look without guessing. **What it is not:** Riftspec Blueprints is an intent and requirements dependency graph, not a replacement for OpenAPI schemas, database migrations, or operational runbooks—link out to those artifacts where appropriate.

### The three layers

| Layer | Answers | Holds | Example |
|-------|---------|-------|---------|
| Vision | Why does it exist? | Need, actors and outsiders, value, success measures, limits | Households on one street have no yard and nowhere to grow food together. A household that joins holds a piece of ground. |
| Structure | What are its parts? | Parts, seams between them and with the outside, scenario paths | Membership, Plots, Water, Shed, Rota. |
| Detail | How does one part work? | Rules, pieces, seams, construction, limits | See the to-do app example for Detail; the garden example stops at Layer 2. |

### How the layers work together

Each layer rests on the layers above it. A change to Vision reaches every layer below it; a change to Detail reaches nothing above it.

- One kind of content per layer. Vision holds why it exists and what matters. Structure holds how it is divided into parts and where they meet. Detail holds how one part does its job. Any content in the wrong layer is easy to spot.

- Fill top down. Settle Vision before Structure, then Detail. Any unknown fact is marked `Not supplied:` and never invented ([core guide, How the layers depend on each other](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#how-the-layers-depend-on-each-other)).

- Changes cascade top down. When Vision changes, every path in Structure and every rule in Detail that cites it reopens and must be settled. Find each with `node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact <id> <blueprint>` ([core guide, How the layers depend on each other](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#how-the-layers-depend-on-each-other)). Adding or deleting a list item shifts the ids after it; `riftspec-blueprints.mjs insert` and `delete` preview the impact and rewritten citations by default; pass `--apply` to write the changes (and pass `--ack <handle>` to acknowledge an unresolved citation of a deleted item; a change that adds a lint warning is refused) ([core guide, How to fill it out](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#how-to-fill-it-out)). Once an approved blueprint is cited externally in PRs or issue trackers, prefer appending new items and marking retired ones `(Deprecated: ...)` so external ids never shift.

- Every layer holds costs, risks and open concerns. Every list is a Markdown ordered list, and an item is cited by its id, its topic's number and its place (`8.1`) with the document in front (`vision-8.1`, `structure-8.2`), so a change to one reopens answers that cite it. An unsettled question is an Open Concern with who raised it ([core guide, Element types](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#element-types)).

- Events flow through the layers. Every key scenario is written in Vision as Given/When/Then, one item each under Value, cited by their ids (`vision-3.1`, `vision-3.2`, ...). Each scenario's path through Structure says `Realizes` and that id, keeping the Given and when text the same. Each rule in Detail that realizes it says the same. Following one id shows the whole thread from intent to construction ([core guide, How to fill it out](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#how-to-fill-it-out)).

- Decisions are written with their reason. Every choice about means, rules or trade-offs is stated as a decision with why it was chosen, so a later change to the reason reopens it ([core guide, Rules for the layers](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#rules-for-the-layers)).

### One document or separate files

A stack can be written as one document with all three layers, or as separate files in one folder, the blueprint directory (see [Usage, With an agent](#with-an-agent)).

One document: write `<subject>.md` in the blueprint directory, with a name that does not start with `rsb-` or `riftspec-blueprints-`, holding all three layers and all details under `## Layer 1: Vision`, `## Layer 2: Structure` and `## Layer 3: Detail` headings (see the template in `skills/riftspec-blueprints/assets/riftspec-blueprints-template.md`).

Separate files: write `rsb-vision.md`, `rsb-structure.md` and one `rsb-detail-<part>.md` per part (for example, `rsb-detail-ledger.md`) in the blueprint directory.

Every document carries a `Status:` line under its title: `Draft`, `Review` or `Approved`. In separate files each file has its own, and `rsb-vision.md` also carries `Blueprint status:`, the status of the whole blueprint. The lint reports them in its `INFO status:` line.

## Install

Riftspec Blueprints ships as a standalone agent skill in `skills/riftspec-blueprints/`. Clone the repository and copy that folder into your agent's skills directory (for example, `~/.claude/skills/` or `.agents/skills/`):

```bash
git clone https://github.com/TylerJPresley/riftspec-blueprints.git
mkdir -p ~/.claude/skills
cp -r riftspec-blueprints/skills/riftspec-blueprints ~/.claude/skills/
```

If you use [Riftspec Agent Framework](https://github.com/TylerJPresley/riftspec-agent-framework), this skill is already embedded and distributed across 8 harnesses (Kiro, Pi, Claude Code, Qwen Code, Gemini CLI, OpenCode, Codex, and Hermes).

The lint and CLI scripts require Node.js 22 or later.

## Usage

### With an agent

Quickstart: install the skill (see [Install](#install)), then ask your agent using one of these prompts.

> Use the Riftspec Blueprints skill. I am building a [subject]. Start with Vision, track the open agenda in `questions.md`, and interview me one narrow topic at a time—confirming each layer before moving to the next.

> Use the Riftspec Blueprints skill to review [blueprint file or folder]. Go layer by layer and report each finding with its fix.

> Use the Riftspec Blueprints skill to build the [part] part from [blueprint file or folder]. Ask me wherever the blueprint says `Not supplied:`.

> Use the Riftspec Blueprints skill (`EXTRACT`). Scan [existing repo, specs, schemas, or meeting notes], draft a cited Intent Extraction Brief, lint it, and walk me through the Owner Triage Queue (`Keep / Accident / Change`) before we start `AUTHOR`.

> Use the Riftspec Blueprints skill (`PUBLISH`) to transform [blueprint file or folder] and [optional reference docs] into cohesive, prose-first publication Markdown (RFP, whitepaper, executive brief, or custom outline) ready for Word or Google Docs.

During `AUTHOR` interviews and `BUILD` blank-resolution, the agent parks the full open agenda as tagged atomic rows (`[owner-decision]`, `[owner-fact]`, `[security]`, `[routine-default]`) in `questions.md` beside the blueprint and works through it as a guided tour—one narrow topic inside a single layer or part per turn (`1–2` heavy trade-offs or `~3–5` quick checks on the same plane), updating `questions.md` after each reply ([core guide, How to interview](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#how-to-interview) and [The question log](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#the-question-log)). On existing projects, interviews start with a concise `### Verified Baseline` (where the existing program or artifact outranks stale docs); greenfield Layer 2 Structure presents 2–3 distinct structural approaches before converging; and safe routine Layer 3 defaults stay visibly separate from owner-only facts and security blanks (applied only if you delegate routine defaults). When used inside Riftspec Agent Framework, `BUILD` defers to the framework's Stage 2–5 planning, verification, and review loop.

A project says where its blueprints live with a line in its `AGENTS.md`, in any section, and fixes the form with a second line. The line below is the default directory, so a project that wants it writes nothing.

```
Riftspec Blueprints Directory: docs/blueprints/
```

Directory is a directory relative to the project root, never a file. Form is `single` (one document) or `separate` (one file per layer), written as `Riftspec Blueprints Form: single` or `Riftspec Blueprints Form: separate`. When Form is not stated, the blueprint is one document until it needs to be split into separate files ([core guide, A stack in separate files](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#a-stack-in-separate-files)). The agent resolves both, gives the path to the lint and the tool, and moves a blueprint between the forms only when Form is not stated, keeping every id ([core guide, Where the blueprints live](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md#where-the-blueprints-live)).

### By hand

1. Start from a template: choose one from `skills/riftspec-blueprints/assets/` based on whether you are writing all three layers in one document or splitting them into files.
2. Follow the core guide ([skills/riftspec-blueprints/references/riftspec-blueprints-guide.md](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md)) and the guide for each layer you write.
3. Run the lint to check structure and count unsettled items:

```sh
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs <path-to-blueprint.md or folder>
```

Lint a folder as a whole: a lone Detail file draws layer warnings because it has no Layer 1 or 2. Paths in this README start at the repository root; in the skill's own files `scripts/...` means the skill folder's scripts (`skills/riftspec-blueprints/scripts/` here).

See [docs/lint.md](docs/lint.md) for what each check does, how to use `--strict` to fail on warnings, and how to use `--impact <id>` to find what a change reaches.

To reverse-engineer existing repositories, documents, schemas, or meeting notes into a cited Intent Extraction Brief before authoring a blueprint, use the `EXTRACT` workflow in [docs/extract.md](docs/extract.md). To read or send a short form of a stack, write a condensed copy that leaves out each topic that reads `None.`. To concatenate a stack into one blueprint file, export it: it condenses, merges the files and adds a table of contents. See [docs/tool.md](docs/tool.md). To publish a blueprint and supporting references as cohesive, human-presentable prose (RFP, whitepaper, executive brief, or custom company outline) ready for Word or Google Docs, use the `PUBLISH` workflow in [docs/publish.md](docs/publish.md).

## The standard's files

The skill folder is the single home of the standard. SKILL.md tells an agent which file to load at each step.

| File | Path | What it is | When to read |
|------|------|-----------|--------------|
| SKILL.md | [skills/riftspec-blueprints/SKILL.md](skills/riftspec-blueprints/SKILL.md) | How an agent chooses each file to load at each step. Load when building or reviewing a blueprint, or writing one from the owner's request. | Before loading any other file. |
| Core guide | [skills/riftspec-blueprints/references/riftspec-blueprints-guide.md](skills/riftspec-blueprints/references/riftspec-blueprints-guide.md) | Definitions, rules, how layers depend on each other, how to fill them out, formatting, procedure, interview method, where a project's blueprints live. | First reference file, after SKILL.md. |
| Layer 1 guide | [skills/riftspec-blueprints/references/riftspec-blueprints-guide-layer-1.md](skills/riftspec-blueprints/references/riftspec-blueprints-guide-layer-1.md) | Topics in Layer 1: Need, Actors and outsiders, Value, Focus, Success measures, Qualities and constraints, Vocabulary, Costs, Risks, Open Concerns, Assumptions, Decisions. Each topic has how to write it, what to ask the owner and what to check. | Before writing or checking Layer 1. |
| Layer 2 guide | [skills/riftspec-blueprints/references/riftspec-blueprints-guide-layer-2.md](skills/riftspec-blueprints/references/riftspec-blueprints-guide-layer-2.md) | Topics in Layer 2: Parts, Standing, Seams between parts, Seams with the outside, Shared things, Scenario paths, Costs, Risks, Open Concerns, Assumptions, Decisions. | Before writing or checking Layer 2. |
| Layer 3 guide | [skills/riftspec-blueprints/references/riftspec-blueprints-guide-layer-3.md](skills/riftspec-blueprints/references/riftspec-blueprints-guide-layer-3.md) | Topics in Layer 3: Responsibility, Concepts and states, Seams, Rules, Inside, Limits, Construction, Costs, Risks, Open Concerns, Assumptions, Decisions. | Before writing or checking Layer 3 for a part. |
| Full template | [skills/riftspec-blueprints/assets/riftspec-blueprints-template.md](skills/riftspec-blueprints/assets/riftspec-blueprints-template.md) | Blank template with every topic of all three layers; optional topics are marked. | Starting a whole stack in one document. |
| Layer 1 template | [skills/riftspec-blueprints/assets/riftspec-blueprints-template-layer-1.md](skills/riftspec-blueprints/assets/riftspec-blueprints-template-layer-1.md) | Blank Layer 1 only. | Starting Layer 1 alone or Layer 1 of a separate-file stack. |
| Layer 2 template | [skills/riftspec-blueprints/assets/riftspec-blueprints-template-layer-2.md](skills/riftspec-blueprints/assets/riftspec-blueprints-template-layer-2.md) | Blank Layer 2 only. | Starting Layer 2 alone or Layer 2 of a separate-file stack. |
| Layer 3 template | [skills/riftspec-blueprints/assets/riftspec-blueprints-template-layer-3.md](skills/riftspec-blueprints/assets/riftspec-blueprints-template-layer-3.md) | Blank entries for one part's Detail. | Starting Layer 3 for one or more parts. |
| Lint script | [skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs](skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs) | Checks layer structure, topic order, ids, costs, risks, concerns and assumptions. Run it on a document or folder. | Checking a blueprint for warnings. |
| Condense and export tool | [skills/riftspec-blueprints/scripts/riftspec-blueprints.mjs](skills/riftspec-blueprints/scripts/riftspec-blueprints.mjs) | Writes a condensed copy of a stack (topics that read None. left out), or exports it as one concatenated blueprint document with a table of contents; `insert` and `delete` add or remove one list item and cascade the new ids and every citation through the stack. | Reading or exporting a single-file blueprint bundle. |
| Extraction brief template | [skills/riftspec-blueprints/assets/riftspec-blueprints-extract-brief-template.md](skills/riftspec-blueprints/assets/riftspec-blueprints-extract-brief-template.md) | Canonical 6-section Intent Extraction Brief template with claim tags and Owner Triage Queue. | Drafting a cited brief during `EXTRACT`. |
| Extraction guide & lazy playbooks | [guide](skills/riftspec-blueprints/references/riftspec-blueprints-extract-guide.md), [docs](skills/riftspec-blueprints/references/riftspec-blueprints-extract-docs.md), [codebase](skills/riftspec-blueprints/references/riftspec-blueprints-extract-codebase.md), [infra](skills/riftspec-blueprints/references/riftspec-blueprints-extract-infra.md), [conversations](skills/riftspec-blueprints/references/riftspec-blueprints-extract-conversations.md) | Untrusted-data rules, 4-step `EXTRACT` workflow, and 4 small family playbooks loaded only when that source family is active. | Extracting candidate intent from existing artifacts before `AUTHOR`. |
| Extraction scripts | [riftspec-blueprints-extract-inventory.mjs](skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-inventory.mjs) & [riftspec-blueprints-extract-lint.mjs](skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs) | Deterministically scans local sources with SHA-256 digests and secret/binary guards, and lints Intent Extraction Briefs across 13 rules. | Before and after drafting an Intent Extraction Brief. |
| Publishing guide | [skills/riftspec-blueprints/references/riftspec-blueprints-publish-guide.md](skills/riftspec-blueprints/references/riftspec-blueprints-publish-guide.md) | Prose-first guide for publishing blueprints and references into Word/Google Docs–ready Markdown (whitepapers, executive briefs, proposals, RFPs, or custom outlines). | Publishing a blueprint as a human-readable technical write-up. |
| Publishing scripts | [riftspec-blueprints-publish-inventory.mjs](skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-inventory.mjs) & [riftspec-blueprints-publish-lint.mjs](skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs) | Extracts a coverage inventory (`Not supplied:`, costs, risks, limits, decisions, `--ref` files) before drafting, and checks the published prose document for leaked blueprint syntax and Word/Docs hazards. | Before and after publishing a prose document. |
| Worked extraction brief | [docs/example-extract-brief.md](docs/example-extract-brief.md) | Worked multi-source Intent Extraction Brief for the to-do app (`codebase` + `conversations`, lint-verified). | Seeing what a cited extraction brief looks like before `AUTHOR`. |
| Extract reference | [docs/extract.md](docs/extract.md) | How to run the `EXTRACT` workflow, example prompts, CLI commands, and worked example links. | Extracting candidate intent from existing artifacts. |
| Exported blueprint concat | [docs/example-exported.md](docs/example-exported.md) | The to-do app example concatenated as one blueprint document with a table of contents (`riftspec-blueprints.mjs export`). | Seeing what raw single-file export produces. |
| Published prose document | [docs/example-published.md](docs/example-published.md) | Worked prose-first technical write-up generated via the `PUBLISH` workflow (Word/Google Docs–ready narrative, lint-verified). | Seeing what a human-readable published prose document looks like. |
| Publish reference | [docs/publish.md](docs/publish.md) | How to run the `PUBLISH` workflow, example prompts, CLI commands, and before/after links. | Publishing a blueprint into a human-readable prose write-up. |
| Tool reference | [docs/tool.md](docs/tool.md) | How `condense`, `export`, `insert`, and `delete` work, TOC rules, and exit codes. | Condensing, exporting, or editing numbered items safely. |
| Lint reference | [docs/lint.md](docs/lint.md) | What each lint check does, how to run it with `--strict` and `--impact`, and exit codes. | Understanding lint output or running it in a gate. |

## Worked examples

| Example | Path | What it shows |
|---------|------|---------------|
| Community garden (idea) | [skills/riftspec-blueprints/references/riftspec-blueprints-example.md](skills/riftspec-blueprints/references/riftspec-blueprints-example.md) | An idea with Vision and Structure only, no Detail or construction. Shows how to write when it is still a shared vision before anyone builds. |
| To-do app (software) | [skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/](skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/) | All three layers, written as separate files. Shows how value ids flow from Layer 1 through paths in Layer 2 to rules in Layer 3. Shows how to write Construction for each part with means and limits. A `README.md` in the folder explains what to notice. |
| Library booking (open-means spec) | [skills/riftspec-blueprints/references/riftspec-blueprints-example-library-booking.md](skills/riftspec-blueprints/references/riftspec-blueprints-example-library-booking.md) | An open-means spec for others to answer: the issuer fixes the need, parts and limits, and leaves the means open. Shows how to leave Detail open and mark it `Not supplied:` for the implementer or vendor to fill. |

Compare the To-Do App blueprint across its lifecycle artifacts: [docs/example-extract-brief.md](docs/example-extract-brief.md) (pre-`AUTHOR` Intent Extraction Brief), [docs/example-exported.md](docs/example-exported.md) (single-file exported concat), and [docs/example-published.md](docs/example-published.md) (prose-first published document).

## Contributing

Riftspec Blueprints is a one-person Public Beta looking for honest feedback. Open a [GitHub Issue](https://github.com/TylerJPresley/riftspec-blueprints/issues) for bugs, friction, or standard proposals. See [CONTRIBUTING.md](CONTRIBUTING.md) for the human workflow and the rules that bind contributors. See [AGENTS.md](AGENTS.md) for agent execution rules.

## License

MIT (see [LICENSE](LICENSE))
