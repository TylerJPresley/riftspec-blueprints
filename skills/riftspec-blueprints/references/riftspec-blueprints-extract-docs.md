# Extract Playbook: Docs (`docs`)

Load when `Sources` includes PRDs, specs, RFCs, READMEs, wikis, policies, RFPs, or architecture prose.

## 1. Reading Order
1. Read titles, scope/non-goal headings, dates, and status banners first to spot stale or superseded drafts.
2. Scan explicit requirements (`must`, `shall`, `never`, SLAs, compliance standards, budgets) and named user personas before narrative background.
3. Check tables, appendices, and open-question lists for unstated exclusions and hard limits.
4. Use the inventory's `L<n>` outline to read requirements in one pass—keep bullets concise (1–2 lines) and write the brief directly instead of re-grepping line numbers.

## 2. Mapping Signals to Blueprint Layers
- **Candidate Layer 1 (Vision):** Explicit problem statements, actors/outsiders, core user value, success metrics, qualities, and explicit non-goals map here as `[observed]` with `Source: S<n>:<file>:<line-or-heading>`. Tag vague marketing claims or inferred goals as `[hypothesis]`.
- **RFP/SOO section-authority rule:** Vendor-staffing, desired-skills, personnel qualifications, and proposal-evaluation sections govern procurement selection rather than settled product behavior—map them as `[hypothesis]`, never `[observed]`.
- **Candidate Layer 2 (Structure):** Named subsystems, handoffs, external integrations, and responsibility splits map to candidate parts and seams (`[observed]` when explicitly specified, `[hypothesis]` when only sketched in prose).
- **Candidate Layer 3 (Detail & Constraints):** Concrete rules, state transitions, quotas, retention windows, regulatory constraints, and mandated construction choices map here verbatim—never round or soften numbers.

## 3. Contradictions, Accidents & Gaps to Flag
- **Doc vs. doc or doc vs. code drift:** Whenever two documents (or a doc and a `codebase`/`infra` source) disagree on a limit, actor, or flow, log `[contradiction]` citing both exact `S<n>:<loc>` locations.
- **Aspirational vs. shipped features:** Flag roadmap items mixed with current behavior as `[hypothesis]` or `[contradiction]` if code lacks them.
- **Unread normative references:** Log every unread external attachment, form, schema, or URL referenced normatively (e.g., `QASP`, `FS-2700-3b`, linked policies/standards) as `[gap]` (`Not supplied:`).
- **Unanswered blanks:** Convert `TBD`, `TODO`, passive hand-waving ("fast", "secure", "scalable" with no threshold), and missing security/permission/cost rules into `[gap]` items with `Not supplied:` or an explicit Owner question (`?`).

## 4. Pitfalls to Avoid
- Do not copy marketing fluff into Vision or treat stale READMEs as ground truth over running code.
- Preserve source wording and explicitly flag truncated or cut-off source lines as `[gap]` instead of silently completing or smoothing them over.
- Do not lift raw `>` blockquotes as non-verbatim summaries; state synthesized claims concisely with exact citations.
- Do not invent missing numbers or owner decisions—route every ambiguity to `## 6. Owner Triage Queue`.
