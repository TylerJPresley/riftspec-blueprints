# Intent Extraction Brief: To-Do App

Status: Untrusted Draft — Pending Owner Triage

This worked example shows the output of the `EXTRACT` workflow combining two pre-existing artifacts for the To-Do App: a legacy codebase (`S1`) and stakeholder alignment notes (`S2`). Every claim is tagged and cited so the Owner can triage `Keep / Accident / Change` before `AUTHOR` writes the `rsb-*.md` blueprint stack.

## 1. Sources

| ID | Path / Origin | Family | Provenance | Notes |
|---|---|---|---|---|
| S1 | `legacy-todo-app/` | codebase | sha256:4a7f9c2e8b1d6034e5a912f7c8b031d6a2e4f8c19b7d3052a6e8c4f10b2d9a3e | Legacy phone/web task tracker repository scanned via `riftspec-blueprints-extract-inventory.mjs` |
| S2 | `notes/stakeholder-alignment-2026-04-15.md` | conversations | captured:2026-04-15 | Product owner & maintainer kickoff alignment notes |

## 2. Candidate Layer 1: Vision

- [observed] Keepers carry many small personal and work commitments and need a trusted place to record each item in under five seconds, group items their own way, and see what is due today or overdue on open. Source: S2:stakeholder-alignment-2026-04-15.md:9
- [observed] The app serves one keeper's own commitments first with deliberate shared groupings for household or small-team lists, and explicitly excludes note-taking, long documents, and project planning with task dependencies. Source: S2:stakeholder-alignment-2026-04-15.md:18
- [observed] Commitments must stay private by default—readable only by the keeper and people explicitly added to a shared grouping—and the whole system must remain operable by one maintainer at low running cost. Source: S2:stakeholder-alignment-2026-04-15.md:26
- [hypothesis] Offline read and write support with automatic reconciliation on reconnect appears intended from the client-side IndexedDB queue, though the alignment notes did not specify offline conflict precedence. Source: S1:src/presence/offline-queue.mjs:14

## 3. Candidate Layer 2: Structure

- [observed] Authentication and session issuance live in `src/access/`, isolating keeper identity checks before any task or folder query runs. Source: S1:src/access/session.mjs:1
- [observed] Task storage (`src/ledger/`), named groupings (`src/folders/`), due-date evaluation (`src/timing/`), push/email dispatch (`src/notifier/`), and multi-device sync (`src/presence/`) operate as six distinct modules. Source: S1:src/index.mjs:12
- [observed] Outbound notification delivery connects to an external push/email gateway configured via `NOTIFY_WEBHOOK_URL` (env var name only; no credential read). Source: S1:src/notifier/dispatch.mjs:27
- [hypothesis] `src/timing/` and `src/notifier/` both read system time independently; consolidating "now" behind a single Timing seam may better match stakeholder expectations for consistent due-date alerts. Source: S1:src/timing/evaluator.mjs:8

## 4. Candidate Layer 3: Detail & Constraints

- [observed] Each active commitment belongs to exactly one grouping via a non-null `folder_id` foreign key and carries `due_at`, `completed_at`, and `owner_id` fields. Source: S1:src/ledger/store.mjs:34
- [observed] Hard-coded payload and batch caps enforce `MAX_TITLE_CHARS = 200`, `MAX_SYNC_BATCH = 500`, and `ALERT_WINDOW_SECONDS = 60`. Source: S1:src/config/limits.mjs:6
- [observed] Account closure deletes keeper commitments and revokes active device sessions across the primary database. Source: S1:src/access/close-account.mjs:19
- [hypothesis] Offline edits currently use last-write-wins timestamps per task field; confirm whether concurrent offline edits to the same shared grouping require conflict preservation instead of overwrite. Source: S1:src/presence/reconcile.mjs:41

## 5. Contradictions, Accidents & Gaps

- [contradiction] Legacy sharing code allows any member of a shared grouping to remove other members or unshare the grouping, whereas stakeholder notes state only the grouping creator should control sharing membership. Sources: S1:src/folders/sharing.mjs:52, S2:stakeholder-alignment-2026-04-15.md:39
- [contradiction] The legacy notifier skips alert dispatch during a hard-coded quiet window (`22:00–07:00 UTC`), whereas stakeholder notes require due alerts within one minute regardless of time zone. Sources: S1:src/notifier/dispatch.mjs:61, S2:stakeholder-alignment-2026-04-15.md:45
- [accident] Completed tasks older than 30 days are silently pruned by a leftover nightly cron job (`src/ledger/cleanup.mjs`), contradicting the goal that done items remain findable later. Source: S1:src/ledger/cleanup.mjs:17
- [gap] Whether a keeper may invite a person who has no account yet—or only an existing keeper—to a shared grouping is Not supplied: confirm invitation policy with the Owner?
- [gap] Which notification channels a keeper may choose (push, email, SMS) and who covers for the single maintainer when away are Not supplied: confirm channel scope and backup coverage with the Owner?
- [gap] Whether the app must support multiple languages (internationalization) is Not supplied: confirm translation scope with the Owner?

## 6. Owner Triage Queue

| ID | Candidate Item | Tag | Owner Action | Decision |
|---|---|---|---|---|
| T1 | Confirm offline read/add support and conflict reconciliation rules | hypothesis | Confirm / Drop | Pending |
| T2 | Consolidate shared notion of "now" under Timing before Notifier dispatch | hypothesis | Confirm / Drop | Pending |
| T3 | Shared grouping unshare/membership authority (any member vs. creator only) | contradiction | Keep / Accident / Change | Pending |
| T4 | Remove legacy `22:00–07:00 UTC` quiet-hours suppression in Notifier | contradiction | Keep / Accident / Change | Pending |
| T5 | Legacy 30-day nightly prune of completed tasks (`src/ledger/cleanup.mjs`) | accident | Keep / Accident / Change | Pending |
| T6 | Allow inviting non-account users to shared groupings or existing keepers only? | gap | Confirm / Drop | Pending |
| T7 | Allowed notification channels, maintainer backup coverage, and multi-language scope | gap | Confirm / Drop | Pending |
