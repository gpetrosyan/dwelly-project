import { z } from "zod";
import { BigQueryAdapter } from "../bigquery.js";

describe("BigQueryAdapter", () => {
  const Row = z.object({ id: z.number(), name: z.string() });

  it("returns parsed rows on success", async () => {
    const fakeClient = {
      query: jest.fn<Promise<[unknown[]]>, [string]>().mockResolvedValue([[{ id: 1, name: "A" }]]),
    };
    const adapter = new BigQueryAdapter({ projectId: "p", client: fakeClient });
    const rows = await adapter.runQuery("SELECT 1", z.array(Row));
    expect(rows).toEqual([{ id: 1, name: "A" }]);
  });

  it("throws on zod parse failure", async () => {
    const fakeClient = {
      query: jest.fn<Promise<[unknown[]]>, [string]>().mockResolvedValue([[{ id: "bad" }]]),
    };
    const adapter = new BigQueryAdapter({ projectId: "p", client: fakeClient });
    await expect(adapter.runQuery("SELECT 1", z.array(Row))).rejects.toThrow(
      /BigQuery row validation/,
    );
  });

  it("propagates BigQuery errors", async () => {
    const fakeClient = {
      query: jest.fn<Promise<[unknown[]]>, [string]>().mockRejectedValue(new Error("403 denied")),
    };
    const adapter = new BigQueryAdapter({ projectId: "p", client: fakeClient });
    await expect(adapter.runQuery("SELECT 1", z.array(Row))).rejects.toThrow("403 denied");
  });
});
