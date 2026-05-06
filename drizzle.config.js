// drizzle-kit config as plain JS to avoid esbuild target incompatibility
// (drizzle-kit 0.28 uses esbuild 0.19 which does not support es2023 from tsconfig)
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./src/server/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://dwelly:dwelly@localhost:5432/dwelly",
  },
  verbose: true,
  strict: true,
});
