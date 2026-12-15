#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Deterministically scan one or more local source paths (directories or files) for the EXTRACT workflow,
// producing a Source Inventory with S1..SN IDs, SHA-256 digests, structural maps, and strict secret/binary guards.
// Usage: node riftspec-blueprints-extract-inventory.mjs <source-path>... [--max-files N] [--max-bytes N] [-o|--out <output-file>]

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const USAGE =
  "usage: riftspec-blueprints-extract-inventory.mjs <source-path>... [--max-files N] [--max-bytes N] [-o|--out <output-file>]";

const DEFAULT_MAX_FILES = 500;
const DEFAULT_MAX_BYTES = 262144; // 256 KiB per-file content scan cap
const HASH_CAP_BYTES = 5242880; // 5 MiB per-file hash cap
const BINARY_PROBE_BYTES = 8192;

const SKIP_DIRS = new Set([
  ".git",
  ".aws",
  ".ssh",
  ".gnupg",
  "node_modules",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".venv",
  "venv",
  "__pycache__",
  "target",
  "vendor",
  ".terraform",
  "_internal",
]);

const SECRET_DIRS = new Set([".aws", ".ssh", ".gnupg"]);

const SECRET_BASENAME_RES = [
  /^\.env(?:\..+)?$/i,
  /^id_rsa(?:\..*)?$/i,
  /^id_ed25519(?:\..*)?$/i,
  /^credentials\.json$/i,
  /^\.npmrc$/i,
  /^\.netrc$/i,
  /^\.pypirc$/i,
  /^secrets?\.(?:json|ya?ml|toml)$/i,
];

const SECRET_EXTENSIONS = new Set([
  ".pem",
  ".key",
  ".p12",
  ".pfx",
  ".jks",
  ".kdbx",
  ".tfstate",
]);

const INFRA_EXTENSIONS = new Set([".tf", ".tfvars", ".hcl", ".sql", ".proto", ".graphql", ".gql", ".prisma"]);
const DOC_EXTENSIONS = new Set([".md", ".markdown", ".txt", ".html", ".htm", ".rst", ".adoc", ".ronn"]);
const MARKDOWN_H1_EXTENSIONS = new Set([".md", ".markdown", ".mdx", ".ronn"]);
const CONVERSATION_RE = /(?:meeting|transcript|notes|chat|slack|email|memo|interview)/i;

const MANIFEST_NAMES = new Set([
  "package.json",
  "pyproject.toml",
  "cargo.toml",
  "go.mod",
  "gemfile",
  "pom.xml",
  "composer.json",
  "makefile",
  ".terraform-version",
  ".tool-versions",
  ".node-version",
  ".python-version",
  ".ruby-version",
  ".nvmrc",
  ".pre-commit-config.yaml",
  ".pre-commit-config.yml",
]);

const SUPPRESSION_CAP = 40;
const SUPPRESSION_RE =
  /(?:#|\/\/|\/\*|<!--)\s*#?(?:checkov:skip|tfsec:ignore|tflint-ignore|nosec|nolint|trivy:ignore|kics-scan\s+ignore)\b/i;

const GO_LIMIT_NAME_RE =
  /(?:max|min|limit|size|len|timeout|retry|ttl|port|cost|factor|chunk|cap|window|hop|retention|budget|days|hours|bytes|version|work)/i;

const HCL_LIMIT_KEY_RE =
  /^(?:(?:max|min|desired|default|required|limit|retention|timeout|ttl|retry|retries|rate|quota|backup|volume|disk|memory|cpu|node|instance|http_put_response_hop)_[a-z0-9_]+|[a-z][a-z0-9_]*_(?:max|min|limit|cap|size|bytes|count|port|timeout|ttl|retry|retries|rate|quota|days|hours|seconds|ms|amount|version|period|window|hop_limit|capacity|unavailable))$/;

const SUBPROCESS_RES = [
  /\b(exec(?:abs)?\.Command(?:Context)?)\s*\(/g,
  /\b(child_process\.(?:spawn|execFile)(?:Sync)?)\s*\(/g,
  /\b(subprocess\.(?:run|Popen))\s*\(/g,
];

const NOISE_URL_HOSTS = new Set([
  "shields.io",
  "img.shields.io",
  "opensource.org",
  "www.opensource.org",
  "spdx.org",
  "www.spdx.org",
  "creativecommons.org",
  "www.creativecommons.org",
]);

function failUsage(msg) {
  console.error(msg || USAGE);
  process.exit(2);
}

function parsePositiveInt(val) {
  if (typeof val !== "string" || !/^[1-9]\d*$/.test(val)) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

const argv = process.argv.slice(2);
const sourceArgs = [];
let maxFiles = DEFAULT_MAX_FILES;
let maxBytes = DEFAULT_MAX_BYTES;
let outFile = null;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--max-files") {
    const n = parsePositiveInt(argv[++i]);
    if (n === null) failUsage(USAGE);
    maxFiles = n;
  } else if (a === "--max-bytes") {
    const n = parsePositiveInt(argv[++i]);
    if (n === null) failUsage(USAGE);
    maxBytes = n;
  } else if (a === "-o" || a === "--out") {
    if (!argv[i + 1]) failUsage(USAGE);
    outFile = argv[++i];
  } else if (a.startsWith("-")) {
    failUsage(USAGE);
  } else {
    sourceArgs.push(a);
  }
}

if (sourceArgs.length === 0) failUsage(USAGE);

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function asciiCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isSecretBasename(name) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".tfstate.backup")) return true;
  const ext = path.extname(lower);
  if (SECRET_EXTENSIONS.has(ext)) return true;
  return SECRET_BASENAME_RES.some((re) => re.test(name));
}

