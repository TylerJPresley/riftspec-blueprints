# Riftspec Blueprints

Version: 0.6.0
Status: Draft

A Riftspec Blueprints stack describes any subject, at any scale, in three layers. Every layer zooms into one element of the layer before it. The layers are the same everywhere; only the content changes. This is a guide, not a strict template: use what fits the subject, and leave out a layer it does not need.

Riftspec Blueprints is a lightweight framework for spec-driven development, for anyone or anything. Models load it as context, so it stays small and high level, carrying context and intent. Use it for RFPs (requests for proposals), software documentation, project steering, standards, policies, ideas and more. As loose suggestions, Layer 1 reads like a product brief, Layer 2 like a high-level design and Layer 3 like a technical design for one part of the subject.

**Short stacks.** Write every layer the subject needs; a layer the subject does not need is left out whole. A layer that is written holds all of its topics, in their order and numbered from 1: 12 in Layer 1, 11 in Layer 2 and 12 in each Layer 3 part. A topic with nothing to say reads `None.`, and a fact nobody has given reads `Not supplied: <what is needed>`. The required topics are, in Layer 1: Need, Actors and outsiders, Value, Focus, Assumptions and Decisions; in Layer 2: Parts, Seams between parts, Assumptions and Decisions; and in each Layer 3 part: Responsibility, Rules, Limits, Assumptions and Decisions. A required topic holds real content, except Assumptions and Decisions, which may read `None.`. Every other topic is optional and may read `None.`; give it content when a maker would otherwise have to ask. An idea often has no costs, risks or open concerns, and those topics then read `None.`. A condensed copy and an exported document, described under "A condensed copy" and "An exported document", are the exceptions: they leave out topics that hold nothing for a reader.

## Definitions

- **Subject:** a bounded thing that has a purpose and parts.
- **Part:** a named piece of a subject with one responsibility, stated in one line in Layer 2. A unit of responsibility, not of where or how it is run. Name a part with a word Layer 1 does not use in another sense, so a name points to one thing.
- **Seam:** a place where a part meets another part, or the subject meets what lies beyond it, with what crosses and in which direction. A seam is named `<From> to <To>`, the same in Layer 2 and Layer 3. A seam is about responsibility, not about where parts run.
- **Layer:** one kind of content about a subject, written for one audience at one zoom level.
- **Standing:** whether a part has its own stack or is described inside its subject's stack. A part gets its own stack when someone can use it on its own. Standing names the file of a part's Detail when it has its own file, and the folder or file of a part's own stack.
- **Stack:** the set of layers that describe one subject, written as one document or as one file per layer.

## Element types

Every element has exactly one of these types, and a reader can tell which: stated beside its name, once for a list of one type (a topic such as Parts or Inside does so by its name), or plainly in its sentence. Subject and Part are types too, defined above.

- **Actor:** a person, role or group that uses the subject or is served by it.
- **Outsider:** something beyond the subject's boundary that it depends on or exchanges with.
- **Piece:** a grouping inside one part, that cannot stand on its own. Pieces appear only inside that part's entry in Layer 3; they are never listed in Layer 2.
- **Means:** the specific tool, material or method a piece is made with, described in Detail under Construction.

## Rules for the layers

1. The layers are rings, with Layer 1 innermost: a layer may refer to the layers inside it, never to the layers outside it. A change to an inner layer reaches every layer outside it.
2. A parent names its parts, each with a one-line responsibility; that is the parent's own content. A part's Detail is an entry in the parent's stack (in its document or its `rsb-detail-<part>.md` file) or a stack of its own named in Layer 2 Standing; either way the parent never depends on how the part works inside.
3. Each layer holds one kind of content, stated in its Intent. Content of another kind belongs in the layer that holds it. Specific means (tools, materials, methods) are named in Layer 3, under Construction. Earlier layers name them only when they are a constraint stated in Layer 1. Layers 1 and 2 carry no code, commands, exact strings or schemas; those are Detail. An outsider's interface (endpoints, fields, errors) is written in Layer 3, in the Seams and Limits of the part that calls it, at the depth of an internal one and naming the outsider's own documentation and version as its source; Layer 2 names the outsider and the seam, what crosses and in which direction.
4. Layer 3 is written where a maker needs it, as an entry in this stack or as the part's own stack. A part with no Layer 3 entry in this stack is built from its Layer 2 entry alone or from its own stack, and a Layer 1 scenario whose path runs only through such parts needs no Layer 3 rule here. A subject made of independent members needs only its upper layers; the lower layers are those members' own stacks. Nesting is unlimited: any part may have its own stack, and any subject may have any number of peers.
5. Every layer ends with its costs, then its risks, then its open concerns, then its assumptions, then its decisions. Each cost says what it takes and who pays; each risk says what could go wrong, how badly and what answers it; each open concern says what is unsettled and who raised it; each assumption says why we think so; each decision says why. Costs, risks and open concerns are valid in every layer. They weigh most in Layer 3, where a maker meets the amount, the harm and the unsettled question, and least in Layer 1.

