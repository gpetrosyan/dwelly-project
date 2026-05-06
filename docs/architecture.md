# Architecture

## Topology

```
Browser ──HTTPS──► Cloud Run service "dwelly-vibe-app"
                    └── Fastify (port $PORT)
                         ├── /trpc/*           ──► tRPC router
                         │                          ├── BigQuery (read)
                         │                          ├── Dwelly API client (scoped writes)
                         │                          └── Drizzle ORM ──► Cloud SQL Postgres 18
                         └── /*                  ──► static assets (vite-built React)
```

Single Cloud Run service. Cloud SQL Postgres 18 attached via Cloud SQL Auth Proxy. Dwelly API token from Secret Manager.

## Server layers

```
src/server/trpc/routers  →  src/server/usecases  →  src/server/adapters  →  src/server/db | src/shared
```

- **`db/`** — Drizzle schema and pool. No business context.
- **`adapters/`** — Bridges to external systems (BigQuery, Dwelly API). One subfolder per system.
- **`usecases/`** — End-to-end business workflows. Created lazily — small projects skip until a router exceeds 30 lines of logic.
- **`trpc/routers/`** — Thin orchestration. zod input → adapter call → typed return.

## Import rules

- `adapters/` cannot import from `trpc/`, `usecases/`, or other adapters.
- `trpc/routers/` cannot import from each other.
- `usecases/` cannot import from `trpc/`.
- Cross-layer deps via constructor only.
- The only instantiation point is `src/server/index.ts`.

## Example data flow — "mark agency as priority"

1. User clicks "Set priority" in `/agencies` UI.
2. React calls `trpc.prioritize.set.useMutation()` → POST `/trpc/prioritize.set`.
3. Fastify routes to tRPC `prioritizeRouter.set` handler.
4. Handler calls `ctx.dwellyApi.prioritizeAgency({ agencyId, priority })` → external Dwelly API.
5. On success, handler calls `ctx.db.insert(auditLog).values({ actor, action, payload })`.
6. Returns `{ ok: true }` to client.
7. TanStack Query invalidates `agencies.list` query → table refetches.

## Frontend

- Vite + React 19, Tailwind 4 utility-first, no custom CSS.
- `react-router-dom` for client routing.
- `trpc.<route>.useQuery / useMutation` — never raw `fetch`.

## Gates

- **Pre-commit**: eslint, prettier, tsc, jest --findRelatedTests, gitleaks-staged.
- **Pre-push**: full test suite + coverage 80% + npm audit + full gitleaks.
- **Pre-deploy** (Phase 5 reviewer): all of pre-push + secrets-leak check on built bundle + drizzle-kit check + security-review skill on diff.
