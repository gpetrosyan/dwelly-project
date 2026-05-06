import { z } from "zod";

const PrioritizeResponse = z.object({
  ok: z.boolean(),
  agencyId: z.number(),
  priority: z.number(),
});
export type PrioritizeResponseT = z.infer<typeof PrioritizeResponse>;

interface Deps {
  baseUrl: string;
  token: string;
  fetch?: typeof globalThis.fetch;
  maxRetries?: number;
  retryDelayMs?: number;
}

export class DwellyApiAdapter {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly fetchFn: typeof globalThis.fetch;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;

  constructor(d: Deps) {
    this.baseUrl = d.baseUrl.replace(/\/$/, "");
    this.token = d.token;
    this.fetchFn = d.fetch ?? globalThis.fetch;
    this.maxRetries = d.maxRetries ?? 3;
    this.retryDelayMs = d.retryDelayMs ?? 250;
  }

  async prioritizeAgency(input: {
    agencyId: number;
    priority: number;
  }): Promise<PrioritizeResponseT> {
    const url = `${this.baseUrl}/agencies/${String(input.agencyId)}/priority`;
    return this.request(
      url,
      { method: "POST", body: JSON.stringify({ priority: input.priority }) },
      PrioritizeResponse,
    );
  }

  private async request<T>(url: string, init: RequestInit, schema: z.ZodType<T>): Promise<T> {
    let lastErr: Error | undefined;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      const res = await this.fetchFn(url, {
        ...init,
        headers: {
          ...(init.headers as Record<string, string> | undefined),
          authorization: `Bearer ${this.token}`,
          "content-type": "application/json",
        },
      });
      if (res.ok) {
        const json = (await res.json()) as unknown;
        return schema.parse(json);
      }
      if (res.status >= 400 && res.status < 500) {
        const body = await res.text();
        // Token is never included in error messages — only status and body
        throw new Error(`Dwelly API ${String(res.status)}: ${body}`);
      }
      lastErr = new Error(`Dwelly API ${String(res.status)}`);
      if (attempt < this.maxRetries) await new Promise((r) => setTimeout(r, this.retryDelayMs));
    }
    throw lastErr ?? new Error("Dwelly API failed");
  }
}
