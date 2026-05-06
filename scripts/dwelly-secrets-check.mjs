#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PATTERNS = [
  /DWELLY_API_(TOKEN|BASE_URL)/,
  /BIGQUERY_(DATASET|TOKEN)/,
  /DATABASE_URL/,
];

const target = process.argv[2] ?? "dist/client";

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

let leaked = false;
for (const f of walk(target)) {
  const text = readFileSync(f, "utf8");
  for (const pat of PATTERNS) {
    if (pat.test(text)) {
      console.error(`Secret-like name leaked into ${f}: matches ${pat}`);
      leaked = true;
    }
  }
}
if (leaked) process.exit(1);
console.log("No leaked secret names in client bundle.");
