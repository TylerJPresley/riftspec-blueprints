---
name: riftspec-blueprints
description: "Author, extract, lint, export, and publish 3-layer Riftspec Blueprint specs — describe any subject as three zoom layers (Vision, Structure, Detail) so a person or a model can make it from the documents, extract candidate intent from existing docs, codebases, infrastructure, or conversations into a cited brief before authoring, export a blueprint stack into a single condensed file, or publish a blueprint and accompanying references into clean, prose-first publication Markdown (RFPs, whitepapers, executive briefs, or custom outlines) ready for Word or Google Docs. Use to write a blueprint by interviewing the owner and then writing the layers; to extract and triage intent from existing artifacts before authoring; to review or audit an existing blueprint, layer by layer; to build a subject from a blueprint, asking the person wherever it says `Not supplied:`; or to publish a blueprint into a human-readable prose write-up. Not for a quick note or a one-off answer."
license: "MIT"
compatibility: "Plain Markdown; only the scripts in scripts/ need a Node.js LTS"
metadata:
  version: "0.5.0"
---

# Riftspec Blueprints (three zoom layers for any subject)

Intent: describe a subject in layers, each holding one kind of content, so anyone, person or model, can make the subject from the documents without asking. The stack is the spec that steers what gets built. It is loaded into models as context, so it stays light: context and intent at a high level, and no less than a maker needs.

## Choose the workflow
- EXTRACT: reverse-engineer or synthesize existing docs, codebases, infrastructure/schemas, or conversations into a cited, lint-verified Intent Extraction Brief for Owner triage before AUTHOR. The request says extract, reverse-engineer, ingest, synthesize, or seed a blueprint from existing artifacts.
- AUTHOR: write a blueprint, or review one. The request says document, specify, blueprint, plan, review or audit.
- BUILD: make the subject from a blueprint that exists. The request says build, make, implement or create from it.
- PUBLISH: transform an existing blueprint (and any extra reference documents) into clean, prose-first publication Markdown (RFP, whitepaper, executive brief, or a user-supplied outline) ready for Word or Google Docs. (For raw single-file blueprint concatenation preserving IDs, run `scripts/riftspec-blueprints.mjs export` instead.)
- A request for extraction plus authoring runs EXTRACT (through Owner triage) first, then AUTHOR. A request for authoring plus implementation or publication runs AUTHOR first, then BUILD or PUBLISH.
- A subject without purpose and parts (a quick note, a one-off answer) needs none of these.

## Files
Load a file when its job comes up, and no sooner.

