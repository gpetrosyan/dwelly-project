import { prioritizeRouter } from "../prioritize.js";
import type { TrpcContext } from "../../context.js";

interface CtxParts {
  ctx: TrpcContext;
  insertSpy: jest.Mock;
}

function makeCtx(): CtxParts {
  const insertValues = jest.fn().mockResolvedValue(undefined);
  const insertChain = { values: insertValues };
  const ctx: TrpcContext = {
    db: { insert: () => insertChain } as never,
    dwellyApi: {
      prioritizeAgency: jest.fn().mockResolvedValue({ ok: true, agencyId: 1, priority: 5 }),
    } as never,
    bigquery: {} as never,
    dataset: "datamarts",
  };
  return { ctx, insertSpy: insertValues };
}

describe("prioritize router", () => {
  it("calls dwelly api and writes audit_log on success", async () => {
    const { ctx, insertSpy } = makeCtx();
    const caller = prioritizeRouter.createCaller(ctx);
    const out = await caller.set({ agencyId: 1, priority: 5 });
    expect(out).toEqual({ ok: true });
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const dwellyMock = ctx.dwellyApi.prioritizeAgency as unknown as jest.Mock;
    expect(dwellyMock).toHaveBeenCalledWith({ agencyId: 1, priority: 5 });
    expect(insertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ actor: "system", action: "agency.prioritize" }),
    );
  });

  it("rejects priority out of range", async () => {
    const { ctx } = makeCtx();
    const caller = prioritizeRouter.createCaller(ctx);
    await expect(caller.set({ agencyId: 1, priority: 99 })).rejects.toThrow();
  });

  it("does not write audit_log when dwelly fails", async () => {
    const { ctx, insertSpy } = makeCtx();
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const dwellyMock = ctx.dwellyApi.prioritizeAgency as unknown as jest.Mock;
    dwellyMock.mockRejectedValue(new Error("boom"));
    const caller = prioritizeRouter.createCaller(ctx);
    await expect(caller.set({ agencyId: 1, priority: 5 })).rejects.toThrow("boom");
    expect(insertSpy).not.toHaveBeenCalled();
  });
});
