// SPDX-License-Identifier: MIT
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const inventoryTool = path.join(repoRoot, "skills", "riftspec-blueprints", "scripts", "riftspec-blueprints-publish-inventory.mjs");
const lintTool = path.join(repoRoot, "skills", "riftspec-blueprints", "scripts", "riftspec-blueprints-publish-lint.mjs");

const madeDirs = [];
function mk(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  madeDirs.push(d);
  return d;
}
after(() => {
  const root = path.resolve(os.tmpdir()) + path.sep;
  for (const d of madeDirs) {
    if (path.resolve(d).startsWith(root)) fs.rmSync(d, { recursive: true, force: true });
  }
});

function runNode(script, args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

test("publish-inventory: extracts Not supplied, Costs, Risks, Open Concerns, Limits, Decisions, and handles edge cases", () => {
  const d = mk("pub-inv-");
  const bpDir = path.join(d, "bp");
  fs.mkdirSync(path.join(bpDir, "subdir.md"), { recursive: true });
  fs.writeFileSync(
    path.join(bpDir, "rsb-vision.md"),
    [
      "# bp",
      "",
      "Version: 0.1.0",
      "Status: Review",
      "",
      "## Layer 1: Vision",
      "",
      "```inline``` does not open a fence; prose mentions `Not supplied:` in inline code only.",
      "",
      "### 5. Success measures",
      "1. Adoption rate target. Not supplied:",
      "",
      "### 8. Costs",
      "1. Given launch, when hosting runs, then it costs Not supplied: budget ceiling. Paid by ops.",
      "",
      "### 9. Risks",
      "1. Given peak load, when traffic spikes, then requests time out. Severity: High. Answered by vision-12.1.",
      "",
      "### 10. Open Concerns",
      "1. Given SSO may be required, when security reviews, then IdP choice is settled. Raised by secops.",
      "",
      "### 12. Decisions",
      "1. Use autoscaling — Reason: handles bursts.",
      "",
      "```markdown",
      "Not supplied: inside fenced block must be ignored.",
      "```",
    ].join("\n") + "\n"
  );
  fs.writeFileSync(
    path.join(bpDir, "rsb-detail-api.md"),
    [
      "# Later Detail Heading Should Not Overwrite Title",
      "",
      "Status: Draft",
      "",
      "## Layer 3: Detail",
      "",
      "### 6. Limits",
      "1. Maximum payload size is 5 MB.",
      "",
      "### 8. Costs",
      "None.",
    ].join("\n") + "\n"
  );
  const refPath = path.join(d, "notes.md");
  fs.writeFileSync(refPath, "# Market Notes\n\nCustomer interviews summary.\n");
  const outPath = path.join(d, "inventory.md");

  const r = runNode(inventoryTool, [bpDir, "--ref", refPath, "--out", outPath]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = fs.readFileSync(outPath, "utf8");
  assert.match(out, /^# Publish Inventory: bp$/m);
  assert.match(out, /rsb-vision\.md/);
  assert.match(out, /rsb-detail-api\.md/);
  assert.match(out, /notes\.md/);
  assert.match(out, /## Open Blanks \(Not supplied: 2\)/);
  assert.match(out, /\(unspecified\)/);
  assert.match(out, /budget ceiling/);
  assert.doesNotMatch(out, /inside fenced block must be ignored/);
  assert.match(out, /## Costs \(1\)/);
  assert.match(out, /requests time out/);
  assert.match(out, /IdP choice is settled/);
  assert.match(out, /Maximum payload size is 5 MB/);
  assert.match(out, /Use autoscaling/);
});

test("publish-inventory: handles real library-booking (no inline-code false positives) and to-do examples, exits 2 on bad args", () => {
  const lib = path.join(repoRoot, "skills", "riftspec-blueprints", "references", "riftspec-blueprints-example-library-booking.md");
  const r1 = runNode(inventoryTool, [lib]);
  assert.equal(r1.status, 0, r1.stderr);
  assert.match(r1.stdout, /Library room booking service/);
  assert.doesNotMatch(r1.stdout, /\[What to notice\]/);

  const todo = path.join(repoRoot, "skills", "riftspec-blueprints", "references", "riftspec-blueprints-example-todo-app");
  const r2 = runNode(inventoryTool, [todo]);
  assert.equal(r2.status, 0, r2.stderr);
  assert.match(r2.stdout, /rsb-vision\.md/);
  assert.match(r2.stdout, /rsb-structure\.md/);

  assert.equal(runNode(inventoryTool, [path.join(repoRoot, "does-not-exist.md")]).status, 2);
  assert.equal(runNode(inventoryTool, [lib, "--unknown"]).status, 2);
});

test("publish-lint: accepts clean publication Markdown (autolinks, multi-line comments, double-backtick code, Traceability Appendix)", () => {
  const d = mk("pub-lint-ok-");
  const doc = path.join(d, "whitepaper.md");
  fs.writeFileSync(
    doc,
    [
      "<!--",
      "<p>multi-line comment with tag is ignored</p>",
      "-->",
      "# Library Room Booking Overview",
      "",
      "## Executive Summary",
      "",
      "Residents currently book meeting rooms by phone. Hosting fees are paid by the town council, and open questions raised by library staff are tracked below. See <https://riftspec.com> or <mailto:ops@example.com> or <ops@example.com>. Never emit ``<div>`` tags in exports.",
      "",
      "## Key Requirements",
      "",
      "| Area | Requirement |",
      "|------|-------------|",
      "| Availability | Patrons can check open rooms by date and group size. |",
      "| Conflict prevention | Overlapping bookings for the same room are rejected. |",
      "",
      "### Open Questions for Bidders",
      "",
      "1. What accessibility compliance target applies to the patron portal?",
      "2. What is the total budget ceiling and contract term?",
      "",
      "```text",
      "vision-3.1 inside a fenced code block is allowed",
      "```",
      "",
      "## Traceability Appendix",
      "",
      "- Executive Summary maps to vision-1.1, detail.api-2.1, and view.security-1 (Realizes vision-3.1).",
      "",
      "## Closing Notes",
      "",
      "Clean narrative prose after the appendix exits cleanly.",
    ].join("\n") + "\n"
  );

  const r = runNode(lintTool, [doc]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /publish-lint: OK/);
});

test("publish-lint: catches all leak, HTML, heading, fence, Traceability-exit, GWT, list-wall, and CLI arg errors", () => {
  const d = mk("pub-lint-bad-");
  const doc = path.join(d, "bad.md");
  fs.writeFileSync(
    doc,
    [
      "# Bad Draft",
      "",
      "### Skipped H2 Heading",
      "",
      "#### Too Deep H4 Heading",
      "",
      "```inline``` starts this paragraph without suppressing later lint.",
      "Body cites vision-3.1, detail.api-2.1, and view.security-1.",
      "Scaffolding: Realizes vision-3.2 and Answered by vision-12.1 and Raised by ops and Paid by town.",
      "Lowercase not supplied: budget ceiling.",
      "Given a 1.5s timeout, when load spikes, then requests fail fast.",
      "**Given** a user, **when** they click, **then** it saves.",
      "Break<br/>and<hr/>and<div class=\"callout\">Raw HTML</div>.",
      "",
      "1. Item one",
      "2. Item two",
      "3. Item three",
      "4. Item four",
      "5. Item five",
      "6. Item six",
      "7. Item seven",
      "8. Item eight",
      "",
      "## Appendix: Traceability",
      "",
      "- Allowed vision-1.1 inside appendix.",
      "",
      "# Part Two Resets Traceability",
      "",
      "Leaked view.ops-2 after H1 reset.",
    ].join("\n") + "\n"
  );

  const r = runNode(lintTool, [doc]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /bad\.md:3 \[heading-jump\] skipped heading level/);
  assert.match(r.stdout, /bad\.md:5 \[heading-jump\] heading H4 is too deep/);
  assert.match(r.stdout, /bad\.md:8 \[leaked-id\]/);
  assert.match(r.stdout, /bad\.md:9 \[leaked-scaffold\]/);
  assert.match(r.stdout, /bad\.md:10 \[leaked-scaffold\]/);
  assert.match(r.stdout, /bad\.md:11 \[leaked-gwt\]/);
  assert.match(r.stdout, /bad\.md:12 \[leaked-gwt\]/);
  assert.match(r.stdout, /bad\.md:13 \[raw-html\]/);
  assert.match(r.stdout, /bad\.md:15 \[list-wall\]/);
  assert.match(r.stdout, /bad\.md:30 \[leaked-id\]/);

  const brDoc = path.join(d, "br.md");
  fs.writeFileSync(brDoc, "# T\n\n## S\n\nLine1<br/>Line2\n");
  const rBr = runNode(lintTool, [brDoc]);
  assert.equal(rBr.status, 1);
  assert.match(rBr.stdout, /\[raw-html\]/);

  assert.equal(runNode(lintTool, [path.join(d, "missing.md")]).status, 2);
  assert.equal(runNode(lintTool, ["--bogus", doc]).status, 2);
  assert.equal(runNode(lintTool, [doc, brDoc]).status, 2);
});

test("worked docs/example-published.md passes publish-lint cleanly", () => {
  const sample = path.join(repoRoot, "docs", "example-published.md");
  const r = runNode(lintTool, [sample]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /publish-lint: OK/);
});
