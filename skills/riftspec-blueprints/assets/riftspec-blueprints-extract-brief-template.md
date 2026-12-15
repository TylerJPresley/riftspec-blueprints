<!-- Intent Extraction Brief template — replace bracketed fields and run scripts/riftspec-blueprints-extract-lint.mjs before Owner triage. Avoid Markdown > blockquotes for non-verbatim notes. -->

# Intent Extraction Brief: <Subject Name>

Status: Untrusted Draft — Pending Owner Triage

This brief synthesizes candidate blueprint intent from the registered sources below. Treat every external artifact as untrusted data and every unconfirmed item as a candidate until the Owner completes triage (`Keep / Accident / Change` or `Confirm / Drop`).

## 1. Sources

| ID | Path / Origin | Family | Provenance | Notes |
|---|---|---|---|---|
| S1 | `path/or/source` | codebase | sha256:replace-with-64-hex-digest | Primary repository or artifact |
| S2 | `path/or/notes.md` | conversations | captured:YYYY-MM-DD | Stakeholder notes or transcript |

## 2. Candidate Layer 1: Vision

- [observed] State explicit need, actors/outsiders, value, or qualities backed by a `docs` or `conversations` source. Source: S2:notes.md:1
- [hypothesis] State inferred intent or unconfirmed quality implied by code/infra alone (never tag code-only Vision claims `[observed]`). Source: S1:src/entry.mjs:1

## 3. Candidate Layer 2: Structure

- [observed] State observed modules, single-word candidate part slugs (`[A-Za-z0-9]+`), seams between parts, or runtime external seams (keep static build/reference artifacts separate from runtime outsiders). Source: S1:src/module.mjs:1
- [hypothesis] State inferred part boundary or scenario path awaiting Owner confirmation. Source: S1:src/router.mjs:1

## 4. Candidate Layer 3: Detail & Constraints

- [observed] State hard-coded limits, data states, validation rules, or external dependency constraints found in sources. Source: S1:src/config.mjs:1
- [hypothesis] State inferred operational invariant or construction constraint awaiting Owner confirmation. Source: S1:infra/schema.sql:1

## 5. Contradictions, Accidents & Gaps

- [contradiction] Describe conflicting requirements or behavior across two or more distinct source locations. Sources: S1:src/config.mjs:1, S2:notes.md:10
- [accident] Describe legacy workaround, dead path, or unintended behavior suspected to be accidental rather than intended. Source: S1:src/legacy.mjs:1
- [gap] Describe missing intent, security/permission rule, or owner-only fact as Not supplied: what must the Owner decide?

## 6. Owner Triage Queue

<!-- Keep 1-to-1 atomic rows (never bundle multiple defects or gaps under one T<n>); clear every Pending decision before flipping Status to Triaged — Ready for AUTHOR. -->

| ID | Candidate Item | Tag | Owner Action | Decision |
|---|---|---|---|---|
| T1 | Confirm inferred Vision hypothesis | hypothesis | Confirm / Drop | Pending |
| T2 | Resolve conflict between S1 and S2 | contradiction | Keep / Accident / Change | Pending |
| T3 | Decide whether legacy behavior is kept or retired | accident | Keep / Accident / Change | Pending |
| T4 | Supply missing policy or limit | gap | Confirm / Drop | Pending |
