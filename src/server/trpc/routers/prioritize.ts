import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { auditLog } from "../../db/schema.js";

const Input = z.object({
  agencyId: z.number().int().positive(),
  priority: z.number().int().min(0).max(10),
});

export const prioritizeRouter = router({
  set: publicProcedure.input(Input).mutation(async ({ ctx, input }) => {
    await ctx.dwellyApi.prioritizeAgency(input);
    await ctx.db.insert(auditLog).values({
      actor: "system",
      action: "agency.prioritize",
      payload: input,
    });
    return { ok: true };
  }),
});
