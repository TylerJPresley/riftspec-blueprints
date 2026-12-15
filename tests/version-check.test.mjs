// SPDX-License-Identifier: MIT
// Tests for version-check.mjs. Run: node --test tests/version-check.test.mjs
// Each test builds a fixture under a scratch directory; the real repository is never touched.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { versionProblems } from "../scripts/version-check.mjs";

function fixture(t, over = {}) {
  const v = { guide: "0.1.0", changelog: "0.1.0", pkg: "0.1.0", skill: "0.1.0", readme: "0.1.0", citation: "0.1.0", ...over };
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "version-check-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const put = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  put("skills/riftspec-blueprints/references/riftspec-blueprints-guide.md", `# Guide\n\nVersion: ${v.guide}\n`);
  put("CHANGELOG.md", `# Changelog\n\n## Unreleased\n\n## ${v.changelog}\n`);
  put("package.json", JSON.stringify({ name: "riftspec-blueprints", version: v.pkg }));
  put("skills/riftspec-blueprints/SKILL.md", `---\nname: riftspec-blueprints\nmetadata:\n  version: "${v.skill}"\n---\n`);
  put("README.md", `# Riftspec Blueprints\n\nVersion: \`${v.readme}\` (Public Beta)\n`);
  put("CITATION.cff", `cff-version: 1.2.0\ntitle: "Riftspec Blueprints"\nversion: "${v.citation}"\n`);
  return root;
}

test("all versions equal: no problems", (t) => {
  assert.deepEqual(versionProblems(fixture(t)), []);
});

test("package.json version differing from the guide fails", (t) => {
  const p = versionProblems(fixture(t, { pkg: "0.2.0" }));
  assert.equal(p.length, 1);
  assert.match(p[0], /package\.json version 0\.2\.0 does not equal guide Version 0\.1\.0/);
});

test("skill metadata version differing from the guide fails", (t) => {
  assert.match(versionProblems(fixture(t, { skill: "0.3.0" })).join("\n"), /skills\/riftspec-blueprints\/SKILL\.md version 0\.3\.0/);
});

test("changelog heading differing from the guide fails", (t) => {
  assert.match(versionProblems(fixture(t, { changelog: "0.0.9" })).join("\n"), /top released CHANGELOG heading 0\.0\.9/);
});

test("missing package.json fails", (t) => {
  const root = fixture(t);
  fs.rmSync(path.join(root, "package.json"));
  assert.match(versionProblems(root).join("\n"), /package\.json is missing/);
});

test("README.md version differing from the guide fails", (t) => {
  const p = versionProblems(fixture(t, { readme: "0.4.0" }));
  assert.equal(p.length, 1);
  assert.match(p[0], /README\.md version 0\.4\.0 does not equal guide Version 0\.1\.0/);
});

test("CITATION.cff version differing from the guide fails", (t) => {
  const p = versionProblems(fixture(t, { citation: "0.4.0" }));
  assert.equal(p.length, 1);
  assert.match(p[0], /CITATION\.cff version 0\.4\.0 does not equal guide Version 0\.1\.0/);
});

test("CITATION.cff accepts single-quoted YAML version strings", (t) => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, "CITATION.cff"), `cff-version: 1.2.0\ntitle: "Riftspec Blueprints"\nversion: '0.1.0'\n`);
  assert.deepEqual(versionProblems(root), []);
  fs.writeFileSync(path.join(root, "CITATION.cff"), `cff-version: 1.2.0\ntitle: "Riftspec Blueprints"\nversion: '0.9.0'\n`);
  assert.match(versionProblems(root).join("\n"), /CITATION\.cff version 0\.9\.0 does not equal guide Version 0\.1\.0/);
});

test("missing README.md or CITATION.cff fails", (t) => {
  const root = fixture(t);
  fs.rmSync(path.join(root, "README.md"));
  fs.rmSync(path.join(root, "CITATION.cff"));
  const p = versionProblems(root);
  assert.equal(p.length, 2);
  assert.match(p.join("\n"), /README\.md is missing/);
  assert.match(p.join("\n"), /CITATION\.cff is missing/);
});

test("skill folder holds a SKILL.md named for its folder", () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  const dir = path.join(root, "skills", "riftspec-blueprints");
  const md = path.join(dir, "SKILL.md");
  assert.ok(fs.existsSync(md), "skills/riftspec-blueprints has no SKILL.md");
  const m = fs.readFileSync(md, "utf8").match(/^name:\s*"?([^"\s]+)"?\s*$/m);
  assert.equal(m && m[1], path.basename(dir), "skills/riftspec-blueprints SKILL.md name differs from its folder");
});
