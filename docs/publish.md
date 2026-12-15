# Publishing: Blueprints to Human-Readable Markdown

Riftspec Blueprints ships a **`PUBLISH`** workflow alongside `EXTRACT`, `AUTHOR`, and `BUILD` for transforming a structured blueprint (and any accompanying reference documents) into cohesive, prose-first publication Markdown ready to copy and paste or import into **Microsoft Word**, **Google Docs**, Notion, or Pandoc.

## When to Use `PUBLISH` vs. `riftspec-blueprints.mjs export`

| Need | Use | Output |
|------|-----|--------|
| Single-file technical blueprint bundle preserving numbered IDs and `Given/when/then` structure | `riftspec-blueprints.mjs export` | Concatenated blueprint with table of contents (deterministic script). |
| Human-presentable prose document for executives, stakeholders, or formal write-ups (whitepaper, executive brief, proposal core, or custom company template) | `SKILL.md` `PUBLISH` workflow + publish scripts | Cohesive narrative prose with zero leaked internal IDs or blueprint scaffolding, verified by `riftspec-blueprints-publish-lint.mjs`. |

## How the 4-Step Workflow Works

1. **Fact & Blank Inventory (`riftspec-blueprints-publish-inventory.mjs`):** Extracts every `Not supplied:` blank, `Cost`, `Risk`, `Open Concern`, `Limit`, and `Decision` from the blueprint plus metadata for any `--ref` external reference files so nothing is silently dropped or invented.
2. **Narrative Draft:** Load [`riftspec-blueprints-publish-guide.md`](../skills/riftspec-blueprints/references/riftspec-blueprints-publish-guide.md) and rewrite the blueprint and references into cohesive human prose—mapping directly into any user-supplied outline/template or using a clean technical publication structure. Avoid bold-lead bullet dumps and table-for-everything shortcuts; keep the Traceability Appendix off by default unless requested.
3. **Mechanical Leak & Formatting Lint (`riftspec-blueprints-publish-lint.mjs`):** Verifies zero leaked blueprint IDs (`vision-3.1`, `detail.api-1.2`, `view.ops-1`), zero raw blueprint scaffolding (`Not supplied:`, `Realizes`, `Answered by`, `Raised by`, `Paid by`), zero raw `Given/when/then` dumps, zero raw HTML (`<div>`, `<br/>`, `<hr/>`), clean `H1`–`H3` heading hierarchy, and no walls of 8+ consecutive numbered items.
4. **Faithfulness Check:** Cross-check the finished narrative against the inventory and source blueprint to confirm zero invented numbers or dropped limits, risks, costs, or blanks.

## Example Prompts

**Bring your own company outline or template:**
> Use the Riftspec Blueprints skill (`PUBLISH`). Transform `docs/blueprints/` and `docs/market-notes.md` into cohesive prose following the section headings in `templates/outline.md`. Save the result to `docs/technical-writeup.md`.

**Whitepaper or technical proposal draft:**
> Use the Riftspec Blueprints skill (`PUBLISH`) to turn `docs/blueprints/` into a clean, prose-first technical document ready to paste into Word.

**Executive Brief with Traceability Appendix:**
> Use the Riftspec Blueprints skill (`PUBLISH`) to turn `docs/blueprints/` into a 2-page Executive Brief for leadership, and include an `Appendix: Traceability` at the back.

## CLI Commands

```sh
# 1. Extract the coverage inventory from a blueprint file or directory (plus optional extra references)
node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-inventory.mjs docs/blueprints/ --ref docs/notes.md -o publish-inventory.md

# 2. Lint the published narrative Markdown for leaked blueprint syntax and Word/Google Docs hazards
node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs docs/technical-writeup.md
```

## Worked Before & After Example (Same Blueprint: To-Do App)

Compare the exact same multi-file blueprint across all three forms:

- **Source Blueprint (8 separate `rsb-*.md` files):** [`skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/`](../skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/)
- **Exported Single-File Concat (`riftspec-blueprints.mjs export`):** [`docs/example-exported.md`](example-exported.md)
- **Published Prose Document (`PUBLISH` workflow, Word/Google Docs–ready):** [`docs/example-published.md`](example-published.md)
