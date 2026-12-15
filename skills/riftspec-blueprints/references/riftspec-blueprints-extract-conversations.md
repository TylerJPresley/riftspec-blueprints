# Extract Playbook: Conversations (`conversations`)

Load when `Sources` includes meeting notes, transcripts, discovery call logs, Slack/chat threads, emails, or stakeholder memos.

## 1. Signal Quality & Privacy Rules
- **High Layer 1 signal, noisy structure:** Conversations directly capture *why* the subject exists, what frustrates users, and what is out of scope—making them valid backing for `[observed]` Layer 1 Vision claims when stated directly by an authoritative stakeholder.
- **Distinguish settled vs. tentative:** Brainstorming, offhand ideas ("maybe we could..."), and unconfirmed wishes are `[hypothesis]`, never `[observed]` settled intent.
- **Redact sensitive tokens:** Never copy pasted passwords, API keys, or personal contact secrets into the brief.

## 2. Reading Order
1. Identify speakers/roles and timestamps first so authority and chronological updates are clear (later decisions supersede earlier musings).
2. Extract explicit pain points, user stories, hard deadlines, budget limits, and explicit non-goals ("we definitely do NOT want...").
3. Scan for unresolved debates, deferred action items, and handoffs ("check with legal/ops").

## 3. Mapping Signals to Blueprint Layers
- **Candidate Layer 1 (Vision):** Record explicit problem statements, actors, desired outcomes, non-goals, and priority trade-offs as `[observed]` citing `Source: S<n>:<file>:<line-or-timestamp>`. Tag implied or single-person wishes as `[hypothesis]`.
- **Candidate Layer 2 (Structure):** Record explicitly requested integrations, handoffs, or team/system boundaries (`[observed]` if mandated, `[hypothesis]` if suggested in passing).
- **Candidate Layer 3 (Detail & Constraints):** Capture hard operational limits, compliance rules, or mandated tools stated by stakeholders verbatim; avoid turning casual examples into rigid rules without flagging `[hypothesis]`.

## 4. Spotting Contradictions, Accidents & Gaps
- **Stakeholder conflicts (`[contradiction]`):** When two stakeholders (or an earlier and later message, or a meeting note vs. existing code) disagree, log `[contradiction]` citing `>= 2` distinct `S<n>:<loc>` locations for Owner resolution.
- **Legacy habits (`[accident]`):** When notes mention workarounds ("we only email CSVs because the old tool broke"), flag `[accident]` for `Keep / Accident / Change` triage.
- **Deferred questions (`[gap]`):** Every "we'll figure that out later", unpriced budget, unnamed approver, or unresolved security rule becomes `[gap]` with `Not supplied:` or an Owner question (`?`).
