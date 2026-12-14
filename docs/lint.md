# Verify a Riftspec Blueprints document

The lint script checks the structure of Riftspec Blueprints documents mechanically. It flags structural problems and counts blanks marked `Not supplied:`.

## Run the lint

To check a single document:

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs path/to/document.md
```

With no arguments the script prints its usage line and exits 0:

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs
```

To check a stack written as separate files in a folder:

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs path/to/stack-folder
```

For a folder, the lint reads `rsb-vision.md`, `rsb-structure.md` and every `rsb-detail-*.md` in it as one virtual document, ignores every other file, and reports each warning with its file and line. The files are read in this order: Vision, Structure, then the detail files in the order that parts are listed in Layer 2 Parts, with any unnamed detail files last by file name.

The lint takes the path you give it and does not read `AGENTS.md`; an agent resolves the path first (see the core guide, Where the blueprints live). A folder run reads only `rsb-` files, so pass a single document as a file. A lone Detail file given to the lint draws `layer-heading` and `id-ref` warnings, because it has no Layer 1 or 2 in it; the folder is the unit to lint.

The guide and SKILL.md write script paths as `scripts/...`, meaning the scripts folder of the skill. This document writes them from the repository root, `skills/riftspec-blueprints/scripts/...`.

To write a condensed copy of a stack, or to export it as one document, see [tool.md](tool.md).

## Output

The script produces three kinds of output:

### Warnings

`WARN <check>: <message> (<place>)` flags a structural problem. The place is `line N` for a single file or `<filename> line N` for a folder. Warnings are printed pass by pass, not in one line order. In a folder the folder checks come first (`layer-heading` per file, then `standing`). Then `status` validates the metadata lines. Then one scan reports, line by line and in this order within a line: `unfinished`, `diagram-title`, `diagram-key`, `layer-heading`, `scope-line`, `topic-order`, `ring`. After the scan come the `fence` check, then the two `layer-heading` missing-layer warnings (line 1), then `topics`, `scenario-form`, `list`, `id`, `id-ref`, `count-ref`, `reasons`, `scenario-trace`, `limit-quality`, `realizes-text`, and last the `cost-shape`, `risk-shape`, `concern-shape` and `risk-ref` warnings (one pass, line order). Each pass is in line order. The check sections below are in the guide's order, not the print order:

#### Check: `layer-heading`

Fires when:
- A `## Layer N: Name` heading has wrong layer number, wrong name, or is out of order after a valid heading
- Layer 1 or Layer 2 is missing entirely (warns at line 1)
- In a folder, a file holds a `##` heading for a layer other than the one its name declares: Vision files must have Layer 1, Structure Layer 2, detail files Layer 3
- In a folder, a detail file has zero or more than one `### <Part> (part)` entry

Silent when:
- A `## ` heading starting with `Layer` is malformed or has a wrong name; it is treated as not a layer heading, and no layer is open (but the malformed heading itself draws a warning), so lines after it are given no layer and draw no topic-order, ring or id checks
- Layer 3 is missing (not treated as an error)
- A heading does not start with `Layer` (such as `## View: Name`)

#### Check: `scope-line`

Fires when the first non-blank line after a valid `## Layer N:` heading does not start with `Scope:`, unless that line is inside a fenced block.

Silent when:
- The layer heading is invalid (no layer is open, so no Scope check runs)

#### Check: `topic-order`

Fires when:
- A `### N. Topic Name` heading names a topic not in the layer's list (in Layer 3, `### N. Topic Name` is checked against Layer 3's list too)
- A topic heading appears before the previous topic heading in the layer's guide order
- A `#### N. Topic Name` heading inside a `### <Part> (part)` entry names a topic that is not in Layer 3's list
- An unknown topic name (`### 99. Bogus`) warns `'<Topic>' is not a Layer <N> topic`; the heading is not counted as present for the `topics` check, and the lines under it are given no topic, so they draw no `id`, `reasons` or shape finding

Silent when:
- A `###` heading has no number (such as `### Value`); it is not a topic heading, and the lines under it are given no topic
- A topic heading sits in no valid layer
- A `#### ` heading sits outside a `### <Part> (part)` entry

#### Check: `topics`

Fires when a layer, or a Layer 3 `### <Part> (part)` entry, has topic headings but is missing one of the topics in the Guide's list for that layer.

Silent when:
- The layer or entry has no topic heading at all
- The file is condensed (first line is the condensed marker)
- Layer 3 has no entry at all (an unnumbered Layer 3 asks no topics)
- A layer heading is invalid

