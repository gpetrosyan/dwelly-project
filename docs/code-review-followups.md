# Code Review Follow-ups

Deferred items from code reviews, organized by task. Each item is acceptable for the current milestone but should be revisited before the noted trigger event.

## Task 1

- **tsconfig.json: solution-style references not implemented.**
  The plan called for "solution-style references" (composite projects + `tsc --build` incremental mode), but the current implementation uses a flat `extends`-less single `tsconfig.json`. `tsc --build` won't be incremental. Acceptable for v1.0.0; revisit if build perf becomes a concern.

- ~~**tsconfig.json: `allowJs: true` present but non-load-bearing after Task 3.**~~
  **RESOLVED in Task 3.** `allowJs: true` was removed from `tsconfig.json` once `src/shared/__tests__/sanity.spec.ts` existed as a `.ts` input, eliminating the TS18003 risk. All four verification commands (`npm run lint`, `npm run typecheck`, `npm run format:check`, `npm test`) pass cleanly without it.

## Task 2

- ~~**pre-push: jest + check-coverage.sh skipped until Task 3 / Task 18.**~~
  **RESOLVED in Task 18.** `scripts/check-coverage.sh` now exists; both pre-push guards are fully lifted. Coverage gate is active on every push.

## Task 18

- **shellcheck not installed in CI/local environment.**
  `shellcheck` is not available on this machine (not in PATH, not via Homebrew), so the `--severity=warning` check was not run. The script was written to be shellcheck-compliant (no unquoted variables, no word-splitting hazards, explicit format strings in `printf`). Install shellcheck (`brew install shellcheck`) and run `shellcheck --severity=warning scripts/check-coverage.sh` before the next major release.

- **Statements coverage 83.78% at v0.1.0 — gate passes at default 80% threshold.**
  Client-side files (`client/`, `client/pages/`) and `server/index.ts` (entry point) are excluded from coverage by the test suite; their uncovered lines account for the gap. The default threshold of 80% is appropriate for the current state. No adjustment was needed.

## Task 5

- **Deferred module-level `env` constant.** Plan called for `export const env: Env = loadEnv()` at the bottom of `src/server/env.ts`. This would throw at module-import time if env vars aren't set — which breaks Jest test runs that import unrelated symbols. Instead, `loadEnv` is exported and called explicitly by `src/server/index.ts` (Task 6). Acceptable; follows lazy-eval principle.

## Plugin contract (post-v1.0.0)

- **Switched from `superpowers-extended-cc` fork to official `superpowers@claude-plugins-official`.** Original implementation referenced the `-extended-cc` fork (the dev environment's installed plugin), but for forkable template purposes the official plugin is the right contract: it's the public marketplace plugin, has the same skills we depend on (`test-driven-development`, `requesting-code-review`, `subagent-driven-development`, `executing-plans`, etc.), and is referenced via the built-in `claude-plugins-official` marketplace (no `extraKnownMarketplaces` needed).
  - `.claude/settings.json` declares `enabledPlugins: { "superpowers@claude-plugins-official": true }`. On first open of a fork, Claude Code prompts the user to install.
  - `dwelly-bootstrap` skill + agent now block Phase 1 if the plugin is unavailable.
  - Hard rule added in CLAUDE.md: never reference the `-extended-cc` fork.
