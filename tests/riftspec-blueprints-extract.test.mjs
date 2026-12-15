// SPDX-License-Identifier: MIT
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const inventoryTool = path.join(repoRoot, "skills", "riftspec-blueprints", "scripts", "riftspec-blueprints-extract-inventory.mjs");
const lintTool = path.join(repoRoot, "skills", "riftspec-blueprints", "scripts", "riftspec-blueprints-extract-lint.mjs");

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

test("extract-inventory: scans multi-source (dir + file), assigns deterministic S1/S2 IDs and sha256, extracts manifests/entrypoints/infra/tests/docs/external-calls/env-names-only/limits, and enforces secret/binary/symlink guards", () => {
  const d = mk("ext-inv-");
  const appDir = path.join(d, "legacy-app");
  fs.mkdirSync(path.join(appDir, "src"), { recursive: true });
  fs.mkdirSync(path.join(appDir, "tests"), { recursive: true });
  fs.mkdirSync(path.join(appDir, "infra"), { recursive: true });
  fs.mkdirSync(path.join(appDir, "docs"), { recursive: true });
  fs.mkdirSync(path.join(appDir, ".aws"), { recursive: true });
  fs.mkdirSync(path.join(appDir, "node_modules", "ignored-pkg"), { recursive: true });

  fs.writeFileSync(
    path.join(appDir, "package.json"),
    JSON.stringify({ name: "legacy-todo", version: "1.2.3", main: "src/server.mjs", dependencies: { pg: "^8.0.0" } }, null, 2) + "\n"
  );
  fs.writeFileSync(
    path.join(appDir, "src", "server.mjs"),
    [
      "#!/usr/bin/env node",
      "const MAX_ITEMS = 500;",
      "const TIMEOUT_MS = 3000;",
      "const token = process.env.API_TOKEN;",
      "const region = process.env['DEPLOY_REGION'];",
      "await fetch('https://api.notifications.example.com/v1/send?secret=do-not-leak');",
      "console.log(MAX_ITEMS, TIMEOUT_MS, Boolean(token), region);",
    ].join("\n") + "\n"
  );
  fs.writeFileSync(path.join(appDir, "tests", "server.test.mjs"), "import assert from 'node:assert'; assert.ok(true);\n");
  fs.writeFileSync(path.join(appDir, "infra", "schema.sql"), "CREATE TABLE tasks (id INT PRIMARY KEY);\n");
  fs.writeFileSync(path.join(appDir, "docs", "overview.md"), "# Legacy Overview\n\nBackground notes.\n");

  // Secrets that must NEVER be read or hashed
  fs.writeFileSync(path.join(appDir, ".env"), "API_TOKEN=supersecretvalue123\n");
  fs.writeFileSync(path.join(appDir, ".env.production"), "DB_PASS=prodsecret999\n");
  fs.writeFileSync(path.join(appDir, "private.pem"), "-----BEGIN PRIVATE KEY-----\nSECRET\n-----END PRIVATE KEY-----\n");
  fs.writeFileSync(path.join(appDir, "credentials.json"), "{\"client_secret\":\"topsecret\"}\n");
  fs.writeFileSync(path.join(appDir, "terraform.tfstate"), "{\"secret_key\":\"tfsecret\"}\n");
  fs.writeFileSync(path.join(appDir, ".aws", "credentials"), "aws_secret_access_key=awssecret\n");
  fs.writeFileSync(path.join(appDir, "node_modules", "ignored-pkg", "index.js"), "export const x = 1;\n");

  // Binary file with NUL byte
  fs.writeFileSync(path.join(appDir, "logo.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01, 0x02]));

  // Symlink escaping root and broken symlink
  const outsideFile = path.join(d, "outside.txt");
  fs.writeFileSync(outsideFile, "outside-secret-content\n");
  fs.symlinkSync(outsideFile, path.join(appDir, "escape-link.txt"));
  fs.symlinkSync(path.join(appDir, "does-not-exist.txt"), path.join(appDir, "broken-link.txt"));

  // Second source: conversation file
  const notesFile = path.join(d, "stakeholder-meeting-notes.md");
  fs.writeFileSync(notesFile, "# Stakeholder Meeting\n\nKeep offline mode.\n");

  // Third source: direct .env CLI arg (must be skipped as secret-denied)
  const directEnv = path.join(d, ".env.local");
  fs.writeFileSync(directEnv, "DIRECT_SECRET=never-expose-direct\n");

  const outPath = path.join(d, "inventory.md");
  const r1 = runNode(inventoryTool, [appDir, notesFile, directEnv, "-o", outPath]);
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  const out1 = fs.readFileSync(outPath, "utf8");

  // Deterministic second run matches byte-for-byte
  const r2 = runNode(inventoryTool, [appDir, notesFile, directEnv]);
  assert.equal(r2.status, 0, r2.stderr);
  assert.equal(r2.stdout, out1);

  // Required sections
  for (const heading of [
    "# Source Inventory",
    "## Sources",
    "## Module & Directory Map",
    "## Manifests & Dependencies",
    "## Entrypoints",
    "## Infrastructure & Schemas",
    "## Tests",
    "## Docs & Captured Texts",
    "## External Calls & Outsiders",
    "## Environment Variables & Hard-Coded Limits",
    "## Skipped (Security & Binary)",
  ]) {
    assert.ok(out1.includes(heading), `missing section: ${heading}`);
  }

  // Source IDs, inferred families, and 64-hex sha256
  assert.match(out1, /\|\s*S1\s*\|.*\|\s*directory\s*\|\s*codebase\s*\|.*\|\s*[0-9a-f]{64}\s*\|/);
  assert.match(out1, /\|\s*S2\s*\|.*\|\s*file\s*\|\s*conversations\s*\|.*\|\s*[0-9a-f]{64}\s*\|/);
  assert.match(out1, /\|\s*S3\s*\|.*\|\s*file\s*\|\s*skipped\s*\|.*\|\s*secret-denied\s*\|/);

  // Extracted technical signals
  assert.match(out1, /package\.json/);
  assert.match(out1, /pg/);
  assert.match(out1, /src\/server\.mjs/);
  assert.match(out1, /infra\/schema\.sql/);
  assert.match(out1, /tests\/server\.test\.mjs/);
  assert.match(out1, /docs\/overview\.md/);
  assert.match(out1, /api\.notifications\.example\.com/);
  assert.match(out1, /API_TOKEN/);
  assert.match(out1, /DEPLOY_REGION/);
  assert.match(out1, /MAX_ITEMS\s*=\s*500/);
  assert.match(out1, /TIMEOUT_MS\s*=\s*3000/);

  // Secrets and query strings MUST NEVER leak
  assert.doesNotMatch(out1, /supersecretvalue123/);
  assert.doesNotMatch(out1, /prodsecret999/);
  assert.doesNotMatch(out1, /topsecret/);
  assert.doesNotMatch(out1, /tfsecret/);
  assert.doesNotMatch(out1, /awssecret/);
  assert.doesNotMatch(out1, /never-expose-direct/);
  assert.doesNotMatch(out1, /do-not-leak/);
  assert.doesNotMatch(out1, /outside-secret-content/);
  assert.doesNotMatch(out1, /ignored-pkg/);

  // Skipped section records exact reasons
  assert.match(out1, /\.env.*secret-denied/);
  assert.match(out1, /private\.pem.*secret-denied/);
  assert.match(out1, /credentials\.json.*secret-denied/);
  assert.match(out1, /terraform\.tfstate.*secret-denied/);
  assert.match(out1, /\.aws.*secret-denied/);
  assert.match(out1, /\.env\.local.*secret-denied/);
  assert.match(out1, /logo\.png.*binary/);
  assert.match(out1, /escape-link\.txt.*symlink-skipped/);
  assert.match(out1, /broken-link\.txt.*symlink-skipped/);
});

test("extract-inventory: enforces --max-files and --max-bytes caps, infers infra/docs families, and exits 2 on bad args or zero readable sources", () => {
  const d = mk("ext-inv-caps-");
  const manyDir = path.join(d, "many");
  fs.mkdirSync(manyDir, { recursive: true });
  for (let i = 1; i <= 5; i++) {
    fs.writeFileSync(path.join(manyDir, `file-${i}.js`), `const LIMIT_${i} = ${i * 10};\n`);
  }
  // File exceeding --max-bytes (20 bytes)
  fs.writeFileSync(path.join(manyDir, "big.js"), `const HIDDEN_LIMIT = 999;\n${"a".repeat(200)}\n`);

  const rCap = runNode(inventoryTool, [manyDir, "--max-files", "3", "--max-bytes", "40"]);
  assert.equal(rCap.status, 0, rCap.stderr);
  assert.match(rCap.stdout, /truncated 3 additional file\(s\) due to --max-files 3/);
  assert.match(rCap.stdout, /big\.js.*content-scan-skipped/);
  assert.doesNotMatch(rCap.stdout, /HIDDEN_LIMIT/);

  // Infra-only directory infers infra; docs-only directory infers docs
  const infraDir = path.join(d, "infra-only");
  fs.mkdirSync(infraDir, { recursive: true });
  fs.writeFileSync(path.join(infraDir, "main.tf"), "resource \"null_resource\" \"x\" {}\n");
  const docsDir = path.join(d, "docs-only");
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, "spec.md"), "# Spec\n\nDetails.\n");

  const rFam = runNode(inventoryTool, [infraDir, docsDir]);
  assert.equal(rFam.status, 0, rFam.stderr);
  assert.match(rFam.stdout, /\|\s*S1\s*\|.*\|\s*infra\s*\|/);
  assert.match(rFam.stdout, /\|\s*S2\s*\|.*\|\s*docs\s*\|/);

  // Only secret source -> exit 2 (zero readable non-secret sources) and never leaks secret
  const onlySecret = path.join(d, ".env");
  fs.writeFileSync(onlySecret, "ONLY_SECRET=top-secret-value\n");
  const rSec = runNode(inventoryTool, [onlySecret]);
  assert.equal(rSec.status, 2);
  assert.doesNotMatch(rSec.stdout + rSec.stderr, /top-secret-value/);

  // Bad args / missing paths / non-positive limits -> exit 2
  assert.equal(runNode(inventoryTool, []).status, 2);
  assert.equal(runNode(inventoryTool, [path.join(d, "missing")]).status, 2);
  assert.equal(runNode(inventoryTool, [infraDir, "--max-files", "0"]).status, 2);
  assert.equal(runNode(inventoryTool, [infraDir, "--max-bytes", "-5"]).status, 2);
  assert.equal(runNode(inventoryTool, [infraDir, "--unknown"]).status, 2);
});

