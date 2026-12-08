<!-- Worked prose-first publication Markdown generated via the Riftspec Blueprints PUBLISH workflow from skills/riftspec-blueprints/references/riftspec-blueprints-example-todo-app/ -->
# Personal Task Management Application: Technical Architecture and Product Specification

## 1. Overview and Product Direction

People carry dozens of small personal and work commitments in their heads throughout the day—tasks due today, obligations coming up later in the week, and errands spanning both home and work. When those commitments live only in memory, items slip until they are overdue and it becomes difficult to tell at a glance what actually needs attention right now.

This specification describes a personal task management application designed as a single trusted place to capture commitments quickly, organize them into custom groupings, track what is due against the keeper's local time, receive timely reminders when the app is closed, and stay seamlessly synchronized across a phone and a web browser. It serves two primary groups of users—an individual keeper managing their own commitments across personal devices, and household or small-team members who collaborate inside explicitly shared groupings—while relying on three external touchpoints: the keeper's own phone and computer, the system clock and calendar, and an external notification channel for reminders when the app is not open.

By design, the application prioritizes individual ownership with deliberate, limited sharing rather than attempting to become a full team workspace. It focuses tightly on fast capture, custom groupings, time-aware due views, external alerts, durable history of completed items, multi-device sync, and shared groupings. Long-form note-taking, document authoring, dependency-driven project planning, and role-heavy team workflows remain explicitly outside scope.

## 2. System Architecture and Component Boundaries

To keep the system simple enough for a single maintainer to build and operate reliably, the application is divided into six focused components—Access, Ledger, Folders, Timing, Notifier, and Presence—coordinated around two shared foundations: a proven keeper identity established by Access that scopes every data operation, and a single authoritative notion of current time drawn from the clock and calendar so due dates mean the same thing in every view and alert.

Two deliberate architectural boundaries keep complexity contained. First, all due-date evaluation is centralized in Timing rather than duplicated across views and reminders, ensuring that "due today," "overdue," and "upcoming" never disagree. Second, cross-device synchronization and offline conflict reconciliation are isolated inside Presence rather than embedded inside Ledger or Folders, allowing the core storage components to stay clean while concentrating distributed sync behavior in a single place.

### Identity and Access Control

Access verifies that a user is the rightful owner of an account and supplies every downstream component with a trusted keeper identity so personal tasks stay isolated and shared groupings reach only named members. Internally, Access separates credential verification from session tracking across three core states: accounts (unverified, active, or locked), sessions (open on a proven device or ended), and credentials.

Keeper secrets are stored exclusively as slow one-way hashes with per-account salts and are never readable in plain text, even by the application's maintainer or in the event of a database copy. Every authentication proof and admission crosses over an encrypted transport, and open sessions are represented by signed, expiring credentials returned by the device on subsequent requests. Invalid proofs are rejected without opening a session, and repeated failed attempts in a short window trigger an explicit account lock with clear notice to the keeper rather than silent throttling—protecting the account while keeping the rightful owner informed. Once credentials are presented, admission completes within two seconds.

### Commitment Storage and History

Ledger is the authoritative store for every commitment, tracking its text, optional due value, assigned grouping, and lifecycle state (active, done, or removed). Rather than storing only the latest snapshot of each item, Ledger pairs its commitment store with an ordered change log recording when each edit occurred and who made it—a foundational choice that makes offline reconciliation possible when edits happen across disconnected devices.

Every write is committed to durable local storage before the application confirms the save to the keeper, and is handed off to Presence for synchronization only afterward. That local-first write path guarantees two core behaviors simultaneously: the keeper receives save confirmation within one second without waiting on network round trips, and saved commitments survive app closures, dead batteries, and lost connections. Every stored commitment carries its keeper's identity and every read is strictly scoped to that identity. Marking a commitment done removes it from the active list while keeping it findable in storage—completed and removed items are never silently discarded until the keeper explicitly clears them.

### Groupings and Selective Sharing

Folders manages the keeper's named groupings—such as Work or Groceries—along with their display order and sharing membership. Groupings are intentionally flat and top-level rather than nested, and each commitment belongs to exactly one grouping at a time so there is never ambiguity about where an item lives.

Each grouping is either private to its keeper or shared with a named list of keeper identities. Membership is checked on every read so shared content is never exposed outside its named members. Grouping definitions, ordering changes, and membership updates are durable across restarts and devices, and every change is forwarded to Presence so collaborators and secondary devices stay aligned without manual intervention.

### Time Evaluation and Scheduling

Timing evaluates each commitment's due date or timestamp against the current clock and classifies items into due today, overdue, upcoming, or undated. Timing is deliberately stateless—it stores no commitment data of its own and computes verdicts on demand against the keeper's current local time zone rather than caching stale flags.

