# Deterministic checks + soft-probe lint Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate the bug class where verification steps in SKILL.md / agent .md files are "soft probes" (LLM-introspection or fuzzy-match) instead of deterministic shell commands; install a CI/pre-commit lint that prevents regressions.

**Architecture:** (1) Replace each soft probe with a shell command whose exit code or grep pattern is the ground truth. (2) Extract the plugin-presence check into a reusable Node helper with fixture tests. (3) Add a stdlib-only Node lint that walks `.claude/skills/*/SKILL.md` + `.claude/agents/*.md`, flags soft-probe phrases without an adjacent fenced bash block, supports an `<!-- soft-probe-ok: <reason> -->` allowlist, and is wired into lint-staged + pre-push. (4) Document the rule in CLAUDE.md.

**Tech Stack:** Node 24 (stdlib only for the new scripts), Jest 30 + @swc/jest, lint-staged, husky, gh CLI for PRs.

**Working dir:** `/Users/alexanderpapa/Projects/dw/dw_vibe_starter_template/` (origin: `Vibecoding-team/dwelly-vibe-starter.git`).

**Spec source:** the user's brief in this session (sections A–F).

---

## File structure (locked before tasks)

| File                                                        | Action | Responsibility                                                        |
| ----------------------------------------------------------- | ------ | --------------------------------------------------------------------- |
| `.claude/skills/dwelly-bootstrap/SKILL.md`                  | modify | row 18 (plugin), row 22 (gcloud auth), row 17 (Claude Code allowlist) |
| `.claude/agents/dwelly-bootstrap.md`                        | modify | "Required plugin" section → call `check-superpowers-plugin.mjs`       |
| `.claude/skills/dwelly-configure/SKILL.md`                  | modify | step 9 ("user confirms") → curl JSON check                            |
| `.claude/skills/dwelly-deploy/SKILL.md`                     | modify | step 5 / 7 user-judgment branches → allowlist marker                  |
| `.claude/skills/dwelly-wizard/SKILL.md`                     | modify | step 3 reconcile detection criterion                                  |
| `.claude/agents/dwelly-architect.md`                        | modify | step 5 approve detection → exact-word match                           |
| `.claude/agents/dwelly-builder.md`                          | modify | line 13 plugin check → call helper                                    |
| `.claude/agents/dwelly-reviewer.md`                         | modify | step 1 working-tree check + step 12 aikido + plugin block             |
| `.claude/agents/dwelly-deployer.md`                         | modify | step 6 Cloud Build status → explicit `[[ "$final" == "SUCCESS" ]]`    |
| `scripts/check-superpowers-plugin.mjs`                      | create | reusable helper, exits 0/1 + JSON to stdout                           |
| `scripts/__tests__/check-superpowers-plugin.spec.ts`        | create | 3 fixtures × outcomes                                                 |
| `scripts/__tests__/__fixtures__/fixture-original-only.json` | create | only `superpowers@claude-plugins-official`                            |
| `scripts/__tests__/__fixtures__/fixture-fork-only.json`     | create | only `superpowers-extended-cc@*`                                      |
| `scripts/__tests__/__fixtures__/fixture-both.json`          | create | both installed                                                        |
| `scripts/check-template-integrity.mjs`                      | create | walks .claude/, flags unallowlisted soft probes                       |
| `scripts/__tests__/check-template-integrity.spec.ts`        | create | deterministic-pass / soft-probe-fail / allowlist-pass                 |
| `lint-staged.config.js`                                     | modify | run integrity check on `.claude/**/*.md`                              |
| `.husky/pre-push`                                           | modify | append `node scripts/check-template-integrity.mjs`                    |
| `CLAUDE.md`                                                 | modify | new "Template-authoring rules" section                                |
| `package.json`                                              | modify | bump `0.1.0` → `0.1.1`                                                |
| `CHANGELOG.md`                                              | create | `0.1.1` section                                                       |

---

# PR 1 — immediate fix + rule documentation (Tasks 1–3)

### Task 1: Fix dwelly-bootstrap SKILL.md plugin row → deterministic two-grep

**Files:**

- Modify: `.claude/skills/dwelly-bootstrap/SKILL.md` (the row whose first cell is `` `superpowers` plugin ``)

- [ ] **Step 1: Edit the plugin row**

Replace the existing row (the one with "Probe by attempting to access a known skill...") with this exact row text:

```markdown
| `superpowers` plugin | `grep -q '"superpowers@claude-plugins-official"' ~/.claude/plugins/installed_plugins.json && ! grep -q '"superpowers-extended-cc@' ~/.claude/plugins/installed_plugins.json` | If `~/.claude/plugins/installed_plugins.json` is missing or the original key is absent: tell the user to run `/plugin install superpowers@claude-plugins-official` in a standalone Claude Code CLI session (`/plugin` is unavailable in restricted local-agent-mode), then fully quit + reopen Claude Desktop. If the fork key `"superpowers-extended-cc@` is present: tell the user to run `/plugin uninstall superpowers-extended-cc@superpowers-extended-cc-marketplace` first. Both conditions must hold; otherwise BLOCK Phase 1. |
```

- [ ] **Step 2: Verify the row renders correctly**

```bash
grep -A0 '`superpowers` plugin' .claude/skills/dwelly-bootstrap/SKILL.md | head -1
```

Expected: a line starting with `| \`superpowers\` plugin |`and containing both`grep -q` calls.

- [ ] **Step 3: Run the deterministic check itself against the live registry to confirm syntax works**

```bash
grep -q '"superpowers@claude-plugins-official"' ~/.claude/plugins/installed_plugins.json \
  && ! grep -q '"superpowers-extended-cc@' ~/.claude/plugins/installed_plugins.json \
  && echo PASS || echo FAIL
```

