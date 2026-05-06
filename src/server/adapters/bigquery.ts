import { BigQuery } from "@google-cloud/bigquery";
import type { ZodType } from "zod";

interface BigQueryClient {
  query: (sql: string) => Promise<[unknown[], ...unknown[]]>;
}

interface BigQueryAdapterDeps {
  projectId: string;
  client?: BigQueryClient;
}

export class BigQueryAdapter {
  private readonly client: BigQueryClient;

  constructor(deps: BigQueryAdapterDeps) {
    this.client = deps.client ?? new BigQuery({ projectId: deps.projectId });
  }

  async runQuery<T>(sql: string, schema: ZodType<T[]>): Promise<T[]> {
    const [rows] = await this.client.query(sql);
    const parsed = schema.safeParse(rows);
    if (!parsed.success) {
      throw new Error(`BigQuery row validation failed: ${parsed.error.message}`);
    }
    return parsed.data;
  }
}