function makeValidBrief(overrides = {}) {
  const status = overrides.status ?? "Status: Untrusted Draft — Pending Owner Triage";
  const sources =
    overrides.sources ??
    [
      "| ID | Path / Origin | Family | Provenance |",
      "|---|---|---|---|",
      "| S1 | `legacy-app/` | codebase | sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef |",
      "| S2 | `notes/stakeholder-meeting.md` | conversations | captured:2026-04-15 |",
    ].join("\n");
  const vision =
    overrides.vision ??
    [
      "- [observed] Keepers need fast task entry across phone and desktop. Source: S2:stakeholder-meeting.md:12",
      "- [hypothesis] Legacy code implies offline caching is required; backticked `TODO` mention is ignored. Source: S1:src/cache.mjs:4",
    ].join("\n");
  const structure =
    overrides.structure ??
    "- [observed] Task persistence is isolated in the ledger module. Source: S1:src/ledger.mjs:1";
  const detail =
    overrides.detail ??
    "- [observed] Maximum 500 active tasks per list enforced in storage layer. Source: S1:src/ledger.mjs:22";
  const gaps =
    overrides.gaps ??
    [
      "- [contradiction] Legacy code caps title length at 80 chars while stakeholder notes request 200 chars. Sources: S1:src/ledger.mjs:15, S2:stakeholder-meeting.md:28",
      "- [accident] Deleted tasks remain in local cache for 7 days due to an unscheduled cleanup timer. Source: S1:src/cache.mjs:44",
      "- [gap] Retention window for closed accounts is Not supplied: confirm retention policy with Owner?",
    ].join("\n");
  const triage =
    overrides.triage ??
    [
      "| Item | Summary | Owner Action | Decision |",
      "|---|---|---|---|",
      "| T1 | Offline caching hypothesis | Confirm / Drop | Pending |",
      "| T2 | Title length 80 vs 200 chars | Keep / Accident / Change | Pending |",
      "| T3 | 7-day deleted task cache | Keep / Accident / Change | Pending |",
    ].join("\n");

  return [
    overrides.title ?? "# Intent Extraction Brief: Legacy To-Do App",
    "",
    status,
    "",
    "## 1. Sources",
    "",
    sources,
    "",
    "## 2. Candidate Layer 1: Vision",
    "",
    vision,
    "",
    "## 3. Candidate Layer 2: Structure",
    "",
    structure,
    "",
    "## 4. Candidate Layer 3: Detail & Constraints",
    "",
    detail,
    "",
    "## 5. Contradictions, Accidents & Gaps",
    "",
    gaps,
    "",
    "## 6. Owner Triage Queue",
    "",
    triage,
    "",
    "```text",
    "TODO <subject> AKIAIOSFODNN7EXAMPLE inside a fenced block is ignored.",
    "```",
  ].join("\n") + "\n";
}

