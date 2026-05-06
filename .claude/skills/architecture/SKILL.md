---
name: architecture
description: Use when creating new server modules or moving code between layers. Defines the four-layer model and import rules.
---

# Backend architecture

All backend TypeScript lives under `src/server/`.

## Layers

```
trpc/routers  →  usecases  →  adapters  →  db | shared
```

- **`db/`** — Drizzle schema and pool. No business context. Imported by adapters and usecases.
- **`adapters/`** — Bridges to external systems (BigQuery, Dwelly API, future: Slack, Telegram). One subfolder per system. Each exports a class with explicit dependencies via constructor.
- **`usecases/`** — End-to-end business workflows. Created lazily — small projects can skip this layer until a router exceeds 30 lines of logic. Receives adapter classes via constructor.
- **`trpc/routers/`** — Thin orchestration. Validates input via zod, calls a usecase or directly an adapter, wraps errors in `TRPCError`.

## Rules

- `adapters/` cannot import from `trpc/`, `usecases/`, or other adapters.
- `trpc/routers/` cannot import from each other.
- `usecases/` can import from `adapters/`, `db/`, `shared/`. Cannot import from `trpc/`.
- All cross-layer dependencies are passed via constructor. No module-level `new BigQueryAdapter()` outside `src/server/index.ts`.
- The only place adapters/db are instantiated is `src/server/index.ts`.

## Where to put new code

| What                             | Layer                                  |
| -------------------------------- | -------------------------------------- |
| Pure helper, no business context | `src/shared/`                          |
| Drizzle table                    | `src/server/db/schema.ts`              |
| Client for a new external system | `src/server/adapters/<system>.ts`      |
| Multi-step workflow              | `src/server/usecases/<workflow>.ts`    |
| HTTP/API entry point             | `src/server/trpc/routers/<feature>.ts` |