#### Check: `unfinished`

Fires once per line when the line, outside fenced blocks and with code spans removed, contains `TODO`, `TBD` or `FIXME` as whole words.

Silent when:
- The line is inside a fenced block (opening and closing lines included)
- The marker is inside a code span

A code span opens with a run of backticks and closes at the next run of the same length on the same line. A fenced block opens at a row that starts with three or more backticks or tildes (a backtick row with another backtick after the run is text) and closes at a row of the same mark that is at least as long and has nothing after it. Each row is trimmed before it is tested, so a fence may be indented to any depth, and a closing row may be indented too.

#### Check: `fence`

Fires with message `fenced block is never closed; the checks skip every row after it`.

Fires once for each file that ends inside a fenced block, at the row that opens the block. A single document is one file; in a folder each file is read on its own for this check, and the warning names the file that opens the block.

The checks skip every row from the opening row to the end of the file; in a folder the rows of the files after it are read as one document, so the block also hides them until a row closes it.

Silent when:
- Every block in the file is closed

#### Check: `diagram-title`

Fires when a fenced block (triple backtick or tilde) has no line before it beginning `Title:`.

The check does not look at what the block holds: a block that shows a command, a file or markup draws it like a diagram, and a `Title:` line before the block silences it.

Silent when:
- The `Title:` line exists (no warning)

#### Check: `diagram-key`

Fires when a fenced block with language `mermaid` has no `Key:` in the `Title:` line before it.

Silent when:
- The diagram is not mermaid, or has no fenced block
- No `Title:` line precedes the block (`diagram-title` fires instead), or the `Title:` line contains `Key:`

#### Check: `ring`

Fires when a line in a valid layer contains `Layer N` as whole words, where N is a layer number higher than the line's own layer, on any line except layer headings (layer headings are skipped).

Reports once per `Layer N` occurrence, so one line can produce several warnings.

Silent when:
- The line is inside a fenced block
- The `Layer N` is inside a code span

#### Check: `status`

Fires when a `Status:` or `Blueprint status:` line in the top matter (before the first `##` heading) has a value other than `Draft`, `Review` or `Approved` (exact case). `Version:` and `Parent:` values are not checked.

Silent when:
- No `Status:` or `Blueprint status:` line exists
- The line is not in the top matter (after a `##` heading, it is treated as prose content)

#### Check: `scenario-form`

Fires when an element text (after any `Realizes <id>.` sentence) does not read `Given <situation>, when <event>, then <result>`, on these items only:
- A Layer 1 Value item
- A Layer 2 Scenario path item
- Any item anywhere that contains a `Realizes <id>` sentence

Silent when:
- The item is a paragraph with no `Realizes` sentence that does not start with `Given`
- The item is nested in another list item (only depth-1 items are read)
- The element is inside a table row
- The element is `None.`, `Not supplied:` or starts with `Title:`
- The item is a Layer 3 rule, limit, refusal, or other Layer 3 item without `Realizes`


#### Check: `reasons`

Fires when an Assumption item lacks `Basis:` or `If wrong:`, or a Decision item lacks `Reason:`, unless the item body contains `Not supplied:` anywhere.

Reports once per item.

Silent when:
- The item is marked `Not supplied:`
- The item is `None.` or a table row

#### Check: `scenario-trace`

An item whose text starts `Not supplied:` is an open question. `scenario-form`, `scenario-trace`, `reasons`, `limit-quality`, `realizes-text` and the shape checks skip it, so an open placeholder can be inserted into any topic with no new warning.