## How the layers depend on each other

Every layer rests on the layers above it, Layer 1 highest (the innermost ring in Rule 1). These four rules keep the layers saying one thing.

- **Fill top down.** Settle the layer above before the layer below, and within a layer ask in the order of its Contents. Where an upper answer is missing, write `Not supplied: <what is needed>` there. Every element below that rests on it carries the gap, with its own `Not supplied:` or by citing the gap's id.
- **Changes cascade down.** A change to an element reopens every element below it that cites it: paths and rules by the scenario id they realize, and costs, risks, open concerns, assumptions and decisions that name its id. Find them with `node scripts/riftspec-blueprints-lint.mjs --impact <id> <blueprint or folder>`, which also takes several ids joined by commas (`vision-3.1,vision-3.2`), and settle each. A Limit cites its Layer 1 quality by name, so when a quality changes, re-read every Limit that cites it.
- **A lower answer can change an upper layer.** When an answer for Layer 2 or Layer 3 contradicts or adds to what a layer above says, the answer is a change to that layer: write it there, have the owner confirm it, then cascade it down.
- **A decision reopens when its basis changes.** A decision's `Reason:` and the ids it cites are its basis. When either changes, ask the decision again.

## How to fill it out

- Start from the template that fits the job, in `assets/` of the skill folder. Optional topics are marked `(optional)` in the template. Delete the marker when you fill the topic in, and write `None.` under an optional topic that has nothing to say.
  - A whole stack in one document: `riftspec-blueprints-template.md`, the full template. It is authoritative; the three cuts follow it.
  - Layer 1 alone or Layer 2 alone: `riftspec-blueprints-template-layer-1.md` or `riftspec-blueprints-template-layer-2.md`.
  - One part's Detail: `riftspec-blueprints-template-layer-3.md`, one entry for each part that has Detail.
  - A file of a stack in separate files: the matching cut, saved under the file's name (see "A stack in separate files").
