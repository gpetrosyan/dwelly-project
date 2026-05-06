import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(process.cwd(), "scripts/hooks/stop-state-sync.mjs");

function setup(state: string, opts?: { withPackageJson?: boolean }): string {
  const dir = mkdtempSync(join(tmpdir(), "stopsync-"));
  mkdirSync(join(dir, ".dwelly"), { recursive: true });
  writeFileSync(join(dir, ".dwelly/state.yml"), state, "utf8");
  if (opts?.withPackageJson) writeFileSync(join(dir, "package.json"), "{}");
  return dir;
}

function run(cwd: string): { stdout: string; stderr: string; status: number } {
  const result = spawnSync("node", [SCRIPT], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return {
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
    status: result.status ?? 1,
  };
}

describe("stop-state-sync", () => {
  it("warns if configure phase but no package.json", () => {
    const dir = setup("version: 1\nphase: configure\n");
    const r = run(dir);
    expect(r.stderr).toMatch(/package\.json/);
    rmSync(dir, { recursive: true, force: true });
  });

  it("silent on bootstrap phase with empty repo", () => {
    const dir = setup("version: 1\nphase: bootstrap\n");
    const r = run(dir);
    expect(r.stderr).toBe("");
    rmSync(dir, { recursive: true, force: true });
  });

  it("does not crash on missing state.yml", () => {
    const dir = mkdtempSync(join(tmpdir(), "stopsync-empty-"));
    const r = run(dir);
    expect(r.status).toBe(0);
    rmSync(dir, { recursive: true, force: true });
  });
});
