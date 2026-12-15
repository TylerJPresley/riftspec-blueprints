# Extract Playbook: Infrastructure & Schemas (`infra`)

Load when `Sources` includes Terraform/IaC, SQL migrations/schemas, OpenAPI/Proto/GraphQL contracts, Docker/Compose, Kubernetes manifests, or CI/CD workflows.

## 1. Strict Vision & Secret Rules
- **No `[observed]` Vision from infra alone:** Deployed topology and schemas prove operational shape, never business intent. Tag any Layer 1 Vision candidate inferred from infra/schemas alone as `[hypothesis]`.
- **Zero state/secret access:** Never read `.tfstate`, `.tfstate.backup`, `.env*`, private keys, or credential stores. Extract resource topologies, schema constraints, and environment variable **names only**.

## 2. Reading Order
1. **Data & API contracts first:** SQL schemas/migrations, Prisma/Proto/OpenAPI/GraphQL files expose canonical entities, invariants (`NOT NULL`, `UNIQUE`, foreign keys, enums), and public seams.
2. **Runtime topology second:** Compose, Kubernetes, Terraform, and Dockerfiles reveal services, data stores, queues, ingress/egress boundaries, and outsider dependencies.
3. **Policies & pipelines third:** IAM/RBAC definitions, network policies, autoscaling/quota blocks, and CI/CD workflows reveal trust boundaries, scaling caps, and lifecycle operations.

## 3. Mapping Signals to Blueprint Layers
- **Candidate Layer 1 (Vision):** Infer availability, compliance, residency, or multi-region expectations strictly as `[hypothesis]` with `Source: S<n>:<file>:<line>`.
- **Candidate Layer 2 (Structure):** Map deployed services, workers, and managed stores to candidate parts (`[observed]`), internal topics/RPCs to seams between parts, and external SaaS/DNS/IdP/SMTP endpoints to seams with outsiders.
- **Candidate Layer 3 (Detail & Constraints):** Extract table/entity states, uniqueness and referential rules, payload/CPU/memory/timeout limits, retry/DLQ policies, retention TTLs, encryption/TLS enforcement, and least-privilege roles as `[observed]`.

## 4. Spotting Accidents, Contradictions & Gaps
- **Accidents (`[accident]`):** Flag wildcard permissions (`*`), disabled TLS/checks, orphaned tables or unused queues, and unexplained manual overrides for Owner `Keep / Accident / Change` triage.
- **Contradictions (`[contradiction]`):** Flag schema vs. app-code mismatches, or staging vs. production quota conflicts, citing `>= 2` distinct `S<n>:<loc>` locations.
- **Gaps (`[gap]`):** Missing RTO/RPO targets, cost ceilings, backup ownership, and data-deletion policies become `[gap]` items with `Not supplied:` or an Owner question (`?`).