- Given, when, then is the form for tracing: Layer 1 value scenarios, Layer 2 scenario paths and Layer 3 rules that say `Realizes <id>` are written so, and one scenario keeps its form down the layers. Elsewhere it is a suggestion for clearer context; rules, limits and refusals may be written plainly. Costs, Risks and Open Concerns keep their own required form, which includes Given, when, then (see their topics in the layer guides).
- Write every list as a standard Markdown ordered list: `1.`, `2.`, `3.` at the start of each line, counting up by one with no gap. Never write `-`, `*` or `+` lists. This holds in every topic of every layer, in a part's entry and in a view. A paragraph is not a list and has no number; Need, Focus and Responsibility are written as paragraphs. Under Value, Costs, Risks, Open Concerns, Assumptions and Decisions (every layer) and under Scenario paths, Rules, Limits and Construction, each item is its own list item, never a paragraph. A `None.` line, a `Title:` line, a table row and a fenced block are not items. A `Not supplied:` line standing alone is not an item either; write `3. Not supplied: <what is needed>` as an item where something must cite the gap.
- An item's id is its topic's number, a dot and its place in the list. The topic's number is the number in its heading (`### 6. Qualities and constraints`), which is its number in the layer guide. Place 1 under topic 6 of Layer 1 is `vision-6.1` and place 3 is `vision-6.3`; place 1 under Construction (topic 7) of the part Session is `detail.session-7.1`. A list nested inside an item is written under it, indented to the item's text (three spaces under `1.` to `9.`, four under `10.` to `99.`), and counts `1.`, `2.` again; it extends the id, so place 2 of the list nested under `vision-6.1` is `vision-6.1.2`. A citation writes the full id, with the document in front joined by a hyphen (`vision`, `structure` or `detail.<part>`); a bare number is never a citation. Write no number inside an item's text: the list gives it. Cite an item by its id, never by its count or its place in words (`the third quality`, `item 2 above`, `see 6.2`). The lint warns on those forms (`count-ref`), and only an id citation moves with the item when a list changes.
- An item's id follows its place in the list, so it is not fixed. Deleting an item closes the gap, and adding an item before the end of a list pushes the later items down; either way the ids of every later item in that list, and of every item nested in them, shift. Cascade the change in this order. First, run `--impact` on the item's id, before the edit, and read every place that cites it and how. Second, adjust the later items one at a time: give each its new place, and rewrite every citation of each id that moved, in every layer and file of the stack, to the new id. Third, a citation of the deleted item cannot be rewritten: the citing item reopens for the owner, who settles it before the change is final. Last, run the lint, which reports a citation of an id past the new end of its list as `id-ref`. Adding an item at the end of a list moves nothing. A rule split off a long rule is a new item, and the long rule says where the rest went. The tool does these steps for one change: `riftspec-blueprints.mjs delete <id> <blueprint>` or `riftspec-blueprints.mjs insert <id> <blueprint> --text <text>` prints the impact, the shift and every citation it will rewrite, and `--apply` writes them all or none. It rewrites ids and `settles open concern` numbers only; a sentence that names an item by its count draws a `count-ref` warning, and you rewrite it as an id citation first; a sentence that names an item by its words stays as written.
- Write `Basis:`, `If wrong:`, `Reason:`, `Source:` and wrapped text on the item's own line or on the lines after it, indented to the item's text, with no blank line before them. They belong to the item and carry no number.
- A part's name is one word of letters and digits. In a full id it is written in lower case, as in `detail.session-7.1`. The same word names the part's file, `rsb-detail-<part>.md`, and its heading `### <Part> (part)`, and it is the name of a part listed in Layer 2.
- An element cites the ids of its own document and of the documents inside it. Layer 3 cites its own part's ids, then `structure` and `vision` ids; Layer 2 cites `structure` and `vision` ids; Layer 1 cites `vision` ids. A part never cites another part's ids; parts relate through their seams.
- A path or rule that realizes a Layer 1 value scenario starts with `Realizes` and that scenario's full id, then keeps the scenario's Given and when text word for word: `1. Realizes vision-3.1. Given ..., when ..., then ...`. A path or rule that realizes no scenario has no `Realizes` sentence.

## Every layer has

Intent, Audience, a Success test written as Given, When, Then, and its Contents in dependency order. Each topic carries three parts: how to write it, what to ask the owner and what to check. Each layer also ends with a check of the whole layer. They are held in one guide file per layer, `riftspec-blueprints-guide-layer-1.md`, `riftspec-blueprints-guide-layer-2.md` and `riftspec-blueprints-guide-layer-3.md`, loaded when that layer's turn comes.

## A stack in separate files

A stack stands complete as one document. It may instead be written as one file per layer in one folder. Keep one document for an idea, for a stack that stops at Layer 2, and for a few small parts. Split when a part's Detail is built separately, changes on its own schedule or has its own owner, or when Layer 3 outweighs Layers 1 and 2 together.

The files sit flat in one folder. The lint finds them by name and ignores every other file.

- `rsb-vision.md` holds Layer 1. There is one per stack.
- `rsb-structure.md` holds Layer 2, and any views at its end. There is one per stack.
- `rsb-detail-<part>.md` holds Layer 3 for one part: the heading `## Layer 3: Detail`, its `Scope:` line and that part's one `### <Part> (part)` entry. `<part>` is the part's name in Parts, in lower case.
- `rsb-` marks a blueprint file. `riftspec-blueprints-` marks the standard's own files.

