#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const path =
  process.env.SUPERPOWERS_INSTALLED_PLUGINS_JSON ??
  join(homedir(), ".claude/plugins/installed_plugins.json");

let registry;
try {
  if (!existsSync(path)) throw new Error("missing");
  registry = JSON.parse(readFileSync(path, "utf8"));
} catch {
  process.stdout.write(
    JSON.stringify({
      status: "orig_missing",
      message: `installed_plugins.json missing or unreadable at ${path}; install superpowers@claude-plugins-official.`,
    }),
  );
  process.exit(1);
}

const keys = Object.keys(registry?.plugins ?? {});
const hasOrig = keys.includes("superpowers@claude-plugins-official");
const hasFork = keys.some((k) => k.startsWith("superpowers-extended-cc@"));

let status, message;
if (!hasOrig && hasFork) {
  status = "both_problems";
  message = "fork present, original missing — uninstall fork and install original.";
} else if (hasOrig && hasFork) {
  status = "fork_present";
  message = "fork must be removed — uninstall superpowers-extended-cc@*.";
} else if (!hasOrig && !hasFork) {
  status = "orig_missing";
  message = "install superpowers@claude-plugins-official.";
} else {
  status = "ok";
  message = "original installed; fork absent.";
}

process.stdout.write(JSON.stringify({ status, message }));
process.exit(status === "ok" ? 0 : 1);
