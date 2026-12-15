# Extract Playbook: Codebase (`codebase`)

Load when `Sources` includes application repositories, libraries, scripts, manifests, or test suites.

## 1. Strict Vision Rule
Code proves **what runs today**, never **why it was wanted**. When `Sources` contains only `codebase` (or `infra`) artifacts, tag every `Candidate Layer 1: Vision` claim `[hypothesis]`—never `[observed]`. Only `docs` or `conversations` sources justify `[observed]` Vision claims.

## 2. Reading Order (Inventory First)
1. Start from the `riftspec-blueprints-extract-inventory.mjs` output: inspect `Manifests & Dependencies`, `Module & Directory Map`, `Entrypoints`, `Tests`, `External Calls & Outsiders`, and `Environment Variables & Hard-Coded Limits`.
2. Read **tests before deep implementation**: assertions and fixtures are the strongest signal for intentional rules, edge cases, and failure modes.
3. Trace entrypoints (CLI commands, HTTP routes, jobs, event handlers) into core domain modules to map real part boundaries and seams.
4. Inspect configuration parsers, validators, and error handlers for hard limits, state machines, and external dependencies.

## 3. Mapping Signals to Blueprint Layers
- **Candidate Layer 1 (Vision):** Infer likely user jobs, actors/outsiders (from auth roles and external clients), and qualities (offline cache, retry loops) strictly as `[hypothesis]` citing the triggering code path.
- **Candidate Layer 2 (Structure):** Map cohesive modules/packages to candidate parts (`[observed]`), internal interfaces/events to seams between parts, and outbound HTTP/SDK/DB/subprocess clients to seams with outsiders.
- **Candidate Layer 3 (Detail & Constraints):** Record concrete validation rules, state enums, concurrency locks, env var **names only**, and hard-coded limits (`MAX_ITEMS = 500`, timeouts, payload caps) as atomic single-topic `[observed]` bullets citing every referenced `S<n>:<file>:<line>`.
- **Protocol & wire-contract precision:** Preserve exact grammars, padded vs. unpadded encodings, framing/termination, KDF/AEAD params, and error contracts—never collapse distinct sibling encodings or formulas.

## 4. Spotting Accidents, Contradictions & Gaps
- **Accidents (`[accident]`):** Check runtime/language version (`go.mod`, `engines`, `python_requires`) plus inline comments and tests first so version-defined behavior is not misclassified; flag dead paths, inconsistent validation, workarounds, and unscheduled timers for `Keep / Accident / Change` triage.
- **Contradictions (`[contradiction]`):** Flag conflicting limits or rules across two files (or code vs. tests/docs) citing `>= 2` distinct `S<n>:<loc>` locations.
- **Gaps (`[gap]`):** Missing business goals, SLAs, retention rules, ownership, and authz intent become `[gap]` with `Not supplied:` or an Owner question (`?`).
