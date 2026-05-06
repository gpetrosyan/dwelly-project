import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";

const Agency = z.object({
  id: z.number(),
  name: z.string(),
  city: z.string().nullable(),
  website: z.string().nullable(),
  address: z.string().nullable(),
  logoUrl: z.string().nullable(),
  createdAt: z.coerce.date(),
});

export const agenciesRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    const sql = `
      SELECT
        agency_id AS id,
        agency_name AS name,
        city,
        website,
        address,
        logo_url AS logoUrl,
        created_at AS createdAt
      FROM ${ctx.dataset}.agencies
      ORDER BY created_at DESC
      LIMIT 200
    `;
    return ctx.bigquery.runQuery(sql, z.array(Agency));
  }),
});
