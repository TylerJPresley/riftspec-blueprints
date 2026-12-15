# Extracting Intent: Existing Artifacts to Blueprint Brief

Riftspec Blueprints ships an **`EXTRACT`** workflow alongside `AUTHOR`, `BUILD`, and `PUBLISH` for reverse-engineering and synthesizing pre-existing documents, codebases, infrastructure/schemas, and conversations into a cited, lint-verified **Intent Extraction Brief** before writing `rsb-*.md` blueprint files.

## When to Use `EXTRACT` vs. Starting `AUTHOR` Directly

| Situation | Use | Output |
|---|---|---|
| Greenfield idea or well-understood subject specified directly by the Owner | `AUTHOR` workflow | Blueprint (`<subject>.md` or `rsb-*.md`) authored through single-plane Owner interviews. |
| Brownfield codebase, scattered PRDs/wikis, SQL/Terraform schemas, or meeting notes that contain drift, legacy workarounds, or conflicting claims | `EXTRACT` workflow → Owner triage → `AUTHOR` | Cited **Intent Extraction Brief** (`Status: Untrusted Draft — Pending Owner Triage`), mechanically linted and triaged (`Keep / Accident / Change`) before seeding `AUTHOR`. |

## How the 4-Step Workflow Works

1. **Deterministic Source Inventory (`riftspec-blueprints-extract-inventory.mjs`):** Scans one or more local directories or files, assigns deterministic `S1`, `S2`, ... IDs, computes 64-hex `sha256` digests, infers source families (`docs`, `codebase`, `infra`, `conversations`), and maps manifests, entrypoints, schemas, tests, external calls/subprocesses, environment variable **names only**, hard-coded numeric limits, and `## Suppressions & Policy Overrides`—while strictly refusing to read `.env*`, private keys, credentials, `.tfstate*`, binary files, and escaping/broken symlinks.
2. **Lazy Source Playbooks:** Load [`riftspec-blueprints-extract-guide.md`](../skills/riftspec-blueprints/references/riftspec-blueprints-extract-guide.md) and **only** the playbook(s) matching the active source families so context stays lean on both local and cloud models:
   - `docs` → [`riftspec-blueprints-extract-docs.md`](../skills/riftspec-blueprints/references/riftspec-blueprints-extract-docs.md)
   - `codebase` → [`riftspec-blueprints-extract-codebase.md`](../skills/riftspec-blueprints/references/riftspec-blueprints-extract-codebase.md)
   - `infra` → [`riftspec-blueprints-extract-infra.md`](../skills/riftspec-blueprints/references/riftspec-blueprints-extract-infra.md)
   - `conversations` → [`riftspec-blueprints-extract-conversations.md`](../skills/riftspec-blueprints/references/riftspec-blueprints-extract-conversations.md)
3. **Cited Intent Extraction Brief:** Starting from [`riftspec-blueprints-extract-brief-template.md`](../skills/riftspec-blueprints/assets/riftspec-blueprints-extract-brief-template.md), synthesize candidate Layer 1/2/3 claims, contradictions, legacy accidents, and gaps. Every claim carries exactly one tag (`[observed]`, `[hypothesis]`, `[contradiction]`, `[accident]`, `[gap]`) and cites `Source: S<n>:<loc>` (or `Not supplied:` / an Owner question for `[gap]`). Code-only or infra-only sources can never back `[observed]` claims in Layer 1 Vision—only `[hypothesis]`.
4. **Mechanical Lint & Owner Triage (`riftspec-blueprints-extract-lint.mjs`):** Checks all 17 brief invariants (title, status, 6 canonical sections, source registry, strict 64-hex `sha256:` digests `[invalid-source-hash]`, single valid claim tag, citations, no dangling `S<n>`, `>= 2` distinct locations on `[contradiction]`, code-only Vision guard, Owner Triage Queue actions, complete non-`[observed]` category coverage `[missing-triage-coverage]`, zero `Pending` rows when `Triaged` `[untriaged-pending]`, no unlabeled placeholders, and zero leaked secrets). Once exit `0`, walk the Owner through `## 6. Owner Triage Queue` (`Keep / Accident / Change` or `Confirm / Drop`), clear every `Pending` decision, flip status to `Status: Triaged — Ready for AUTHOR`, and hand off into `AUTHOR`.

## Example Prompts

**Reverse-engineer a legacy repo plus meeting notes:**
> Use the Riftspec Blueprints skill (`EXTRACT`). Inventory `../legacy-app/` and `notes/kickoff-meeting.md`, draft an Intent Extraction Brief in `docs/intent-brief.md`, lint it, and walk me through the Owner Triage Queue before authoring the blueprint.

**Consolidate scattered product specs and policies:**
> Use the Riftspec Blueprints skill (`EXTRACT`) on `docs/prd-v2.md` and `docs/security-policy.md`. Surface any contradictions or unanswered gaps in an Intent Extraction Brief before we start `AUTHOR`.

**Extract structural seams and limits from schemas and IaC:**
> Use the Riftspec Blueprints skill (`EXTRACT`) on `infra/` and `db/migrations/`. Keep Layer 1 Vision strictly as `[hypothesis]` items and flag every hardcoded limit or suspicious permission for triage.

## CLI Commands

```sh
# 1. Scan one or more local source paths into a deterministic Source Inventory
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-inventory.mjs path/to/repo/ path/to/notes.md -o source-inventory.md

# Optional scan bounds (defaults: --max-files 500, --max-bytes 262144)
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-inventory.mjs path/to/repo/ --max-files 250 --max-bytes 131072

# 2. Lint an Intent Extraction Brief (tolerates optional leading YAML frontmatter)
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs docs/example-extract-brief.md
```

## Worked Example (To-Do App)

Compare the multi-source extraction brief alongside the resulting To-Do App blueprint stack:

- **Intent Extraction Brief (`EXTRACT` workflow, lint-verified):** [`docs/example-extract-brief.md`](example-extract-brief.md)
- **Resulting Blueprint Stack (8 separate `rsb-*.md` files):** [`skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/`](../skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/)
