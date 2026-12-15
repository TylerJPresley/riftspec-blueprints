#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// gate.mjs: this project's gate. Exit 0 only when every check passes; exit 1 otherwise.
// Run from any directory: node gate.mjs (the root is derived from this file's location).
// A CHECKS entry is [name, command, args, env?] (run with process.execPath, stdio inherited)
// or [name, fn] where fn() returns an array of problem strings (non-empty fails).
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionProblems } from './scripts/version-check.mjs';
import { linkProblems } from './scripts/links-check.mjs';

const root = dirname(fileURLToPath(import.meta.url));

// The lint's fence rule: a block opens at three or more backticks or tildes (a backtick row with another backtick after the run is text) and closes at a row of the same mark at least as long with nothing after it.
const fenceOpen = (t) => { const m = t.match(/^(`{3,}|~{3,})(.*)$/); return m && !(m[1][0] === "`" && m[2].includes("`")) ? { mark: m[1], lang: m[2].trim().split(/\s+/)[0] } : null; };
const fenceCloses = (t, fence) => t[0] === fence.mark[0] && t.length >= fence.mark.length && t === t[0].repeat(t.length);

// --- links check (fn) ---
function linksCheck() {
  const problems = [];
  for (const f of ['README.md', 'CONTRIBUTING.md']) {
    if (!existsSync(join(root, f))) problems.push(`${f} is missing`);
  }
  // Relative links and in-page anchors in every Markdown file (scripts/links-check.mjs).
  problems.push(...linkProblems(root));
  // Fenced-code node commands in README and CONTRIBUTING must name an existing file.
  const cmdRe = /^\s*(?:\w+=\S+\s+)*node\s+(?:--test\s+)?(\S+\.mjs)/;
  for (const f of ['README.md', 'CONTRIBUTING.md']) {
    const abs = join(root, f);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, 'utf8');
    let fence = null;
    for (const line of text.split('\n')) {
      const t = line.trim();
      if (fence) { if (fenceCloses(t, fence)) { fence = null; continue; } }
      else { fence = fenceOpen(t); continue; }
      const cm = line.match(cmdRe);
      if (cm && !existsSync(join(root, cm[1]))) problems.push(`${f}: command names missing file ${cm[1]}`);
    }
  }
  return problems;
}

// --- version check (fn): guide Version equals the top released CHANGELOG heading, package.json, skill metadata, README.md and CITATION.cff ---
const versionCheck = () => versionProblems(root);

// --- layout check (fn): the skill folder holds exactly SKILL.md, LICENSE, references/, assets/, scripts/; name equals folder ---
function layoutCheck() {
  const dir = join(root, 'skills', 'riftspec-blueprints');
  if (!existsSync(dir)) return ['skills/riftspec-blueprints is missing'];
  const want = ['LICENSE', 'SKILL.md', 'assets', 'references', 'scripts'];
  const have = readdirSync(dir).sort();
  const problems = [];
  if (JSON.stringify(have) !== JSON.stringify([...want].sort())) {
    problems.push(`skills/riftspec-blueprints holds [${have.join(', ')}], expected [${want.join(', ')}]`);
  }
  const md = join(dir, 'SKILL.md');
  if (existsSync(md)) {
    const fm = readFileSync(md, 'utf8').match(/^---\n([\s\S]*?)\n---/);
    const nm = fm && fm[1].match(/^name:\s*"?([^"\s]+)"?\s*$/m);
    if (!nm || nm[1] !== 'riftspec-blueprints') problems.push(`SKILL.md front matter name ${nm ? nm[1] : 'missing'} does not equal folder name riftspec-blueprints`);
  }
  return problems;
}

// --- templates check (fn): each layer cut is the title, the metadata and the matching section of the full template, row for row (line 1 and the blank row 2 aside) ---
function templateProblems() {
  const dir = join(root, 'skills', 'riftspec-blueprints', 'assets');
  const names = ['riftspec-blueprints-template.md', 'riftspec-blueprints-template-layer-1.md', 'riftspec-blueprints-template-layer-2.md', 'riftspec-blueprints-template-layer-3.md'];
  const problems = [];
  const text = {};
  for (const n of names) {
    const f = join(dir, n);
    if (!existsSync(f)) { problems.push(`${n} is missing`); continue; }
    const t = readFileSync(f, 'utf8');
    text[n] = t;
    if (!t.endsWith('\n') || t.endsWith('\n\n')) problems.push(`${n} must end in exactly one newline`);
    const first = t.split('\n')[0];
    if (!/^<!--.*-->$/.test(first)) problems.push(`${n}: line 1 is not a comment`);
    else if (n !== names[0] && !first.includes('cut of riftspec-blueprints-template.md')) problems.push(`${n}: line 1 lacks "cut of riftspec-blueprints-template.md"`);
  }
  const full = text[names[0]];
  if (!full) return problems;
  const CUT_TOP = { 1: ['Version: 0.1.0', 'Status: Draft', 'Blueprint status: Draft'], 2: ['Status: Draft'], 3: ['Status: Draft'] };
  const head = full.split('\n');
  const firstSection = head.findIndex((l) => /^## /.test(l));
  const top = head.slice(0, firstSection < 0 ? head.length : firstSection);
  const vi = top.findIndex((l) => /^Version:/.test(l));
  if (vi < 0 || top[vi + 1] !== 'Status: Draft') problems.push(`${names[0]}: top matter lacks "Status: Draft" right after "Version:"`);
  const lines = full.replace(/\n$/, '').split('\n');
  const title = lines.find((l) => /^# /.test(l));
  if (title === undefined) { problems.push(`${names[0]}: has no title row`); return problems; }
  for (let n = 1; n <= 3; n++) {
    const name = `riftspec-blueprints-template-layer-${n}.md`;
    if (!text[name]) continue;
    const want = [title, '', ...CUT_TOP[n], ''];
    let inLayer = false, fence = null;
    for (const l of lines) {
      const t = l.trim();
      const wasFence = fence !== null;
      if (fence) { if (fenceCloses(t, fence)) fence = null; } else fence = fenceOpen(t);
      const hidden = wasFence || fence !== null;
      if (!hidden && /^## /.test(l)) inLayer = l.startsWith(`## Layer ${n}:`);
      if (inLayer) want.push(l);
    }
    while (want.length && want[want.length - 1] === '') want.pop();
    const have = text[name].replace(/\n$/, '').split('\n').slice(2);
    const len = Math.max(want.length, have.length);
    for (let k = 0; k < len; k++) {
      if (want[k] !== have[k]) {
        problems.push(`template-layer-${n}: line ${k + 3} expected "${want[k] ?? '(end of file)'}", found "${have[k] ?? '(end of file)'}"`);
        break;
      }
    }
  }
  return problems;
}

