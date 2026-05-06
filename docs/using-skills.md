# Using Skills

## Invoking existing skills (user perspective)

Most skills auto-invoke based on context. You don't need to know names.

- Start a conversation in this repo → `dwelly-wizard` activates and reads `.dwelly/state.yml` to know what phase you're in.
- Add a new BigQuery query → builder consults `dwelly-bigquery` skill.
- Add a new tRPC procedure → builder consults `dwelly-trpc`.
- Run code review → invoke `/make-good` or `/security-review`.

## Available skills

| Skill                  | Purpose                                  |
| ---------------------- | ---------------------------------------- |
| `dwelly-wizard`        | Meta — routes the 7 phases.              |
| `dwelly-bootstrap`     | Phase 1 — tool/auth checks.              |
| `dwelly-configure`     | Phase 2 — `.env` + GCP setup + smoke.    |
| `dwelly-deploy`        | Phase 6 — Cloud Build watch + rollback.  |
| `dwelly-bigquery`      | How to add a BigQuery query.             |
| `dwelly-trpc`          | How to add a tRPC procedure.             |
| `dwelly-drizzle`       | How to add a Drizzle table.              |
| `dwelly-react`         | How to add a React page.                 |
| `architecture`         | Layer rules + where new code goes.       |
| `code-quality`         | Naming, file size, comments-only-on-why. |
| `testing`              | Jest patterns, AAA, factories.           |
| `frontend-conventions` | TS/React/Tailwind/a11y.                  |

## Adding a new skill

When to add: a recurring code/process pattern that agents need to apply consistently and that isn't covered by an existing skill.

Steps:

1. Create `.claude/skills/<name>/SKILL.md`.
2. Frontmatter (mandatory):
   ```markdown
   ---
   name: <name>
   description: <one-line description with trigger conditions>
   ---
   ```
3. Body: explain what the skill does, when to invoke, the canonical pattern (with code/example), rules and don'ts.
4. Optional: `references/` subfolder for longer reference material.
5. Update `CLAUDE.md` skill index.
6. Commit.

## Adding a slash command

Create `.claude/commands/<name>.md`. The body is the prompt the agent runs when the command is invoked. Mention any setup the user must do beforehand. Update `CLAUDE.md` if the command introduces new vocabulary.
