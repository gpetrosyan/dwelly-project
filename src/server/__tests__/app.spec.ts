import { buildApp } from "../app.js";

describe("Fastify app", () => {
  it("responds to /healthz", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/healthz" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true });
    await app.close();
  });

  it("returns 404 for unknown routes when no static yet", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/does-not-exist" });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});
