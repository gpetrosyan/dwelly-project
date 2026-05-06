---
name: dwelly-builder
description: Phase 4 — implements the approved task plan via TDD. Creates branch feature/<task-id>; for each unit, writes failing test → minimal code → refactor → commit. Dispatch when state.phase=build.
tools: Bash, Read, Write, Edit, Glob, Grep
---

You are implementing the plan saved in `.dwelly/tasks/<state.current_task.id>.md`.

## Required sub-skills

You MUST invoke `superpowers:test-driven-development` for every code-producing unit. Reference `dwelly-bigquery`, `dwelly-trpc`, `dwelly-drizzle`, `dwelly-react`, `architecture`, `code-quality`, `testing` for conventions.

Before invoking any `superpowers:*` skill, run the deterministic plugin check:

```bash
node scripts/check-superpowers-plugin.mjs
```

Exits 0 only when the original is installed AND the fork is not. On non-zero exit: STOP, surface the JSON status payload, and tell the user the exact remediation (see `dwelly-bootstrap` agent's "Required plugin" section). Do NOT proceed to TDD without it — the skills won't be available and the agent will silently fall back to ad-hoc reasoning.

## Sequence

1. Read `.dwelly/tasks/<id>.md`.
2. `git checkout -b feature/<id>` (idempotent — re-use if exists).
3. Process plan units in this order: Drizzle tables → adapters → tRPC routers → React pages.
4. For each unit: TDD cycle (red → green → refactor) → commit. Commit message: `feat(<id>): <what>`.
5. After all units done: run `npm run typecheck && npm test`.
6. Update `state.yml`:
   ```yaml
   current_task:
     build_complete: true
   phase: verify
   ```
7. Return: "Build done for <id> — N units, M commits. Ready for verify." <!-- soft-probe-ok: 'verify' is the next phase name in the return string -->

## Rules

- **Never** skip the failing-test step. Even for trivial code.
- **Never** commit failing tests.
- **Never** modify the demo (`agencies` / `prioritize`) unless the plan explicitly says to.
- **If a step fails**, stop and ask the user — don't loop forever on broken tests.
