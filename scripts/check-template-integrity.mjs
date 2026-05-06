#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SOFT_PROBE_PHRASES = [
  /\bverify\b/i,
  /\bensure\b/i,
  /\bmake sure\b/i,
  /\bcheck that\b/i,
  /\bthe harness\b/i,
  /\bthe model knows\b/i,
  /\binfer from\b/i,
  /\bshould be\b/i,
  /\bappears to\b/i,
  /\bapproximately\b/i,
  /\broughly\b/i,
  /\bprobe\b/i,
];

const ALLOWLIST_RE = /<!--\s*soft-probe-ok:\s*\S.*?\s*-->/;
const INLINE_CMD_RE = /`[^`\n]+`/;

function safeStat(p) {
  try {
    return statSync(p);
  } catch {
    return null;
  }
}

function defaultRoots() {
  const roots = [];
  const skillsDir = ".claude/skills";
  const agentsDir = ".claude/agents";
  if (safeStat(skillsDir)?.isDirectory()) {
    for (const d of readdirSync(skillsDir)) {
      const p = join(skillsDir, d, "SKILL.md");
      if (safeStat(p)?.isFile()) roots.push(p);
    }
  }
  if (safeStat(agentsDir)?.isDirectory()) {
    for (const f of readdirSync(agentsDir)) {
      if (f.endsWith(".md")) roots.push(join(agentsDir, f));
    }
  }
  return roots;
}

function checkFile(path) {
  const violations = [];
  const text = readFileSync(path, "utf8");
  const lines = text.split("\n");
  // Detect YAML frontmatter: starts with `---` on line 1, ends at the next `---`.
  let frontmatterEnd = -1;
  if (lines[0] === "---") {
    for (let j = 1; j < lines.length; j++) {
      if (lines[j] === "---") {
        frontmatterEnd = j;
        break;
      }
    }
  }
  let inFenced = false;
  for (let i = 0; i < lines.length; i++) {
    if (i <= frontmatterEnd) continue; // Skip YAML frontmatter — metadata, not verification.
    const line = lines[i];
    // Code fences may be indented (inside numbered lists, blockquotes). Match leading whitespace.
    const fenceMatch = line.match(/^\s*```/);
    if (fenceMatch) {
      inFenced = !inFenced;
      continue;
    }
    if (inFenced) continue;
    for (const phrase of SOFT_PROBE_PHRASES) {
      const m = line.match(phrase);
      if (!m) continue;
      const allowlisted = ALLOWLIST_RE.test(line);
      const inlineCmd = INLINE_CMD_RE.test(line);
      if (allowlisted || inlineCmd) continue;
      violations.push({
        path,
        line: i + 1,
        col: (m.index ?? 0) + 1,
        phrase: m[0],
      });
      break;
    }
  }
  return violations;
}

const roots = process.argv.slice(2);
const targets = roots.length > 0 ? roots : defaultRoots();

let total = 0;
for (const t of targets) {
  const stat = safeStat(t);
  if (!stat) continue;
  if (stat.isDirectory()) continue;
  const v = checkFile(t);
  for (const x of v) {
    process.stderr.write(
      `${x.path}:${x.line}:${x.col} soft-probe phrase "${x.phrase}" without command or soft-probe-ok marker\n`,
    );
    total++;
  }
}

if (total > 0) {
  process.stderr.write(
    `\n${total} unallowlisted soft probe(s). Fix the line or add: <!-- soft-probe-ok: <reason> -->\n`,
  );
  process.exit(1);
}
process.stdout.write("template integrity: OK\n");
