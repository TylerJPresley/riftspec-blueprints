# Publishing Guide (Blueprints & References → Publication Markdown)

Intent: transform structured Riftspec Blueprints and accompanying reference documents into genuine, prose-first publication Markdown suitable for copying or importing into Microsoft Word or Google Docs as the technical foundation of a larger write-up.
Applies: whenever publishing a whitepaper, executive brief, technical proposal, formal procurement write-up, or stakeholder document from a blueprint and reference sources.

## 1. Write Like a Human Publication, Not an AI Summary

The goal is a refined document a human can read cover to cover—or paste straight into Word or Google Docs as the technical core of a larger write-up—not a compressed bulleted cheat sheet.

- **Prose first:** Explain background, architecture, component behavior, trade-offs, requirements, and operational economics in complete, well-paced narrative paragraphs with natural transitions between sections.
- **No AI bullet dumps or table-for-everything shortcuts:** Do not replace prose explanations with bold-lead bullet lists (`- **Feature:** one-sentence recap`) or force narrative sections (users, architecture, component flows) into tables.
- **Use tables sparingly and only for genuinely tabular data:** Reserve Markdown tables for structured schedules, comparison matrices, or compact checklists where side-by-side columns genuinely aid scanning. Keep every other section in clear narrative prose.
- **Preserve full technical substance:** Publishing refines how facts are presented; it never strips away concrete rules, edge cases, failure behaviors, limits, costs, or constraints just to make the document shorter.

## 2. Choose the Document Shape

1. **Bring-Your-Own-Outline First:** If the Owner supplies a company template, document outline, or stakeholder headings, **follow their section structure verbatim** and map facts from the blueprint and reference files into the matching sections. Record any required template section that has no backing data in the source files as `[TBD — confirm with owner]` (never invent answers).
2. **General Publication Lenses (when no outline is supplied):**
   - **Technical Specification / Whitepaper (default):** Full narrative depth exploring problem context, scope, architectural structure, component interactions, design trade-offs, service limits, lifecycle operations, economics, risks, assumptions, and open items.
   - **Executive Brief:** Concise 1–2 page decision narrative covering problem context, recommended direction, scope boundaries, headline cost and risk posture, and open decisions.
   - **External / Formal Proposal Core:** Authoritative technical core covering purpose, scope and exclusions, functional capabilities, mandatory limits, governance/assumptions, and explicit open items derived from every `Not supplied:` blank—ready to drop into any organization's own wrapper template.

## 3. Transforming Blueprint Structures into Cohesive Prose

A Riftspec Blueprint is engineered for linting and impact tracing, not executive reading. Rewrite its raw structures into natural narrative:

- **Need & Focus → Overview and Scope:** Open with cohesive paragraphs explaining the problem, who faces it, what the system delivers, and what remains explicitly outside scope.
- **Actors, Outsiders & Parts → Architectural Narrative:** Introduce actors, external dependencies, and system components in flowing paragraphs, explaining how each part interacts with the others and why boundaries exist.
- **Value (`Given/when/then`), Scenario Paths & Rules → Capability Subsections:** Group related behaviors into dedicated prose subsections (one per component or capability area) written in clear, active-voice sentences covering both normal operation and failure or concurrency rules. Never dump raw `Given/when/then` lists into the body.
- **Limits & Qualities → Mandatory Standards & Constraints:** State every threshold, privacy boundary, access rule, and operational invariant explicitly in authoritative prose, keeping every hard limit verbatim without rounding, softening, or inventing numbers.
- **Costs, Risks & Decisions → Economics, Governance & Assumptions:** Weave funding structure, decision rationale, working assumptions, and risk mitigations into clear paragraphs that explain *why* choices were made.
- **`Not supplied:` & Open Concerns → Explicit Open Items:** Never invent an answer to smooth over a gap. Convert every `Not supplied:` blank from the inventory produced by `scripts/riftspec-blueprints-publish-inventory.mjs` into an explicit open item requiring owner confirmation.
- **External References (`--ref`):** Synthesize supporting research, policies, RFCs, or architecture notes directly into the relevant narrative sections and cite them naturally by title or link.

## 4. Word & Google Docs–Safe Markdown Rules

To ensure clean copy-paste and import into Microsoft Word, Google Docs, Notion, or Pandoc:

1. **Heading hierarchy (`H1`–`H3` only):** One `#` document title, `##` major sections, and `###` subsections. Never skip heading levels (`H1 → H3`) and avoid `H4+` deep nesting.
2. **Zero raw HTML:** Use pure Markdown only—no `<div>`, `<br>`, `<br/>`, `<span>`, `<details>`, or inline styles. (Standard Markdown autolinks like `<https://example.com>` are fine.)
3. **Zero leaked blueprint scaffolding in body prose:** Never leave raw blueprint IDs (`vision-3.1`, `structure-6.2`, `detail.api-4.1`, `view.ops-1`), `Not supplied:`, `Realizes`, `Answered by`, `Raised by`, or `Paid by` tokens inside narrative prose.
4. **No walls of numbered lists:** Never emit long uninterrupted numbered sequences (`>= 8` items); write prose paragraphs and subsections instead.
5. **Diagrams:** Only include Mermaid diagrams if the target destination renders Mermaid; for Word/Google Docs publications, explain flows directly in clear narrative prose.

## 5. Optional Traceability Appendix (Off by Default)

Keep internal blueprint IDs out of the document by default so it reads like a native publication. Only when the Owner explicitly requests traceability (for example, for regulated reviews or engineering sign-off), append a final `## Appendix: Traceability` section mapping published section headings back to their source blueprint IDs (`vision-*`, `structure-*`, `detail.*`, `view.*`).

## 6. Verification Before Delivery

1. Run `node scripts/riftspec-blueprints-publish-lint.mjs <published-file.md>` and resolve all findings until exit `0`.
2. Read the published document as a human reader—verify it reads as cohesive, authoritative prose rather than a bulleted summary—and cross-check your inventory output from `node scripts/riftspec-blueprints-publish-inventory.mjs` to confirm zero invented facts and zero dropped limits, risks, costs, or blanks.