Fires when a Layer 1 Value scenario (an item under Value) is not realized in Layer 2 or Layer 3:
- Missing from Layer 2: no `Realizes <vision-N.M>.` sentence in any Layer 2 element
- Missing from Layer 3: when the scenario's path runs through a part that has a Layer 3 entry, no `Realizes <vision-N.M>.` sentence appears in any Layer 3 element. A path is built from the Layer 2 text that realizes the scenario, a part is on the path when its Parts name appears as a whole word in that text, and an empty path (no valid Layer 2 heading) names no part. If the path names no part but any Layer 3 entry exists, Layer 3 must have the sentence anyway. The warning message ends with what the path names. The path ids are those of the Layer 2 elements that realize the scenario, joined with `, `; the parts are those found in the path text, joined with `, `. The lint prints exactly these forms, each shown here as the lint printed it:
  - A path with one part: `vision-3.1 has no rule in Layer 3; path structure-6.1 names part Brakes`
  - A path with several parts: `vision-3.1 has no rule in Layer 3; path structure-6.1 names parts Brakes, Frame`
  - Several paths: `vision-3.1 has no rule in Layer 3; path structure-6.1, structure-6.2 names parts Brakes, Frame`
  - A path that names no part: `vision-3.1 has no rule in Layer 3; its path structure-6.1 names no part`
  - Several paths that name no part: `vision-3.1 has no rule in Layer 3; its path structure-6.1, structure-6.2 names no part`
  - A realizing element with no id of its own, naming one part: `vision-3.1 has no rule in Layer 3; its path names part Brakes`
  - A realizing element with no id of its own, naming several parts: `vision-3.1 has no rule in Layer 3; its path names parts Brakes, Frame`
  - A realizing element with no id of its own, naming no part: `vision-3.1 has no rule in Layer 3; its path names no part`
  - A mix of realizing elements with and without ids: the path ids list only the elements that have ids, and the parts come from the text of all of them. With `structure-6.1` naming Brakes and an element with no id naming Frame: `vision-3.1 has no rule in Layer 3; path structure-6.1 names parts Brakes, Frame`. With `structure-6.1` naming no part and an element with no id naming Brakes: `vision-3.1 has no rule in Layer 3; path structure-6.1 names part Brakes`. With `structure-6.1` naming Brakes and an element with no id naming no part: `vision-3.1 has no rule in Layer 3; path structure-6.1 names part Brakes`.
  - No realizing element in Layer 2 at all: two warnings, `vision-3.1 has no path in Layer 2` and `vision-3.1 has no rule in Layer 3; its path names no part`

Silent when:
- Layer 3 has no `(part)` entry at all (no trace needed)
- The Layer 2 check does not run when the document has no valid `## Layer 2: Structure` heading (`<id> has no path in Layer 2` is silent); the Layer 3 check does not run when it has no valid Layer 3 heading
- The Value item is a paragraph

#### Check: `limit-quality`

Fires when a Limit item in a Layer 3 entry cites a quality by name (in the form `(Layer 1, <X>)`) that is not named in Layer 1 Qualities and constraints.

A quality's name is read from each item of Layer 1 Qualities and constraints, after leading stars are taken off. The name is the text of the first `**...**` pair anywhere in the item, with a trailing `:` removed. When at least one item holds a bold pair, a plain name counts too: the text before the first `:` when that colon is followed by white space or ends the item and that text holds no `*`. A single star and a colon glued to the next word name nothing. The text is read as written, so a bold name inside a code span names a quality. A Limit is read by its last `(Layer 1, <X>)`, X holding no parenthesis and trimmed; a citation with a parenthesis inside X is not read. X may be a quality name, a Layer 1 topic name or a Layer 1 id, or begin with `Not supplied:`; names are compared without case, with runs of white space collapsed. An id of another document (`structure-N.M`, `detail.<part>-N.M`) is not a Layer 1 id and warns like an unnamed quality.

Silent when:
- The element has no citation, or its citation reads `Not supplied:` after the opening paren
- The cited item is a Layer 1 id (format `vision-N.M`, nested ids such as `vision-6.1.2` included, in lower case, N and M plain numbers from 1; `Vision-3.6`, `vision-03.6` and `vision-3.0` warn)
- Layer 1 has no Qualities and constraints topic, or no item with a bold name (the check then prints nothing, not even an INFO line)
- The item is a table row

#### Check: `realizes-text`

Fires when a Layer 2 or Layer 3 element holds a `Realizes <id>` sentence (the first one only), where `<id>` is a defined Layer 1 Value item, and the element does not keep the Given and when text of the scenario word for word.

The Given-and-when text is the element text after the `Realizes <id>.` sentence, up to the first `, then `, compared word for word with the scenario's text, also up to the first `, then `. White space is collapsed for comparison.

Silent when:
- The `Realizes <id>` sentence is inside a code span (a span is not read, as in `scenario-form`)
- Either text does not start with `Given` or has no `, then ` (`scenario-form` speaks)
- The id is undefined (`id-ref` speaks)
- The item is a table row

#### Check: `cost-shape`, `risk-shape`, `concern-shape`

Each fires when an item under Costs, Risks or Open Concerns is malformed or does not match its shape:
- Costs: `Given <condition>, when <subject state>, then it costs <amount>. Paid by <who>.` with a valid amount (number, optional decimals, currency symbol optional)
- Risks: `Given <situation>, when <event>, then <result>. Severity: High|Medium|Low|Not rated. Answered by <answer>.`
- Open Concerns: `Given <situation>, when <event>, then <result>. Raised by <who>.`
- A line reading `None.` or `Not supplied: <text>` is accepted without the shape

