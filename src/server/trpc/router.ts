import { router, publicProcedure } from "./trpc.js";
import { agenciesRouter } from "./routers/agencies.js";
import { prioritizeRouter } from "./routers/prioritize.js";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true })),
  agencies: agenciesRouter,
  prioritize: prioritizeRouter,
});

export type AppRouter = typeof appRouter;
