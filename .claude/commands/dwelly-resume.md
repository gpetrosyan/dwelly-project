Reconcile `.dwelly/state.yml` with reality and resume the wizard.

1. Run `node scripts/hooks/stop-state-sync.mjs`. Read its stderr.
2. If drift: explain to user what's off, propose corrections, demote phase if confirmed.
3. After correction (or if no drift): announce current phase, dispatch the corresponding subagent (same as `dwelly-wizard` would).

Use this when:

- The user closes Claude Code mid-phase and reopens later.
- Files were edited outside Claude Code.
- `git pull` brought in changes from a teammate.
