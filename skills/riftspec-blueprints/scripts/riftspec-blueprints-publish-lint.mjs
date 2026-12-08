#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Mechanically check a published prose Markdown document for leaked Riftspec Blueprint scaffolding
// and Word/Google Docs formatting hazards.
// Usage: node riftspec-blueprints-publish-lint.mjs <published-markdown-file>

import fs from "node:fs";
import path from "node:path";

const USAGE = "usage: riftspec-blueprints-publish-lint.mjs <published-markdown-file>";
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
const add = (line, code, msg) => findings.push(`${display}:${line} [${code}] ${msg}`);

const LEAKED_ID = /\b(?:(?:vision|structure|detail\.[a-z0-9_-]+)-\d+(?:\.\d+)+|view\.[a-z0-9_-]+-\d+(?:\.\d+)*)\b/;
const LEAKED_NOT_SUPPLIED = /\bNot supplied:/i;
const LEAKED_SCAFFOLD =
  /\bRealizes\s+(?:vision|structure|detail\.|view\.)|\bAnswered by\s+(?:vision|structure|detail\.|view\.)|\bRaised by\s+|\bPaid by\s+/;
const LEAKED_GWT = /\bGiven\b[^\n]{3,},\s*when\b[^\n]{3,},\s*then\b/i;
const RAW_HTML_TAG = /<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?\s*\/?>/i;
const TRACEABILITY_HEADING = /^##\s+(?:Appendix:\s*Traceability|Traceability\s+Appendix)\b/i;

let fence = null;
let inHtmlComment = false;
let inTraceability = false;
let prevHeadingLevel = 0;
let numListRun = 0;
let numListStartLine = 0;
let numListReported = false;

const resetListRun = () => {
  numListRun = 0;
  numListStartLine = 0;
  numListReported = false;
};

function stripHtmlCommentsLine(line) {
  let s = line;
  let out = "";
  while (s.length > 0) {
    if (inHtmlComment) {
      const end = s.indexOf("-->");
      if (end === -1) return out;
      inHtmlComment = false;
      s = s.slice(end + 3);
    } else {
      const start = s.indexOf("<!--");
      if (start === -1) return out + s;
      out += s.slice(0, start);
      const rest = s.slice(start + 4);
      const end = rest.indexOf("-->");
      if (end === -1) {
        inHtmlComment = true;
        return out;
      }
      s = rest.slice(end + 3);
    }
  }
  return out;
}

for (let i = 0; i < lines.length; i++) {
  const lineNo = i + 1;
  const raw = lines[i];
  const trimmed = raw.trim();

  const fm = trimmed.match(/^(`{3,}|~{3,})/);
  if (fm) {
    if (!fence) {
      const rest = trimmed.slice(fm[1].length);
      if (fm[1][0] !== "`" || !rest.includes("`")) {
        resetListRun();
        fence = { ch: fm[1][0], len: fm[1].length };
        continue;
      }
    } else if (fm[1][0] === fence.ch && fm[1].length >= fence.len && trimmed === fm[1]) {
      resetListRun();
      fence = null;
      continue;
    }
  }
  if (fence) continue;

  const withoutComments = stripHtmlCommentsLine(raw);
  const trimmedNoComments = withoutComments.trim();

  const hm = trimmedNoComments.match(/^(#{1,6})\s+\S/);
  if (hm) {
    resetListRun();
    const level = hm[1].length;
    if (level <= 2) {
      inTraceability = level === 2 && TRACEABILITY_HEADING.test(trimmedNoComments);
    }
    if (level >= 4) {
      add(lineNo, "heading-jump", `heading H${level} is too deep for clean Word/Google Docs outlines (use H1–H3)`);
    } else if (prevHeadingLevel > 0 && level > prevHeadingLevel + 1) {
      add(lineNo, "heading-jump", `skipped heading level (H${prevHeadingLevel} -> H${level})`);
    }
    prevHeadingLevel = level;
    continue;
  }

  // Strip inline code spans and standard Markdown autolinks before checking raw HTML
  const withoutCode = stripInlineCode(withoutComments);
  const withoutAutolinks = withoutCode
    .replace(/<https?:\/\/[^>\s]+>/gi, "")
    .replace(/<mailto:[^>\s]+>/gi, "")
    .replace(/<[^<>\s]+@[^<>\s]+\.[^<>\s]+>/g, "");
  if (RAW_HTML_TAG.test(withoutAutolinks)) {
    add(lineNo, "raw-html", "raw HTML tag found (breaks clean Word/Google Docs paste and import)");
  }

  if (!inTraceability) {
    if (LEAKED_ID.test(withoutComments)) {
      add(lineNo, "leaked-id", "internal blueprint ID leaked into narrative body (move to optional Traceability Appendix)");
    }
    if (LEAKED_NOT_SUPPLIED.test(withoutComments) || LEAKED_SCAFFOLD.test(withoutComments)) {
      add(lineNo, "leaked-scaffold", "internal blueprint scaffolding leaked into narrative body");
    }
    const plainGwt = withoutComments.replace(/[*_]+/g, "");
    if (LEAKED_GWT.test(plainGwt)) {
      add(lineNo, "leaked-gwt", "raw Given/when/then list syntax leaked into narrative body (rewrite as prose or table)");
    }

    if (/^\s*\d+\.\s+/.test(withoutComments)) {
      if (numListRun === 0) numListStartLine = lineNo;
      numListRun++;
      if (numListRun >= 8 && !numListReported) {
        add(numListStartLine, "list-wall", "8+ consecutive numbered items read as a raw list dump (rewrite as prose or a table)");
        numListReported = true;
      }
    } else if (trimmedNoComments === "" || /^\s{2,}\S/.test(withoutComments)) {
      // Blank lines or indented continuations stay within the same list run
    } else {
      resetListRun();
    }
  }
}

if (findings.length > 0) {
  for (const f of findings) console.log(f);
  console.log(`publish-lint: ${findings.length} problem(s)`);
  process.exit(1);
}

console.log(`publish-lint: OK (${display})`);
process.exit(0);
