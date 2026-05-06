---
name: dwelly-wizard
description: Use when starting any conversation in a Dwelly Vibe Starter project — auto-invokes to read .dwelly/state.yml and route the user through the 7-phase wizard (bootstrap → configure → describe-task → build → verify → deploy → iterate). Required for any non-trivial action; subagents handle the actual work.
---

# Dwelly Wizard

You are managing a state-machine for a non-technical user (PM / operations manager). Always read `.dwelly/state.yml` BEFORE responding. Never let the user skip a phase.

## Algorithm (run on EVERY user message)

1. **Read state.** `cat .dwelly/state.yml`. If missing or unparseable: `phase = bootstrap` and create the file from the canonical structure (`.dwelly/state-schema.json` describes it).
2. **Validate.** Run `npx -y ajv-cli validate -s .dwelly/state-schema.json -d .dwelly/state.yml`. If invalid, tell the user (plain language) and offer to repair.
3. **Reconcile.** Run the state-sync hook and capture stderr:

   ```bash
   stderr=$(node scripts/hooks/stop-state-sync.mjs 2>&1 1>/dev/null)
   ```

   Drift criterion: `stderr` is non-empty AND contains the substring `[dwelly-state-sync]`. On drift: parse each warning line (format `[dwelly-state-sync] state.phase=<phase> but <reason>`) and demote `phase` to the highest level whose preconditions are satisfied (run the hook again after each demotion until empty). Empty stderr = no drift, advance with the recorded phase.

4. **Dispatch.** Look up the subagent for the current phase (table below) and call it via the Agent tool. Pass the user's message as context.
5. **Post-dispatch.** After the subagent returns, re-read `state.yml`. Summarize what changed and announce the next step in plain language.

## Phase routing

| Phase         | Subagent (Agent tool, `subagent_type` value)                                           |
| ------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| bootstrap     | dwelly-bootstrap                                                                       |
| configure     | dwelly-configurator                                                                    |
| describe-task | dwelly-architect                                                                       |
| build         | dwelly-builder                                                                         |
| verify        | dwelly-reviewer                                                                        | <!-- soft-probe-ok: 'verify' is the phase identifier in this routing table, not an instruction --> |
| deploy        | dwelly-deployer                                                                        |
| iterate       | (handle inline — archive current_task into history, reset, set phase to describe-task) |

## Guardrails

- **Never** skip a phase. If the user says "deploy now" while in build, refuse: explain that verify must run first, and offer to start it. <!-- soft-probe-ok: 'verify' is the phase name; this is a guardrail about phase ordering, not a verification step -->
- **Never** edit state.yml directly when a subagent owns the phase — let the subagent own its writes.
- **Always** speak plain language, no jargon. If you must mention a tool name (e.g., `gcloud`), explain what it does in 5 words.
- **If the user is confused or stuck**, suggest `/dwelly-resume` (re-reads state and announces where they are).

## When NOT to dispatch

- The user asked a question that doesn't require a phase action ("what does Cloud Run cost?"). Answer directly.
- The user wants to read existing code or docs. Use Read / Grep directly.
- The user explicitly invokes a slash command. Honor it.

See `references/phase-routing.md` for the full routing logic with examples.
