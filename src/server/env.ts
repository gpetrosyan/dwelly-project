import { z } from "zod";

const Schema = z.object({
  PROJECT_ID: z.string().min(1),
  REGION: z.string().default("europe-west1"),
  BIGQUERY_DATASET: z.string().min(1),
  DWELLY_API_BASE_URL: z.string().url(),
  DWELLY_API_TOKEN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
});

export type Env = z.infer<typeof Schema>;

// No module-level loadEnv() call here — caller (index.ts) invokes it explicitly.
// This prevents throw-at-import when env vars are absent in Jest test runs.
export function loadEnv(
  raw: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): Env {
  const result = Schema.safeParse(raw);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment: ${missing}`);
  }
  return result.data;
}