Each file opens with the stack's `# <Subject>` title and holds its layer exactly as the one document would. Every document carries its own `Status: <value>` under its title, with the value `Draft`, `Review` or `Approved`, so the Vision can be Approved long before the Details. Only `rsb-vision.md` carries `Version:`, and it also carries `Blueprint status: <value>`, the status of the whole blueprint. A single document has only `Status:`. The lint reports every document's status and the blueprint status. A view is a `## View: <name>` section at the end of `rsb-structure.md`; there is no view file.

Each file numbers its own items, and a full id carries the document, so the detail files count apart. A file cites an item by its full id alone, never by a file name.

Standing names each detail file, such as `Ledger: rsb-detail-ledger.md`. The files Standing names and the detail files in the folder are the same set. A part with no Detail has no file and no Standing line. The line `described here` belongs to a stack written as one document.

A part's own stack is a subfolder named by the part's lower-case name, holding that stack's `rsb-` files; Standing reads `Presence: own stack, presence/`. A nested stack has its own ids and is checked by its own run. This guide describes the form; the lint does not descend into it.

Check a folder with `node scripts/riftspec-blueprints-lint.mjs <folder>`.

## Where the blueprints live

A project says where its blueprints live with a line in its `AGENTS.md`, in any section, and fixes the form with a second line. `AGENTS.md` is the only place for them; the defaults never sit in a tool's own folder, such as `.kiro/` or `.claude/`. A project that wants the defaults writes nothing. The line below shows the default directory.

```
Riftspec Blueprints Directory: docs/blueprints/
```

- **Directory:** a directory, never a file. It is relative to the project root, with forward slashes, no leading `./` and a trailing `/`. `./docs/blueprints` and `docs/blueprints` read as the same directory. An absolute path and `~` are not accepted. The default is `docs/blueprints/`.
- **Form:** `Riftspec Blueprints Form: single` or `Riftspec Blueprints Form: separate`. `single` is one document with all three layers, named for the subject; its name does not start with `rsb-` or `riftspec-blueprints-`, which mark blueprint files and the standard's own files. `separate` is one file per layer: `rsb-vision.md`, `rsb-structure.md` and `rsb-detail-<part>.md`. When Form is stated, the agent follows it. When it is not stated, the blueprint is one document until it reaches the limit for breaking it up, then it is split into separate files; the limit is the guidance in "A stack in separate files".
- **Reading:** a line starts with its key after an optional list bullet. The key is case-insensitive, and the value is the rest of the line. The first match wins. The two keys work independently. An invalid value is ignored, the default applies, and the agent reports it.
- **Use:** the agent resolves both values and passes the path as an explicit argument to the lint (including `--impact`), `condense` and `export`: the directory for `separate`, the single file for `single`, because a folder run reads only `rsb-` files. When Form is not stated, the agent takes the current form from what the directory holds: `rsb-` files mean `separate`, one document means `single`. The scripts never read `AGENTS.md`.
- **Missing directory:** the agent creates it only when it writes a new blueprint there. Otherwise it reports that the directory does not exist.
- **Moving between forms:** only when Form is not stated, and when needed, the agent moves a blueprint between `single` and `separate`, keeping every id and every sentence. When Form is stated, the agent never moves the blueprint between forms.

## A condensed copy

The working files hold every topic and are the source of the stack. A condensed copy is generated from them, for reading and for sending on. It leaves out each topic whose whole body is `None.`. It keeps every other topic, including each topic that holds `Not supplied:`, because that is an open question. A topic that stays keeps its number, so every item has the same number and the same id in the copy as in the source.

The first line of a condensed file is `<!-- riftspec-blueprints: condensed (generated; omitted topics read None.) -->`. A reader takes each topic that is not there as `None.`. Each file of a stack condenses on its own.

A condensed copy is never edited by hand: change the source and generate the copy again. The lint reads a condensed file: it does not warn about omitted topics, and it still checks the order of the topics and every citation.

Make a copy with `node scripts/riftspec-blueprints.mjs condense <file or folder> --out <path>`.

## An exported document

An exported document is the stack concatenated into one file, written in the form of one document. It is generated from the source and is never edited by hand. The way is one way: the source, then a condensed copy, then an exported document. The source is the way back: change it and export again.

