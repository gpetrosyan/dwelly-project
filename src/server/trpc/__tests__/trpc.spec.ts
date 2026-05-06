import { appRouter } from "../router.js";
import type { TrpcContext } from "../context.js";

describe("appRouter", () => {
  it("health returns ok:true", async () => {
    const ctx = {} as TrpcContext;
    const caller = appRouter.createCaller(ctx);
    expect(await caller.health()).toEqual({ ok: true });
  });
});
