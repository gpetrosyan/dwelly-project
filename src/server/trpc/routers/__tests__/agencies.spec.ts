import { agenciesRouter } from "../agencies.js";
import type { TrpcContext } from "../../context.js";

describe("agencies router", () => {
  const sample = [
    {
      id: 1,
      name: "A",
      city: "Riga",
      website: null,
      address: null,
      logoUrl: null,
      createdAt: new Date("2026-01-01"),
    },
  ];

  function makeCtx(): TrpcContext {
    return {
      bigquery: { runQuery: jest.fn().mockResolvedValue(sample) } as never,
      dwellyApi: {} as never,
      db: {} as never,
      dataset: "datamarts",
    };
  }

  it("returns rows from bigquery", async () => {
    const ctx = makeCtx();
    const caller = agenciesRouter.createCaller(ctx);
    const out = await caller.list();
    expect(out).toEqual(sample);
  });

  it("queries the configured dataset", async () => {
    const ctx = makeCtx();
    const caller = agenciesRouter.createCaller(ctx);
    await caller.list();
    const calls = (ctx.bigquery.runQuery as jest.MockedFunction<typeof ctx.bigquery.runQuery>).mock
      .calls;
    const firstCall = calls[0];
    if (!firstCall) throw new Error("no call");
    const sql = firstCall[0];
    expect(sql).toMatch(/FROM\s+datamarts\.agencies/i);
  });
});