Exporting condenses each file, then merges all the files of the stack into one document: the `# <Subject>` title with `Version:` from `rsb-vision.md` and `Status:` taken from the Vision's `Blueprint status:`, a table of contents, Layer 1, Layer 2, Layer 3 with one `### <Part> (part)` entry for each part in the order of Parts, and then each view. It leaves out each topic whose whole body is `None.`, and each topic whose whole body is only `Not supplied:` lines. A topic that holds any item stays, with its `Not supplied:` lines. Every item keeps its number and every citation keeps its full id, so each id in the document points to an item inside the document. Topic numbers have gaps, as in a condensed copy. Exporting stops when a kept line cites an id that would sit in a topic it leaves out. A Standing line still names the source file of its part.

The first line of an exported document is `<!-- riftspec-blueprints: condensed, exported (generated; each omitted topic read None. or held only open questions) -->`. A reader takes each topic that is not there as empty, or as not yet answered. The lint reads this line as it reads the condensed marker.

Make one with `node scripts/riftspec-blueprints.mjs export <file or folder> --out <file>`. The command prints each topic it leaves out and each open question that stays.

## Views across the layers

Views are not layers. A view is optional and refers inward. A view's items are an ordered list like any other, and each is cited as `view.<name>-<place>` (`view.lifecycle-2`), the name written in lower case. A view may cite the ids of any layer; no layer cites a view. A view that stands on its own is a `## View: <name>` section after Layer 3, or at the end of `rsb-structure.md` in a stack of separate files.

- **Lifecycle:** how the subject is produced, put into service, kept working, changed and retired. See Lifecycle view below.

### Lifecycle view

- **Lifecycle:** how the subject is produced, put into service, kept working, changed and retired, written as a `## View: Lifecycle` section after Layer 3. It is written once for the subject, and again for any part whose lifecycle differs. Name each view with one word that no other view uses (`Lifecycle`, `LifecycleLedger`).
  - For: says how the subject lives over time, which no layer holds.
  - Write: a `## View: Lifecycle` section after Layer 3 with a `Scope:` line and one ordered list item (Given, when, then) for each stage that matters: production, service, upkeep, change, retirement.
  - Example:
    1. Given a change to the app is ready, when the maintainer releases it, then every device runs a compatible version, and a keeper on an older version is still served until they update.
    2. Given a keeper closes their account, when they ask for it, then their commitments are removed from every device and store.
  - Mistake: putting where things run into the parts or seams. Construction records it.
- **Ask the owner:** Lifecycle: ask how it is released, updated and retired, and what happens to data when someone leaves.
- **Check:**
  - [ ] Does the section sit after Layer 3 (or at the end of `rsb-structure.md` in a stack), with a `Scope:` line?
  - [ ] Is each stage that matters named: production, service, upkeep, change, retirement?
  - [ ] Is each stage a Given, when, then scenario?
  - [ ] Does the view add no rule that the layers do not hold?

### Diagrams

A diagram supplements the text; the text is the source of truth. Use a diagram only where it clarifies; Layer 2 is where it helps most. Choose the simplest form that works:
- An indented tree, to show what contains what.
- A seam list, one line per seam: `A → B: what crosses`.
- A Mermaid flowchart, only where the reader's tool draws it.

Every diagram has a title, one scope, and a key if it uses symbols, colours or shapes. Labels state intent, arrows point from the one that initiates, and no meaning rests on colour alone. The community garden example (`riftspec-blueprints-example.md`, beside this file) shows each form.

A fenced block of any kind carries a `Title:` line, as a diagram does.

## Notation

Every layer opens with a title and a one-line scope. A layer that uses symbols, colours or shapes carries a key. Every element has a name, a type, a one-line description and, where it applies, what it is made of. Every relationship has one label that states its intent and points from the one that initiates. Define terms and acronyms where first used. Never carry meaning by colour alone. One scope per view; never mix layers in one view.

## Formatting

