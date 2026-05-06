import { execSync } from "node:child_process";

const hasJest = (() => {
  try {
    return Boolean(execSync("ls jest.config.* 2>/dev/null").toString().trim());
  } catch {
    return false;
  }
})();

const hasGitleaks = (() => {
  try {
    execSync("command -v gitleaks", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const tsLikeStages = [
  "eslint --fix",
  "prettier --write",
  ...(hasJest ? ["jest --findRelatedTests --passWithNoTests"] : []),
];

export default {
  "src/**/*.{ts,tsx}": tsLikeStages,
  "*.{json,md,yml,yaml}": ["prettier --write"],
  ".claude/**/*.md": [() => "node scripts/check-template-integrity.mjs"],
  "*": [
    () => "tsc -p tsconfig.json --noEmit",
    ...(hasGitleaks ? [() => "gitleaks protect --staged --redact --no-banner"] : []),
  ],
};
