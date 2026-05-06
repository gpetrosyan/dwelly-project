import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const SCRIPT = join(process.cwd(), "scripts/dwelly-secrets-check.mjs");

function setupBundle(content: string): string {
  const dir = mkdtempSync(join(tmpdir(), "secrets-check-"));
  mkdirSync(join(dir, "assets"), { recursive: true });
  writeFileSync(join(dir, "assets/index.js"), content, "utf8");
  return dir;
}

describe("dwelly-secrets-check", () => {
  it("passes on a clean bundle", () => {
    const dir = setupBundle('console.log("hello world")');
    expect(() => execFileSync("node", [SCRIPT, dir], { stdio: "pipe" })).not.toThrow();
    rmSync(dir, { recursive: true, force: true });
  });

  it("fails when DWELLY_API_TOKEN appears", () => {
    const dir = setupBundle('const t = "DWELLY_API_TOKEN=abc"');
    expect(() => execFileSync("node", [SCRIPT, dir], { stdio: "pipe" })).toThrow();
    rmSync(dir, { recursive: true, force: true });
  });
});