| Path | Load when |
|---|---|
| `references/riftspec-blueprints-guide.md` | Always first for AUTHOR/BUILD: the core guide (definitions, rules, how the layers depend on each other, procedure, formatting, views, separate files, where a project's blueprints live). |
| `references/riftspec-blueprints-guide-layer-1.md` | Interviewing for, writing or checking Layer 1. |
| `references/riftspec-blueprints-guide-layer-2.md` | The same for Layer 2. |
| `references/riftspec-blueprints-guide-layer-3.md` | The same for Layer 3, or building a part. |
| `assets/riftspec-blueprints-template.md` | Starting a whole stack in one document. |
| `assets/riftspec-blueprints-template-layer-1.md`, `assets/riftspec-blueprints-template-layer-2.md`, `assets/riftspec-blueprints-template-layer-3.md` | Starting one layer, one part's Detail, or a file of a stack in separate files. |
| `assets/riftspec-blueprints-extract-brief-template.md` | Drafting an Intent Extraction Brief during EXTRACT. |
| `references/riftspec-blueprints-example.md` | Unsure how Layers 1 and 2 look: a community garden, an idea. |
| `references/riftspec-blueprints-example-todo-app/` | Unsure how all three layers look, or how a stack in separate files looks: a software product. |
| `references/riftspec-blueprints-example-library-booking.md` | Writing an open-means spec for others to answer: the issuer fixes the need, parts, and limits and leaves the means `Not supplied:`. |
| `references/riftspec-blueprints-extract-guide.md` | Running EXTRACT: untrusted-data rules, 4-step workflow, claim tags, and Owner triage handoff to AUTHOR. |
| `references/riftspec-blueprints-extract-docs.md` | Lazy playbook: loaded only when EXTRACT sources include `docs`. |
| `references/riftspec-blueprints-extract-codebase.md` | Lazy playbook: loaded only when EXTRACT sources include `codebase`. |
| `references/riftspec-blueprints-extract-infra.md` | Lazy playbook: loaded only when EXTRACT sources include `infra`. |
| `references/riftspec-blueprints-extract-conversations.md` | Lazy playbook: loaded only when EXTRACT sources include `conversations`. |
| `references/riftspec-blueprints-publish-guide.md` | Publishing a blueprint and reference documents into prose-first publication Markdown (whitepapers, executive briefs, proposals, RFPs, or custom outlines). |
| `scripts/riftspec-blueprints-extract-inventory.mjs` | Scanning local source directories/files into a deterministic Source Inventory (`S1..SN`, SHA-256, secret/binary guards) before drafting an Intent Extraction Brief. |
| `scripts/riftspec-blueprints-extract-lint.mjs` | Linting an Intent Extraction Brief for valid schema, claim tags, citations, contradictions, code-only Vision guard, triage queue, placeholders, and secret leaks. |
| `scripts/riftspec-blueprints-lint.mjs` | Linting a blueprint or folder, and the impact check. |
| `scripts/riftspec-blueprints.mjs` | Condensing a blueprint for reading, exporting it as one concatenated blueprint document, or adding or deleting one list item with its cascade. |
| `scripts/riftspec-blueprints-publish-inventory.mjs` | Extracting a fact and `Not supplied:` coverage inventory from a blueprint and optional `--ref` external files before publishing prose. |
| `scripts/riftspec-blueprints-publish-lint.mjs` | Checking a published prose Markdown document for leaked blueprint IDs/scaffolding, raw HTML, bad heading hierarchy, and numbered list walls. |
| `LICENSE` | Never: MIT. |

## EXTRACT
Turn existing artifacts into a cited, untrusted-until-triaged Intent Extraction Brief before writing any `rsb-*.md` blueprint files.
1. Run `node scripts/riftspec-blueprints-extract-inventory.mjs <source-path>...` on local directories/files to register `S1..SN` with deterministic SHA-256 digests and secret/binary guards (for remote URLs or external exports, capture via harness-native tools or ask the Owner).
2. Load `references/riftspec-blueprints-extract-guide.md` and **only** the lazy playbook(s) matching the active source families:

| Source family | Lazy playbook (load only when active) |
|---|---|
| `docs` | `references/riftspec-blueprints-extract-docs.md` |
| `codebase` | `references/riftspec-blueprints-extract-codebase.md` |
| `infra` | `references/riftspec-blueprints-extract-infra.md` |
| `conversations` | `references/riftspec-blueprints-extract-conversations.md` |

3. Draft the Intent Extraction Brief from `assets/riftspec-blueprints-extract-brief-template.md` (`Status: Untrusted Draft — Pending Owner Triage`), tagging every claim (`[observed]`, `[hypothesis]`, `[contradiction]`, `[accident]`, `[gap]`) with `Source: S<n>:<loc>` (never `[observed]` in Layer 1 Vision from `codebase`/`infra` alone).
4. Run `node scripts/riftspec-blueprints-extract-lint.mjs <brief.md>` until exit `0`, walk the Owner through `Owner Triage Queue` (`Keep / Accident / Change` or `Confirm / Drop`), flip to `Status: Triaged — Ready for AUTHOR`, and hand off into `AUTHOR`.

## AUTHOR
1. Load the core guide. Resolve where the blueprints live (core guide, Where the blueprints live) and give that path to every script. Start from the template that fits the job (core guide, How to fill it out).
2. Interview the owner, unless the owner has already specified the subject in full. Follow the core guide's Procedure, How to interview, and keep the question log. Load each layer's guide file when the interview reaches that layer, and ask each topic's `Ask the owner`. To fill `Not supplied:` items in an existing blueprint, make them the agenda.
3. Write layer by layer, from each topic's `How to write it`. The core guide's Short stacks says which layers a subject needs and which topics are required; load a layer's guide file only for a layer you write. Its Views across the layers, Formatting and A stack in separate files apply where they come up.
4. Check each layer: run its `Check` lines and its `Check (whole layer)`, and fix every no, or note why.
5. Audit: follow the core guide's Procedure, Audit.
6. Run `node scripts/riftspec-blueprints-lint.mjs <blueprint.md or folder>`. It reports warnings and a count of `Not supplied:` items; fix or explain each warning.

### Review an existing blueprint
Take the layers present one at a time. For each, load its guide file, run step 4 on it, then go to the next layer. Then run steps 5 and 6. The audit source is what the owner gave: the seed, the answers, the question log. Report findings by layer, each with the fix.

## BUILD
The builder is an agent working with a person. The blueprint is the reference for what to make.
1. Resolve where the blueprints live (core guide, Where the blueprints live). To build one part, read only the core guide, the Layer 3 guide file, that part's Detail, and the Layer 1 and Layer 2 entries it cites. In a stack of separate files, that part's Detail is the file Layer 2 Standing names. Layer 1 gives intent and success measures, Layer 2 the parts and seams, Layer 3 the part's Rules, Limits and Construction. Assumptions are built on as given.
2. Find every `Not supplied:` (search the text for it). Park all open blanks in `questions.md` grouped by part, then resolve them with the person one narrow sub-topic/plane inside a single part per turn (splitting dense parts across turns per `How to interview` in the core guide) before building the part each blank blocks. Build the unblocked parts meanwhile. Never fill a `Not supplied:` with a guess, a default or an example value.
3. Build part by part, in the order the Layer 2 seams allow. Each part meets its Responsibility, Rules and Limits and keeps its seams as named. Use the means Construction names. Where Construction is silent on a means and no Rule or Limit depends on the choice, choose the plainest means and tell the person; where one does depend on it, ask.
4. Check the result against the blueprint: each Layer 1 value scenario along its Layer 2 path, each Layer 3 rule and limit, each success measure. Use a test or a command where the subject allows one; for a document, a read-through against each rule. Report each by id. When the subject has tests of its own, run them against the build and report each failure by the id of the rule it breaks.
5. When the blueprint contradicts itself, or the work shows an assumption is wrong (`If wrong:` says what moves), stop that part and tell the person. The blueprint changes only with the person's yes, and then gets the impact check (Limits).
6. Report: what was built, what was checked and how, `Not supplied:` items still open, and the choices made in step 3. When the person answers a `Not supplied:`, offer to write the answer into the blueprint so it stays the source; the written answer gets the impact check (Limits).

When building software inside a harness using Riftspec Agent Framework, follow its Stage 2–5 planning, verification, and review lifecycle rather than coding ad hoc directly from Layer 3.

## PUBLISH
Turn a verified blueprint (and any extra reference documents) into cohesive, human-presentable publication Markdown suitable for copying or importing into Microsoft Word or Google Docs.
1. Run `node scripts/riftspec-blueprints-publish-inventory.mjs <blueprint.md or folder> [--ref <path>]...` to extract every `Not supplied:` blank, cost, risk, open concern, limit, and decision so nothing is dropped or invented.
2. Load `references/riftspec-blueprints-publish-guide.md`. Follow any user-supplied outline verbatim; otherwise write cohesive, authoritative narrative prose tailored to the reader—never bold-lead bullet dumps or table-for-everything summaries. Keep Traceability Appendix off by default unless requested.
3. Run `node scripts/riftspec-blueprints-publish-lint.mjs <published-file.md>` and resolve every finding until exit `0`.
4. Review the finished draft against the inventory and source blueprint (in fresh context when a reviewer role is available) to confirm zero invented facts and zero dropped limits, risks, costs, or blanks.

## Limits
- An agent works with a person: it asks, confirms and reports. It never fills a `Not supplied:`, an owner-only fact, or an intent or security/permission question on its own. Safe routine Layer 3 construction defaults (not constrained by a Rule or Limit, not security, permission, or outward-facing, and not an owner-only fact) are proposed explicitly as reviewable Decisions with `Reason:` for the owner to accept or veto, or applied only when the owner delegates routine defaults.
- After any change to a blueprint, run the impact check (`node scripts/riftspec-blueprints-lint.mjs --impact <id>[,<id>...] <blueprint-or-folder>`, naming every id changed) and settle every element it lists before moving on.
- When a change adds or deletes a list item, run `node scripts/riftspec-blueprints.mjs insert <id> <blueprint> --text <text>` or `delete <id> <blueprint>` first, read the impact, settle every unresolved citation, then add `--apply`.
- Never record an answer for a lower layer that changes an upper layer. Move it to the upper layer first, have the owner confirm it there, then cascade it down.
- Change a blueprint under review only when the owner asks.

Prevents: content in the wrong layer, invented facts, documents nobody can make from, and builds that guess.