test("extract-lint: accepts valid standalone brief and brief with YAML frontmatter (preserving exact line numbers on errors)", () => {
  const d = mk("ext-lint-ok-");
  const standalone = path.join(d, "brief.md");
  fs.writeFileSync(standalone, makeValidBrief());
  const r1 = runNode(lintTool, [standalone]);
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  assert.match(r1.stdout, /extract-lint: OK \(brief\.md\)/);

  const triaged = path.join(d, "triaged.md");
  fs.writeFileSync(triaged, makeValidBrief({ status: "Status: Triaged — Ready for AUTHOR" }));
  const r2 = runNode(lintTool, [triaged]);
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);

  const fm = [
    "---",
    "origin: riftspec://extract/demo",
    "date: 2026-04-15",
    "question: Extract intent",
    "summary: Demo brief",
    "from: [demo]",
    "---",
    "",
    "",
  ].join("\n");
  const withFm = path.join(d, "intent-brief-demo.md");
  fs.writeFileSync(withFm, fm + makeValidBrief());
  const r3 = runNode(lintTool, [withFm]);
  assert.equal(r3.status, 0, r3.stdout + r3.stderr);

  // Verify exact 1-based line number below 8-line YAML frontmatter
  const withFmErr = path.join(d, "intent-brief-err.md");
  fs.writeFileSync(withFmErr, fm + makeValidBrief({ status: "Status: Approved" }));
  const r4 = runNode(lintTool, [withFmErr]);
  assert.equal(r4.status, 1, r4.stdout + r4.stderr);
  // Line 1-8 = fm (line 8 is blank), line 9 = # Title, line 10 = blank, line 11 = Status: Approved
  assert.match(r4.stdout, /intent-brief-err\.md:11 \[invalid-status\]/);
});