Silent when:
- The item is a table row
- The item is `None.` or every line of the item body is `Not supplied:`
- The item sits in Layer 3 with no `(part)` entry

#### Check: `list`

Fires when a list is not a standard Markdown ordered list:
- An item starts with `-`, `*` or `+`. The message is `'-' starts an unordered list item; write it as '<n>.'`, where `<n>` is the item's place in its list. When the item text starts with a number or a full id, the message ends `and drop the number from the text`.
- An item starts `N)`. The message is `'N)' is not the list marker; write it as 'N.'`.
- An item's number is not its place in its list. The message is `item number <N> is not <n>, its place in the list; a list counts 1, 2, 3 with no gap`.

A list is the run of items at one depth under one parent. The first list under a topic starts at 1; a second list under the same topic, after a paragraph, a fenced block or a table, continues the count; a list nested in an item starts at 1. A nested item belongs to the item above it when its marker sits at or after the item's text column (three spaces under `1.` to `9.`, four under `10.` to `99.`). The check reads the whole document outside fenced blocks, so it also reads a view, text before the first topic and the Layer 3 text before the first entry. An ordered marker starts a list item in the middle of a paragraph only when its number is 1 (CommonMark), and a marker of ten or more digits is text.

Silent when: the line is inside a fenced block, is a table row, is a thematic break (`---`, `***`) or is an indented code block.

#### Check: `id`

Fires when an item's place or text is wrong:
- A paragraph under a topic that counts a paragraph as an item (Value, Costs, Risks, Open Concerns, Assumptions, Decisions in every layer; Scenario paths; Rules, Limits and Construction). The message is `an item under <Topic> has no number`.
- A topic heading whose number is not the topic's number in its layer guide, when a list sits under it. The message is `<Topic> is numbered <N>, but it is topic <T> of Layer <L>; its items take ids for topic <T>`, once, at the heading.
- An item whose text starts with a number (`6.1.`) or a full id (`vision-6.1.`). The message is `the item starts with '<text>'; the list gives its number, so write the item without it`.
- The same id twice in one document, which only a repeated topic can cause.
- A Layer 3 item in an entry whose slug does not match a part in Layer 2 Parts.
- A part name in Layer 2 Parts that is not one word (letters and digits).

A `## View: <Name>` section is a document of its own for ids. Its items take the id `view.<name>-<place>`, the name in lower case (`view.lifecycle-1`), and a nested list extends it (`view.lifecycle-2.1`); the whole section is one list, so its items count 1, 2, 3 across it. A view name that is not one word of letters and digits draws `view name '<Name>' is not one word`; two views with one name draw the repeated-id warning. A view may cite the ids of any layer, and no part is shut out; a layer that cites a view id draws `id-ref` (outward).

The id of a list item is the document, a hyphen, the topic's number and the item's place in its list, with nested places joined by dots (`vision-6.2`, `vision-6.2.1`). The topic's number is the canonical number of the topic named in the heading. Table rows, `None.`, `Not supplied:` and `Title:` lines are not checked for form. The form checks (`scenario-form`, `reasons`, `limit-quality`, `realizes-text` and the three shape checks) read depth-1 items only.

Silent when:
- The layer is invalid (no topics to judge)
- The item is in a Layer 3 with no entry
- The line sits under no topic (text before the first topic, the Layer 3 text before the first entry); such items have no id. The items of a view take view ids.

#### Check: `id-ref`

Fires when an element cites an id and:
- The id is defined nowhere in the stack
- The id is defined in a layer outward (deeper) than the citing element's layer
- A Layer 3 entry cites a Detail id from another part (not allowed)

Does not fire for ids cited in the `Answered by` field of a Risk item after the field label itself (those are checked by `risk-ref` instead).

Silent when:
- The id is defined in the layer or inward of it
- The id is inside a code span or fence

#### Check: `count-ref`

Fires when blueprint text names an item by its count or its place in words, which no tool can keep true when a list changes. The message is `'<text>' names an item by its count or place; cite it by its id (for example vision-6.2)`. It reads four forms, case-insensitive:
- an ordinal (`first`, `second`, ... `tenth`, `last`, `previous`, `next`), at most one more word, and a kind of item: `item`, `quality`, `constraint`, `cost`, `risk`, `concern`, `scenario`, `decision`, `assumption`, `rule`, `limit`, `term`, `path` or `seam` (`the third quality`, `the next open concern`)
- `item` and a number (`item 2`), or a kind from the list, then `#` or `no.` and a number (`risk #3`)
- a kind from the list with `above` or `below` on either side (`the rule above`, `below risks`)
- `see` or `cf.` and a number with a dot (`see 6.2`)

