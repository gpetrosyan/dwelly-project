---
name: dwelly-drizzle
description: Use when adding a Drizzle table or column — defines schema layout, migration generation, type export, and test pattern.
---

# Drizzle — adding a table

## Pattern

1. Add table definition to `src/server/db/schema.ts`.
2. Export `$inferSelect` and `$inferInsert` types.
3. Run `npm run db:generate` to produce a migration in `src/server/db/migrations/`.
4. Commit BOTH `schema.ts` and the generated migration in the same commit.
5. Apply with `npm run db:migrate` against the dev DB to verify.

## Example

```ts
import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  agencyId: integer("agency_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  metadata: jsonb("metadata"),
});

export type BookingRow = typeof bookings.$inferSelect;
export type BookingInsert = typeof bookings.$inferInsert;
```

## Rules

- **Never** edit a generated migration by hand. If you need to change schema, modify `schema.ts` and generate a new migration.
- **Always** use `timestamp({ withTimezone: true })` — Postgres timestamps without TZ are a footgun.
- **Always** add a `NOT NULL` constraint unless the column is genuinely optional.
- **Never** drop a column in the same migration as a backfill — split into two migrations (add nullable → backfill → set NOT NULL → drop old).
