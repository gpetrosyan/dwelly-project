# .dwelly/

Runtime state of the wizard. **Committed to git on purpose**: the whole team shares progress and you can resume on a different machine.

- `state.yml` — current phase, bootstrap flags, deploy info. Read and updated by the `dwelly-wizard` skill and its subagents.
- `state-schema.json` — JSON-schema for `state.yml`. Validated on every wizard run.
- `tasks/` — per-task design docs from Phase 3 (Describe-task). Filename: `<task-id>.md`.
- `history/` — completed task records (one file per shipped task).

Don't edit `state.yml` by hand unless something is wrong; instead say "the state seems off" in Claude Code, and the wizard will reconcile.
