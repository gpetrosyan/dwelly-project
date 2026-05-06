#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const cwd = process.cwd();
const statePath = join(cwd, ".dwelly/state.yml");
if (!existsSync(statePath)) process.exit(0);

const text = readFileSync(statePath, "utf8");
const phaseMatch = /^phase:\s*(\S+)/m.exec(text);
const phase = phaseMatch?.[1] ?? "bootstrap";

const phaseOrder = {
  bootstrap: 0,
  configure: 1,
  "describe-task": 2,
  build: 3,
  verify: 4,
  deploy: 5,
  iterate: 6,
};

const order = phaseOrder[phase] ?? 0;
const warnings = [];

if (order >= phaseOrder.configure && !existsSync(join(cwd, "package.json"))) {
  warnings.push(`state.phase=${phase} but package.json is missing`);
}

if (order >= phaseOrder.build) {
  const branchMatch = /branch:\s*"?([^"\n]+)"?/.exec(text);
  const branch = branchMatch?.[1] ?? "";
  if (branch) {
    try {
      const head = execSync("git rev-parse --abbrev-ref HEAD", { cwd }).toString().trim();
      if (head !== branch) {
        warnings.push(`state.current_task.branch=${branch} but git is on ${head}`);
      }
    } catch {
      // git not initialized — silent
    }
  }
}

for (const w of warnings) console.error(`[dwelly-state-sync] ${w}`);
process.exit(0);
