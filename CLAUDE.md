# CLAUDE.md

This file orients any AI agent (Claude Code, subagents, etc.) working in this repo. Read it first.

## What this is

A Dwelly Vibe Starter — Node 24 + TypeScript + Fastify + tRPC + Drizzle + Postgres 18 + React + Vite + Tailwind, deployed to a single Google Cloud Run service. Demo content: BigQuery `agencies` read + Dwelly external API `prioritize` write + local `audit_log` table.

The user is non-technical (PM / operations manager). They drive the app via the `dwelly-wizard` skill, which dispatches to subagents per phase.

## Stack

(See spec `docs/superpowers/specs/2026-05-04-dwelly-vibe-starter-design.md` §3 for versions.)

## Layers (server side)

```
src/server/trpc/routers  →  src/server/usecases  →  src/server/adapters  →  src/server/db | src/shared
```

**Import rules** — enforced by review:

- `adapters/` cannot import from `trpc/`, `usecases/`, or other adapters.
- `trpc/routers/` cannot import from each other.
- `usecases/` cannot import from `trpc/`.
- All cross-layer dependencies pass through constructors. The only place adapters/db are instantiated is `src/server/index.ts`.

## Skill index

| Skill                  | When to use                                                                       |
| ---------------------- | --------------------------------------------------------------------------------- |
| `dwelly-wizard`        | Auto-invoked every conversation. Reads `.dwelly/state.yml`, dispatches subagents. |
| `dwelly-bootstrap`     | Phase 1 helper — tool checks, install commands.                                   |
| `dwelly-configure`     | Phase 2 helper — `.env` + GCP bootstrap + smoke.                                  |
| `dwelly-deploy`        | Phase 6 helper — Cloud Build, smoke, rollback.                                    |
| `dwelly-bigquery`      | Adding a new BigQuery query.                                                      |
| `dwelly-trpc`          | Adding a tRPC procedure.                                                          |
| `dwelly-drizzle`       | Adding a Drizzle table or column.                                                 |
| `dwelly-react`         | Adding a React page or component.                                                 |
| `architecture`         | Deciding which layer code lives in.                                               |
| `code-quality`         | Universal naming/size/comments rules.                                             |
| `testing`              | Test structure, mocking, coverage.                                                |
| `frontend-conventions` | TS/React/Tailwind/a11y rules.                                                     |

## Wizard reference

`docs/wizard-phases.md` documents the 7 phases. State is in `.dwelly/state.yml`.

## Gates

- **Pre-commit** (`.husky/pre-commit`): eslint --fix, prettier --write, jest --findRelatedTests, tsc --noEmit, gitleaks --staged.
- **Pre-push** (`.husky/pre-push`): full tests + coverage + npm audit + gitleaks.
- **Pre-deploy** (Phase 5, `dwelly-reviewer`): all of pre-push + secrets:check + drizzle-kit check + `/security-review` + (optional) aikido scan. Cannot be bypassed.

## Required plugin

The `superpowers` plugin from the official `claude-plugins-official` marketplace is required and listed in `.claude/settings.json` `enabledPlugins`. Subagents `dwelly-builder` and `dwelly-reviewer` invoke its skills directly:

- `superpowers:test-driven-development` — used by `dwelly-builder` for every code-producing unit.
- `superpowers:requesting-code-review` — used by `dwelly-reviewer` during Phase 5.
- `superpowers:subagent-driven-development` / `superpowers:executing-plans` — used by the implementer when working from the implementation plan.

If the plugin is missing, `dwelly-bootstrap` blocks Phase 1 until `/plugin install superpowers@claude-plugins-official` is run and the session is restarted.

## Template-authoring rules

Every verification step in a SKILL.md or agent .md file MUST be backed by a deterministic shell command with an explicit success criterion (exit code or grep pattern). Soft probes — phrases like "verify the plugin is enabled", "check that Docker is running", "the harness reports", "the model knows", "infer from", "should be", "appears to" — are forbidden: the LLM will improvise and silently get it wrong (concrete example: an agent saw `superpowers-extended-cc:` skills and concluded `superpowers:` was installed).

If a check truly requires LLM judgment (e.g., interpreting the user's free-text reply as approval-vs-change-request), mark it `<!-- soft-probe-ok: <reason> -->` on the same line. The marker is part of the contract: it documents that the soft-ness is intentional and what the human-judgment grounds are.

The `scripts/check-template-integrity.mjs` script enforces this on `git commit` (lint-staged) and `git push` (pre-push hook). It walks `.claude/skills/*/SKILL.md` + `.claude/agents/*.md`, flags lines containing soft-probe phrases without a fenced bash block or inline backtick command nearby, and respects the allowlist marker.

## Hard rules

- **Never commit secrets.** Tokens go to Secret Manager, paths/URLs go to `.env`. `gitleaks` blocks at commit.
- **Never bypass the wizard.** No phase skipping. No `--no-verify` on hooks.
- **Never import `dwelly-api`, `bigquery`, or `db` from `src/client/`.** ESLint enforces.
- **Never edit `.dwelly/state.yml` by hand.** Subagents own it.
- **Never delete tests to make them pass.** Add tests, don't subtract.
- **Never reference the `superpowers-extended-cc` fork.** Use `superpowers:` prefix only — the official plugin is the contract.
- **Demo routes (`agencies`, `prioritize`) are replaceable by the user but never silently removed.** First Phase 3 asks: keep, remove, or extend.
