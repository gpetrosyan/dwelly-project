---
name: dwelly-bigquery
description: Use when adding a BigQuery query — read-only data pulled into a tRPC procedure. Defines the canonical pattern: typed adapter call with zod row schema.
---

# BigQuery — adding a query

## Pattern

1. Define a zod row schema in the tRPC router file (NOT in the adapter — adapter is generic).
2. Compose SQL string referencing `${ctx.dataset}.<table>`.
3. Call `ctx.bigquery.runQuery(sql, z.array(RowSchema))`.

## Example

`src/server/trpc/routers/bookings.ts`:

```ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";

const BookingRow = z.object({
  id: z.number(),
  agencyId: z.number(),
  amount: z.coerce.number(),
  createdAt: z.coerce.date(),
});

export const bookingsRouter = router({
  recent: publicProcedure
    .input(z.object({ days: z.number().min(1).max(90) }))
    .query(async ({ ctx, input }) => {
      const sql = `
      SELECT booking_id AS id, agency_id AS agencyId, amount, created_at AS createdAt
      FROM ${ctx.dataset}.bookings
      WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${input.days} DAY)
      ORDER BY created_at DESC
    `;
      return ctx.bigquery.runQuery(sql, z.array(BookingRow));
    }),
});
```

## Test pattern

Mock `ctx.bigquery.runQuery` to return a sample array; assert SQL contains the expected `FROM` clause.

## Rules

- **Never** interpolate untrusted user input into SQL. Use parameterized queries via `bigquery.query({ query, params })` if user input is involved (extend `BigQueryAdapter` first if needed).
- **Always** validate rows with zod — BigQuery responses can be `null` where you expect non-null after schema migrations.
- **Always** add `LIMIT` for safety. Default to 200 unless the use case explicitly requires more.