**Markup**
- Under the title, write `Version: 0.1.0`, the blueprint's own version, not the standard's, and `Status: Draft`, `Review` or `Approved`. In separate files `Version:` stays in `rsb-vision.md`, which also carries `Blueprint status:`; every file carries its own `Status:`.
- One heading per layer, such as "## Layer 2: Structure", followed by its one-line scope as a line that starts with `Scope:`, for example `Scope: the whole app, divided into parts, with the seams between them and with the outside.`
- Number the topics of a layer, or of a part's entry, from 1 in the layer's order: 1 to 12 in Layer 1, 1 to 11 in Layer 2 and 1 to 12 in each Layer 3 part. The number of a topic is the topic part of an id. A condensed copy and an exported document keep these numbers, so their topic numbers have gaps.
- **External citations & append-only stability:** Inside a blueprint stack, `scripts/riftspec-blueprints.mjs insert` and `delete` rewrite every internal citation automatically when item numbers shift. Once an `Approved` blueprint is cited externally (PRs, git commits, issue trackers, or partner documents), prefer appending new items at the end of a list and marking retired items `(Deprecated: ...)` rather than inserting or deleting above them so external ids never point to a different item.
- Write each Detail entry under `### <Part> (part)`, with its topics as `#### N. <Topic>` in the layer's order.
- Write each scenario as one line: Given …, when …, then …. A value scenario is an item under Value, such as `1. Given …, when …, then …`, cited as `vision-3.1`; its path and its rule start with `Realizes vision-3.1.`
- Write a stand-alone view as a `## View: <name>` section after Layer 3, or at the end of `rsb-structure.md` in a stack of separate files.
- Write costs, risks and open concerns as numbered list items, never as a table.
- A part's own stack may open with `Parent: <subject>, part <part>` before its `## Layer 1: Vision` heading, in its `rsb-vision.md` when split.
- Write a missing fact as `Not supplied: <what is needed>`.
- Write an unfinished-work marker word (`TODO`, `TBD`, `FIXME`) inside a code span or a fenced block; written in prose it draws a warning. A code span opens with a run of backticks and closes at the next run of the same length on the same line, so a span opened with two backticks may hold one. A fenced block opens at a row that starts with three or more backticks or tildes and closes at a row of the same mark at least as long. Close every fence; a block that is never closed draws a warning. To show a run of backticks inside a span, open the span with a longer run and put a space inside each end.

**Diagrams (optional)**

A diagram supplements the text, which is the source of truth; give it a title and, if it uses symbols, colours or shapes, a key. See Views across the layers, Diagrams, before drawing one.

## Procedure

1. Gather the facts about the subject as assertions, and have the owner confirm or correct them: interview the owner, or read the sources of an existing project (see "Starting from an existing project"). Ask by layer:
   - Layer 1: who has the problem, what happens without a solution, how we would know it worked, and what it would cost, what could go wrong and what is still unsettled overall.
   - Layer 2: what the subject is divided into, what each part touches inside and outside, and what the division costs, what could go wrong with it and what is still unsettled.
   - Layer 3: for each part, what it must do, what it needs and what it offers, what it is made of, with what values, and what it costs, what could go wrong with it and what is still unsettled.
   Ask the owner for intent: the need, why each part exists and what it must achieve. Separate **safe routine Layer 3 construction defaults** (means or values not constrained by a Rule or Limit, not security, permission, or outward-facing, and not an owner-only real-world fact) from **missing intent, security or permission choices, and owner-only facts about the world**. Propose safe routine defaults clearly as reviewable Decisions with `Reason:` for the owner to accept or veto. Never fill or invent missing intent, security or permission choices, or owner-only facts about the world: write `Not supplied: <what is needed>` and ask for it.
2. Write Layer 1, then Layer 2, reading each topic's `How to write it` entry in its layer file before writing the topic. Stop there for an idea with no numbers, rules or means given, or for a subject made of independent members.
3. Write Layer 3 for each part that needs it, as an entry in this stack or as the part's own stack named in Layer 2 Standing, including Construction where a maker needs it.
4. Add the views that are wanted.
5. Run each layer's `Check` lines, its `Check (whole layer)` and its Success test. Aim for yes on every answer; where one is no, fix it or note why.

### Starting from an existing project

Read the project's sources (code, documents, tests, configuration) before asking.

