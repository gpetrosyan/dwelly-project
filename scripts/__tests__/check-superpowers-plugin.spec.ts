import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SCRIPT = join(process.cwd(), "scripts/check-superpowers-plugin.mjs");
const FIX = join(process.cwd(), "scripts/__tests__/__fixtures__");

interface RunResult {
  status: number;
  out: { status: string; message: string } | null;
}

function run(fixtureFile: string): RunResult {
  const r = spawnSync("node", [SCRIPT], {
    env: { ...process.env, SUPERPOWERS_INSTALLED_PLUGINS_JSON: join(FIX, fixtureFile) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stdout = r.stdout.toString();
  return {
    status: r.status ?? 1,
    out: stdout ? (JSON.parse(stdout) as { status: string; message: string }) : null,
  };
}

describe("check-superpowers-plugin", () => {
  it("original-only: ok, exit 0", () => {
    const r = run("fixture-original-only.json");
    expect(r.status).toBe(0);
    expect(r.out?.status).toBe("ok");
  });

  it("fork-only: both_problems, exit 1, mentions fork present + original missing", () => {
    const r = run("fixture-fork-only.json");
    expect(r.status).toBe(1);
    expect(r.out?.status).toBe("both_problems");
    expect(r.out?.message).toMatch(/fork present.*original missing/i);
  });

  it("both: fork_present, exit 1, says fork must be removed", () => {
    const r = run("fixture-both.json");
    expect(r.status).toBe(1);
    expect(r.out?.status).toBe("fork_present");
    expect(r.out?.message).toMatch(/fork must be removed/i);
  });

  it("missing file: orig_missing, exit 1", () => {
    const r = run("nonexistent.json");
    expect(r.status).toBe(1);
    expect(r.out?.status).toBe("orig_missing");
  });
});