Expected: `PASS` (we already verified plugin state in this session).

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/dwelly-bootstrap/SKILL.md
git commit -m "fix(bootstrap-skill): replace soft probe of superpowers plugin with deterministic two-grep on installed_plugins.json"
```

---

### Task 2: Fix dwelly-bootstrap.md agent "Required plugin" → call helper + warning

**Files:**

- Modify: `.claude/agents/dwelly-bootstrap.md` (lines 18–20, the "Required plugin" section)

- [ ] **Step 1: Edit the section**

Replace the entire `## Required plugin` section (lines 18–20 currently) with:

````markdown
## Required plugin

Before any other check, run the deterministic plugin check:

```bash
node scripts/check-superpowers-plugin.mjs
```
````

Reads `~/.claude/plugins/installed_plugins.json` (or `$SUPERPOWERS_INSTALLED_PLUGINS_JSON` if set). Exits 0 only when the **original** `superpowers@claude-plugins-official` is installed AND the fork `superpowers-extended-cc@*` is **not** installed. Any other state — exit 1 with a JSON status payload to stdout.

**Warning to the agent reading this:** Do NOT infer plugin presence from the harness's available-skills list — the fork's skills are prefixed `superpowers-extended-cc:` and can be mistaken for `superpowers:`. The only ground truth is `installed_plugins.json`, accessed via the helper above.

On exit code != 0:

- Read the JSON output to determine which side failed (`orig_missing` / `fork_present` / `both_problems`).
- Tell the user the exact remediation: install the original via `/plugin install superpowers@claude-plugins-official`, uninstall the fork via `/plugin uninstall superpowers-extended-cc@superpowers-extended-cc-marketplace`, restart Claude Desktop fully (Cmd+Q + reopen). `/plugin` requires a standalone Claude Code CLI — not local-agent-mode.
- Set `state.bootstrap.superpowers_plugin: missing` (or `error`) and BLOCK Phase 1 until the user confirms re-run shows `ok`.

````

- [ ] **Step 2: Verify the diff looks right**

```bash
git diff .claude/agents/dwelly-bootstrap.md | head -40
````

Expected: removed the prose paragraph; added the fenced `bash` block with `node scripts/check-superpowers-plugin.mjs`.

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/dwelly-bootstrap.md
git commit -m "fix(bootstrap-agent): replace soft 'verify plugin' prose with explicit helper call + ground-truth warning"
```

