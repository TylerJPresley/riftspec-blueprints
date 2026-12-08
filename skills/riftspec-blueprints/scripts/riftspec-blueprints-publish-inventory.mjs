#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Extract a structured coverage inventory from a Riftspec Blueprint (file or directory) plus optional
// external reference files so published narrative documents never drop constraints, risks, costs, limits, or blanks.
// Usage: node riftspec-blueprints-publish-inventory.mjs <blueprint-path> [--ref <path>]... [-o|--out <output-file>]

import fs from "node:fs";
import path from "node:path";

const USAGE = "usage: riftspec-blueprints-publish-inventory.mjs <blueprint-path> [--ref <path>]... [-o|--out <output-file>]";
const argv = process.argv.slice(2);
let bpTarget = null;
let outFile = null;
const refPaths = [];

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--ref" && argv[i + 1]) {
    refPaths.push(argv[++i]);
  } else if ((a === "-o" || a === "--out") && argv[i + 1]) {
    outFile = argv[++i];
  } else if (!a.startsWith("-") && !bpTarget) {
    bpTarget = a;
  } else {
    console.error(USAGE);
    process.exit(2);
  }
}

if (!bpTarget || !fs.existsSync(bpTarget)) {
  console.error(USAGE);
  process.exit(2);
}

for (const rp of refPaths) {
  if (!fs.existsSync(rp) || !fs.statSync(rp).isFile()) {
    console.error(`publish-inventory: reference file not found: ${rp}`);
    process.exit(2);
  }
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

function collectBlueprintFiles(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [path.resolve(target)];
  const entries = fs
    .readdirSync(target, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".md"))
    .map((e) => e.name);
  const rsb = entries.filter((f) => f.startsWith("rsb-"));
  const list = rsb.length > 0 ? rsb : entries.filter((f) => f !== "README.md" && f !== "questions.md");
  const rank = (name) => {
    if (name === "rsb-vision.md") return 0;
    if (name === "rsb-structure.md") return 1;
    if (name.startsWith("rsb-detail-")) return 2;
    return 3;
  };
  return list
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((f) => path.resolve(target, f));
}

const TRACKED_TOPICS = new Map([
  ["costs", "Costs"],
  ["risks", "Risks"],
  ["open concerns", "Open Concerns"],
  ["limits", "Limits"],
  ["decisions", "Decisions"],
]);

const files = collectBlueprintFiles(bpTarget);
if (files.length === 0) {
  console.error(`publish-inventory: no Markdown blueprint files found in ${bpTarget}`);
  process.exit(2);
}

let title = path.basename(bpTarget, ".md");
let titleFound = false;
let version = "unknown";
let status = "unknown";
const notSupplied = [];
const buckets = {
  Costs: [],
  Risks: [],
  "Open Concerns": [],
  Limits: [],
  Decisions: [],
};

for (const abs of files) {
  const relName = path.basename(abs);
  const lines = fs.readFileSync(abs, "utf8").split(/\r?\n/);
  let fence = null;
  let currentTopic = "(header)";
  let trackedKey = null;
  let activeItem = null;

  const flushItem = () => {
    if (!activeItem) return;
    const text = activeItem.text.replace(/\s+/g, " ").trim();
    if (text && !/^None\.?$/i.test(text)) {
      buckets[activeItem.key].push({ file: relName, line: activeItem.line, text });
    }
    activeItem = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    const fm = trimmed.match(/^(`{3,}|~{3,})/);
    if (fm) {
      if (!fence) {
        const rest = trimmed.slice(fm[1].length);
        if (fm[1][0] !== "`" || !rest.includes("`")) {
          fence = { ch: fm[1][0], len: fm[1].length };
          continue;
        }
      } else if (fm[1][0] === fence.ch && fm[1].length >= fence.len && trimmed === fm[1]) {
        fence = null;
        continue;
      }
    }
    if (fence) continue;

    if (!titleFound && /^#\s+/.test(trimmed)) {
      title = trimmed.replace(/^#\s+/, "").trim();
      titleFound = true;
    }
    const vm = trimmed.match(/^Version:\s*(.+)$/);
    if (vm && version === "unknown") version = vm[1].trim();
    const sm = trimmed.match(/^(?:Blueprint status|Status):\s*(.+)$/);
    if (sm && status === "unknown") status = sm[1].trim();

    const hm = trimmed.match(/^#{2,4}\s+(.+)$/);
    if (hm) {
      flushItem();
      currentTopic = hm[1].trim();
      const normTopic = currentTopic.replace(/^\d+\.\s*/, "").toLowerCase();
      trackedKey = TRACKED_TOPICS.get(normTopic) || null;
      continue;
    }

    const nsLine = stripInlineCode(trimmed);
    const nsMatch = nsLine.match(/\bNot supplied:\s*(.*)$/i);
    if (nsMatch) {
      const detail = nsMatch[1].trim() || "(unspecified)";
      notSupplied.push({ file: relName, line: i + 1, topic: currentTopic, text: detail });
    }

    if (!trackedKey) continue;
    if (!trimmed) {
      flushItem();
      continue;
    }
    if (/^None\.?$/i.test(trimmed)) {
      flushItem();
      continue;
    }
    const itemStart = trimmed.match(/^(?:\d+\.|[-*+])\s+(.+)$/);
    if (itemStart) {
      flushItem();
      activeItem = { key: trackedKey, line: i + 1, text: itemStart[1].trim() };
    } else if (activeItem) {
      activeItem.text += " " + trimmed;
    }
  }
  flushItem();
}

const out = [
  `# Publish Inventory: ${title}`,
  "",
  `- Version: ${version}`,
  `- Status: ${status}`,
  `- Blueprint files (${files.length}): ${files.map((f) => path.basename(f)).join(", ")}`,
];

if (refPaths.length > 0) {
  out.push("", "## External Reference Files");
  for (const rp of refPaths) {
    const raw = fs.readFileSync(rp, "utf8");
    const lineCount = raw.split(/\r?\n/).length;
    const h1 = (raw.match(/^#\s+(.+)$/m) || [])[1];
    out.push(`- \`${rp}\` (${Buffer.byteLength(raw, "utf8")} bytes, ${lineCount} lines${h1 ? ` — "${h1.trim()}"` : ""})`);
  }
}

out.push("", `## Open Blanks (Not supplied: ${notSupplied.length})`);
if (notSupplied.length === 0) {
  out.push("- None.");
} else {
  for (const item of notSupplied) {
    out.push(`- \`${item.file}:${item.line}\` [${item.topic}]: ${item.text}`);
  }
}

for (const [label, items] of Object.entries(buckets)) {
  out.push("", `## ${label} (${items.length})`);
  if (items.length === 0) {
    out.push("- None.");
  } else {
    for (const item of items) {
      out.push(`- \`${item.file}:${item.line}\`: ${item.text}`);
    }
  }
}

const rendered = out.join("\n") + "\n";
if (outFile) {
  fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  fs.writeFileSync(outFile, rendered, "utf8");
} else {
  process.stdout.write(rendered);
}
