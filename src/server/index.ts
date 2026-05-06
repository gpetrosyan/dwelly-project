import { buildApp } from "./app.js";
import { loadEnv } from "./env.js";
import { BigQueryAdapter } from "./adapters/bigquery.js";
import { DwellyApiAdapter } from "./adapters/dwelly-api.js";
import { createPool, createDb } from "./db/client.js";

const env = loadEnv();
const pool = createPool(env.DATABASE_URL);
const db = createDb(pool);
const bigquery = new BigQueryAdapter({ projectId: env.PROJECT_ID });
const dwellyApi = new DwellyApiAdapter({
  baseUrl: env.DWELLY_API_BASE_URL,
  token: env.DWELLY_API_TOKEN,
});

const app = await buildApp({
  context: { db, bigquery, dwellyApi, dataset: env.BIGQUERY_DATASET },
});
await app.listen({ port: env.PORT, host: "0.0.0.0" });