- A source that feeds a whole layer or file is named once in that layer's or file's `Scope:` line, with the version read (a commit id, a release or a date), the sources' own and not the blueprint's `Version:`. What the sources show is written as Rules, Limits or Construction, and an item with another source ends with `Source: <file or document>`.
- What the sources only suggest, such as intent and reasons, is written as an Assumption with its `Basis:`.
- A choice the sources show with no stated reason is a Decision with `Reason: Not supplied: <what is needed>`; when a commit message or a document says why, the `Reason:` names it; a title that only states the change gives no reason.
- Where two sources disagree, write an Open Concern that names both. The blueprint author raises it.
- For a program's exact text, the program outranks its documentation; the difference is an Open Concern.
- Ask the owner only for intent the sources cannot show. With no owner to ask, write `Not supplied:` for each unknown and keep `Status: Draft`.
- When the sources change, re-read each named source and move its version in the `Scope:` line, list the items it feeds, run `--impact` on each id you change, and settle what it reaches. A `Not supplied:` that a source now answers stays until the owner confirms; an Open Concern names the source that answers it. A settled Open Concern becomes a Decision or an Assumption, and the concern leaves its list; the ids after it shift, so cascade the change (How to fill it out, above). The Decision or Assumption names the concern it settles by its number in that layer (`settles open concern 10.1`), and the cascade rewrites that number whenever the concern's place moves. When the settled concern is itself deleted, that number would name another concern, so the tool refuses the change and takes no acknowledgement; word the Decision to name the concern by its words, then delete.
- When the project has tests, they are a source: list by script each test's inputs and the strings, values and errors it expects, and look each one up in the blueprint. A missing one is a gap to write, not to guess.

### How to interview

Each `Ask the owner` entry in a layer file holds the grouped question, then the value and edge follow-up, then the usual `Not supplied:` case. Read the topic's entry before asking about it.

Interview the owner. The owner's intent comes as assertions to confirm or correct, and you derive the specifics from it. Skip the interview when the owner has already specified the subject in full. To fill `Not supplied:` items in an existing blueprint, make them the agenda.

- Read the owner's seed. List the full open agenda as atomic rows in the question log (`questions.md` beside the blueprint; its format is under The question log) with status `open`, tagging each row `[owner-decision]`, `[owner-fact]`, `[security]`, or `[routine-default]` so safe routine Layer 3 defaults stay visibly separate from owner-only and security blanks, and mark what the seed already answers.
- On an existing project, open with a concise `### Verified Baseline` summarizing observed source facts so the owner only confirms or corrects target-state changes, and state plainly that the existing program or artifact outranks its documentation whenever they disagree.
- Before locking a greenfield Layer 2 Structure, present 2–3 distinct structural approaches with concise trade-offs and a recommendation (`a*`/`b`/`c`), and push fuzzy terms (`fast`, `real-time`, `reliable`) toward checkable limits.
- Keep three buckets distinct in chat: **Owner decisions / facts / security** (must be answered or left `Not supplied:`), **Routine Layer 3 defaults** (proposed as reviewable Decisions with `Reason:` for accept or veto), and **Deferred / out-of-scope** (parked for later).
- When the owner delegates routine defaults ("apply sensible defaults"), immediately apply `a*` to `[routine-default]` rows (`status: answered` in `questions.md`, drafted as Decisions with `Reason:` for owner veto, confirmed in `Recorded:`), while keeping `[security]` and `[owner-fact]` items gated or `Not supplied:`.
- When a foundational choice stalls ("no idea yet how this should work or feel"), record it as `Not supplied:` and offer a small throwaway to react to before locking the spec.
- Go Layer 1, then Layer 2, then Layer 3, part by part. Read the topic's `Ask the owner` entry in its layer file first.
- Run the interview as a guided tour, one narrow topic/plane inside a single layer or part per turn: never mix two layers, two parts, or unsettled upper-layer alignment checks with downstream Layer 3 questions, and **never try to finish a dense layer or part in one turn**. If a part has more than ~3–5 open items or spans distinct sub-topics (e.g., Construction/Addressing, Rules/Guardrails, Limits, Risks/Costs), split that part across turns—highest yield first (Construction, Rules, and Limits before Costs/Risks)—and describe the queue as "one small topic at a time," never "one part per turn."
- Keep every turn low-friction and scannable:
  - Lead with `Recorded:` (1–2 lines confirming what was just saved to `questions.md` and the draft blueprint), `Focus:` naming the narrow plane and queue counts (e.g., `Focus: Networking (1/3: addressing & DNS) — 3 of 9 open in Networking (24 total in questions.md)`), and 1 line explaining what this plane unlocks.
  - Size each turn to reply effort (`1–2` items for heavy trade-offs or open-ended design; `~3–5` only for tightly coupled quick checks on that same plane). Never pack unrelated sub-questions (`(a)/(b)/(c)` plus separate blank-fills) under one number.
  - Match question shape to the unknown: use `a* <recommended — short why>`, `b <alternative>`, `c defer (leave Not supplied:)` for choices; `a* <proposed default — short why>`, `b <custom>`, `c defer` for greenfield conventions; and a 1-line fill cue + `defer` (never an invented `a*` guess) for owner-only real-world facts (existing CIDR, DHCP range, budget, paths). End with a 1-line shorthand cue (e.g., `Reply as "1a 2: 10.10.0.0/24", or "defer", "skip part", or "stop here"`).
  - After each owner reply, immediately update the answered rows in `questions.md` (`answered` or `not decided`) before stepping to the next narrow plane. Offer direct editing of `questions.md` only if the owner asks for bulk triage. A cost or risk named early gets a row under the layer where it binds; a concern the owner raises is recorded as an Open Concern with who raised it.
