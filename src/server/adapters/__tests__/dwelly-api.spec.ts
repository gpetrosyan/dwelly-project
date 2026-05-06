import { DwellyApiAdapter } from "../dwelly-api.js";

type FetchFn = typeof globalThis.fetch;
type FetchArgs = Parameters<FetchFn>;

const okResp = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

describe("DwellyApiAdapter", () => {
  it("prioritizeAgency: success", async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValue(okResp({ ok: true, agencyId: 42, priority: 9 }));
    const a = new DwellyApiAdapter({ baseUrl: "https://api.x", token: "T", fetch: fetchMock });
    const r = await a.prioritizeAgency({ agencyId: 42, priority: 9 });
    expect(r).toEqual({ ok: true, agencyId: 42, priority: 9 });
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("fetchMock was not called");
    expect(call[0]).toBe("https://api.x/agencies/42/priority");
    const init = call[1] ?? {};
    const headers = (init.headers ?? {}) as Record<string, string>;
    expect(headers["authorization"]).toBe("Bearer T");
  });

  it("retries on 500 up to 3 times then succeeds on 3rd", async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValueOnce(new Response("err", { status: 500 }))
      .mockResolvedValueOnce(new Response("err", { status: 500 }))
      .mockResolvedValueOnce(okResp({ ok: true, agencyId: 1, priority: 1 }));
    const a = new DwellyApiAdapter({
      baseUrl: "https://x",
      token: "T",
      fetch: fetchMock,
      retryDelayMs: 0,
    });
    await a.prioritizeAgency({ agencyId: 1, priority: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry on 4xx", async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValue(new Response("bad", { status: 400 }));
    const a = new DwellyApiAdapter({
      baseUrl: "https://x",
      token: "T",
      fetch: fetchMock,
      retryDelayMs: 0,
    });
    await expect(a.prioritizeAgency({ agencyId: 1, priority: 1 })).rejects.toThrow(/400/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws after 3 failed 5xx retries", async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValue(new Response("err", { status: 503 }));
    const a = new DwellyApiAdapter({
      baseUrl: "https://x",
      token: "T",
      fetch: fetchMock,
      retryDelayMs: 0,
    });
    await expect(a.prioritizeAgency({ agencyId: 1, priority: 1 })).rejects.toThrow(/503/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("never includes token in thrown error message", async () => {
    const fetchMock = jest
      .fn<Promise<Response>, FetchArgs>()
      .mockResolvedValue(new Response("server says no", { status: 400 }));
    const a = new DwellyApiAdapter({
      baseUrl: "https://x",
      token: "SECRET-TOKEN",
      fetch: fetchMock,
      retryDelayMs: 0,
    });
    try {
      await a.prioritizeAgency({ agencyId: 1, priority: 1 });
      throw new Error("should have thrown");
    } catch (e) {
      const msg = (e as Error).message;
      expect(msg).not.toContain("SECRET-TOKEN");
    }
  });
});
