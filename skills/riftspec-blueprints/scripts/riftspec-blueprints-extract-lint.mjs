#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Mechanically lint an Intent Extraction Brief produced by the EXTRACT workflow.
// Usage: node riftspec-blueprints-extract-lint.mjs <brief-markdown-file>

import fs from "node:fs";
import path from "node:path";

const USAGE = "usage: riftspec-blueprints-extract-lint.mjs <brief-markdown-file>";
const argv = process.argv.slice(2);
if (argv.length !== 1 || argv[0].startsWith("-")) {
  console.error(USAGE);
  process.exit(2);
}

const target = argv[0];
if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
  console.error(USAGE);
  process.exit(2);
}

function stripInlineCode(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    if (text[i] === "`") {
      let len = 0;
      while (i + len < text.length && text[i + len] === "`") len++;
      const marker = "`".repeat(len);
      const close = text.indexOf(marker, i + len);
      if (close !== -1) {
        i = close + len;
        continue;
      }
      out += marker;
      i += len;
      continue;
    }
    out += text[i++];
  }
  return out;
}

const display = path.basename(target);
const lines = fs.readFileSync(target, "utf8").split(/\r?\n/);
const findings = [];
const add = (line, code, msg) => findings.push({ line, text: `${display}:${line} [${code}] ${msg}` });

// Skip optional leading YAML frontmatter while preserving exact 1-based line numbers
let startIndex = 0;
if (lines.length >= 3 && lines[0].trim() === "---") {
  for (let j = 1; j < lines.length; j++) {
    if (lines[j].trim() === "---") {
      startIndex = j + 1;
      break;
    }
  }
}

const VALID_STATUSES = new Set([
  "Untrusted Draft — Pending Owner Triage",
  "Triaged — Ready for AUTHOR",
]);