- Ask each success measure open-ended first: what number or result shows it worked. Offer examples after.
- When an answer names a rule, ask its value and edge (smallest, longest, none, missed) and what happens when it is broken or a window is missed.
- Read an inferred item back as an assertion. It becomes an Assumption with `Basis:` and `If wrong:` only after the owner confirms.
- A "not decided" answer becomes `Not supplied: <what>` with status `not decided`, and the interview moves on. Never ask why for a choice the owner never reasoned about; at most once, ask "did you consider an alternative?".
- Ask in rounds, highest yield first: Construction, Rules and Limits of each part come before other topics. Rows still `open` when the owner stops become `Not supplied:`.
- Whatever the owner did not give, or left "not decided", is `Not supplied:` too.
- Anything you infer goes in Assumptions or Decisions, never in Rules or Need. A rule the project's sources show (code, tests, documents) is still a Rule with its `Source:`.

### The question log

Write a Markdown table beside the blueprint as `questions.md`, with this header row:

`| id | topic | question | status | answer | changed |`

- Add the agenda rows at the start; update each row after its answer.
- `status` is `open`, `answered` or `not decided`.
- `changed` is `yes` (blueprint updated with this answer), `no` (no blueprint change needed), or `pending` (answered, awaiting blueprint edit).
- One row per question; keep the owner's answer in the owner's words.

### Audit

Audit: for each rule, definition, state, trigger, reason, measure, seam, cost and risk you wrote, point to the seed line or answer that gives it. Delete what has no source, or write `Not supplied:` instead; an inference you keep is an Assumption with `Basis:` and `If wrong:`. End your reply with the counts: audited, deleted, marked, made Assumptions.

## Edge cases

- **An idea:** a stack for an idea may stop after Layer 2. It states the need, the parts and the seams, marks unknown intent as `Not supplied:`, and gains Layer 3 for a part when a maker needs it.
- **A subject with no outsiders:** say so in Vision.
- **A cost, a risk or an open concern:** write it in the Costs, Risks or Open Concerns topic of the layer where it binds; where a layer has none, the topic reads `None.`. A figure, a severity or an answer the owner did not give is never invented: write `Not supplied:`, and `Not rated` for a severity. A decision, an assumption, a rule, a limit or a Construction item answers a risk; cite its id.

## Worked example

Three companion examples, beside this guide, fill the layers, each one way to fill them, not a template:
- `riftspec-blueprints-example-todo-app/`: a software product, all three layers, written as a stack of separate files. Its `README.md` names the files.
- `riftspec-blueprints-example.md`: a community garden, an idea with Vision and Structure only, written as one document.
- `riftspec-blueprints-example-library-booking.md`: a library room booking service, an open-means spec for others to answer: the issuer fixes the need, parts and limits, and leaves the means open.

## When it is done

A stack is done when anyone, person or model, can make the subject from it without asking. Light means no more than a maker needs, and no less. Every part has a place in Layer 2, with its Detail where a maker needs it, and every key scenario has a path through the parts.