test("extract-lint: catches all 13 rules (title, status, sections, sources, tags, citations, dangling source, contradiction, code-only vision, triage, placeholders, secrets) and exits 2 on bad args", () => {
  const d = mk("ext-lint-bad-");

  // Case 1: missing title, missing status, missing sections, missing source registry
  const emptyDoc = path.join(d, "empty.md");
  fs.writeFileSync(emptyDoc, "# Wrong Heading\n\n## 1. Sources\n\n- Nothing registered.\n");
  const rEmpty = runNode(lintTool, [emptyDoc]);
  assert.equal(rEmpty.status, 1);
  assert.match(rEmpty.stdout, /\[missing-title\]/);
  assert.match(rEmpty.stdout, /\[missing-status\]/);
  assert.match(rEmpty.stdout, /\[missing-section\]/);
  assert.match(rEmpty.stdout, /\[missing-source-registry\]/);

  // Case 2: code-only sources + [observed] in Layer 1 Vision fails [code-only-vision-observed]
  const codeOnly = path.join(d, "code-only.md");
  fs.writeFileSync(
    codeOnly,
    makeValidBrief({
      sources: [
        "| ID | Path / Origin | Family | Provenance |",
        "|---|---|---|---|",
        "| S1 | `legacy-app/` | codebase | sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef |",
      ].join("\n"),
      vision: "- [observed] Claiming business intent directly from code. Source: S1:src/app.mjs:1",
      gaps: "- [gap] Need confirmation from Owner?",
    })
  );
  const rCodeOnly = runNode(lintTool, [codeOnly]);
  assert.equal(rCodeOnly.status, 1, rCodeOnly.stdout);
  assert.match(rCodeOnly.stdout, /\[code-only-vision-observed\]/);

  // Case 3: tags, citations, dangling source, single-source contradiction, missing triage, placeholders, secrets
  const fakeAwsKey = "AKIA" + "IOSFODNN7EXAMPLE";
  const fakeGhp = "ghp_" + "a".repeat(36);
  const fakeSk = "sk-" + "a".repeat(24);
  const broken = path.join(d, "broken.md");
  fs.writeFileSync(
    broken,
    makeValidBrief({
      status: "Status: Approved",
      vision: [
        "- Untyped claim without any tag. Source: S1:src/app.mjs:1",
        "- [speculation] Invalid tag name. Source: S1:src/app.mjs:2",
        "- [observed] [hypothesis] Double tag on one bullet. Source: S1:src/app.mjs:3",
      ].join("\n"),
      structure: [
        "- [observed] Missing source citation entirely.",
        "- [observed] Dangling citation. Source: S9:README.md:1",
      ].join("\n"),
      detail: [
        "- [observed] Unlabeled placeholder TODO and <subject> and TBD in prose. Source: S1:src/app.mjs:5",
        `- [observed] Leaked keys ${fakeAwsKey} and ${fakeGhp} and ${fakeSk}. Source: S1:src/app.mjs:6`,
        "- [observed] -----BEGIN RSA PRIVATE KEY----- leaked. Source: S1:src/app.mjs:7",
      ].join("\n"),
      gaps: [
        "- [contradiction] Only cites a single location. Source: S1:src/app.mjs:10",
        "- [gap] Gap without Not supplied or question mark.",
      ].join("\n"),
      triage: "| Item | Summary |\n|---|---|\n| T1 | No action choices offered |",
    })
  );
  const rBroken = runNode(lintTool, [broken]);
  assert.equal(rBroken.status, 1, rBroken.stdout);
  assert.match(rBroken.stdout, /\[invalid-status\]/);
  assert.match(rBroken.stdout, /\[missing-tag\]/);
  assert.match(rBroken.stdout, /\[invalid-tag\]/);
  assert.match(rBroken.stdout, /\[missing-citation\]/);
  assert.match(rBroken.stdout, /\[dangling-source\]/);
  assert.match(rBroken.stdout, /\[contradiction-single-source\]/);
  assert.match(rBroken.stdout, /\[missing-triage-columns\]/);
  assert.match(rBroken.stdout, /\[unlabeled-placeholder\]/);
  assert.match(rBroken.stdout, /\[secret-leak\]/);

  // Bad CLI args -> exit 2
  assert.equal(runNode(lintTool, []).status, 2);
  assert.equal(runNode(lintTool, [path.join(d, "missing.md")]).status, 2);
  assert.equal(runNode(lintTool, ["--flag", broken]).status, 2);
  assert.equal(runNode(lintTool, [broken, emptyDoc]).status, 2);
});

