---
name: dwelly-trpc
description: Use when adding a tRPC procedure (query or mutation) — defines the layout, zod input/output, error handling, and test pattern.
---

# tRPC — adding a procedure

## Layout

- One file per logical sub-router under `src/server/trpc/routers/`.
- Mount in `src/server/trpc/router.ts` `appRouter`.
- Always declare `.input(zod)` even if input is empty (use `z.object({})`).

## Query vs Mutation

- **Query**: read-only. Use `.query()`.
- **Mutation**: any state change (DB write, external API call). Use `.mutation()`. Always log to `audit_log` if the change is user-visible.

## Pattern

```ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { TRPCError } from "@trpc/server";
import { auditLog } from "../../db/schema.js";

const FooInput = z.object({ id: z.number() });

export const fooRouter = router({
  doThing: publicProcedure.input(FooInput).mutation(async ({ ctx, input }) => {
    try {
      const result = await ctx.dwellyApi.someMethod(input);
      await ctx.db
        .insert(auditLog)
        .values({ actor: "system", action: "foo.doThing", payload: input });
      return result;
    } catch (e) {
      throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message, cause: e });
    }
  }),
});
```

## Test pattern

Use `appRouter.createCaller(mockedCtx)`. Mock the adapter, assert it was called with expected args, assert audit_log insert.

## Rules

- **No** raw `fetch` inside routers — go through an adapter.
- **No** business logic > 30 lines in a router — extract into a usecase function under `src/server/usecases/` (create the folder when needed).
- **Always** wrap external errors in `TRPCError` so the client gets a typed error.