// --- tests check (fn): run tests/*.test.mjs under an isolated TMPDIR and fail if any temp entries leak ---
function runTests() {
  const testDir = join(root, 'tests');
  if (!existsSync(testDir)) return ['tests/ is missing'];
  const tests = readdirSync(testDir)
    .filter((f) => f.endsWith('.test.mjs'))
    .sort()
    .map((f) => join('tests', f));
  if (tests.length === 0) return ['no test files found in tests/'];
  const tmp = mkdtempSync(join(tmpdir(), 'gate-'));
  let status = 1;
  let leftovers = [];
  try {
    const env = { ...process.env, TMPDIR: tmp, TMP: tmp, TEMP: tmp };
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(process.execPath, ['--test', ...tests], {
      cwd: root,
      stdio: 'inherit',
      env,
    });
    status = r.status;
    leftovers = readdirSync(tmp).sort();
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  const problems = [];
  if (status !== 0) problems.push(`test suite exited with status ${status}`);
  if (leftovers.length > 0) {
    problems.push(`tests left ${leftovers.length} temp entries: ${leftovers.join(', ')}`);
  }
  return problems;
}

const LINT = 'skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs';
const PUBLISH_LINT = 'skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs';
const EXTRACT_LINT = 'skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs';
const REFS = 'skills/riftspec-blueprints/references';
const CHECKS = [
  ['templates', templateProblems],
  ['links', linksCheck],
  ['layout', layoutCheck],
  ['tests', runTests],
  ['example lint: garden', process.execPath, [LINT, `${REFS}/riftspec-blueprints-example.md`, '--strict']],
  ['example lint: todo app', process.execPath, [LINT, `${REFS}/riftspec-blueprints-example-todo-app`, '--strict']],
  ['example lint: library booking', process.execPath, [LINT, `${REFS}/riftspec-blueprints-example-library-booking.md`, '--strict']],
  ['publish lint: example-published', process.execPath, [PUBLISH_LINT, 'docs/example-published.md']],
  ['extract lint: example-extract-brief', process.execPath, [EXTRACT_LINT, 'docs/example-extract-brief.md']],
  ['version', versionCheck],
];

for (const check of CHECKS) {
  const [name] = check;
  console.log(`gate: ${name}`);
  if (typeof check[1] === 'function') {
    const problems = check[1]();
    if (problems.length) {
      for (const p of problems) console.error(`  ${p}`);
      console.error(`gate: ${name} failed`);
      process.exit(1);
    }
    continue;
  }
  const [, command, args, env] = check;
  const r = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: env ? { ...process.env, ...env } : process.env,
  });
  if (r.status !== 0) {
    console.error(`gate: ${name} failed`);
    process.exit(1);
  }
}
console.log('gate: all checks passed');
