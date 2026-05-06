import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SCRIPT = join(process.cwd(), "scripts/check-template-integrity.mjs");
const FIX = join(process.cwd(), "scripts/__tests__/__fixtures__/integrity");

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

function run(file: string): RunResult {
  const r = spawnSync("node", [SCRIPT, join(FIX, file)], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  return {
    status: r.status ?? 1,
    stdout: r.stdout.toString(),
    stderr: r.stderr.toString(),
  };
}

describe("check-template-integrity", () => {
  it("deterministic SKILL passes (exit 0)", () => {
    const r = run("deterministic-skill.md");
    expect(r.status).toBe(0);
  });

  it("unallowlisted soft probe fails (exit 1) and reports the line", () => {
    const r = run("soft-probe-skill.md");
    expect(r.status).toBe(1);
    expect(r.stdout + r.stderr).toMatch(/soft-probe-skill\.md:\d+/);
  });

  it("allowlisted soft probe passes (exit 0)", () => {
    const r = run("allowlisted-skill.md");
    expect(r.status).toBe(0);
  });

  it("trigger phrases in frontmatter are skipped — frontmatter is metadata, not a check", () => {
    const r = run("frontmatter-trigger-skill.md");
    expect(r.status).toBe(0);
  });

  it("indented code fences inside numbered lists are recognized — content inside is skipped", () => {
    const r = run("indented-fence-skill.md");
    expect(r.status).toBe(0);
  });
});
