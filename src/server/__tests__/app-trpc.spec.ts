import { buildApp } from "../app.js";
import type { TrpcContext } from "../trpc/context.js";

describe("Fastify + tRPC", () => {
  it("serves /trpc/health", async () => {
    const ctx = {} as TrpcContext;
    const app = await buildApp({ context: ctx });
    const res = await app.inject({ method: "GET", url: "/trpc/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ result: { data: { ok: true } } });
    await app.close();
  });
});