It reads all blueprint text outside code spans and fenced blocks, including a view and the text before the first layer heading, one line at a time. Silent when: the text cites an id (`vision-6.2`), uses the `settles open concern <number>` form, is a table row or a `Title:` line, or names a part by ordinal (`the first part`; a part is cited by its name). The check is advisory: rewrite the sentence as an id citation, or rephrase it when it is not a reference.

#### Check: `risk-ref`

Fires when a Risk's `Answered by` field is not `Not supplied:` and:
- The field cites no id at all
- An id it cites is not defined in the stack
- An id is defined in a layer outward (deeper) than the Risk's layer

Silent when:
- The Risk field starts with `Not supplied:`
- The Risk has already failed the `risk-shape` check

#### Check: `standing` (folder mode only)

Fires when reading a folder, for these faults in the `rsb-structure.md` Standing topic:
- Two part names share the same file slug (after lowercasing and replacing non-alphanumeric with hyphens)
- A Standing line names a detail file `rsb-detail-<slug>.md` that is not in the folder
- A Standing line names its own-stack folder as `own stack, <folder>/` but the folder does not exist
- A Standing line reads `described here` (not allowed in a stack of separate files)
- A detail file in the folder is not named by any Standing line
- A detail file's slug does not match any part name in the Parts topic
- A Standing line entry name differs from the corresponding part name in the Parts topic

A line reads `<Part>: rsb-detail-<slug>.md` or `<Part>: own stack, <folder>/`. Parts and Standing are found by topic name alone, ignoring the layer heading above them, and both are read from `rsb-structure.md` only. Only lines that read `<Name>: <value>` are read; any other line under Standing is ignored and draws no warning.

Silent when:
- No `rsb-structure.md` file exists
- Parts and Standing lines cannot be read from `rsb-structure.md` (the file is inside an unclosed fence, or it has no Parts or Standing topic heading): then the faults that come from those lines are silent (shared slug, file not in the folder, own stack missing, `described here`, entry differs from the Parts name). Each detail file still draws `<file> is named by no Standing line` and `<file>: '<slug>' is not the slug of a part in Parts`

### Structure faults and their cascades

When a structural fault occurs, Lint repairs nothing and only warns on the fault itself. The following rules describe what each fault leaves unread:

**Deleted or misspelled layer heading:** When a `## Layer` heading is invalid or missing, no layer is open, so its lines are given no layer and draw no `topic-order`, `topics`, `ring`, `id`, `reasons` or shape checks. A malformed heading warns at its own line, and a missing Layer 1 or Layer 2 warns once more at line 1 (so a malformed `## Layer 2 Structure` gives two warnings); a missing Layer 3 does not warn.