function hasSecretDirSegment(targetPath) {
  const parts = path.resolve(targetPath).split(path.sep);
  return parts.some((seg) => SECRET_DIRS.has(seg));
}

function isSecretPath(targetPath) {
  return hasSecretDirSegment(targetPath) || isSecretBasename(path.basename(targetPath));
}

function isBinaryFile(absPath) {
  const fd = fs.openSync(absPath, "r");
  try {
    const buf = Buffer.allocUnsafe(BINARY_PROBE_BYTES);
    const bytesRead = fs.readSync(fd, buf, 0, BINARY_PROBE_BYTES, 0);
    for (let i = 0; i < bytesRead; i++) {
      if (buf[i] === 0x00) return true;
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function sha256File(absPath) {
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(absPath, "r");
  try {
    const buf = Buffer.allocUnsafe(65536);
    while (true) {
      const n = fs.readSync(fd, buf, 0, buf.length, null);
      if (n === 0) break;
      hash.update(n === buf.length ? buf : buf.subarray(0, n));
    }
    return hash.digest("hex");
  } finally {
    fs.closeSync(fd);
  }
}

function isInfraPath(relPosix, textSnippet = "") {
  const base = path.posix.basename(relPosix);
  const lower = base.toLowerCase();
  const ext = path.posix.extname(lower);
  if (INFRA_EXTENSIONS.has(ext)) return true;
  if (lower === "dockerfile" || lower.startsWith("dockerfile.") || lower.endsWith(".dockerfile")) return true;
  if (/^(?:docker-)?compose(?:\.[^.]+)?\.ya?ml$/i.test(base)) return true;
  if (/^(?:openapi|swagger)(?:\.[^.]+)?\.(?:ya?ml|json)$/i.test(base)) return true;
  if (lower === "chart.yaml" || lower === "helmfile.yaml" || lower === "kustomization.yaml" || lower === "ansible.cfg") {
    return true;
  }
  if (/^playbook.*\.ya?ml$/i.test(base)) return true;
  if (/^\.github\/workflows\/.+\.ya?ml$/i.test(relPosix)) return true;
  if ((ext === ".yml" || ext === ".yaml") && (/^apiVersion:\s*\S+/m.test(textSnippet) && /^kind:\s*\S+/m.test(textSnippet))) {
    return true;
  }
  return false;
}

function isFixturePath(relPosix) {
  return /(?:^|\/)(?:testdata|fixtures)\//.test(relPosix.toLowerCase());
}

function classifyFileFamily(relPosix, textSnippet = "") {
  if (isInfraPath(relPosix, textSnippet)) return "infra";
  if (isManifestPath(relPosix)) return "codebase";
  if (isFixturePath(relPosix)) return "codebase";
  const base = path.posix.basename(relPosix);
  if (CONVERSATION_RE.test(base)) return "conversations";
  const ext = path.posix.extname(base.toLowerCase());
  if (DOC_EXTENSIONS.has(ext)) return "docs";
  return "codebase";
}

function isTestPath(relPosix) {
  const lower = relPosix.toLowerCase();
  const base = path.posix.basename(lower);
  if (/(?:^|\/)(?:tests?|__tests__|spec|testdata|fixtures)\//.test(lower)) return true;
  if (/\.(?:test|spec)\.[^.]+$/.test(base)) return true;
  if (/_test\.[^.]+$/.test(base) || /^test_[^/]+$/.test(base)) return true;
  return false;
}

function isManifestPath(relPosix) {
  const lower = path.posix.basename(relPosix).toLowerCase();
  if (MANIFEST_NAMES.has(lower)) return true;
  if (/^requirements.*\.txt$/i.test(lower)) return true;
  if (/^build\.gradle(?:\.kts)?$/i.test(lower)) return true;
  return false;
}

function isEntrypointPath(relPosix, text = "") {
  const lower = relPosix.toLowerCase();
  const base = path.posix.basename(lower);
  if (isTestPath(relPosix)) return false;
  if (lower.endsWith(".go")) {
    if (text) {
      return /^\s*package\s+main\b/m.test(text) && /^\s*func\s+main\s*\(/m.test(text);
    }
    return base === "main.go";
  }
  if (/^(?:main|index|app|server|cli|gate)\.[^.]+$/.test(base)) return true;
  if (/^(?:bin|cmd)\//.test(lower)) return true;
  if (text.startsWith("#!/")) return true;
  return false;
}

function extractMarkdownH1(text) {
  const lines = text.split(/\r?\n/);
  let fence = null;
  for (const raw of lines) {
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
    const m = raw.match(/^#\s+(.+)$/);
    if (m) return m[1].trim();
  }
  return null;
}

const HTML_EXTENSIONS = new Set([".html", ".htm"]);
const DOC_OUTLINE_PER_FILE_CAP = 40;
const DOC_OUTLINE_MULTI_FILE_CAP = 12;
const DOC_OUTLINE_GLOBAL_CAP = 80;

function extractDocHeadings(text, ext) {
  const lines = text.split(/\r?\n/);
  const headings = [];
  if (MARKDOWN_H1_EXTENSIONS.has(ext)) {
    let fence = null;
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
      const m = raw.match(/^(#{1,4})\s+(.+?)\s*#*$/);
      if (m) {
        const title = m[2].replace(/`/g, "'").trim().slice(0, 100);
        if (title) headings.push({ line: i + 1, hashes: m[1], title });
      }
    }
    return headings;
  }
  if (HTML_EXTENSIONS.has(ext)) {
    let skipTag = null;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      let line = raw;
      if (skipTag) {
        const closeRe = new RegExp(`</${skipTag}\\s*>`, "i");
        const cm = closeRe.exec(line);
        if (!cm) continue;
        line = line.slice(cm.index + cm[0].length);
        skipTag = null;
      }
      // Strip inline <pre>/<script>/<style> blocks on the same line, or enter multi-line skip
      line = line.replace(/<(pre|script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
      const openSkip = line.match(/<(pre|script|style)\b[^>]*>/i);
      if (openSkip) {
        line = line.slice(0, openSkip.index);
        skipTag = openSkip[1].toLowerCase();
      }
      const hm = line.match(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1\s*>/i);
      if (hm) {
        const level = Number(hm[1]);
        const title = hm[2]
          .replace(/<[^>]+>/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'")
          .replace(/&nbsp;/g, " ")
          .replace(/`/g, "'")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100);
        if (title) headings.push({ line: i + 1, hashes: "#".repeat(level), title });
      }
    }
  }
  return headings;
}

function isNoiseUrl(cleanedUrl) {
  try {
    const u = new URL(cleanedUrl);
    const host = u.hostname.toLowerCase();
    const pathname = u.pathname.toLowerCase();
    if (NOISE_URL_HOSTS.has(host)) return true;
    if ((host === "w3.org" || host === "www.w3.org") && pathname.startsWith("/2000/svg")) return true;
    if ((host === "apache.org" || host === "www.apache.org") && pathname.startsWith("/licenses")) return true;
    if (pathname.includes("/licenses/")) return true;
    return false;
  } catch {
    return true;
  }
}

function isCommentLine(line) {
  return /^\s*(?:\/\/|#|\/\*|\*|--)/.test(line);
}

function hasLeadingLicenseHeader(lines) {
  const limit = Math.min(lines.length, 25);
  let sawLicenseKeyword = false;
  for (let i = 0; i < limit; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    if (!isCommentLine(lines[i])) break;
    if (/\b(?:copyright|license|licensed|spdx)\b/i.test(t)) {
      sawLicenseKeyword = true;
    }
  }
  return sawLicenseKeyword;
}

function sanitizeUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const hostPort = u.port ? `${u.hostname}:${u.port}` : u.hostname;
    const cleanPath = u.pathname && u.pathname !== "/" ? u.pathname : "";
    return `${u.protocol}//${hostPort}${cleanPath}`;
  } catch {
    return null;
  }
}

const sources = [];
const moduleMap = [];
const manifests = [];
const entrypoints = [];
const infraSchemas = [];
const testsList = [];
const docsList = [];
const externalCalls = [];
const docOutlines = new Map(); // docEntry -> Array<{ line, hashes, title }>
const envVars = new Map(); // name -> Set("S1:path:line")
const hardLimits = new Map(); // "NAME = VAL" -> Set("S1:path:line")
const suppressions = [];
const skipped = [];

let totalReadableFiles = 0;

function addMapSet(map, key, val) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(val);
}

function scanTextSignals(sourceId, relPosix, text, family) {
  const lines = text.split(/\r?\n/);

  if (isManifestPath(relPosix)) {
    const base = path.posix.basename(relPosix).toLowerCase();
    if (base === "package.json") {
      try {
        const pkg = JSON.parse(text);
        const deps = Object.keys(pkg.dependencies || {});
        const devDeps = Object.keys(pkg.devDependencies || {});
        const parts = [];
        if (pkg.name) parts.push(`name=${pkg.name}`);
        if (pkg.version) parts.push(`version=${pkg.version}`);
        if (pkg.main) entrypoints.push(`\`${sourceId}:${pkg.main}\` (from package.json main)`);
        if (typeof pkg.bin === "string") {
          entrypoints.push(`\`${sourceId}:${pkg.bin}\` (from package.json bin)`);
        } else if (pkg.bin && typeof pkg.bin === "object") {
          for (const [k, v] of Object.entries(pkg.bin)) {
            entrypoints.push(`\`${sourceId}:${v}\` (bin \`${k}\`)`);
          }
        }
        if (deps.length) parts.push(`deps=[${deps.sort(asciiCompare).join(", ")}]`);
        if (devDeps.length) parts.push(`devDeps=[${devDeps.sort(asciiCompare).join(", ")}]`);
        manifests.push(`\`${sourceId}:${relPosix}\`${parts.length ? ` (${parts.join("; ")})` : ""}`);
      } catch {
        manifests.push(`\`${sourceId}:${relPosix}\``);
      }
    } else {
      manifests.push(`\`${sourceId}:${relPosix}\``);
    }
  }

  if (family === "codebase" && isEntrypointPath(relPosix, text)) {
    entrypoints.push(`\`${sourceId}:${relPosix}\``);
  }
  if (family === "infra") {
    infraSchemas.push(`\`${sourceId}:${relPosix}\``);
  }
  if (isTestPath(relPosix)) {
    testsList.push(`\`${sourceId}:${relPosix}\``);
  }
  const ext = path.posix.extname(relPosix).toLowerCase();
  if ((family === "docs" || family === "conversations") && !isFixturePath(relPosix)) {
    const h1 = MARKDOWN_H1_EXTENSIONS.has(ext) ? extractMarkdownH1(text) : null;
    const entry = `\`${sourceId}:${relPosix}\` [${family}]${h1 ? ` — "${h1}"` : ""}`;
    docsList.push(entry);
    const headings = extractDocHeadings(text, ext);
    if (headings.length > 0 && !docOutlines.has(entry)) {
      docOutlines.set(entry, headings);
    }
  }

  // Skip code-signal extraction on pure prose docs/conversations to avoid noise
  if (family === "docs" || family === "conversations") return;

  const isGoFile = ext === ".go";
  const isHclFile = ext === ".tf" || ext === ".tfvars" || ext === ".hcl";
  const inLeadingLicense = hasLeadingLicenseHeader(lines);
  let pastLeadingHeader = false;
  let inGoConstBlock = false;

  const seenUrlsInFile = new Set();
  const envPatterns = [
    /\bprocess\.env\.([A-Z][A-Z0-9_]{1,})\b/g,
    /\bprocess\.env\[\s*['"]([A-Z][A-Z0-9_]{1,})['"]\s*\]/g,
    /\bimport\.meta\.env\.([A-Z][A-Z0-9_]{1,})\b/g,
    /\bos\.environ(?:\.get)?\(\s*['"]([A-Z][A-Z0-9_]{1,})['"]/g,
    /\bos\.environ\[\s*['"]([A-Z][A-Z0-9_]{1,})['"]\s*\]/g,
    /\bos\.getenv\(\s*['"]([A-Z][A-Z0-9_]{1,})['"]/g,
    /\bos\.Getenv\(\s*"([A-Z][A-Z0-9_]{1,})"\s*\)/g,
    /\blookup\(\s*['"]env['"]\s*,\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]/g,
  ];

  const limitRe =
    /\b((?:MAX|MIN|LIMIT|DEFAULT|TIMEOUT|TTL|RETRY|RETRIES|RATE|QUOTA)_[A-Z0-9_]+|[A-Z][A-Z0-9_]*_(?:MAX|MIN|LIMIT|CAP|TIMEOUT|TTL|RETRY|RETRIES|SIZE|BYTES|COUNT|PORT|RATE|QUOTA|INTERVAL|WINDOW|DAYS|HOURS|SECONDS|MS|MB|KB|GB))\s*[:=]\s*(\d+(?:[._]\d+)?(?:\s*\*\s*\d+)*)\b/g;

  const urlRe = /https?:\/\/[^\s'"`<>)\]]+/g;
  const ghaExprRe = /\$\{\{([^}]+)\}\}/g;
  const ghaRefRe = /\b(?:vars|secrets)\.([A-Za-z_][A-Za-z0-9_]*)\b/g;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trim();
    const lineNo = i + 1;
    const loc = `${sourceId}:${relPosix}:${lineNo}`;

    if (trimmedLine && !isCommentLine(line)) {
      pastLeadingHeader = true;
    }

    // Suppressions & policy override comments (emit comment slice only; never code/values before comment)
    const sm = SUPPRESSION_RE.exec(line);
    if (sm) {
      const comment = line.slice(sm.index).trim();
      const snippet = comment.length > 160 ? `${comment.slice(0, 157)}...` : comment;
      suppressions.push(`\`${loc}\` — ${snippet}`);
    }

    // URLs (sanitized: query/auth stripped; filter noise & license headers)
    const skipUrlLine =
      isCommentLine(line) &&
      ((inLeadingLicense && !pastLeadingHeader && i < 25) ||
        /\b(?:copyright|license|licensed|spdx)\b/i.test(line));
    if (!skipUrlLine) {
      urlRe.lastIndex = 0;
      let um;
      while ((um = urlRe.exec(line)) !== null) {
        const cleaned = sanitizeUrl(um[0].replace(/[.,;:]$/, ""));
        if (cleaned && !isNoiseUrl(cleaned) && !seenUrlsInFile.has(cleaned)) {
          seenUrlsInFile.add(cleaned);
          externalCalls.push(`\`${loc}\`: \`${cleaned}\``);
        }
      }
    }

    // Subprocess spawns in code
    if (!isCommentLine(line)) {
      for (const sre of SUBPROCESS_RES) {
        sre.lastIndex = 0;
        let sm;
        while ((sm = sre.exec(line)) !== null) {
          externalCalls.push(`\`${loc}\`: subprocess \`${sm[1]}\``);
        }
      }
    }

    // Env variable NAMES ONLY (never capture values)
    for (const re of envPatterns) {
      re.lastIndex = 0;
      let em;
      while ((em = re.exec(line)) !== null) {
        addMapSet(envVars, em[1], loc);
      }
    }
    ghaExprRe.lastIndex = 0;
    let gm;
    while ((gm = ghaExprRe.exec(line)) !== null) {
      ghaRefRe.lastIndex = 0;
      let rm;
      while ((rm = ghaRefRe.exec(gm[1])) !== null) {
        addMapSet(envVars, rm[1], loc);
      }
    }
    if (/^(?:ENV|ARG)\s+([A-Z][A-Z0-9_]{1,})\b/.test(trimmedLine)) {
      const dm = trimmedLine.match(/^(?:ENV|ARG)\s+([A-Z][A-Z0-9_]{1,})\b/);
      if (dm) addMapSet(envVars, dm[1], loc);
    }

    // Hard-coded numeric limits ONLY (never capture strings)
    limitRe.lastIndex = 0;
    let lm;
    while ((lm = limitRe.exec(line)) !== null) {
      const key = `${lm[1]} = ${lm[2].replace(/\s+/g, " ")}`;
      addMapSet(hardLimits, key, loc);
    }

    // Go const declarations (single-line and multi-line const (...) blocks; numeric/shift expressions only)
    if (isGoFile) {
      if (/^const\s*\(\s*(?:\/\/.*)?$/.test(trimmedLine)) {
        inGoConstBlock = true;
      } else if (inGoConstBlock && /^\)/.test(trimmedLine)) {
        inGoConstBlock = false;
      } else {
        let goMatch = null;
        if (inGoConstBlock) {
          goMatch = trimmedLine.match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\s+[A-Za-z0-9_.*]+)?\s*=\s*(.+)$/);
        } else {
          goMatch = trimmedLine.match(/^const\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+[A-Za-z0-9_.*]+)?\s*=\s*(.+)$/);
        }
        if (goMatch) {
          const name = goMatch[1];
          const rhs = goMatch[2].replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/, "").trim();
          if (/^\(?\s*\d+(?:[._]\d+)?(?:\s*(?:<<|>>|\*|\/|\+|-)\s*\d+(?:[._]\d+)?)*\s*\)?$/.test(rhs)) {
            if (GO_LIMIT_NAME_RE.test(name) || /(?:<<|>>|\*)/.test(rhs)) {
              const normVal = rhs.replace(/\s+/g, " ");
              addMapSet(hardLimits, `${name} = ${normVal}`, loc);
            }
          }
        }
      }
    }

    // HCL/Terraform snake_case limit/policy attributes (numeric or version constraint values only; never secrets/ARNs)
    if (isHclFile && !isCommentLine(line)) {
      const hm = trimmedLine.match(/^([a-z][a-z0-9_]*)\s*=\s*(.+)$/);
      if (hm && HCL_LIMIT_KEY_RE.test(hm[1])) {
        const key = hm[1];
        const rawVal = hm[2].replace(/\s*(?:#|\/\/).*$/, "").trim();
        let parsedVal = null;
        if (/^\d+(?:\.\d+)?$/.test(rawVal)) {
          parsedVal = rawVal;
        } else {
          const qNum = rawVal.match(/^"(\d+(?:\.\d+)?)"$/);
          if (qNum) {
            parsedVal = qNum[1];
          } else if (key.endsWith("_version") || key === "version") {
            const qVer = rawVal.match(
              /^"((?:(?:>=|<=|~>|!=|=|>|<)\s*)?\d+(?:\.\d+){0,2}(?:\s*,\s*(?:(?:>=|<=|~>|!=|=|>|<)\s*)?\d+(?:\.\d+){0,2})*)"$/
            );
            if (qVer) parsedVal = qVer[1];
          }
        }
        if (parsedVal !== null) {
          addMapSet(hardLimits, `${key} = ${parsedVal}`, loc);
        }
      }
    }
  }
}

function processSingleFile(sourceId, rawArg) {
  const abs = path.resolve(rawArg);
  let lst;
  try {
    lst = fs.lstatSync(abs);
  } catch {
    failUsage(`extract-inventory: path not found: ${rawArg}`);
  }

  const base = path.basename(abs);
  if (isSecretPath(abs)) {
    skipped.push(`\`${sourceId}:${rawArg}\` — secret-denied`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "file",
      family: "skipped",
      files: 0,
      bytes: 0,
      sha256: "secret-denied",
    });
    return;
  }

  let realAbs;
  try {
    realAbs = fs.realpathSync(abs);
  } catch {
    skipped.push(`\`${sourceId}:${rawArg}\` — symlink-skipped`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "file",
      family: "skipped",
      files: 0,
      bytes: 0,
      sha256: "symlink-skipped",
    });
    return;
  }
  if (isSecretPath(realAbs)) {
    skipped.push(`\`${sourceId}:${rawArg}\` — secret-denied`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "file",
      family: "skipped",
      files: 0,
      bytes: 0,
      sha256: "secret-denied",
    });
    return;
  }

  const st = fs.statSync(realAbs);
  if (isBinaryFile(realAbs)) {
    skipped.push(`\`${sourceId}:${rawArg}\` — binary`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "file",
      family: "skipped",
      files: 0,
      bytes: st.size,
      sha256: "binary",
    });
    return;
  }

  const digest = st.size <= HASH_CAP_BYTES ? sha256File(realAbs) : "skipped-large-file";
  if (st.size > HASH_CAP_BYTES) {
    skipped.push(`\`${sourceId}:${rawArg}\` — skipped-large-file (${st.size} bytes)`);
  }

  let text = "";
  if (st.size <= maxBytes) {
    text = fs.readFileSync(realAbs, "utf8");
  } else {
    skipped.push(`\`${sourceId}:${rawArg}\` — content-scan-skipped (exceeds --max-bytes ${maxBytes})`);
  }

  const relPosix = toPosix(base);
  const family = classifyFileFamily(relPosix, text.slice(0, 1024));
  if (text) {
    scanTextSignals(sourceId, relPosix, text, family);
  } else {
    if (family === "infra") infraSchemas.push(`\`${sourceId}:${relPosix}\``);
    if (isTestPath(relPosix)) testsList.push(`\`${sourceId}:${relPosix}\``);
    if (family === "docs" || family === "conversations") docsList.push(`\`${sourceId}:${relPosix}\` [${family}]`);
  }

  totalReadableFiles += 1;
  moduleMap.push(`- \`${sourceId}\` (file): \`${relPosix}\` (${st.size} bytes, family: \`${family}\`)`);
  sources.push({
    id: sourceId,
    path: rawArg,
    type: "file",
    family,
    files: 1,
    bytes: st.size,
    sha256: digest,
  });
}

function processDirectory(sourceId, rawArg) {
  const abs = path.resolve(rawArg);
  const base = path.basename(abs);
  if (hasSecretDirSegment(abs) || SECRET_DIRS.has(base)) {
    skipped.push(`\`${sourceId}:${rawArg}\` — secret-denied`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "directory",
      family: "skipped",
      files: 0,
      bytes: 0,
      sha256: "secret-denied",
    });
    return;
  }

  let rootReal;
  try {
    rootReal = fs.realpathSync(abs);
  } catch {
    skipped.push(`\`${sourceId}:${rawArg}\` — symlink-skipped`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "directory",
      family: "skipped",
      files: 0,
      bytes: 0,
      sha256: "symlink-skipped",
    });
    return;
  }
  if (hasSecretDirSegment(rootReal) || SECRET_DIRS.has(path.basename(rootReal))) {
    skipped.push(`\`${sourceId}:${rawArg}\` — secret-denied`);
    sources.push({
      id: sourceId,
      path: rawArg,
      type: "directory",
      family: "skipped",
      files: 0,
      bytes: 0,
      sha256: "secret-denied",
    });
    return;
  }

  const visitedDirs = new Set([rootReal]);
  const keptEntries = []; // { relPosix, absPath, size }
  let truncatedCount = 0;

  function walk(currentDir, relPrefix) {
    const names = fs.readdirSync(currentDir).sort(asciiCompare);
    for (const name of names) {
      const fullPath = path.join(currentDir, name);
      const relPosix = relPrefix ? `${relPrefix}/${name}` : name;

      let lst;
      try {
        lst = fs.lstatSync(fullPath);
      } catch {
        continue;
      }

      if (lst.isSymbolicLink()) {
        let resolved;
        try {
          resolved = fs.realpathSync(fullPath);
        } catch {
          skipped.push(`\`${sourceId}:${relPosix}\` — symlink-skipped`);
          continue;
        }
        const insideRoot = resolved === rootReal || resolved.startsWith(rootReal + path.sep);
        if (!insideRoot) {
          skipped.push(`\`${sourceId}:${relPosix}\` — symlink-skipped`);
          continue;
        }
        if (hasSecretDirSegment(resolved) || SECRET_DIRS.has(name) || isSecretBasename(name) || isSecretBasename(path.basename(resolved))) {
          skipped.push(`\`${sourceId}:${relPosix}\` — secret-denied`);
          continue;
        }
        const relTarget = path.relative(rootReal, resolved);
        const relTargetSegs = relTarget ? relTarget.split(path.sep) : [];
        if (relTargetSegs.some((seg) => SECRET_DIRS.has(seg))) {
          skipped.push(`\`${sourceId}:${relPosix}\` — secret-denied`);
          continue;
        }
        if (SKIP_DIRS.has(name) || relTargetSegs.some((seg) => SKIP_DIRS.has(seg))) {
          skipped.push(`\`${sourceId}:${relPosix}\` — symlink-skipped`);
          continue;
        }
        const rst = fs.statSync(resolved);
        if (rst.isDirectory()) {
          if (visitedDirs.has(resolved)) {
            skipped.push(`\`${sourceId}:${relPosix}\` — symlink-skipped`);
            continue;
          }
          visitedDirs.add(resolved);
          walk(resolved, relPosix);
        } else if (rst.isFile()) {
          if (keptEntries.length >= maxFiles) {
            truncatedCount += 1;
          } else {
            keptEntries.push({ relPosix, absPath: resolved, size: rst.size });
          }
        }
        continue;
      }

      if (lst.isDirectory()) {
        if (SECRET_DIRS.has(name)) {
          skipped.push(`\`${sourceId}:${relPosix}/\` — secret-denied`);
          continue;
        }
        if (SKIP_DIRS.has(name)) continue;
        const realSub = fs.realpathSync(fullPath);
        if (visitedDirs.has(realSub)) continue;
        visitedDirs.add(realSub);
        walk(fullPath, relPosix);
        continue;
      }

      if (!lst.isFile()) continue;

      if (isSecretBasename(name)) {
        skipped.push(`\`${sourceId}:${relPosix}\` — secret-denied`);
        continue;
      }

      if (keptEntries.length >= maxFiles) {
        truncatedCount += 1;
        continue;
      }

      keptEntries.push({ relPosix, absPath: fullPath, size: lst.size });
    }
  }

  walk(rootReal, "");

  if (truncatedCount > 0) {
    skipped.push(`\`${sourceId}\` — truncated ${truncatedCount} additional file(s) due to --max-files ${maxFiles}`);
  }

  keptEntries.sort((a, b) => asciiCompare(a.relPosix, b.relPosix));

  const hashedRecords = [];
  const topDirs = new Map();
  let dirBytes = 0;
  let dirReadable = 0;
  let codeCount = 0;
  let infraCount = 0;
  let docCount = 0;
  let convCount = 0;

  for (const entry of keptEntries) {
    if (isBinaryFile(entry.absPath)) {
      skipped.push(`\`${sourceId}:${entry.relPosix}\` — binary`);
      continue;
    }

    const digest = entry.size <= HASH_CAP_BYTES ? sha256File(entry.absPath) : "skipped-large-file";
    if (entry.size > HASH_CAP_BYTES) {
      skipped.push(`\`${sourceId}:${entry.relPosix}\` — skipped-large-file (${entry.size} bytes)`);
    }

    let text = "";
    if (entry.size <= maxBytes) {
      text = fs.readFileSync(entry.absPath, "utf8");
    } else {
      skipped.push(`\`${sourceId}:${entry.relPosix}\` — content-scan-skipped (exceeds --max-bytes ${maxBytes})`);
    }

    const family = classifyFileFamily(entry.relPosix, text.slice(0, 1024));
    if (family === "codebase") codeCount += 1;
    else if (family === "infra") infraCount += 1;
    else if (family === "conversations") convCount += 1;
    else docCount += 1;

    if (text) {
      scanTextSignals(sourceId, entry.relPosix, text, family);
    } else {
      if (family === "infra") infraSchemas.push(`\`${sourceId}:${entry.relPosix}\``);
      if (isTestPath(entry.relPosix)) testsList.push(`\`${sourceId}:${entry.relPosix}\``);
      if (family === "docs" || family === "conversations") docsList.push(`\`${sourceId}:${entry.relPosix}\` [${family}]`);
    }

    const topSeg = entry.relPosix.includes("/") ? entry.relPosix.split("/")[0] + "/" : "(root)";
    topDirs.set(topSeg, (topDirs.get(topSeg) || 0) + 1);
    hashedRecords.push(`${entry.relPosix}\0${digest}\n`);
    dirBytes += entry.size;
    dirReadable += 1;
    totalReadableFiles += 1;
  }

  const dirHash = crypto.createHash("sha256");
  for (const rec of hashedRecords) dirHash.update(rec);
  const digest = dirReadable > 0 ? dirHash.digest("hex") : "empty";

  let dirFamily = "codebase";
  if (dirReadable === 0) dirFamily = "skipped";
  else if (infraCount > 0 && infraCount >= codeCount) dirFamily = "infra";
  else if (codeCount === 0 && infraCount === 0 && convCount > 0 && docCount === 0) dirFamily = "conversations";
  else if (codeCount === 0 && infraCount === 0 && (docCount > 0 || convCount > 0)) dirFamily = "docs";

  const dirSummary = [...topDirs.entries()]
    .sort((a, b) => asciiCompare(a[0], b[0]))
    .map(([seg, count]) => `\`${seg}\` (${count})`)
    .join(", ");
  moduleMap.push(`- \`${sourceId}\` (directory, ${dirReadable} file(s)): ${dirSummary || "None."}`);

  sources.push({
    id: sourceId,
    path: rawArg,
    type: "directory",
    family: dirFamily,
    files: dirReadable,
    bytes: dirBytes,
    sha256: digest,
  });
}

for (let i = 0; i < sourceArgs.length; i++) {
  const rawArg = sourceArgs[i];
  const sourceId = `S${i + 1}`;
  const abs = path.resolve(rawArg);
  let lst;
  try {
    lst = fs.lstatSync(abs);
  } catch {
    failUsage(`extract-inventory: path not found: ${rawArg}`);
  }
  if (lst.isDirectory()) {
    processDirectory(sourceId, rawArg);
  } else if (lst.isFile() || lst.isSymbolicLink()) {
    // Resolve symlink to check if directory vs file (broken/secret symlinks handled inside processSingleFile)
    if (lst.isSymbolicLink()) {
      try {
        const real = fs.realpathSync(abs);
        if (fs.statSync(real).isDirectory()) {
          processDirectory(sourceId, rawArg);
          continue;
        }
      } catch {
        // Handled as broken symlink inside processSingleFile
      }
    }
    processSingleFile(sourceId, rawArg);
  } else {
    failUsage(`extract-inventory: unsupported path type: ${rawArg}`);
  }
}

if (totalReadableFiles === 0) {
  console.error("extract-inventory: zero readable non-secret sources found");
  process.exit(2);
}

function renderList(items) {
  if (items.length === 0) return ["- None."];
  const unique = [...new Set(items)].sort(asciiCompare);
  return unique.map((item) => (item.startsWith("- ") ? item : `- ${item}`));
}

const envAndLimitsLines = [];
for (const name of [...envVars.keys()].sort(asciiCompare)) {
  const locs = [...envVars.get(name)].sort(asciiCompare).join(", ");
  envAndLimitsLines.push(`- Env var \`${name}\` (${locs})`);
}
for (const entry of [...hardLimits.keys()].sort(asciiCompare)) {
  const locs = [...hardLimits.get(entry)].sort(asciiCompare).join(", ");
  envAndLimitsLines.push(`- Limit \`${entry}\` (${locs})`);
}

function renderSuppressions(items) {
  if (items.length === 0) return ["- None."];
  const unique = [...new Set(items)];
  const shown = unique.slice(0, SUPPRESSION_CAP).map((item) => `- ${item}`);
  if (unique.length > SUPPRESSION_CAP) {
    const overflow = unique.length - SUPPRESSION_CAP;
    shown.push(`- ... and ${overflow} additional suppression(s) omitted (cap ${SUPPRESSION_CAP})`);
  }
  return shown;
}

function renderDocs(items, outlines) {
  if (items.length === 0) return ["- None."];
  const unique = [...new Set(items)].sort(asciiCompare);
  const perFileCap = unique.length <= 3 ? DOC_OUTLINE_PER_FILE_CAP : DOC_OUTLINE_MULTI_FILE_CAP;
  let globalLeft = DOC_OUTLINE_GLOBAL_CAP;
  const renderedLines = [];
  for (const item of unique) {
    renderedLines.push(item.startsWith("- ") ? item : `- ${item}`);
    const headings = outlines.get(item);
    if (headings && headings.length > 0 && globalLeft > 0) {
      const limit = Math.min(perFileCap, globalLeft);
      const shown = headings.slice(0, limit);
      for (const h of shown) {
        renderedLines.push(`  - L${h.line} \`${h.hashes} ${h.title}\``);
      }
      globalLeft -= shown.length;
      if (headings.length > shown.length) {
        renderedLines.push(`  - ... and ${headings.length - shown.length} additional heading(s) omitted`);
      }
    }
  }
  return renderedLines;
}

const out = [
  "# Source Inventory",
  "",
  "## Sources",
  "",
  "| ID | Path | Type | Inferred Family | Files | Bytes | SHA-256 |",
  "|---|---|---|---|---:|---:|---|",
  ...sources.map((s) => `| ${s.id} | \`${s.path}\` | ${s.type} | ${s.family} | ${s.files} | ${s.bytes} | ${s.sha256} |`),
  "",
  "## Module & Directory Map",
  ...renderList(moduleMap),
  "",
  "## Manifests & Dependencies",
  ...renderList(manifests),
  "",
  "## Entrypoints",
  ...renderList(entrypoints),
  "",
  "## Infrastructure & Schemas",
  ...renderList(infraSchemas),
  "",
  "## Tests",
  ...renderList(testsList),
  "",
  "## Docs & Captured Texts",
  ...renderDocs(docsList, docOutlines),
  "",
  "## External Calls & Outsiders",
  ...renderList(externalCalls),
  "",
  "## Environment Variables & Hard-Coded Limits",
  ...(envAndLimitsLines.length > 0 ? envAndLimitsLines : ["- None."]),
  "",
  "## Suppressions & Policy Overrides",
  ...renderSuppressions(suppressions),
  "",
  "## Skipped (Security & Binary)",
  ...renderList(skipped),
];

const rendered = out.join("\n") + "\n";
if (outFile) {
  fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  fs.writeFileSync(outFile, rendered, "utf8");
} else {
  process.stdout.write(rendered);
}