When a commitment is given only a due date with no specific time, Timing treats it as due at the end of the keeper's local day so it does not appear overdue prematurely. As soon as a commitment's due moment passes, Timing recognizes it within one minute and notifies Notifier so external reminders fire promptly while matching the keeper's own time zone even while traveling.

### External Notifications

Notifier ensures due commitments are not missed when the application is closed by maintaining a schedule of pending alerts and dispatching messages through the keeper's chosen external notification channel. Keepers select one active channel at a time to guarantee reliable delivery without duplicate alert storms, and may configure quiet hours during which pending alerts are held until quiet hours end.

When the keeper already has the application open and visible, Notifier suppresses external alerts to avoid redundant noise. Outside quiet hours with the app closed, alerts reach the keeper within one minute of a commitment becoming due. To protect privacy across third-party delivery channels, outbound alerts contain only a neutral prompt inviting the keeper to open the application—never the text of the commitment itself—so channel operators cannot read personal task content.

### Offline Sync and Conflict Reconciliation

Presence keeps all of a keeper's devices and every member of a shared grouping consistent, even when edits happen offline. Using a per-device sync tracker and a deterministic reconciler, Presence lets devices read and add commitments locally with zero network connectivity and exchanges pending updates as soon as a connection returns. When both devices are online, a change made on one device appears on another within a few seconds, scoped strictly to the keeper's own devices and named members of any shared grouping.

When two devices modify the same commitment while disconnected, Presence orders edits by the timestamp and originating device carried on each change; in a direct tie on the same commitment, the latest change wins and the competing edit is recorded as superseded. Crucially, whenever a conflicting edit is superseded, the application surfaces that event clearly to the keeper so no work ever disappears silently.

## 3. Service Standards, Lifecycle, and Operational Economics

Product success is anchored to five concrete user outcomes: capturing a new commitment in under five seconds from decision to saved state, viewing today's and overdue commitments immediately on launch without searching or filtering, seeing cross-device edits propagate within a few seconds automatically, receiving closed-app due alerts within one minute, and never losing a saved commitment or exposing it to an unintended recipient.

Operational lifecycle practices protect those guarantees over time. Releases update the phone app and web page compatibly so keepers running older versions continue to be served until they upgrade. As usage grows, running components are monitored so the maintainer is warned before any part approaches capacity while remaining within latency and durability limits. Schema or storage migrations carry existing commitments forward without interrupting access, component or network outages degrade cleanly into lossless offline operation, and closing an account permanently erases the keeper's commitments from every store and device so nothing remains readable.

The architecture is sized to stay affordable for one maintainer. Initial implementation of the phone and web interfaces is estimated at 4,800 USD one-off, while ongoing infrastructure runs approximately 50 USD per month—35 USD per month for Ledger storage and serving plus 15 USD per month for external alert delivery—all funded directly by the maintainer.

## 4. Risks, Working Assumptions, and Open Items

Three key operational risks shape the design. The highest-severity risk—a keeper accidentally sharing a grouping with the wrong person—is mitigated through explicit, limited per-grouping sharing rather than open workspace defaults. The medium-severity risk of concurrent offline edits overwriting each other is addressed by isolating conflict resolution in Presence with deterministic reconciliation and visible superseded-edit notices. The low-severity risk of service downtime while the single maintainer is away still requires a defined backup coverage plan.

Several working assumptions underpin current sizing and behavior: keepers use ordinary personal devices with intermittent consumer connectivity, maintain hundreds rather than millions of live commitments across a small enough set of groupings to display at once, remain authenticated per device until session expiry rather than re-authenticating on each action, rely on device-reported local time zones, and rarely edit the exact same shared commitment at the exact same instant. If any of these assumptions shifts substantially—for example, archival scale, high-concurrency team editing, or manual time-zone management—the corresponding storage, sync, or session rules will need to be revisited.

Before locking final implementation details and release budgets, several specific open items and product questions still require confirmation from the maintainer. Operationally, the maintainer must quantify the expected monthly hours required to run the service and designate who covers operational incidents when the primary maintainer is unavailable.

On sharing and access policy, three decisions remain open: whether a keeper may invite someone who does not yet hold an account to a shared grouping or only existing registered keepers, whether a shared grouping has a single owner who alone may unshare it or whether any member may unshare it, and how long an authenticated device session stays open before requiring the keeper to prove their identity again.

Finally, two broader product questions could revise downstream design and cost estimates once settled: whether the application must support multiple languages (which would require re-weighing product qualities and repricing development), and which specific external notification channels keepers may choose (fixing Notifier's external interface and confirming the 15 USD per month alert estimate).
