# Extract Playbook: Infrastructure & Schemas (`infra`)

Load when `Sources` includes Terraform/IaC, SQL migrations/schemas, OpenAPI/Proto/GraphQL contracts, Docker/Compose, Kubernetes manifests, or CI/CD workflows.

## 1. Strict Vision & Secret Rules
- **No `[observed]` Vision from infra alone:** Deployed topology and schemas prove operational shape, never business intent. Tag any Layer 1 Vision candidate inferred from infra/schemas alone as `[hypothesis]`.
- **Zero state/secret access:** Never read `.tfstate`, `.tfstate.backup`, `.env*`, private keys, or credential stores. Extract resource topologies, schema constraints, and environment variable **names only**.

## 2. Reading Order
1. **Data & API contracts first:** SQL schemas/migrations, Prisma/Proto/OpenAPI/GraphQL files expose canonical entities, invariants (`NOT NULL`, `UNIQUE`, foreign keys, enums), and public seams.
2. **Runtime topology second:** Compose, Kubernetes, Terraform, and Dockerfiles reveal services, data stores, queues, ingress/egress boundaries, and outsider dependencies.
3. **Policies, versions & pipelines third:** Cross-check IAM/RBAC, OIDC `subjects` vs. CI `on:` triggers/`if:` gates/action wrapper defaults (e.g., `setup-terraform` exit-code masking), `## Suppressions & Policy Overrides` vs. security docs/ADRs, and version dotfiles (`.terraform-version`, `.tool-versions`) vs. CI setup actions and `required_version`/feature needs.

## 3. Mapping Signals to Blueprint Layers
- **Candidate Layer 1 (Vision):** Infer availability, compliance, residency, or multi-region expectations strictly as `[hypothesis]` with `Source: S<n>:<file>:<line>`.
- **Candidate Layer 2 (Structure):** Map deployed services, workers, and managed stores to candidate parts (`[observed]`), internal topics/RPCs to seams between parts, and external SaaS/DNS/IdP/SMTP endpoints to seams with outsiders.
- **Candidate Layer 3 (Detail & Constraints):** Extract table/entity states, uniqueness/referential rules, payload/CPU/memory/timeout limits, retry/DLQ policies, retention TTLs, encryption/TLS enforcement, and least-privilege roles as `[observed]`.

## 4. Spotting Accidents, Contradictions & Gaps
- **Accidents (`[accident]`):** Reserve `[accident]` for unintended quirks (wildcards `*`, disabled TLS/checks, orphaned resources, unexplained overrides), not explicitly documented trade-offs (log documented choices as `[observed]`, or `[contradiction]` if docs disagree).
- **Contradictions (`[contradiction]`):** Flag schema vs. app drift, CI trigger/OIDC or wrapper-default conflicts, unaligned version pins, or policy skips contradicting security docs, citing `>= 2` distinct `S<n>:<loc>` locations.
- **Gaps (`[gap]`):** Missing RTO/RPO targets, cost ceilings, backup ownership, and data-deletion policies become `[gap]` items with `Not supplied:` or an Owner question (`?`).
