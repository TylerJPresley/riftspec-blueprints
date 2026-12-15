// SPDX-License-Identifier: MIT
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const inventoryTool = path.join(repoRoot, "skills", "riftspec-blueprints", "scripts", "riftspec-blueprints-extract-inventory.mjs");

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
