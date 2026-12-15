// SPDX-License-Identifier: MIT
// The gate's templates check, run on a scratch copy of gate.mjs, scripts/ and the assets.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = path.join("skills", "riftspec-blueprints", "assets");

function gateOn(mutate) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rsb-gate-"));
  try {
    fs.copyFileSync(path.join(root, "gate.mjs"), path.join(dir, "gate.mjs"));
    fs.cpSync(path.join(root, "scripts"), path.join(dir, "scripts"), { recursive: true });
    fs.cpSync(path.join(root, ASSETS), path.join(dir, ASSETS), { recursive: true });
    mutate((name, fn) => {
      const f = path.join(dir, ASSETS, name);
      fs.writeFileSync(f, fn(fs.readFileSync(f, "utf8")));
    });
    const r = spawnSync(process.execPath, ["gate.mjs"], { cwd: dir, encoding: "utf8", timeout: 60000 });
    return { status: r.status, out: `${r.stdout}${r.stderr}` };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const VISION = "riftspec-blueprints-template-layer-1.md";
const FULL = "riftspec-blueprints-template.md";

test("gate: unmutated templates pass the templates check", () => {
  const r = gateOn(() => {});
  assert.ok(!r.out.includes("gate: templates failed"), r.out);
  assert.ok(r.out.includes("gate: links"), r.out);
});

test("gate: a Vision cut without Version fails at templates", () => {
  const r = gateOn((edit) => edit(VISION, (t) => t.replace("Version: 0.1.0\n", "")));
  assert.equal(r.status, 1);
  assert.ok(r.out.includes("gate: templates failed"), r.out);
  assert.match(r.out, /template-layer-1: line 5 expected "Version: 0\.1\.0"/);
});

test("gate: Status: Draft before Version: in the full template fails at templates", () => {
  const r = gateOn((edit) => edit(FULL, (t) => t.replace("Version: 0.1.0\nStatus: Draft\n", "Status: Draft\nVersion: 0.1.0\n")));
  assert.equal(r.status, 1);
  assert.ok(r.out.includes("gate: templates failed"), r.out);
});

// A lint with a syntax error must make the lint test file fail promptly, not hang on a pipe that never delivers.
test("lint tests: a lint script with a syntax error fails the lint test file within the bound", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rsb-brokenlint-"));
  try {
    const broken = path.join(dir, "riftspec-blueprints-lint.mjs");
    const src = fs.readFileSync(path.join(root, "skills", "riftspec-blueprints", "scripts", "riftspec-blueprints-lint.mjs"), "utf8");
    fs.writeFileSync(broken, src + "\n}}}\n");
    // The bound is a test mechanism: a healthy failing run ends in seconds; a hang is killed here.
    const r = spawnSync(process.execPath, ["--test", path.join(root, "tests", "riftspec-blueprints-lint.test.mjs")],
      { cwd: root, encoding: "utf8", timeout: 60000, killSignal: "SIGKILL", env: { ...process.env, NODE_TEST_CONTEXT: undefined, RIFTSPEC_LINT: broken } });
    const out = `${r.stdout}${r.stderr}`;
    assert.ok(!r.error, `the lint test file did not finish within the bound: ${r.error && r.error.message}`);
    assert.notEqual(r.status, 0, out.slice(-500));
    assert.match(out, /not ok|✖|fail/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// The links check reads the fenced node commands of README.md by the fence rule of the lint.
function linksOn(readmeTail) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rsb-gate-fence-"));
  try {
    fs.copyFileSync(path.join(root, "gate.mjs"), path.join(dir, "gate.mjs"));
    fs.cpSync(path.join(root, "scripts"), path.join(dir, "scripts"), { recursive: true });
    fs.cpSync(path.join(root, ASSETS), path.join(dir, ASSETS), { recursive: true });
    fs.writeFileSync(path.join(dir, "README.md"), "# R\n\n" + readmeTail);
    fs.writeFileSync(path.join(dir, "CONTRIBUTING.md"), "# C\n");
    const r = spawnSync(process.execPath, ["gate.mjs"], { cwd: dir, encoding: "utf8", timeout: 60000 });
    return `${r.stdout}${r.stderr}`;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("gate: a four-backtick fence in README closes only at four or more backticks", () => {
  const out = linksOn("````\n```\nnode inner-missing.mjs\n````\n\n```\nnode outer-missing.mjs\n```\n");
  assert.match(out, /README\.md: command names missing file inner-missing\.mjs/);
  assert.match(out, /README\.md: command names missing file outer-missing\.mjs/);
});

test("gate: a backtick row with a backtick after the run is not a fence in README", () => {
  const out = linksOn("```x``` more\nnode text-missing.mjs\n");
  assert.doesNotMatch(out, /text-missing\.mjs/);
});

// The template cut reader reads fences by the lint's rule: a row closes a fence at the same mark, at least as long, with nothing after it.
// Each case adds the same rows to the full template and to one cut; `cut` is the rows as the cut must hold them.
const CUT = (n) => `riftspec-blueprints-template-layer-${n}.md`;
function templatesWith(n, full, cut) {
  const heading = (t, h) => t.replace(h, (m) => `${m}\n${full.join("\n")}`);
  return gateOn((edit) => {
    if (n === 3) {
      edit(FULL, (t) => `${t.replace(/\n$/, "")}\n\n${full.join("\n")}\n`);
      edit(CUT(3), (t) => `${t.replace(/\n$/, "")}\n\n${cut.join("\n")}\n`);
    } else {
      const h = `## Layer ${n}: ${n === 1 ? "Vision" : "Structure"}`;
      edit(FULL, (t) => heading(t, h));
      // The rows end the layer section, so the cut holds the heading and the rows and nothing after them.
      edit(CUT(n), (t) => `${t.slice(0, t.indexOf(h) + h.length)}\n${cut.join("\n")}\n`);
    }
  });
}
const passes = (r) => !r.out.includes("gate: templates failed");

test("gate templates: a fence closed by a longer row ends there; the next ## row ends the layer section", () => {
  const full = ["```", "## a", "````", "## b"];
  { const r = templatesWith(1, full, ["```", "## a", "````"]); assert.ok(passes(r), r.out); }
  const bad = templatesWith(1, full, ["```", "## a", "````", "## b"]);
  assert.ok(!passes(bad), bad.out);
});

test("gate templates: a shorter row inside a longer fence does not close it", () => {
  const full = ["````", "## a", "```", "## b", "````", "## c"];
  { const r = templatesWith(2, full, ["````", "## a", "```", "## b", "````"]); assert.ok(passes(r), r.out); }
  const bad = templatesWith(2, full, ["````", "## a", "```", "b", "````"]);
  assert.ok(!passes(bad), bad.out);
});

test("gate templates: a backtick row with a backtick after the opening run is text, not a fence", () => {
  const full = ["```x``` more", "## t"];
  assert.ok(passes(templatesWith(1, full, ["```x``` more"])));
  const bad = templatesWith(1, full, ["```x``` more", "## t"]);
  assert.ok(!passes(bad), bad.out);
});

test("gate templates: an unclosed fence hides every later row to the end of the template", () => {
  const full = ["```", "## u", "## v"];
  assert.ok(passes(templatesWith(3, full, ["```", "## u", "## v"])));
  const bad = templatesWith(3, full, ["```", "u", "## v"]);
  assert.ok(!passes(bad), bad.out);
});

test("gate: a cut without its title row fails at templates", () => {
  const r = gateOn((edit) => edit(VISION, (t) => t.replace("# [Subject name]\n\n", "")));
  assert.equal(r.status, 1);
  assert.ok(r.out.includes("gate: templates failed"), r.out);
  assert.match(r.out, /template-layer-1: line 3 expected "# \[Subject name\]"/);
});

test("gate: a cut with its headings one level up fails at templates", () => {
  const r = gateOn((edit) => edit(VISION, (t) => t.replace("## Layer 1: Vision", "# Layer 1: Vision")));
  assert.equal(r.status, 1);
  assert.ok(r.out.includes("gate: templates failed"), r.out);
  assert.match(r.out, /template-layer-1: line \d+ expected "## Layer 1: Vision", found "# Layer 1: Vision"/);
});

// The gate, the links check, the lint and the tool each carry their own fenceOpen and fenceCloses (the programs are separate files).
// Each copy is read from its file and run on the same rows, so a change to one copy fails here.
const FENCE_FILES = ["gate.mjs", "scripts/links-check.mjs", "skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs", "skills/riftspec-blueprints/scripts/riftspec-blueprints.mjs"];
function fenceCopy(file) {
  const src = fs.readFileSync(path.join(root, file), "utf8").split("\n");
  const pick = (name) => {
    const lines = src.filter((l) => l.startsWith(`const ${name} = `));
    assert.equal(lines.length, 1, `${file} holds one ${name}`);
    return lines[0];
  };
  return new Function(`${pick("fenceOpen")}\n${pick("fenceCloses")}\nreturn { fenceOpen, fenceCloses };`)();
}

test("fence helpers: the gate, the links check, the lint and the tool read every row alike", () => {
  const rows = [
    "```", "````", "`````", "~~~", "~~~~", "``", "~~", "", "text",
    "```js", "```js title", "~~~ yaml", "```x``` more", "``` `a`", "~~~ `a`", "~~~x~~~",
    "``` ", "```.", "~~~.", "````js", "~~~~x y",
    "  ```", "    ```", "\t```", "> ```", "`~`", "```~~~", "~~~```",
  ];
  const copies = FENCE_FILES.map((f) => ({ f, ...fenceCopy(f) }));
  const view = (c) => {
    const out = [];
    for (const row of rows) {
      const open = c.fenceOpen(row);
      out.push([row, open]);
      for (const closer of rows) out.push([row, closer, c.fenceCloses(closer, open || { mark: "```" })]);
    }
    for (const mark of ["```", "````", "~~~", "~~~~"]) for (const closer of rows) out.push([mark, closer, c.fenceCloses(closer, { mark })]);
    return JSON.stringify(out);
  };
  const [first, ...rest] = copies;
  for (const c of rest) assert.equal(view(c), view(first), `${c.f} differs from ${first.f}`);
  assert.ok(first.fenceOpen("````"), "the table opens a four-backtick row");
  assert.equal(first.fenceOpen("```x``` more"), null, "the table holds a text row");
});

test("fence: an indented fence is read by the gate like the lint reads it", () => {
  const out = linksOn("    ```\nnode scripts/no-such-file.mjs\n    ```\n");
  const hits = out.split("\n").filter((l) => l.includes("command names missing file"));
  assert.equal(hits.length, 1, out);
  assert.match(hits[0], /scripts\/no-such-file\.mjs/);
});

function gateWithTestFile(testSource) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rsb-gate-tmp-"));
  const parentTmp = path.join(dir, "parent-tmp");
  fs.mkdirSync(parentTmp, { recursive: true });
  try {
    fs.copyFileSync(path.join(root, "gate.mjs"), path.join(dir, "gate.mjs"));
    fs.cpSync(path.join(root, "scripts"), path.join(dir, "scripts"), { recursive: true });
    fs.cpSync(path.join(root, ASSETS), path.join(dir, ASSETS), { recursive: true });
    fs.writeFileSync(path.join(dir, "README.md"), "# R\n");
    fs.writeFileSync(path.join(dir, "CONTRIBUTING.md"), "# C\n");
    const skillDir = path.join(dir, "skills", "riftspec-blueprints");
    fs.writeFileSync(path.join(skillDir, "LICENSE"), "MIT\n");
    fs.writeFileSync(path.join(skillDir, "SKILL.md"), "---\nname: riftspec-blueprints\n---\n");
    fs.mkdirSync(path.join(skillDir, "references"), { recursive: true });
    fs.mkdirSync(path.join(skillDir, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
    fs.writeFileSync(path.join(dir, "tests", "sample.test.mjs"), testSource);
    const env = { ...process.env, TMPDIR: parentTmp, TMP: parentTmp, TEMP: parentTmp };
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(process.execPath, ["gate.mjs"], { cwd: dir, encoding: "utf8", timeout: 60000, env });
    const remainingParentTmp = fs.readdirSync(parentTmp);
    return { status: r.status, out: `${r.stdout}${r.stderr}`, remainingParentTmp };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("gate: isolated TMPDIR passes clean tests and fails on leaked temp entries", () => {
  const clean = gateWithTestFile([
    'import test from "node:test";',
    'import fs from "node:fs";',
    'import os from "node:os";',
    'import path from "node:path";',
    'test("clean", () => {',
    '  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rsb-clean-"));',
    '  fs.rmSync(d, { recursive: true, force: true });',
    '});',
  ].join("\n"));
  assert.ok(!clean.out.includes("gate: tests failed"), clean.out);
  assert.ok(clean.out.includes("gate: example lint: garden"), clean.out);
  assert.deepEqual(clean.remainingParentTmp, []);

  const leaking = gateWithTestFile([
    'import test from "node:test";',
    'import fs from "node:fs";',
    'import os from "node:os";',
    'import path from "node:path";',
    'test("leaking", () => {',
    '  fs.mkdtempSync(path.join(os.tmpdir(), "rsb-leaked-"));',
    '});',
  ].join("\n"));
  assert.equal(leaking.status, 1, leaking.out);
  assert.ok(leaking.out.includes("gate: tests failed"), leaking.out);
  assert.match(leaking.out, /rsb-leaked-/);
  assert.deepEqual(leaking.remainingParentTmp, []);
});
