# Changelog

## 0.1.1 — 2026-05-06

### Fixed

- **Bootstrap plugin check** is now deterministic (`installed_plugins.json` two-grep) instead of LLM-introspected from the harness's available-skills list. The previous "soft probe" silently passed when the fork `superpowers-extended-cc:` was installed and the original `superpowers:` was not, in violation of the `CLAUDE.md` hard rule. Extracted into reusable `scripts/check-superpowers-plugin.mjs` with fixture tests.
- **gcloud auth** check no longer matches the column-header literal `ACTIVE` from `gcloud auth list`; uses `--filter='status:ACTIVE' --format='value(account)'` plus an ADC token check.
- **Configure-phase smoke** is no longer "user confirms they see the agencies table"; deterministic `curl` against `/trpc/agencies.list` + JSON-shape assertion.
- **Architect approve detection** requires exact-word match (`approve`, `approved`, `одобряю`, `ок`, `ok`); free-text "looks good"-style replies are treated as ambiguous → ask again.
- Builder, reviewer, deployer agents now have explicit pass/fail contracts on every gate step; user-judgment moments (rollback decision, approve interpretation) carry `<!-- soft-probe-ok: <reason> -->` markers.
- **Integrity script: indented code fences** inside numbered lists / blockquotes are now recognized (regex `/^\s*```/`).
- **Integrity script: YAML frontmatter** is skipped — metadata, not verification.
- **drizzle.config.js** prettier formatting (long-line wrap; was blocking CI on `main` since the original Postgres+Drizzle commit).

### Added

- `scripts/check-template-integrity.mjs` — stdlib-only Node lint that walks `.claude/skills/*/SKILL.md` + `.claude/agents/*.md`, flags soft-probe phrases (`verify`, `ensure`, `make sure`, `check that`, `the harness`, `the model knows`, `infer from`, `should be`, `appears to`, `approximately`, `roughly`, `probe`) without an adjacent inline backtick command, fenced bash block, or `<!-- soft-probe-ok: <reason> -->` marker. Wired into `lint-staged` (.claude/\*\*/\*.md glob) and `.husky/pre-push`. Fixtures cover deterministic, soft-probe, allowlisted, frontmatter-skip, and indented-fence cases.
- `scripts/check-superpowers-plugin.mjs` — reusable Node helper. Reads `~/.claude/plugins/installed_plugins.json` (or `$SUPERPOWERS_INSTALLED_PLUGINS_JSON` env override), returns JSON status (`ok` / `orig_missing` / `fork_present` / `both_problems`), exits 0 only on `ok`. Used by `dwelly-bootstrap`, `dwelly-builder`, `dwelly-reviewer` agents.
- `CLAUDE.md` "Template-authoring rules" section — documents the bug class and the lint contract.

### Internal

- `scripts/__tests__/__fixtures__/` populated for both new helpers (4 plugin-registry fixtures, 5 integrity SKILL.md fixtures).
- `lint-staged.config.js` — new `.claude/**/*.md` glob.
- `.husky/pre-push` — integrity check runs first (before typecheck/tests/audit/gitleaks).
- ESLint flat config got a `.{js,mjs,cjs}` Node-globals block (was blocking pre-push lint on `process` / `console` usage in scripts).

## 0.1.0 — 2026-05-04

Initial release. See `docs/superpowers/specs/2026-05-04-dwelly-vibe-starter-design.md` for the design and `docs/superpowers/plans/2026-05-04-dwelly-vibe-starter.md` for the 42-task implementation plan that produced it.