(Helper script is created in Task 13. Until then this command path is forward-referencing — that's fine; the agent file is documentation; the helper lands within the same PR set before the agent runs in production.)

---

### Task 3: Add "Template-authoring rules" section to CLAUDE.md

**Files:**

- Modify: `CLAUDE.md`

- [ ] **Step 1: Read the current CLAUDE.md "Hard rules" section**

```bash
grep -n "## Hard rules" CLAUDE.md
```

Expected: returns the line number of the existing `## Hard rules` heading.

- [ ] **Step 2: Insert a new section ABOVE `## Hard rules`**

Use Edit to insert this exact block immediately before the line `## Hard rules`:

```markdown
## Template-authoring rules

Every verification step in a SKILL.md or agent .md file MUST be backed by a deterministic shell command with an explicit success criterion (exit code or grep pattern). Soft probes — phrases like "verify the plugin is enabled", "check that Docker is running", "the harness reports", "the model knows", "infer from", "should be", "appears to" — are forbidden: the LLM will improvise and silently get it wrong (concrete example: an agent saw `superpowers-extended-cc:` skills and concluded `superpowers:` was installed).

If a check truly requires LLM judgment (e.g., interpreting the user's free-text reply as approval-vs-change-request), mark it `<!-- soft-probe-ok: <reason> -->` on the same line. The marker is part of the contract: it documents that the soft-ness is intentional and what the human-judgment grounds are.

The `scripts/check-template-integrity.mjs` script enforces this on `git commit` (lint-staged) and `git push` (pre-push hook). It walks `.claude/skills/*/SKILL.md` + `.claude/agents/*.md`, flags lines containing soft-probe phrases without a fenced bash block or inline backtick command nearby, and respects the allowlist marker.
```

- [ ] **Step 3: Verify both sections coexist**

```bash
grep -c "^## Template-authoring rules" CLAUDE.md
grep -c "^## Hard rules" CLAUDE.md
```

Expected: both `1`.

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "docs(claude.md): add Template-authoring rules section forbidding soft probes in SKILL.md/agent .md"
```

---

### PR 1 — open

- [ ] **Step PR1.1: Push branch**

```bash
git checkout -b fix/deterministic-plugin-check-and-rule
# (Tasks 1–3 commits should be on this branch — if not, cherry-pick them)
git push -u origin fix/deterministic-plugin-check-and-rule
```

- [ ] **Step PR1.2: Open PR**

```bash
gh pr create --base main --head fix/deterministic-plugin-check-and-rule \
  --title "fix(bootstrap): deterministic plugin check + Template-authoring rule" \
  --body "Closes the bug class where bootstrap silently passed because it saw fork skills (\`superpowers-extended-cc:\`) and concluded the original was present. Replaces the soft probe with a two-grep on \`installed_plugins.json\`. Adds Template-authoring rules section to CLAUDE.md to prevent the bug class repeating."
```

- [ ] **Step PR1.3: Wait for CI green; ASK USER before merge**

```bash
gh pr checks --watch
```

Then ASK the user before `gh pr merge` — merging affects shared state on `main`.

---

# PR 2 — systematic audit fixes (Tasks 4–12)

### Task 4: Fix dwelly-bootstrap SKILL.md `gcloud auth` row (column-header literal bug)

**Files:**

- Modify: `.claude/skills/dwelly-bootstrap/SKILL.md` (the row whose first cell is `gcloud auth`)

The current check `gcloud auth list | grep ACTIVE` matches the literal column header `ACTIVE` printed by `gcloud`, NOT an actual active session. The active marker is `*` next to the account row. Replace with a check that returns the active account name and asserts non-empty.

- [ ] **Step 1: Edit the row**

Replace the existing `gcloud auth` row with:

```markdown
| gcloud auth | `gcloud auth list --filter='status:ACTIVE' --format='value(account)' \| grep -q .` (also: `gcloud auth application-default print-access-token >/dev/null 2>&1`) | `gcloud auth login` and `gcloud auth application-default login` |
```

The first command exits 0 only if at least one ACTIVE account is set. The second confirms ADC is configured (BigQuery uses ADC).

- [ ] **Step 2: Verify against the live env (we expect it to pass)**

```bash
gcloud auth list --filter='status:ACTIVE' --format='value(account)' | grep -q . && echo PASS-active
gcloud auth application-default print-access-token >/dev/null 2>&1 && echo PASS-adc
```

Expected: `PASS-active` and `PASS-adc`.

- [ ] **Step 3: Commit**

```bash
git add .claude/skills/dwelly-bootstrap/SKILL.md
git commit -m "fix(bootstrap-skill): gcloud auth check no longer matches the column-header literal 'ACTIVE'; checks --filter=status:ACTIVE + ADC token"
```

---

### Task 5: Allowlist the "Claude Code already installed" row

**Files:**

- Modify: `.claude/skills/dwelly-bootstrap/SKILL.md` (the row "Claude Code | (already installed — we're running in it) | n/a")

- [ ] **Step 1: Append the allowlist marker to that row**

Replace the row with:

```markdown
| Claude Code | (already installed — we're running in it) <!-- soft-probe-ok: agent file is read by Claude Code; presence is tautological --> | n/a |
```

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/dwelly-bootstrap/SKILL.md
git commit -m "docs(bootstrap-skill): allowlist the tautological 'Claude Code is running' check"
```

---

### Task 6: Fix dwelly-configure SKILL.md step 9 ("user confirms") → deterministic curl

**Files:**

- Modify: `.claude/skills/dwelly-configure/SKILL.md` (step 9 of the conversation script)

The current step 9 ends "user confirms they see the agencies table" — that's an LLM-interpreted free-text reply, not a deterministic check.

- [ ] **Step 1: Edit step 9**

Replace step 9 with:

````markdown
9. Smoke-test the demo route deterministically:
   ```bash
   curl -fsS http://localhost:8080/trpc/agencies.list \
     | node -e 'const j=JSON.parse(require("fs").readFileSync(0)); if (!Array.isArray(j?.result?.data)) { process.exit(1); } console.log("rows:", j.result.data.length);'
   ```
````

Exit code 0 + non-zero row count = pass. On non-zero exit: surface the actual response body and the BigQuery error to the user; do NOT advance the phase. After the curl passes, optionally invite the user to open `http://localhost:8080/agencies` in a browser to eyeball the rendered table — but the gate is the curl, not the user's reply.

````

- [ ] **Step 2: Verify the wording**

```bash
grep -A 3 '^9\.' .claude/skills/dwelly-configure/SKILL.md | head -5
````

Expected: shows the `curl -fsS http://localhost:8080/trpc/agencies.list` block.

- [ ] **Step 3: Commit**

```bash
git add .claude/skills/dwelly-configure/SKILL.md
git commit -m "fix(configure-skill): smoke gate is now a deterministic curl + JSON-shape check, not 'user confirms'"
```

---

### Task 7: Fix dwelly-architect.md approve detection → exact-word match

**Files:**

- Modify: `.claude/agents/dwelly-architect.md` (step 5)

- [ ] **Step 1: Edit step 5**

Replace step 5 with:

```markdown
5. Show the plan to the user. Ask: "Reply exactly `approve` (English) or `одобряю` (Russian) to lock the plan, or describe what to change." Treat the user's next message as plan-approval ONLY if the message body, lowercased and trimmed of whitespace, matches one of these exact strings: `approve`, `approved`, `одобряю`, `ок` (Russian "ok"), `ok`. Anything else — including "looks good", "yeah", "+1", "fine", "good", "👍" — is a request-to-clarify-or-change. Do NOT advance. If the user is ambiguous, ask again. <!-- soft-probe-ok: tokenizing free-text replies into approve/change still requires the LLM to compare the user's message to the allowlist; the allowlist itself is deterministic but the lowercasing/trimming step is interpretation -->
```

- [ ] **Step 2: Commit**

```bash
git add .claude/agents/dwelly-architect.md
git commit -m "fix(architect-agent): approve detection requires exact-word match against an allowlist; ambiguous reply -> ask again, never advance"
```

---

### Task 8: Fix dwelly-builder.md plugin check → call helper

**Files:**

- Modify: `.claude/agents/dwelly-builder.md` (line 13, the "skill invocation fails" paragraph)

- [ ] **Step 1: Edit the paragraph**

Replace the entire paragraph starting "If the `superpowers` plugin is not enabled (skill invocation fails…" with:

````markdown
Before invoking any `superpowers:*` skill, run the deterministic plugin check:

```bash
node scripts/check-superpowers-plugin.mjs
```
````

Exits 0 only when the original is installed AND the fork is not. On non-zero exit: STOP, surface the JSON status payload, and tell the user the exact remediation (see `dwelly-bootstrap` agent's "Required plugin" section). Do NOT proceed to TDD without it — the skills won't be available and the agent will silently fall back to ad-hoc reasoning.

````

- [ ] **Step 2: Commit**

```bash
git add .claude/agents/dwelly-builder.md
git commit -m "fix(builder-agent): plugin check via helper instead of soft 'skill invocation fails' phrase"
````

---

### Task 9: Fix dwelly-reviewer.md — plugin block + step 1 + step 12

**Files:**

- Modify: `.claude/agents/dwelly-reviewer.md`

Three soft probes here: (a) plugin block at line 13, (b) step 1 "git status — clean working tree?" (no explicit success criterion), (c) step 12 "if user has aikido plugin" (LLM judgment).

- [ ] **Step 1: Edit the plugin block (currently line 13)**

Replace it with the same wording as builder:

````markdown
Before any review step, run the deterministic plugin check:

```bash
node scripts/check-superpowers-plugin.mjs
```
````

On non-zero exit: STOP, see `dwelly-bootstrap` agent's "Required plugin" section for remediation. Do NOT set `review_passed: true` — review cannot complete without `superpowers:requesting-code-review`.

````

- [ ] **Step 2: Edit step 1 (working tree)**

Replace `1. \`git status\` — clean working tree?` with:

```markdown
1. Working tree is clean — exit code criterion: `git diff --quiet && git diff --cached --quiet`. If non-zero (uncommitted or staged changes): show `git status --short` and refuse to advance until the user commits or stashes. <!-- soft-probe-ok: NOT a soft probe; criterion is `git diff --quiet` exit 0 + `git diff --cached --quiet` exit 0 — both deterministic -->
````

(The allowlist marker here is overkill but documents the reasoning so the integrity-check script ignores the line if it picks up the word "clean".)

- [ ] **Step 3: Edit step 12 (aikido optional)**

Replace `12. (optional) If user has aikido plugin: \`mcp**plugin_aikido_aikido-mcp**aikido_full_scan\`` with:

````markdown
12. Optional aikido scan — only when the deterministic check passes:

```bash
grep -q '"aikido@claude-plugins-official"' ~/.claude/plugins/installed_plugins.json
```
````

Exit 0 = aikido installed → run `mcp__plugin_aikido_aikido-mcp__aikido_full_scan`. Exit 1 = skip silently.

````

- [ ] **Step 4: Commit**

```bash
git add .claude/agents/dwelly-reviewer.md
git commit -m "fix(reviewer-agent): plugin/working-tree/aikido checks all become deterministic shell commands"
````

---

### Task 10: Add explicit pass/fail criterion to each reviewer step

**Files:**

- Modify: `.claude/agents/dwelly-reviewer.md` (steps 2–11)

Each step is currently a single command. The contract is "exit 0 = pass, anything else = fix and restart from step 1" — but it's implicit. Make it explicit at the top of the section.

- [ ] **Step 1: Edit the "Sequence" heading**

Replace `## Sequence (in order — stop at first failure, fix, restart from top)` with:

```markdown
## Sequence (in order — stop at first failure, fix, restart from top)

**Pass/fail contract:** every step below is a shell command (or set of commands joined with `&&`). Exit code 0 = step passed, advance. Exit code != 0 = step failed; STOP, show the user the actual stderr/stdout (truncated), propose 2–3 specific fixes, apply the chosen one, and re-run from step 1 (a fix in step N can break step M < N). Never set `review_passed: true` while any step is non-zero.
```

- [ ] **Step 2: Commit**

```bash
git add .claude/agents/dwelly-reviewer.md
git commit -m "docs(reviewer-agent): make exit-code pass/fail contract explicit at the top of the gate sequence"
```

---

### Task 11: Fix dwelly-deploy SKILL.md user-judgment branches → allowlist + Cloud Build status check

**Files:**

- Modify: `.claude/skills/dwelly-deploy/SKILL.md`

Steps 5 and 7 ("ask whether to revert") are legitimate user-judgment moments. Mark them. Step 4 polling already has a deterministic terminator but no explicit success check — sharpen.

- [ ] **Step 1: Edit step 4 (Cloud Build polling)**

Replace step 4 with:

````markdown
4. **Watch Cloud Build.** `gcloud builds list --ongoing --filter="trigger.name=dwelly-vibe-deploy" --limit=1` → poll every 10s until `--ongoing` returns no rows. Then read final status:
   ```bash
   build_id=$(gcloud builds list --filter="trigger.name=dwelly-vibe-deploy" --limit=1 --format='value(id)')
   final=$(gcloud builds describe "$build_id" --format='value(status)')
   [[ "$final" == "SUCCESS" ]] && echo PASS || echo "FAIL: $final"
   ```
````

Step 4 passes iff the final echo is `PASS`. Otherwise jump to step 5.

````

- [ ] **Step 2: Mark step 5 with allowlist**

Replace step 5 with:

```markdown
5. **On Cloud Build failure**: read logs via `gcloud builds log <BUILD_ID>`, summarize for user, ask whether to revert the merge commit on `main`. <!-- soft-probe-ok: revert decision requires user judgment about whether the failure is recoverable forward or needs a rollback; the agent must not auto-revert -->
````

- [ ] **Step 3: Mark step 7 with allowlist**

Replace step 7 with:

```markdown
7. **On smoke failure**: rollback. `gcloud run services update-traffic dwelly-vibe-app --to-revisions=<previous>=100 --region=$REGION`. Tell the user. Ask whether to revert the merge. <!-- soft-probe-ok: same as step 5 — user owns the merge-revert decision -->
```

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/dwelly-deploy/SKILL.md
git commit -m "fix(deploy-skill): explicit SUCCESS check on Cloud Build status; user-judgment rollback decisions get soft-probe-ok markers"
```

---

### Task 12: Fix dwelly-wizard SKILL.md step 3 reconcile criterion

**Files:**

- Modify: `.claude/skills/dwelly-wizard/SKILL.md` (step 3)

Currently: "Run `node scripts/hooks/stop-state-sync.mjs` and read its stderr. If drift detected, demote the phase to the highest level that matches reality." "Drift detected" is fuzzy.

- [ ] **Step 1: Edit step 3**

Replace step 3 with:

````markdown
3. **Reconcile.** Run the state-sync hook and capture stderr:
   ```bash
   stderr=$(node scripts/hooks/stop-state-sync.mjs 2>&1 1>/dev/null)
   ```
````

Drift criterion: `stderr` is non-empty AND contains the substring `[dwelly-state-sync]`. On drift: parse each warning line (format `[dwelly-state-sync] state.phase=<phase> but <reason>`) and demote `phase` to the highest level whose preconditions are satisfied (run the hook again after each demotion until empty). Empty stderr = no drift, advance with the recorded phase.

````

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/dwelly-wizard/SKILL.md
git commit -m "fix(wizard-skill): reconcile drift via explicit stderr non-empty + [dwelly-state-sync] substring check"
````

---

### Task 12b: Allowlist legitimate user-judgment moments in agents

**Files:**

- Modify: `.claude/agents/dwelly-deployer.md` (steps 6 and 9)
- Modify: `.claude/agents/dwelly-architect.md` (the "ambiguous reply" sentence in step 5)

These already have soft-probe-ok markers from earlier tasks — verify they're present.

- [ ] **Step 1: Verify all soft-probe-ok markers exist**

```bash
grep -rn "soft-probe-ok" .claude/
```

Expected: at least 5 lines — bootstrap-skill (Claude Code row), architect (approve), reviewer (working-tree), deploy-skill (steps 5 + 7).

- [ ] **Step 2: If any expected marker is missing, add it**

(No-op if step 1 shows all 5+; otherwise edit the relevant file.)

- [ ] **Step 3: Commit if changed**

```bash
git diff --quiet || { git add .claude/; git commit -m "docs: ensure all legitimate user-judgment moments carry soft-probe-ok markers"; }
```

---

### PR 2 — open

- [ ] **Step PR2.1: Branch and push**

```bash
git checkout -b fix/audit-soft-probes
git push -u origin fix/audit-soft-probes
```

- [ ] **Step PR2.2: Open PR**

```bash
gh pr create --base main --head fix/audit-soft-probes \
  --title "fix(audit): replace soft probes across SKILL.md / agent .md with deterministic checks" \
  --body "Section B audit. Each verification step now has either a shell command with explicit exit-code criterion or a soft-probe-ok marker explaining why LLM judgment is intrinsic. Findings: bootstrap-skill (gcloud auth column-header bug, Claude Code tautology), configure-skill ('user confirms' smoke), architect (free-text approve), builder/reviewer (plugin check via helper, working-tree exit-code, aikido grep), deploy-skill (Cloud Build SUCCESS check, rollback judgment), wizard-skill (drift criterion). 5+ soft-probe-ok markers added for legitimate user judgment."
```

- [ ] **Step PR2.3: ASK USER before merge**

---

# PR 3 — lint script + fixture tests (Tasks 13–19, TDD)

### Task 13: Add scripts/check-superpowers-plugin.mjs (TDD: helper first, fixtures next, then test)

**Files:**

- Create: `scripts/check-superpowers-plugin.mjs`
- Create: `scripts/__tests__/__fixtures__/fixture-original-only.json`
- Create: `scripts/__tests__/__fixtures__/fixture-fork-only.json`
- Create: `scripts/__tests__/__fixtures__/fixture-both.json`
- Create: `scripts/__tests__/check-superpowers-plugin.spec.ts`

- [ ] **Step 1: Write the three fixture files**

`scripts/__tests__/__fixtures__/fixture-original-only.json`:

```json
{
  "version": 2,
  "plugins": {
    "superpowers@claude-plugins-official": [{ "scope": "user", "version": "5.1.0" }]
  }
}
```

`scripts/__tests__/__fixtures__/fixture-fork-only.json`:

```json
{
  "version": 2,
  "plugins": {
    "superpowers-extended-cc@superpowers-extended-cc-marketplace": [
      { "scope": "user", "version": "5.2.8" }
    ]
  }
}
```

`scripts/__tests__/__fixtures__/fixture-both.json`:

```json
{
  "version": 2,
  "plugins": {
    "superpowers@claude-plugins-official": [{ "scope": "user", "version": "5.1.0" }],
    "superpowers-extended-cc@superpowers-extended-cc-marketplace": [
      { "scope": "user", "version": "5.2.8" }
    ]
  }
}
```

- [ ] **Step 2: Write the failing test**

`scripts/__tests__/check-superpowers-plugin.spec.ts`:

```ts
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SCRIPT = join(process.cwd(), "scripts/check-superpowers-plugin.mjs");
const FIX = join(process.cwd(), "scripts/__tests__/__fixtures__");

function run(fixtureFile: string) {
  const r = spawnSync("node", [SCRIPT], {
    env: { ...process.env, SUPERPOWERS_INSTALLED_PLUGINS_JSON: join(FIX, fixtureFile) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  return {
    status: r.status ?? 1,
    out: JSON.parse(r.stdout.toString() || "null") as { status: string; message: string } | null,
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
```

- [ ] **Step 3: Run the test — it fails (script does not exist)**

```bash
npm test -- check-superpowers-plugin.spec
```

Expected: `Cannot find module '.../check-superpowers-plugin.mjs'` or all 4 tests fail.

- [ ] **Step 4: Write the helper script**

`scripts/check-superpowers-plugin.mjs`:

```js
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
```

- [ ] **Step 5: Run the test — passes**

```bash
npm test -- check-superpowers-plugin.spec
```

Expected: `Tests: 4 passed`.

- [ ] **Step 6: Run live (no env override) — should also pass**

```bash
node scripts/check-superpowers-plugin.mjs && echo "live: PASS"
```

Expected: `{"status":"ok","message":"..."}live: PASS`.

- [ ] **Step 7: Commit**

```bash
git add scripts/check-superpowers-plugin.mjs scripts/__tests__/check-superpowers-plugin.spec.ts scripts/__tests__/__fixtures__/
git commit -m "feat(scripts): add check-superpowers-plugin.mjs helper + 4-fixture spec"
```

---

### Task 14: Add scripts/check-template-integrity.mjs (TDD)

**Files:**

- Create: `scripts/check-template-integrity.mjs`
- Create: `scripts/__tests__/check-template-integrity.spec.ts`
- Create: `scripts/__tests__/__fixtures__/integrity/deterministic-skill.md`
- Create: `scripts/__tests__/__fixtures__/integrity/soft-probe-skill.md`
- Create: `scripts/__tests__/__fixtures__/integrity/allowlisted-skill.md`

The script's contract:

- Walks paths passed via `argv` (default: `.claude/skills/*/SKILL.md` + `.claude/agents/*.md`).
- Soft-probe phrases (case-insensitive, word-boundary): `verify`, `ensure`, `make sure`, `check that`, `the harness`, `the model knows`, `infer from`, `should be`, `appears to`, `approximately`, `roughly`, `probe`.
- A line containing one of these phrases is OK if EITHER:
  - the same line has an inline backtick command (`` `cmd` ``) OR
  - the line is inside a fenced bash block (` ```bash ` … ` ``` `) OR
  - the line ends with the marker `<!-- soft-probe-ok: <reason> -->` (`<reason>` non-empty).
- Otherwise: print `path:line:col reason` and increment violation count.
- Exit 0 if violations == 0, exit 1 otherwise.

- [ ] **Step 1: Write the three fixture files**

`scripts/__tests__/__fixtures__/integrity/deterministic-skill.md`:

````markdown
---
name: deterministic-fixture
description: All checks are deterministic.
---

# Fixture

Run this command to verify the file exists:

```bash
test -f /etc/hostname && echo PASS
```
````

````

`scripts/__tests__/__fixtures__/integrity/soft-probe-skill.md`:

```markdown
---
name: soft-probe-fixture
description: This SKILL contains an unallowlisted soft probe.
---

# Fixture

Verify the plugin is installed and the harness reports availability.
````

`scripts/__tests__/__fixtures__/integrity/allowlisted-skill.md`:

```markdown
---
name: allowlisted-fixture
description: Soft probe is intentional and marked.
---

# Fixture

Verify the user's free-text reply is approval. <!-- soft-probe-ok: tokenizing free-text replies requires LLM judgment -->
```

- [ ] **Step 2: Write the failing test**

`scripts/__tests__/check-template-integrity.spec.ts`:

```ts
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SCRIPT = join(process.cwd(), "scripts/check-template-integrity.mjs");
const FIX = join(process.cwd(), "scripts/__tests__/__fixtures__/integrity");

function run(file: string) {
  const r = spawnSync("node", [SCRIPT, join(FIX, file)], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  return { status: r.status ?? 1, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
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
});
```

- [ ] **Step 3: Run — fails (script missing)**

```bash
npm test -- check-template-integrity.spec
```

Expected: module-not-found.

- [ ] **Step 4: Write the script**

`scripts/check-template-integrity.mjs`:

````js
#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SOFT_PROBE_PHRASES = [
  /\bverify\b/i,
  /\bensure\b/i,
  /\bmake sure\b/i,
  /\bcheck that\b/i,
  /\bthe harness\b/i,
  /\bthe model knows\b/i,
  /\binfer from\b/i,
  /\bshould be\b/i,
  /\bappears to\b/i,
  /\bapproximately\b/i,
  /\broughly\b/i,
  /\bprobe\b/i,
];

const ALLOWLIST_RE = /<!--\s*soft-probe-ok:\s*\S.*?\s*-->/;
const INLINE_CMD_RE = /`[^`\n]+`/;

function defaultRoots() {
  const roots = [];
  const skillsDir = ".claude/skills";
  const agentsDir = ".claude/agents";
  if (safeStat(skillsDir)?.isDirectory()) {
    for (const d of readdirSync(skillsDir)) {
      const p = join(skillsDir, d, "SKILL.md");
      if (safeStat(p)?.isFile()) roots.push(p);
    }
  }
  if (safeStat(agentsDir)?.isDirectory()) {
    for (const f of readdirSync(agentsDir)) {
      if (f.endsWith(".md")) roots.push(join(agentsDir, f));
    }
  }
  return roots;
}

function safeStat(p) {
  try {
    return statSync(p);
  } catch {
    return null;
  }
}

function checkFile(path) {
  const violations = [];
  const text = readFileSync(path, "utf8");
  const lines = text.split("\n");
  let inFenced = false;
  let fenceLang = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^```(\w+)?/);
    if (fenceMatch) {
      if (!inFenced) {
        inFenced = true;
        fenceLang = fenceMatch[1] ?? "";
      } else {
        inFenced = false;
        fenceLang = null;
      }
      continue;
    }
    if (inFenced) continue;
    for (const phrase of SOFT_PROBE_PHRASES) {
      const m = line.match(phrase);
      if (!m) continue;
      const allowlisted = ALLOWLIST_RE.test(line);
      const inlineCmd = INLINE_CMD_RE.test(line);
      if (allowlisted || inlineCmd) continue;
      violations.push({
        path,
        line: i + 1,
        col: (m.index ?? 0) + 1,
        phrase: m[0],
      });
      break; // one violation per line is enough
    }
  }
  return violations;
}

const roots = process.argv.slice(2);
const targets = roots.length > 0 ? roots : defaultRoots();

let total = 0;
for (const t of targets) {
  const stat = safeStat(t);
  if (!stat) continue;
  if (stat.isDirectory()) continue; // walk explicit files only
  const v = checkFile(t);
  for (const x of v) {
    process.stderr.write(
      `${x.path}:${x.line}:${x.col} soft-probe phrase "${x.phrase}" without command or soft-probe-ok marker\n`,
    );
    total++;
  }
}

if (total > 0) {
  process.stderr.write(
    `\n${total} unallowlisted soft probe(s). Fix the line or add: <!-- soft-probe-ok: <reason> -->\n`,
  );
  process.exit(1);
}
process.stdout.write("template integrity: OK\n");
````

- [ ] **Step 5: Run the test — passes**

```bash
npm test -- check-template-integrity.spec
```

Expected: 3 tests pass.

- [ ] **Step 6: Run against the real `.claude/` (after PR 1 + PR 2 land)**

```bash
node scripts/check-template-integrity.mjs
```

Expected: `template integrity: OK` AND exit 0. If non-zero — there's a soft probe we missed; fix or allowlist before continuing.

- [ ] **Step 7: Commit**

```bash
git add scripts/check-template-integrity.mjs scripts/__tests__/check-template-integrity.spec.ts scripts/__tests__/__fixtures__/integrity/
git commit -m "feat(scripts): add check-template-integrity.mjs (stdlib-only) + 3-fixture spec"
```

---

### Task 15: Wire integrity script into lint-staged

**Files:**

- Modify: `lint-staged.config.js`

- [ ] **Step 1: Read current lint-staged.config.js**

```bash
cat lint-staged.config.js
```

- [ ] **Step 2: Add a glob that runs the integrity check on `.claude/**/\*.md`\*\*

Insert into the exported config object an entry:

```js
".claude/**/*.md": [() => "node scripts/check-template-integrity.mjs"],
```

(The function form ignores file args and runs project-wide once per commit, like the existing tsc/gitleaks function entries.)

- [ ] **Step 3: Verify**

```bash
node -e "import('./lint-staged.config.js').then(m => console.log(JSON.stringify(Object.keys(m.default), null, 2)))"
```

Expected: array includes `".claude/**/*.md"`.

- [ ] **Step 4: Smoke (introduce a soft probe in a temp test fixture, stage, attempt commit, expect block)**

```bash
echo "Verify the thing." >> .claude/skills/dwelly-bigquery/SKILL.md
git add .claude/skills/dwelly-bigquery/SKILL.md
git commit -m "smoke: should be blocked" 2>&1 | tail -5  # MUST fail
git restore --staged .claude/skills/dwelly-bigquery/SKILL.md
git checkout -- .claude/skills/dwelly-bigquery/SKILL.md
```

Expected: commit fails; restore returns the file to clean.

- [ ] **Step 5: Commit the lint-staged change itself**

```bash
git add lint-staged.config.js
git commit -m "chore(lint-staged): run check-template-integrity.mjs on staged .claude/**/*.md"
```

---

### Task 16: Wire integrity script into pre-push

**Files:**

- Modify: `.husky/pre-push`

- [ ] **Step 1: Read current pre-push**

```bash
cat .husky/pre-push
```

- [ ] **Step 2: Append the integrity check before the gitleaks line**

Edit `.husky/pre-push` to insert this block immediately after the `set -e` line:

```bash
echo "==> template integrity"
node scripts/check-template-integrity.mjs || { echo "template integrity check failed"; exit 1; }
```

- [ ] **Step 3: Verify**

```bash
grep "template integrity" .husky/pre-push
```

Expected: 2 lines.

- [ ] **Step 4: Run pre-push manually against current state**

```bash
sh .husky/pre-push
```

Expected: prints `==> template integrity` then `template integrity: OK`, then proceeds through other checks. Final output `==> pre-push OK`.

- [ ] **Step 5: Commit**

```bash
git add .husky/pre-push
git commit -m "chore(husky): pre-push runs template-integrity before tests/audit/gitleaks"
```

---

### Task 17: Run integrity check end-to-end + clean up any newly surfaced findings

**Files:**

- Modify: any file the integrity script flags after Tasks 14–16 land

The brief explicitly says: "After section C lands, run `node scripts/check-template-integrity.mjs` against the repo. It MUST find more soft probes than just the bootstrap one — that's the point." This is the cleanup step.

- [ ] **Step 1: Run the script**

```bash
node scripts/check-template-integrity.mjs
```

Capture all stderr findings.

- [ ] **Step 2: Triage each finding**

For each finding `path:line:col phrase`:

- Read the line in context.
- Decide: replace with deterministic shell command OR add `<!-- soft-probe-ok: <reason> -->`.
- Apply.

- [ ] **Step 3: Re-run until exit 0**

```bash
node scripts/check-template-integrity.mjs && echo CLEAN
```

Expected: `template integrity: OK\nCLEAN`.

- [ ] **Step 4: Commit triage**

```bash
git add .claude/
git commit -m "fix(audit): clean remaining soft probes surfaced by template-integrity script"
```

(If no changes needed — skip the commit; the script already passed.)

---

### Task 18: Bootstrap agent calls helper instead of inline grep

**Files:**

- Modify: `.claude/agents/dwelly-bootstrap.md` (verify Task 2 already updated this; if not, do it now)

- [ ] **Step 1: Verify**

```bash
grep "node scripts/check-superpowers-plugin.mjs" .claude/agents/dwelly-bootstrap.md
```

Expected: at least 1 hit. If 0 — Task 2 needs re-application.

- [ ] **Step 2: Same check on builder + reviewer**

```bash
grep -l "node scripts/check-superpowers-plugin.mjs" .claude/agents/dwelly-{builder,reviewer}.md
```

Expected: both files listed.

- [ ] **Step 3: No-op commit if everything's already in place; otherwise fix and commit.**

---

### PR 3 — open

- [ ] **Step PR3.1: Branch and push**

```bash
git checkout -b feat/integrity-lint
git push -u origin feat/integrity-lint
```

- [ ] **Step PR3.2: Open PR**

```bash
gh pr create --base main --head feat/integrity-lint \
  --title "feat: template-integrity lint + reusable plugin-check helper" \
  --body "Adds scripts/check-superpowers-plugin.mjs (Node, stdlib only) — used by bootstrap/builder/reviewer agents. Adds scripts/check-template-integrity.mjs that walks .claude/skills + .claude/agents, flags soft-probe phrases without an adjacent command or allowlist marker. Fixtures cover original-only / fork-only / both / deterministic / soft-probe / allowlisted. Wired into lint-staged (.claude/**/*.md glob) and .husky/pre-push (before gitleaks)."
```

- [ ] **Step PR3.3: ASK USER before merge**

---

# PR 4 — version bump and release (Tasks 19–20)

### Task 19: Bump package.json version 0.1.0 → 0.1.1; create CHANGELOG.md

**Files:**

- Modify: `package.json`
- Create: `CHANGELOG.md`

- [ ] **Step 1: Confirm current version**

```bash
node -p "require('./package.json').version"
```

Expected: `0.1.0`.

- [ ] **Step 2: Bump**

```bash
npm version --no-git-tag-version 0.1.1
```

Expected: writes `package.json` and `package-lock.json` with `0.1.1`.

- [ ] **Step 3: Create CHANGELOG.md**

```markdown
# Changelog

## 0.1.1 — 2026-05-06

### Fixed

- **Bootstrap plugin check** is now deterministic (`installed_plugins.json` two-grep) instead of LLM-introspected from the harness's available-skills list. The previous "soft probe" silently passed when the fork `superpowers-extended-cc:` was installed and the original `superpowers:` was not, in violation of the `CLAUDE.md` hard rule. Extracted into reusable `scripts/check-superpowers-plugin.mjs` with fixture tests.
- **gcloud auth** check no longer matches the column-header literal `ACTIVE` from `gcloud auth list`; uses `--filter='status:ACTIVE' --format='value(account)'` plus an ADC token check.
- **Configure-phase smoke** is no longer "user confirms they see the agencies table"; deterministic `curl` against `/trpc/agencies.list` + JSON-shape assertion.
- **Architect approve detection** requires exact-word match (`approve`, `approved`, `одобряю`, `ок`, `ok`); free-text "looks good"-style replies are treated as ambiguous → ask again.
- Builder, reviewer, deployer agents now have explicit pass/fail contracts on every gate step; user-judgment moments (rollback decision, approve interpretation) carry `<!-- soft-probe-ok: <reason> -->` markers.

### Added

- `scripts/check-template-integrity.mjs` — stdlib-only Node lint that walks `.claude/skills/*/SKILL.md` + `.claude/agents/*.md`, flags soft-probe phrases without an adjacent command or `<!-- soft-probe-ok -->` marker. Wired into `lint-staged` (.claude/\*_/_.md) and `.husky/pre-push`. Fixtures cover deterministic, soft-probe, and allowlisted SKILL.md cases.
- `CLAUDE.md` "Template-authoring rules" section documenting the bug class and the lint contract.

### Internal

- `scripts/__tests__/__fixtures__/` populated for both new helpers.
- `lint-staged.config.js` — new glob.
- `.husky/pre-push` — integrity check before gitleaks.
```

- [ ] **Step 4: Verify**

```bash
node -p "require('./package.json').version"
test -f CHANGELOG.md && echo "CHANGELOG: present"
```

Expected: `0.1.1` then `CHANGELOG: present`.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json CHANGELOG.md
git commit -m "chore(release): 0.1.1 — deterministic plugin check + soft-probe lint + audit cleanup"
```

---

### Task 20: Tag v0.1.1 (LOCAL ONLY) — ASK USER BEFORE PUSHING

**Files:**

- Git: tag `v0.1.1`

- [ ] **Step 1: Verify branch is on main + up-to-date with PR3 merged**

```bash
git checkout main
git pull origin main
git log --oneline | head -5
```

Expected: HEAD is the bump commit from Task 19 (or its squash equivalent if the PR was squash-merged).

- [ ] **Step 2: Create the annotated tag locally**

```bash
git tag -a v0.1.1 -m "v0.1.1 — fix: deterministic plugin check + soft-probe lint

See CHANGELOG.md for details."
git tag -l v0.1.1
```

Expected: `v0.1.1` printed.

- [ ] **Step 3: STOP — do NOT push the tag yet**

ASK the user explicitly: "v0.1.1 tag created locally on main HEAD. Push tag to origin? (destructive on shared state — once pushed, you can't change what it points to without force-pushing.)"

- [ ] **Step 4: On user 'yes' — push tag**

```bash
git push origin v0.1.1
```

Expected: `[new tag] v0.1.1 -> v0.1.1`.

- [ ] **Step 5: Create GitHub Release (optional, after tag pushed)**

```bash
gh release create v0.1.1 \
  --repo Vibecoding-team/dwelly-vibe-starter \
  --title "v0.1.1 — deterministic plugin check + soft-probe lint" \
  --notes-file CHANGELOG.md
```

---

## Self-review

**1. Spec coverage — every brief section has tasks:**

| Brief section                                                                 | Plan tasks                                 |
| ----------------------------------------------------------------------------- | ------------------------------------------ |
| A — fix immediate bug (skill row + agent section)                             | Task 1, Task 2                             |
| B — systematic audit                                                          | Task 4, 5, 6, 7, 8, 9, 10, 11, 12, 12b, 17 |
| C — check-template-integrity.mjs script + smoke test + lint-staged + pre-push | Task 14, 15, 16, 17                        |
| D — fixture-based test for plugin check + reusable helper                     | Task 13, Task 18                           |
| E — document bug class in CLAUDE.md                                           | Task 3                                     |
| F — version bump + CHANGELOG + tag (ask user before push)                     | Task 19, Task 20                           |

PR boundaries: PR 1 = Tasks 1–3 (A + E). PR 2 = Tasks 4–12b (B). PR 3 = Tasks 13–18 (C + D). PR 4 = Tasks 19–20 (F). ✓

**2. Placeholder scan — no TBD/TODO. Every code step has full code or full command. ✓**

**3. Type/name consistency:**

- `scripts/check-superpowers-plugin.mjs` referenced by Task 13 (creation) and Tasks 2/8/9 (called from agents) and Task 18 (verify wired). Same path everywhere. ✓
- `scripts/check-template-integrity.mjs` referenced by Tasks 14, 15, 16, 17. Same path. ✓
- Status enum `ok | orig_missing | fork_present | both_problems` consistent between helper (Task 13 step 4) and test (Task 13 step 2). ✓
- `<!-- soft-probe-ok: <reason> -->` marker consistent everywhere (Tasks 5, 7, 9, 11, 12b, 14, 17). ✓

**4. Hard-constraint coverage:**

- "Never install or use superpowers-extended-cc": Task 13 helper actively detects and exits 1 when fork present. ✓
- "Never weaken a check to make a test pass": each task replaces a soft check with a STRONGER deterministic one. ✓
- "Never silently remove a check": no removed checks; reframed only. ✓
- "Never bypass hooks with --no-verify": no use anywhere in plan. ✓
- "Ask user before destructive ops": Task 20 step 3 explicit gate before tag push. PR1/PR2/PR3 each ask before merge. ✓

End of plan.