**Unclosed fence:** A fenced block that is not closed swallows every later line, including the lines of every later file in a folder run, because the files are read as one document: Layer headings are missing, later layers are not opened, and every line after the fence is skipped for all checks. The `Not supplied:` count does not count lines inside the fence. Two `layer-heading` warnings are issued at line 1 (or the first file's line 1 in a folder) when both layers are missing (one for each). In a folder, an unclosed fence in one file also swallows the files after it (an unclosed fence at the end of `rsb-vision.md` hides the Layer 2 heading in `rsb-structure.md` and draws `missing '## Layer 2: Structure'`). The `fence` check warns once at the row that opens the block.

**Unknown topic heading:** A topic name not in the Guide's list for its layer warns `topic-order` and is not treated as a topic heading. Its lines are given no topic and draw no `id`, `reasons` or shape checks. Lines after a known topic in order that comes before an unknown one still carry the known topic.

**Faults that repeat:** Each fault warns once per element it touches. A line with multiple faults warns for each. A paragraph (run of lines to a blank) is one item, so multiple lines under an unknown topic heading warn once per item, not per line. The `ring` check warns once per `Layer N` occurrence on a line.

**Layer 3 without entries:** When Layer 3 has no `### <Part> (part)` entry at all, its lines are given no topic and draw no `topics`, `id`, `reasons` or shape checks. The line scan still runs on them: `### N. Topic Name` headings are checked against Layer 3's topic list (`topic-order`), and `scope-line`, `ring`, `diagram-title`, `diagram-key`, `unfinished`, `id-ref` and the `Not supplied:` count apply.

**Per-file vs. whole-folder reading:** In a folder, most checks read the assembled virtual document as if it were one file (layers merged, files reordered, some lines dropped). The exceptions are:
- `standing` reads each part in `rsb-structure.md` alone
- The entry count of `layer-heading` reads each detail file alone
- `scope-line` skips fenced lines when finding the first non-blank line

**Detail files in a folder:** Each `rsb-detail-*.md` file after the first loses its leading `# ` title heading (if present), its `## Layer 3: Detail` heading and its Scope line. These are dropped from the virtual document so there is one Layer 3 with one `### <Part> (part)` entry per part. The first detail file keeps all three. Lines before the first entry heading of the first detail file, and every line of a detail file with no entry heading in the first detail file, sit in no entry and are given no topic. In a later detail file, lines before its entry heading continue the last topic of the previous file's entry (prose there draws `an item under Decisions has no number`). The leading `# ` title, Layer 3 heading and Scope line are dropped only when they open the file; text before them keeps the heading, which then draws `Layer 3 is out of order`.

**Heading-only topics:** A `## View: <name>` heading or a `### Diagrams` heading under it are not layer headings or topic headings. Lines under them belong to no layer and draw no layer, topic, `ring`, `id`, `reasons` or shape checks, but they are still counted for `unfinished` and `Not supplied:`.

### Info line

`INFO status:` appears when the document(s) have a `Status:` or `Blueprint status:` line in the top matter (before the first `##` heading). `Version:` and `Parent:` lines never cause it. For a single document, the line reads `INFO status: <value>` (printing the `Status:` value when both `Status:` and `Blueprint status:` lines are present; a `Blueprint status:` line in a single document is validated for its value and, when no `Status:` line is present, is reported in the INFO line; when both lines are present the `Status:` value prints). For a folder, the line reads `INFO status: blueprint <v>; vision <v>; structure <v>; detail.<part> <v>` with `-` replacing `<v>` when a document has no Status line. Both lines are reported if both are present in a folder's Vision file.

`INFO not-supplied: N` means N blanks are marked `Not supplied:` and are ready to be asked for. In a folder, the count excludes metadata lines (`Version:`, `Status:`, `Blueprint status:`, `Parent:`) in the top matter; in a single document, these lines are counted if they contain `Not supplied:`. The count is one per occurrence of the text `Not supplied:` outside code spans and fenced blocks, counted on every non-blank line outside fenced blocks that does not start with `## ` (the `# ` title line, Scope: lines, `###` topic headings and content lines all count; every `## ` line is skipped, including `## View: ...` and `## Contents`). A line with multiple occurrences counts each one. The `INFO status:` line appears before this one when status lines exist.

The last lines of the lint on the to-do example, a folder whose `rsb-vision.md` has `Blueprint status: Review` and whose files carry `Status:` lines:

```
INFO status: blueprint Review; vision Approved; structure Approved; detail.access Review; detail.ledger Review; detail.folders Review; detail.timing Review; detail.notifier Review; detail.presence Review
INFO not-supplied: 5
riftspec-blueprints-lint: 0 warning(s)
```

### Accidental behaviors

These are observed, not promised: a maker may rely on the contract in the blueprint, and any item here may change.

- `Blueprint status:` in a Structure or Detail file is value-checked (`status` warning when invalid) but never reported in the INFO line.
- With duplicate `Status:` or `Blueprint status:` lines, the first is the one reported in the INFO line; every line is still value-checked.
- A `Status:` line inside a code fence in the top matter is read as a status.
- `export` copies an invalid Blueprint status unchecked.
- `Status: Not supplied: x` draws a `status` warning and also counts toward `INFO not-supplied`.
- Lowercase key `status:` is silently ignored.

### Summary line

`riftspec-blueprints-lint: N warning(s)` reports the total count of warnings. Exit code is 0 unless `--strict` is used and warnings exist.

### Exit codes

- `0`: no warnings, or warnings with no `--strict` flag. Plain mode exits 0 even when an unknown option is given (ignored).
- `1`: at least one warning found and `--strict` flag is given
- `2`: file does not exist, a folder holds no `rsb-` files, or `--impact` has no id, path, unknown option, or extra argument

Warnings are advisory; exit code 0 indicates the script ran successfully.

## Warnings reference

Every warning follows the format `WARN <check>: <message> (<place>)`. The full list of messages by check:

| Check | Message |
|--|--|
| `layer-heading` | `'<heading>' should read '## Layer N: Name' where N is 1 to 3 and the names are 1 Vision, 2 Structure, 3 Detail` (a `## Layer` heading with the wrong form, number or name) |
| `layer-heading` | `missing '## Layer 1: Vision'` or `missing '## Layer 2: Structure'` |
| `layer-heading` | `Layer <N> is out of order` |
| `layer-heading` | `'<heading>' does not belong in <file>, which holds Layer <N>` (folder mode, when any file holds a layer heading other than its own) |
| `layer-heading` | `<filename> must hold exactly one '### <Part> (part)' entry; it holds N` (folder mode) |
| `scope-line` | `first line after the layer heading must start with 'Scope:'` |
| `topic-order` | `'<Topic>' is not a Layer <N> topic` |
| `topic-order` | `'<Topic>' is out of order in Layer <N>` |
| `topic-order` | `'<Topic>' is not a Layer 3 topic in the entry '<Part>'` |
| `topic-order` | `'<Topic>' is out of order in the entry '<Part>'` |
| `topics` | `topic '<Topic>' is missing in Layer <N>` |
| `topics` | `topic '<Topic>' is missing in the entry '<Part>'` |
| `unfinished` | `marker '<MARKER>'` (where MARKER is TODO, TBD or FIXME, once per line) |
| `fence` | `fenced block is never closed; the checks skip every row after it` |
| `diagram-title` | `fenced block has no 'Title:' line before it` |
| `diagram-key` | `mermaid Title line has no 'Key:'` |
| `ring` | `Layer <N> refers outward to Layer <M>` (where M > N) |
| `status` | `'<value>' is not one of Draft, Review, Approved` |
| `scenario-form` | `must read 'Given ..., when ..., then ...'` |
| `reasons` | `assumption needs 'Basis:' and 'If wrong:'` |
| `reasons` | `decision needs 'Reason:'` |
| `scenario-trace` | `<id> has no path in Layer 2` |
| `scenario-trace` | `<id> has no rule in Layer 3; path <path-ids> names part <Part>` or `... names parts <Part>, <Part>`, `<id> has no rule in Layer 3; its path <path-ids> names no part`, `<id> has no rule in Layer 3; its path names part <Part>` or `... names parts <Part>, <Part>`, or `<id> has no rule in Layer 3; its path names no part` |
| `cost-shape` | `a line under Costs must be 'None.' or a list item`, or `a cost must read 'Given <condition or volume>, when <the subject is built, run or changed>, then it costs <amount>. Paid by <who>.' with a valid amount` |
| `risk-shape` | `a line under Risks must be 'None.' or a list item`, or `a risk must read 'Given ..., when ..., then .... Severity: High, Medium, Low or Not rated. Answered by <answer>.'` |
| `concern-shape` | `a line under Open Concerns must be 'None.' or a list item`, or `an open concern must read 'Given ..., when ..., then .... Raised by <who>.'` |
| `id` | `an item under <Topic> has no number` |
| `id` | `<Topic> is numbered <N>, but it is topic <T> of Layer <L>; its items take ids for topic <T>` |
| `id` | `the item starts with '<text>'; the list gives its number, so write the item without it` |
| `list` | `'<m>' starts an unordered list item; write it as '<n>.'` (with ` and drop the number from the text` when the item text starts with a number or a full id) |
| `list` | `'<N>)' is not the list marker; write it as '<N>.'` |
| `list` | `item number <N> is not <n>, its place in the list; a list counts 1, 2, 3 with no gap` |
| `id` | `view name '<Name>' is not one word` |
| `count-ref` | `'<text>' names an item by its count or place; cite it by its id (for example vision-6.2)` |
| `id` | `<id> repeats the one on <place>` |
| `id` | `<id> names '<slug>', which is not a part in Layer 2 Parts` |
| `id` | `part name '<name>' is not one word` |
| `id-ref` | `<id> is not defined` |
| `id-ref` | `<id> is defined in <doc>, which is outward of Layer <N>` |
| `id-ref` | `<id> belongs to another part, and the entry '<Part>' may not cite it` |
| `risk-ref` | `'Answered by' names no id and does not begin 'Not supplied:'` |
| `risk-ref` | `<id> is not defined in a layer` |
| `risk-ref` | `<id> is defined in Layer <M>, outward of Layer <N>` |
| `standing` | `parts '<P1>' and '<P2>' share the file slug '<slug>'` (folder mode) |
| `standing` | `<Part> names <file>, which is not in the folder` (folder mode) |
| `standing` | `<Part> names its own stack <folder>/, which is not a folder here` (folder mode) |
| `standing` | `<Part> says 'described here'; in a stack of separate files name the part's file or its own stack` (folder mode) |
| `standing` | `<file> is named by no Standing line` (folder mode) |
| `standing` | `<file>: '<slug>' is not the slug of a part in Parts` (folder mode) |
| `standing` | `the entry '<Part1>' differs from the Parts name '<Part2>'` (folder mode) |
| `cost-shape`, `risk-shape`, `concern-shape` | `a table line; write the topic as a list` |

## Use --strict

Exit with code 1 if any warnings are found:

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs path/to/document.md --strict
```

Use this in a gate to fail a build when warnings are present.

## Use --ids

To list every id a document defines, with the file and the lines of the item, run:

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --ids path/to/document.md
```

One line per id, in document order, tab separated: `<id>`, `<file>`, `<line>`, `<end>`. `<file>` is the file name inside a folder and the path as given for one file. `<line>` is the item's first line and `<end>` its last line, counting its continuation lines and its nested items; both are lines of that file. Paragraphs have no id and print nothing, and the items of a view print as view ids. The run prints no warning. Exit codes: `0`, and `2` for a missing path, an unreadable file or an extra argument, with nothing on stdout. The `insert` and `delete` commands of `riftspec-blueprints.mjs` read this listing.

## Use --impact

To list every element that a change reaches, give the full id of the element that changed, such as `vision-9.1` or `detail.ledger-7.2`. A bare number such as `7.2` is not an id.

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact vision-9.1 path/to/document.md
```

To list what several changes reach, give the ids joined by commas, with no space, such as `vision-9.1,vision-3.3`. Each id prints the block below, in the order given, with one empty line between blocks. A repeated id is printed once.

```
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact vision-9.1,vision-3.3 path/to/document.md
```

The output format is exactly:

```
impact <id>: defined in Layer N, <place>
<id>
  d1  <place>  <layer path>  <citing id or ->  <element text, first 80 chars or fewer>
  d2  ...
  ...
  d<depth>  ...
<any WARN lines from cycles or duplicates>
INFO impact: <count> element(s) reached, deepest <depth>
```

- Line 1: `impact <id>: defined in Layer N, <place>` where `<place>` is the file and line number
- Line 2: the id bare, on its own line
- Tree lines: each element that cites the id, indented two spaces per depth level. Fields are separated by two spaces: depth marker `d<N>`, place (`line N` or `file line N`), layer path (`Layer <N> > <Topic Name>`, such as `Layer 1 > Value` or `Layer 2 > Scenario paths`; `Layer <N> > -` for an element of Layer 1 or 2 with no topic, such as the Scope line; `Layer 3 > <Part> (part) > <Topic Name>`, or `Layer 3 > <Part> (part)` with no topic; `Layer 3 > -` in Layer 3 outside any entry; `View <Name>` for an element of a view, `Other` for an element outside any layer), the citing id if a list item or `-` if prose, and the element's text. Text is cut at 80 characters with `...` appended if longer. Text of an item is its text as written, with no number (the list gives it), like `Given ...`
- Only explicit citations are listed: an element that cites the id by writing it. A Limit that cites a quality by name is not listed; re-read those by hand.
- Elements appear in document order, each once, under the first element that cites it at the shallowest depth
- Warnings: `WARN impact: cycle <id1> ... <id2>` when a citation would loop back; such elements are not followed. `WARN impact: <id> is defined on lines <line1> and <line2>` when the id is defined twice (in a folder run the two numbers are lines of the assembled document, not of the files; this is accidental)
- Last line: `INFO impact: <count> element(s) reached, deepest <depth>` always, even when count is 0

When the id is not defined, the first line is the warning and the id follows. The tree still lists every element that cites the id, so a dangling citation is found. With no citer the tree is empty and the last line is `INFO impact: 0 element(s) reached, deepest 0`:

```
WARN impact: <id> is not defined in <path as given>
<id>
  d1  <tree lines of the elements that cite the id>
INFO impact: <count> element(s) reached, deepest <depth>
```

For example, `--impact vision-3.9` on a folder where `structure-6.1` cites the undefined `vision-3.9`:

```
WARN impact: vision-3.9 is not defined in docs/blueprints
vision-3.9
  d1  rsb-structure.md line 50  Layer 2 > Scenario paths  structure-6.1  Realizes vision-3.9. Given the keeper has a commitment in mind, when they write...
INFO impact: 1 element(s) reached, deepest 1
```

Exit codes:

- `0`: every id is defined and the tree is shown
- `1`: any id is not defined
- `2`: usage error (no id, no path, extra arguments, unknown options), with nothing on stdout

The impact run prints no `INFO not-supplied` count and no summary line.