test("extract-playbooks: core guide, 4 lazy playbooks (<= 3072 bytes each), template, and thin SKILL.md dispatch exist and align", () => {
  const skillDir = path.join(repoRoot, "skills", "riftspec-blueprints");
  const skill = fs.readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
  assert.match(skill, /^## EXTRACT$/m);
  assert.ok(skill.includes("scripts/riftspec-blueprints-extract-inventory.mjs"));
  assert.ok(skill.includes("scripts/riftspec-blueprints-extract-lint.mjs"));
  assert.ok(skill.includes("assets/riftspec-blueprints-extract-brief-template.md"));
  assert.ok(skill.includes("references/riftspec-blueprints-extract-guide.md"));

  const guidePath = path.join(skillDir, "references", "riftspec-blueprints-extract-guide.md");
  assert.ok(fs.existsSync(guidePath), "missing extract guide");

  const tpl = fs.readFileSync(path.join(skillDir, "assets", "riftspec-blueprints-extract-brief-template.md"), "utf8");
  assert.doesNotMatch(tpl, /^\s*>/m, "brief template must avoid > blockquotes for research-index compatibility");

  for (const fam of ["docs", "codebase", "infra", "conversations"]) {
    const rel = `references/riftspec-blueprints-extract-${fam}.md`;
    const abs = path.join(skillDir, rel);
    assert.ok(fs.existsSync(abs), `missing playbook ${rel}`);
    const size = fs.statSync(abs).size;
    assert.ok(size > 0 && size <= 3072, `${rel} size ${size} must be in 1..3072 bytes`);
    assert.ok(skill.includes(rel), `SKILL.md must dispatch to ${rel}`);
  }
});

test("worked docs/example-extract-brief.md passes extract-lint cleanly and exercises all 5 tags without blockquotes", () => {
  const sample = path.join(repoRoot, "docs", "example-extract-brief.md");
  const r = runNode(lintTool, [sample]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /extract-lint: OK \(example-extract-brief\.md\)/);
  const text = fs.readFileSync(sample, "utf8");
  for (const tag of ["[observed]", "[hypothesis]", "[contradiction]", "[accident]", "[gap]"]) {
    assert.ok(text.includes(tag), `worked example missing tag ${tag}`);
  }
  assert.doesNotMatch(text, /^\s*>/m, "worked example must avoid > blockquotes for research-index compatibility");
});

test("extract-inventory regression (P1): blocks direct CLI symlinks to .aws/ and secret files, plus internal symlinks to .git and .env", () => {
  const d = mk("ext-inv-sym-");

  // (a) Direct CLI symlink to .aws/ directory
  const awsDir = path.join(d, "home", ".aws");
  fs.mkdirSync(awsDir, { recursive: true });
  fs.writeFileSync(
    path.join(awsDir, "credentials"),
    "[default]\naws_secret_access_key=aws-dir-symlink-leak\nhttps://internal.aws.secret/admin\nconst MAX_AWS_RETRIES = 7;\n"
  );
  const awsDirLink = path.join(d, "harmless-dir-link");
  fs.symlinkSync(awsDir, awsDirLink);

  // (b) Direct CLI symlink to .env secret file and regular file accessed via symlinked .aws/ parent
  const secretEnv = path.join(d, ".env");
  fs.writeFileSync(secretEnv, "TOKEN=direct-file-symlink-leak\n");
  const envFileLink = path.join(d, "harmless.txt");
  fs.symlinkSync(secretEnv, envFileLink);
  const viaAwsLinkCreds = path.join(awsDirLink, "credentials");

  // (c) & (d) Directory containing internal dir symlink git-link -> .git and internal file symlink notes.md -> .env
  const appDir = path.join(d, "app");
  fs.mkdirSync(path.join(appDir, ".git"), { recursive: true });
  fs.writeFileSync(path.join(appDir, "index.js"), "export const ok = 1;\n");
  fs.writeFileSync(path.join(appDir, ".git", "config"), "[remote \"origin\"]\nurl = https://git-config-leak.example.com/repo\nconst MAX_GIT_LEAK = 9;\n");
  fs.writeFileSync(path.join(appDir, ".env"), "INTERNAL_SECRET=internal-env-symlink-leak\n");
  fs.symlinkSync(path.join(appDir, ".git"), path.join(appDir, "git-link"));
  fs.symlinkSync(path.join(appDir, ".env"), path.join(appDir, "notes.md"));

  const r = runNode(inventoryTool, [awsDirLink, envFileLink, viaAwsLinkCreds, appDir]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = r.stdout;

  // S1 (symlink to .aws/), S2 (symlink to .env), S3 (credentials via symlinked .aws/) must all be secret-denied
  assert.match(out, /\|\s*S1\s*\|.*\|\s*directory\s*\|\s*skipped\s*\|\s*0\s*\|\s*0\s*\|\s*secret-denied\s*\|/);
  assert.match(out, /\|\s*S2\s*\|.*\|\s*file\s*\|\s*skipped\s*\|\s*0\s*\|\s*0\s*\|\s*secret-denied\s*\|/);
  assert.match(out, /\|\s*S3\s*\|.*\|\s*file\s*\|\s*skipped\s*\|\s*0\s*\|\s*0\s*\|\s*secret-denied\s*\|/);
  assert.match(out, /\|\s*S4\s*\|.*\|\s*directory\s*\|\s*codebase\s*\|\s*1\s*\|/);

  // Internal symlinks to .git and .env must be refused and logged
  assert.match(out, /S4:git-link.*symlink-skipped/);
  assert.match(out, /S4:notes\.md.*secret-denied/);

  // Zero leakage from any secret or .git target
  assert.doesNotMatch(out, /aws-dir-symlink-leak/);
  assert.doesNotMatch(out, /internal\.aws\.secret/);
  assert.doesNotMatch(out, /MAX_AWS_RETRIES/);
  assert.doesNotMatch(out, /direct-file-symlink-leak/);
  assert.doesNotMatch(out, /git-config-leak/);
  assert.doesNotMatch(out, /MAX_GIT_LEAK/);
  assert.doesNotMatch(out, /internal-env-symlink-leak/);
});

test("extract-inventory regression (P4): classifies requirements.txt as codebase manifest, not docs", () => {
  const d = mk("ext-inv-req-");
  const pyDir = path.join(d, "py-svc");
  fs.mkdirSync(pyDir, { recursive: true });
  fs.writeFileSync(path.join(pyDir, "requirements.txt"), "flask==3.0.0\nrequests==2.32.0\n");

  const r = runNode(inventoryTool, [pyDir]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = r.stdout;

  assert.match(out, /\|\s*S1\s*\|.*\|\s*directory\s*\|\s*codebase\s*\|\s*1\s*\|/);
  const manifestsSection = out.split("## Manifests & Dependencies")[1].split("## Entrypoints")[0];
  const docsSection = out.split("## Docs & Captured Texts")[1].split("## External Calls & Outsiders")[0];
  assert.match(manifestsSection, /S1:requirements\.txt/);
  assert.doesNotMatch(docsSection, /requirements\.txt/);
});

test("extract-lint regression (P2 & P3): parses Sources Family column without path shadowing and normalizes trailing punctuation in contradiction citations", () => {
  const d = mk("ext-lint-reg-");

  // P2a: codebase source whose path contains "docs" MUST still fail [code-only-vision-observed]
  const p2a = path.join(d, "p2a.md");
  fs.writeFileSync(
    p2a,
    makeValidBrief({
      sources: [
        "| ID | Path / Origin | Family | Provenance |",
        "|---|---|---|---|",
        "| S1 | `services/docs-api/` | codebase | sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa |",
      ].join("\n"),
      vision: "- [observed] Claiming business intent directly from code-only repo. Source: S1:src/app.mjs:1",
      gaps: "- [gap] Need confirmation from Owner?",
    })
  );
  const r2a = runNode(lintTool, [p2a]);
  assert.equal(r2a.status, 1, r2a.stdout + r2a.stderr);
  assert.match(r2a.stdout, /\[code-only-vision-observed\]/);

  // P2b: conversations source whose path contains "codebase" MUST pass (no false positive)
  const p2b = path.join(d, "p2b.md");
  fs.writeFileSync(
    p2b,
    makeValidBrief({
      sources: [
        "| ID | Path / Origin | Family | Provenance |",
        "|---|---|---|---|",
        "| S1 | `codebase/kickoff-notes.md` | conversations | captured:2026-04-15 |",
      ].join("\n"),
      vision: "- [observed] Stakeholder states the system must work offline. Source: S1:kickoff-notes.md:4",
      structure: "- [observed] Offline mode stores drafts locally. Source: S1:kickoff-notes.md:10",
      detail: "- [observed] Sync resumes on reconnect. Source: S1:kickoff-notes.md:14",
      gaps: "- [gap] Conflict resolution strategy is Not supplied: confirm with Owner?",
    })
  );
  const r2b = runNode(lintTool, [p2b]);
  assert.equal(r2b.status, 0, r2b.stdout + r2b.stderr);
  assert.match(r2b.stdout, /extract-lint: OK \(p2b\.md\)/);

  // P2c: bullet-row source with backticked path and Family: label
  const p2c = path.join(d, "p2c.md");
  fs.writeFileSync(
    p2c,
    makeValidBrief({
      sources: "- S1: `services/docs-api/` — Family: codebase, sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      vision: "- [observed] Claiming business intent directly from bullet code-only source. Source: S1:src/app.mjs:1",
      gaps: "- [gap] Need confirmation from Owner?",
    })
  );
  const r2c = runNode(lintTool, [p2c]);
  assert.equal(r2c.status, 1, r2c.stdout + r2c.stderr);
  assert.match(r2c.stdout, /\[code-only-vision-observed\]/);

  // P3: trailing punctuation on repeated citation MUST fail [contradiction-single-source]
  const p3 = path.join(d, "p3.md");
  fs.writeFileSync(
    p3,
    makeValidBrief({
      gaps: "- [contradiction] Duplicate single location with trailing period. Sources: S1:src/app.mjs:10, S1:src/app.mjs:10.",
    })
  );
  const r3 = runNode(lintTool, [p3]);
  assert.equal(r3.status, 1, r3.stdout + r3.stderr);
  assert.match(r3.stdout, /\[contradiction-single-source\]/);
});
