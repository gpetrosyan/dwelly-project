import type { BigQueryAdapter } from "../adapters/bigquery.js";
import type { DwellyApiAdapter } from "../adapters/dwelly-api.js";
import type { DbClient } from "../db/client.js";

export interface TrpcContext {
  db: DbClient;
  bigquery: BigQueryAdapter;
  dwellyApi: DwellyApiAdapter;
  dataset: string;
}