const SECTION_DEFS = [
  { key: "sources", label: "Sources", re: /^##\s+(?:\d+\.\s+)?Sources\s*$/i },
  { key: "vision", label: "Candidate Layer 1: Vision", re: /^##\s+(?:\d+\.\s+)?Candidate Layer 1:\s*Vision\b/i },
  { key: "structure", label: "Candidate Layer 2: Structure", re: /^##\s+(?:\d+\.\s+)?Candidate Layer 2:\s*Structure\b/i },
  { key: "detail", label: "Candidate Layer 3: Detail", re: /^##\s+(?:\d+\.\s+)?Candidate Layer 3:\s*Detail\b/i },
  { key: "gaps", label: "Contradictions, Accidents & Gaps", re: /^##\s+(?:\d+\.\s+)?Contradictions,\s*Accidents\s*(?:&|and)\s*Gaps\b/i },
  { key: "triage", label: "Owner Triage Queue", re: /^##\s+(?:\d+\.\s+)?Owner Triage Queue\b/i },
];

const CLAIM_SECTIONS = new Set(["vision", "structure", "detail", "gaps"]);
const VALID_TAGS = new Set(["observed", "hypothesis", "contradiction", "accident", "gap"]);
const PLACEHOLDER_RE = /<subject>|<slug>|\b(?:TODO|TBD|FIXME)\b/;
const SECRET_RES = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bghp_[A-Za-z0-9]{36}\b/,
  /\bsk-[A-Za-z0-9]{20,}\b/,
];

let fence = null;
let currentSection = null;
let seenFirstH2 = false;
let titleFound = false;
let statusFound = false;
let statusValue = null;
let sourcesIdCol = 0;
let sourcesFamilyCol = null;
const sectionLines = new Map(); // key -> lineNo
const declaredSources = new Map(); // "S1" -> { family, line }
const claims = []; // { section, line, text }
const triageLines = []; // { line, raw }

let activeClaim = null;
const flushClaim = () => {
  if (!activeClaim) return;
  const trimmed = activeClaim.text.trim();
  if (trimmed && !/^None\.?$/i.test(trimmed)) {
    claims.push({ section: activeClaim.section, line: activeClaim.line, text: trimmed });
  }
  activeClaim = null;
};

for (let i = startIndex; i < lines.length; i++) {
  const lineNo = i + 1;
  const raw = lines[i];
  const trimmed = raw.trim();

  // Fence detection matching gate.mjs / publish-lint.mjs
  const fm = trimmed.match(/^(`{3,}|~{3,})/);
  if (fm) {
    if (!fence) {
      const rest = trimmed.slice(fm[1].length);
      if (fm[1][0] !== "`" || !rest.includes("`")) {
        flushClaim();
        fence = { ch: fm[1][0], len: fm[1].length };
        continue;
      }
    } else if (fm[1][0] === fence.ch && fm[1].length >= fence.len && trimmed === fm[1]) {
      fence = null;
      continue;
    }
  }
  if (fence) continue;

  // Global outside-fence checks: placeholders & secret leaks
  const noCodeLine = stripInlineCode(raw);
  if (PLACEHOLDER_RE.test(noCodeLine)) {
    add(lineNo, "unlabeled-placeholder", "unlabeled placeholder (<subject>, <slug>, TODO, TBD, or FIXME) found outside fenced block");
  }
  if (SECRET_RES.some((re) => re.test(raw))) {
    add(lineNo, "secret-leak", "potential secret/private key material detected in brief");
  }

  // H2 section transitions
  if (/^##\s+/.test(trimmed)) {
    flushClaim();
    seenFirstH2 = true;
    currentSection = null;
    for (const def of SECTION_DEFS) {
      if (def.re.test(trimmed)) {
        currentSection = def.key;
        if (def.key === "sources") {
          sourcesIdCol = 0;
          sourcesFamilyCol = null;
        }
        if (!sectionLines.has(def.key)) sectionLines.set(def.key, lineNo);
        break;
      }
    }
    continue;
  }

  // Subheadings inside sections flush any open claim
  if (/^#{3,6}\s+/.test(trimmed)) {
    flushClaim();
    continue;
  }

  // Top matter before first H2
  if (!seenFirstH2) {
    if (/^#\s+/.test(trimmed)) {
      if (/^#\s+Intent Extraction Brief:\s+\S+/.test(trimmed)) {
        titleFound = true;
      }
    }
    const sm = trimmed.match(/^Status:\s*(.*)$/);
    if (sm) {
      statusFound = true;
      const val = sm[1].trim();
      statusValue = val;
      if (!VALID_STATUSES.has(val)) {
        add(
          lineNo,
          "invalid-status",
          `invalid Status "${val}" (must be "Untrusted Draft — Pending Owner Triage" or "Triaged — Ready for AUTHOR")`
        );
      }
    }
    continue;
  }

  if (currentSection === "sources") {
    if (!trimmed || /^\|\s*:?-{2,}/.test(trimmed)) continue;
    const cleanCell = (c) => c.replace(/^[`*_]+|[`*_]+$/g, "").trim();
    if (trimmed.startsWith("|")) {
      const cells = trimmed
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());
      const idColCandidate = cleanCell(cells[sourcesIdCol] || "");
      if (!/^S\d+$/.test(idColCandidate)) {
        const idIdx = cells.findIndex((c) => /^id$/i.test(cleanCell(c)));
        const famIdx = cells.findIndex((c) => /^(?:inferred\s+)?family$/i.test(cleanCell(c)));
        if (idIdx !== -1) sourcesIdCol = idIdx;
        if (famIdx !== -1) sourcesFamilyCol = famIdx;
        continue;
      }
      const idMatch = idColCandidate.match(/^(S\d+)$/);
      let famMatch = null;
      if (sourcesFamilyCol !== null && sourcesFamilyCol < cells.length) {
        famMatch = cleanCell(cells[sourcesFamilyCol]).match(/^(docs|codebase|infra|conversations)$/i);
      } else {
        if (cells.length > 2) {
          famMatch = cleanCell(cells[2]).match(/^(docs|codebase|infra|conversations)$/i);
        }
        if (!famMatch) {
          for (let ci = 0; ci < cells.length; ci++) {
            if (ci === sourcesIdCol) continue;
            const m = cleanCell(cells[ci]).match(/^(docs|codebase|infra|conversations)$/i);
            if (m) {
              famMatch = m;
              break;
            }
          }
        }
      }
      const provMatches = cells.flatMap((c) => [...cleanCell(c).matchAll(/\b(sha256|url|captured):([^\s|`*]*)/gi)]);
      if (idMatch && famMatch && provMatches.length > 0) {
        let hasValidProv = false;
        for (const pm of provMatches) {
          const scheme = pm[1].toLowerCase();
          const rawVal = pm[2].replace(/[`*_.,;:)]+$/, "");
          if (scheme === "sha256") {
            if (!/^[0-9a-fA-F]{64}$/.test(rawVal) && rawVal !== "skipped-large-file") {
              add(
                lineNo,
                "invalid-source-hash",
                `source "${idMatch[1]}" has invalid sha256 digest "${rawVal}" (must be 64 hex characters or "skipped-large-file")`
              );
            }
            hasValidProv = true;
          } else if (rawVal.length > 0) {
            hasValidProv = true;
          }
        }
        if (hasValidProv) {
          declaredSources.set(idMatch[1], { family: famMatch[1].toLowerCase(), line: lineNo });
        }
      }
    } else {
      const cleaned = stripInlineCode(trimmed);
      const idMatch = trimmed.replace(/[*`]/g, "").match(/\b(S\d+)\b/);
      const famMatch =
        cleaned.match(/\bFamily:\s*(docs|codebase|infra|conversations)\b/i) ||
        cleaned.match(/\b(docs|codebase|infra|conversations)\b/i);
      const provMatches = [...trimmed.matchAll(/\b(sha256|url|captured):([^\s|`*]*)/gi)];
      if (idMatch && famMatch && provMatches.length > 0) {
        let hasValidProv = false;
        for (const pm of provMatches) {
          const scheme = pm[1].toLowerCase();
          const rawVal = pm[2].replace(/[`*_.,;:)]+$/, "");
          if (scheme === "sha256") {
            if (!/^[0-9a-fA-F]{64}$/.test(rawVal) && rawVal !== "skipped-large-file") {
              add(
                lineNo,
                "invalid-source-hash",
                `source "${idMatch[1]}" has invalid sha256 digest "${rawVal}" (must be 64 hex characters or "skipped-large-file")`
              );
            }
            hasValidProv = true;
          } else if (rawVal.length > 0) {
            hasValidProv = true;
          }
        }
        if (hasValidProv) {
          declaredSources.set(idMatch[1], { family: famMatch[1].toLowerCase(), line: lineNo });
        }
      }
    }
    continue;
  }

  if (CLAIM_SECTIONS.has(currentSection)) {
    if (!trimmed) {
      flushClaim();
      continue;
    }
    // Top-level bullet (0-1 leading spaces); indented sub-bullets attach to parent claim
    const topBullet = raw.match(/^\s{0,1}(?:-|\d+\.)\s+(.*)$/);
    if (topBullet) {
      flushClaim();
      activeClaim = { section: currentSection, line: lineNo, text: topBullet[1] };
    } else if (activeClaim && /^\s{2,}\S/.test(raw)) {
      activeClaim.text += " " + trimmed;
    } else {
      flushClaim();
    }
    continue;
  }

  if (currentSection === "triage") {
    triageLines.push({ line: lineNo, raw, trimmed });
  }
}
flushClaim();

const firstContentLine = startIndex + 1;
if (!titleFound) {
  add(firstContentLine, "missing-title", 'missing H1 matching "# Intent Extraction Brief: <Subject>"');
}
if (!statusFound) {
  add(firstContentLine, "missing-status", 'missing Status line ("Untrusted Draft — Pending Owner Triage" or "Triaged — Ready for AUTHOR")');
}

for (const def of SECTION_DEFS) {
  if (!sectionLines.has(def.key)) {
    add(firstContentLine, "missing-section", `missing required section "## ${def.label}"`);
  }
}

if (sectionLines.has("sources") && declaredSources.size === 0) {
  add(
    sectionLines.get("sources"),
    "missing-source-registry",
    "Sources section must declare at least one S<n> source with family (docs|codebase|infra|conversations) and provenance (sha256:|url:|captured:)"
  );
}

const allSourcesCodeOrInfra =
  declaredSources.size > 0 &&
  [...declaredSources.values()].every((s) => s.family === "codebase" || s.family === "infra");

let triageNeeded = false;
const presentNonObservedTags = new Set();

for (const claim of claims) {
  const noCode = stripInlineCode(claim.text);
  const leadMatch = noCode.trim().match(/^\[([A-Za-z0-9_-]+)\]/);
  const validTagMatches = [...noCode.matchAll(/\[(observed|hypothesis|contradiction|accident|gap)\]/g)];

  let tag = null;
  if (leadMatch && !VALID_TAGS.has(leadMatch[1])) {
    add(claim.line, "invalid-tag", `unknown claim tag "[${leadMatch[1]}]"`);
  } else if (validTagMatches.length === 0) {
    add(claim.line, "missing-tag", "claim bullet must carry exactly one tag ([observed], [hypothesis], [contradiction], [accident], or [gap])");
  } else if (validTagMatches.length > 1) {
    add(claim.line, "invalid-tag", "claim bullet carries multiple tags; use exactly one");
  } else {
    tag = validTagMatches[0][1];
  }

  // Normalize bold/backticks when scanning S<n>:<loc> citations; strip trailing sentence punctuation
  const citeText = claim.text.replace(/[*`]/g, "");
  const citeMatches = [...citeText.matchAll(/\b(S\d+):([^\s,;)\]]+)/g)]
    .map((m) => ({ sid: m[1], loc: m[2].replace(/[.,;:)]+$/, "") }))
    .filter((c) => c.loc.length > 0);

  // Dangling source check applies to every S<n>:<loc> cited
  const reportedDangling = new Set();
  for (const c of citeMatches) {
    const sid = c.sid;
    if (!declaredSources.has(sid) && !reportedDangling.has(sid)) {
      reportedDangling.add(sid);
      add(claim.line, "dangling-source", `cited source "${sid}" is not declared in Sources`);
    }
  }

  if (!tag) continue;

  if (tag !== "observed") {
    triageNeeded = true;
    presentNonObservedTags.add(tag);
  }

  if (claim.section === "vision" && tag === "observed" && allSourcesCodeOrInfra) {
    add(
      claim.line,
      "code-only-vision-observed",
      "Layer 1 Vision claim cannot be tagged [observed] when Sources contain only codebase/infra artifacts (use [hypothesis] or add a docs/conversations source)"
    );
  }

  if (tag === "gap") {
    if (!/\bNot supplied:/i.test(claim.text) && !claim.text.includes("?")) {
      add(claim.line, "missing-citation", '[gap] claim must include "Not supplied:" or an explicit Owner question ("?")');
    }
  } else {
    if (!/\bSources?:\s*[^\n]*\bS\d+:[^\s,;)\]]+/i.test(citeText) || citeMatches.length === 0) {
      add(claim.line, "missing-citation", `[${tag}] claim must cite at least one "Source: S<n>:<loc>"`);
    }
    if (tag === "contradiction") {
      const distinctLocs = new Set(citeMatches.map((c) => `${c.sid}:${c.loc}`));
      if (distinctLocs.size < 2) {
        add(claim.line, "contradiction-single-source", "[contradiction] claim must cite at least 2 distinct S<n>:<loc> locations");
      }
    }
  }
}

// Parse Owner Triage Queue items (table rows and list items)
if (sectionLines.has("triage")) {
  const ACTION_RE = /\b(?:Keep|Accident|Change|Confirm|Drop)\b/i;
  const cleanCell = (c) => c.replace(/^[`*_]+|[`*_]+$/g, "").trim();
  const splitRow = (row) =>
    row
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => cleanCell(c));

  const triageItems = []; // { kind: "list"|"table", line, raw, cells?, tagCol?, decisionCol?, actionCol?, hasAction }
  let tableHeaderHasActions = false;
  let tagCol = null;
  let decisionCol = null;
  let actionCol = null;
  let inTableBody = false;

  for (let k = 0; k < triageLines.length; k++) {
    const entry = triageLines[k];
    const cur = entry.trimmed;
    const next = triageLines[k + 1]?.trimmed || "";

    if (/^\|/.test(cur) && /^\|\s*:?-{2,}/.test(next)) {
      const headers = splitRow(cur);
      tableHeaderHasActions = ACTION_RE.test(cur);
      tagCol = headers.findIndex((h) => /^(?:tags?|category|type)$/i.test(h));
      if (tagCol === -1) tagCol = null;
      decisionCol = headers.findIndex((h) => /^(?:owner\s+)?(?:decision|status|outcome|resolution)$/i.test(h));
      if (decisionCol === -1) decisionCol = null;
      actionCol = headers.findIndex((h) => /actions?|\boptions\b|\btriage\b|keep\s*\/\s*accident/i.test(h));
      if (actionCol === -1) {
        actionCol = headers.findIndex((h) =>
          /\b(?:keep|accident|change|confirm|drop)\b.*\b(?:keep|accident|change|confirm|drop)\b/i.test(h)
        );
      }
      if (actionCol === -1) actionCol = null;
      inTableBody = false;
      continue;
    }
    if (/^\|\s*:?-{2,}/.test(cur)) {
      inTableBody = true;
      continue;
    }
    if (inTableBody && /^\|/.test(cur)) {
      const cells = splitRow(cur);
      triageItems.push({
        kind: "table",
        line: entry.line,
        raw: entry.raw,
        cells,
        tagCol,
        decisionCol,
        actionCol,
        hasAction: tableHeaderHasActions || ACTION_RE.test(cur),
      });
      continue;
    }

    if (!/^\|/.test(cur)) {
      inTableBody = false;
      tableHeaderHasActions = false;
      tagCol = null;
      decisionCol = null;
      actionCol = null;
    }

    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(entry.raw)) {
      triageItems.push({
        kind: "list",
        line: entry.line,
        raw: entry.raw,
        hasAction: ACTION_RE.test(entry.raw),
      });
    }
  }

  // Triaged vs Pending check
  if (statusValue === "Triaged — Ready for AUTHOR") {
    for (const item of triageItems) {
      let isPending = false;
      if (item.kind === "table") {
        const idx = item.decisionCol !== null && item.decisionCol < item.cells.length ? item.decisionCol : item.cells.length - 1;
        const val = (item.cells[idx] || "").replace(/[*_`]/g, "").trim();
        if (/^pending\b/i.test(val) || /\b(?:status|decision)\s*:\s*pending\b/i.test(val)) isPending = true;
      } else {
        const normRaw = item.raw.replace(/[*_`]/g, "").trim();
        if (
          /\b(?:(?:Owner\s+)?Decision|Status|Outcome|Resolution)\s*:\s*Pending\b/i.test(normRaw) ||
          /[\(\[]\s*Pending\s*[\)\]]/i.test(normRaw) ||
          /(?:—|-|\|)\s*Pending\s*$/i.test(normRaw) ||
          /\bPending\s*$/i.test(normRaw)
        ) {
          isPending = true;
        }
      }
      if (isPending) {
        add(
          item.line,
          "untriaged-pending",
          'Status is "Triaged — Ready for AUTHOR" but Owner Triage Queue item is still "Pending"'
        );
      }
    }
  }

  // Check Owner Triage Queue when triage is needed
  if (triageNeeded) {
    const hasValidTriage = triageItems.some((item) => item.hasAction);
    if (!hasValidTriage) {
      add(
        sectionLines.get("triage"),
        "missing-triage-columns",
        "Owner Triage Queue must offer explicit Owner actions (Keep, Accident, Change, or Confirm/Drop) when hypotheses, contradictions, accidents, or gaps exist"
      );
    }

    // Check category coverage: item count >= distinct non-observed tag count AND every present category referenced
    const CATEGORY_RES = {
      hypothesis: /\bhypothes(?:is|es)\b/i,
      contradiction: /\bcontradictions?\b/i,
      accident: /\baccidents?\b/i,
      gap: /\bgaps?\b/i,
    };
    const ACTION_PHRASE_RE = /\bKeep\s*(?:\/|,)\s*Accident\s*(?:(?:\/|,)\s*(?:or\s+)?)?Change\b/gi;
    const coveredCategories = new Set();
    for (const item of triageItems) {
      let haystack = "";
      if (item.kind === "table" && item.tagCol !== null && item.tagCol < item.cells.length) {
        haystack = item.cells[item.tagCol];
      } else if (item.kind === "table") {
        haystack = item.cells
          .filter((_, idx) => idx !== item.actionCol && idx !== item.decisionCol)
          .join(" ")
          .replace(ACTION_PHRASE_RE, "");
      } else {
        haystack = item.raw.replace(ACTION_PHRASE_RE, "");
      }
      for (const [cat, re] of Object.entries(CATEGORY_RES)) {
        if (re.test(haystack)) coveredCategories.add(cat);
      }
    }

    const missingCategories = [...presentNonObservedTags].filter((cat) => !coveredCategories.has(cat));
    if (triageItems.length < presentNonObservedTags.size || missingCategories.length > 0) {
      const details = [];
      if (triageItems.length < presentNonObservedTags.size) {
        details.push(`found ${triageItems.length} queue item(s) for ${presentNonObservedTags.size} distinct non-[observed] tag categories`);
      }
      if (missingCategories.length > 0) {
        details.push(`missing tag category coverage: ${missingCategories.join(", ")}`);
      }
      add(
        sectionLines.get("triage"),
        "missing-triage-coverage",
        `Owner Triage Queue must cover every non-[observed] claim category present in Sections 2-5 (${details.join("; ")})`
      );
    }
  }
}

findings.sort((a, b) => a.line - b.line);

if (findings.length > 0) {
  for (const f of findings) console.log(f.text);
  console.log(`extract-lint: ${findings.length} problem(s)`);
  process.exit(1);
}

console.log(`extract-lint: OK (${display})`);
process.exit(0);
