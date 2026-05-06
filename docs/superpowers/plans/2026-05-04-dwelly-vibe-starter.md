# Dwelly Vibe Starter — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `dwelly-vibe-starter` GitHub Template Repository — a Node 24 + TypeScript + Fastify + tRPC + Drizzle + Postgres 18 + React + Vite + Tailwind starter, complete with a Claude Code wizard (auto-invoked skill, 6 subagents, 5 slash commands), security/quality gates, and Cloud Run deploy automation.

**Architecture:** Single Cloud Run service. Flat `src/{server,client,shared}` (no monorepo). Wizard is a meta-skill `dwelly-wizard` that auto-invokes every turn, reads `.dwelly/state.yml`, and dispatches to one of 6 subagents per phase (bootstrap → configure → describe-task → build → verify → deploy → iterate). Pre-commit/pre-push gates via husky + lint-staged + gitleaks. Pre-deploy gate inside `dwelly-reviewer` subagent (cannot be bypassed via `--no-verify`). Working demo (BigQuery agencies + Dwelly API prioritize) ships and is replaceable on first task.

**Tech Stack:** Node 24 LTS, TypeScript 5.6 strict, Fastify 5, tRPC v11, Drizzle ORM, Postgres 18, `@google-cloud/bigquery`, React 19, Vite 6, Tailwind 4, Jest 30 + `@swc/jest`, Playwright, ESLint 9 flat-config, Prettier 3, husky 9, lint-staged 16, gitleaks, Cloud Run + Cloud Build + Cloud SQL + Secret Manager.

**Spec:** [docs/superpowers/specs/2026-05-04-dwelly-vibe-starter-design.md](../specs/2026-05-04-dwelly-vibe-starter-design.md)

**Working directory:** `/Users/alexanderpapa/Projects/dw/dw_vibe_starter_template/`

---

## File structure (locked, from spec §5)

See spec §5 for the complete tree. Implementation phases below populate it bottom-up: tooling → server → client → tests → infra → wizard → docs.

---

## Tasks

### Task 1: Repo init + base tooling

**Goal:** `npm install` works on a clean machine, ESLint + Prettier + tsc all run on empty `src/`, `.env.example` lists every required variable.

**Files:**

- Create: `package.json`
- Create: `tsconfig.json` (base — solution-style references)
- Create: `tsconfig.server.json`
- Create: `tsconfig.client.json`
- Create: `eslint.config.js`
- Create: `prettier.config.js`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `.gitleaksignore`
- Create: `.nvmrc` (`24`)
- Create: `src/server/.gitkeep`
- Create: `src/client/.gitkeep`
- Create: `src/shared/.gitkeep`

**Acceptance Criteria:**

- [ ] `node --version` reports 24.x; `npm install` exits 0.
- [ ] `npm run lint` exits 0 on empty source.
- [ ] `npm run typecheck` exits 0.
- [ ] `npm run format:check` exits 0.
- [ ] `.env.example` lists `PROJECT_ID`, `REGION`, `BIGQUERY_DATASET`, `DWELLY_API_BASE_URL`, `DWELLY_API_TOKEN`, `DATABASE_URL`, `NODE_ENV`, `PORT`.

**Verify:** `npm run lint && npm run typecheck && npm run format:check` → exit 0.

**Steps:**

- [ ] **Step 1: Initialize `package.json`**

```json
{
  "name": "dwelly-vibe-starter",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24.0.0" },
  "scripts": {
    "dev": "concurrently -n server,client \"npm:dev:server\" \"npm:dev:client\"",
    "dev:server": "tsx watch src/server/index.ts",
    "dev:client": "vite",
    "build": "npm run build:client && npm run build:server",
    "build:client": "vite build",
    "build:server": "tsc -p tsconfig.server.json",
    "start": "node dist/server/index.js",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write \"**/*.{ts,tsx,js,json,md,yml}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,json,md,yml}\"",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:smoke": "playwright test tests/smoke",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio",
    "secrets:check": "node scripts/dwelly-secrets-check.mjs",
    "prepare": "husky"
  },
  "dependencies": {
    "@google-cloud/bigquery": "^7.9.0",
    "@tanstack/react-query": "^5.59.0",
    "@trpc/client": "^11.0.0",
    "@trpc/react-query": "^11.0.0",
    "@trpc/server": "^11.0.0",
    "drizzle-orm": "^0.36.0",
    "fastify": "^5.0.0",
    "@fastify/static": "^8.0.0",
    "pg": "^8.13.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@eslint/js": "^9.13.0",
    "@playwright/test": "^1.48.0",
    "@swc/core": "^1.7.0",
    "@swc/jest": "^0.2.39",
    "@tailwindcss/vite": "^4.0.0",
    "@types/jest": "^30.0.0",
    "@types/node": "^24.0.0",
    "@types/pg": "^8.11.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "concurrently": "^9.0.0",
    "drizzle-kit": "^0.28.0",
    "eslint": "^9.13.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-react": "^7.37.0",
    "eslint-plugin-react-hooks": "^5.0.0",
    "globals": "^15.11.0",
    "husky": "^9.1.7",
    "jest": "^30.0.0",
    "lint-staged": "^16.0.0",
    "prettier": "^3.3.3",
    "tailwindcss": "^4.0.0",
    "tsx": "^4.19.0",
    "typescript": "^5.6.0",
    "typescript-eslint": "^8.10.0",
    "vite": "^6.0.0"
  }
}
```

- [ ] **Step 2: tsconfig hierarchy**

`tsconfig.json` (base, solution-style):

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2023"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true
  },
  "include": ["src/**/*", "tests/**/*", "scripts/**/*", "*.config.*"],
  "exclude": ["node_modules", "dist", "coverage"]
}
```

`tsconfig.server.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2023"],
    "outDir": "dist/server",
    "rootDir": "src",
    "noEmit": false,
    "declaration": false,
    "sourceMap": true,
    "types": ["node"]
  },
  "include": ["src/server/**/*", "src/shared/**/*"]
}
```

`tsconfig.client.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "types": ["vite/client"]
  },
  "include": ["src/client/**/*", "src/shared/**/*"]
}
```

- [ ] **Step 3: ESLint flat config**

`eslint.config.js`:

```js
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default [
  { ignores: ["dist/**", "coverage/**", "node_modules/**", "**/*.config.{js,ts}"] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { project: ["./tsconfig.json"] },
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: ["src/client/**/*.{ts,tsx}"],
    plugins: { react, "react-hooks": reactHooks },
    languageOptions: { globals: globals.browser },
    settings: { react: { version: "detect" } },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "react/react-in-jsx-scope": "off",
    },
  },
  prettier,
];
```

- [ ] **Step 4: Prettier config + .gitignore + .nvmrc + .env.example**

`prettier.config.js`:

```js
export default {
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 100,
  tabWidth: 2,
};
```

`.gitignore`:

```
node_modules/
dist/
coverage/
.env
.env.local
*.log
.DS_Store
playwright-report/
test-results/
```

`.nvmrc`: `24`

`.env.example`:

```
# Google Cloud
PROJECT_ID=
REGION=europe-west1
BIGQUERY_DATASET=

# Dwelly API (external scoped client)
DWELLY_API_BASE_URL=
DWELLY_API_TOKEN=

# Local Postgres
DATABASE_URL=postgres://dwelly:dwelly@localhost:5432/dwelly

# Server
NODE_ENV=development
PORT=8080
```

`.gitleaksignore` (empty initially; add specific paths if false-positives appear).

- [ ] **Step 5: Run install + verify**

```bash
npm install
npm run lint
npm run typecheck
npm run format:check
git add -A
git commit -m "feat: initialize tooling skeleton (Node 24, TS strict, ESLint, Prettier)"
```

Expected: all four commands exit 0.

---

### Task 2: Husky + lint-staged + gitleaks pre-commit/pre-push gates

**Goal:** A staged file with a fake AWS key is rejected at commit time. `tsc --noEmit` runs once per commit.

**Files:**

- Create: `.husky/pre-commit`
- Create: `.husky/pre-push`
- Create: `lint-staged.config.js`

**Acceptance Criteria:**

- [ ] `git commit` runs lint-staged (which runs eslint --fix, prettier --write, jest --findRelatedTests, tsc --noEmit, gitleaks).
- [ ] `git push` runs full test suite + coverage + npm audit + full gitleaks.
- [ ] Test: `echo "AKIAIOSFODNN7EXAMPLE" >> /tmp/leak.txt && cp /tmp/leak.txt . && git add leak.txt && git commit -m test` rejects.

**Verify:** Run the leak test above; commit must fail with gitleaks message; clean up `leak.txt` after.

**Steps:**

- [ ] **Step 1: Initialize husky**

```bash
npm run prepare    # husky install
```

- [ ] **Step 2: Write `.husky/pre-commit`**

```bash
#!/usr/bin/env sh
npx lint-staged
```

`chmod +x .husky/pre-commit`.

- [ ] **Step 3: Write `.husky/pre-push`**

```bash
#!/usr/bin/env sh
set -e
npm run typecheck
npm run lint
npm run test:coverage
bash scripts/check-coverage.sh
npm audit --audit-level=high || { echo "npm audit found high+ vulnerabilities"; exit 1; }
gitleaks detect --redact --source . || { echo "gitleaks detected secrets"; exit 1; }
```

`chmod +x .husky/pre-push`.

- [ ] **Step 4: `lint-staged.config.js`**

```js
export default {
  "src/**/*.{ts,tsx}": [
    "eslint --fix",
    "prettier --write",
    "jest --findRelatedTests --passWithNoTests",
  ],
  "*.{json,md,yml,yaml}": ["prettier --write"],
  "*": [() => "tsc -p tsconfig.json --noEmit", () => "gitleaks protect --staged --redact"],
};
```

The two trailing functions ignore file args and run project-wide once per commit.

- [ ] **Step 5: Verify the gate**

```bash
echo "AKIAIOSFODNN7EXAMPLE = 'leak'" > leak.txt
git add leak.txt
git commit -m "test: should be blocked"   # MUST fail
git restore --staged leak.txt && rm leak.txt
git add .husky lint-staged.config.js package.json
git commit -m "feat: add husky + lint-staged + gitleaks gates"
```

Expected: commit attempt fails with gitleaks output; final commit succeeds.

---

### Task 3: Jest 30 + @swc/jest + sanity test

**Goal:** `npm test` runs and the sanity test passes; coverage report is generated under `coverage/`.

**Files:**

- Create: `jest.config.ts`
- Create: `.swcrc`
- Create: `src/shared/__tests__/sanity.spec.ts`

**Acceptance Criteria:**

- [ ] `npm test` exits 0 with one passing test.
- [ ] `npm run test:coverage` produces `coverage/lcov-report/index.html`.

**Verify:** `npm run test:coverage` → `Tests: 1 passed, 1 total`.

**Steps:**

- [ ] **Step 1: `jest.config.ts`**

```ts
import type { Config } from "jest";

const config: Config = {
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.spec.ts", "**/__tests__/**/*.spec.tsx"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
  transform: { "^.+\\.(t|j)sx?$": "@swc/jest" },
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "^@server/(.*)$": "<rootDir>/src/server/$1",
    "^@client/(.*)$": "<rootDir>/src/client/$1",
    "^@shared/(.*)$": "<rootDir>/src/shared/$1",
  },
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/**/__tests__/**",
    "!src/client/main.tsx",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov", "html", "text-summary"],
};

export default config;
```

- [ ] **Step 2: `.swcrc`**

```json
{
  "$schema": "https://swc.rs/schema.json",
  "jsc": {
    "parser": { "syntax": "typescript", "tsx": true, "decorators": false },
    "target": "es2022",
    "transform": { "react": { "runtime": "automatic" } }
  },
  "module": { "type": "es6" }
}
```

- [ ] **Step 3: Sanity test**

`src/shared/__tests__/sanity.spec.ts`:

```ts
describe("sanity", () => {
  it("runs", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 4: Run + commit**

```bash
npm test
git add jest.config.ts .swcrc src/shared/__tests__/sanity.spec.ts
git commit -m "feat: add Jest 30 + @swc/jest + sanity test"
```

Expected: `Tests: 1 passed`.

---

### Task 4: Postgres 18 in docker-compose.dev.yml + Drizzle baseline

**Goal:** `docker compose -f docker-compose.dev.yml up -d postgres` brings up Postgres 18; `npm run db:migrate` succeeds with zero migrations (baseline).

**Files:**

- Create: `docker-compose.dev.yml`
- Create: `drizzle.config.ts`
- Create: `src/server/db/client.ts`
- Create: `src/server/db/schema.ts` (empty placeholder export)

**Acceptance Criteria:**

- [ ] `docker compose -f docker-compose.dev.yml up -d postgres` runs and `pg_isready -h localhost -p 5432 -U dwelly` returns 0.
- [ ] `npm run db:migrate` succeeds (no migrations to apply — clean exit).
- [ ] `src/server/db/client.ts` exports `db` (typed Drizzle instance) and `pool` (pg Pool).

**Verify:** `docker compose -f docker-compose.dev.yml up -d postgres && DATABASE_URL=postgres://dwelly:dwelly@localhost:5432/dwelly npm run db:migrate` → exit 0.

**Steps:**

- [ ] **Step 1: `docker-compose.dev.yml`**

```yaml
services:
  postgres:
    image: postgres:18
    environment:
      POSTGRES_USER: dwelly
      POSTGRES_PASSWORD: dwelly
      POSTGRES_DB: dwelly
    ports: ["5432:5432"]
    volumes: [pg-data:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dwelly -d dwelly"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  pg-data:
```

(The `app` service is added in Task 6 once Fastify exists.)

- [ ] **Step 2: `drizzle.config.ts`**

```ts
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
```

- [ ] **Step 3: `src/server/db/client.ts`**

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

export type DbClient = ReturnType<typeof drizzle<typeof schema>>;

export function createPool(databaseUrl: string): pg.Pool {
  return new pg.Pool({ connectionString: databaseUrl });
}

export function createDb(pool: pg.Pool): DbClient {
  return drizzle(pool, { schema });
}
```

- [ ] **Step 4: `src/server/db/schema.ts`**

```ts
// Tables are added in later tasks (audit_log in Task 12).
export {};
```

- [ ] **Step 5: Verify + commit**

```bash
docker compose -f docker-compose.dev.yml up -d postgres
sleep 3
DATABASE_URL=postgres://dwelly:dwelly@localhost:5432/dwelly npm run db:migrate
git add docker-compose.dev.yml drizzle.config.ts src/server/db
git commit -m "feat: add Postgres 18 docker-compose + Drizzle baseline"
```

Expected: `db:migrate` exits 0 reporting no pending migrations.

---

### Task 5: env.ts (zod-validated `process.env`)

**Goal:** A typed `env` object is exported from `src/server/env.ts`; missing required vars cause a clear error at server boot.

**Files:**

- Create: `src/server/env.ts`
- Create: `src/server/__tests__/env.spec.ts`

**Acceptance Criteria:**

- [ ] `import { env } from "@server/env"` returns typed object with all keys from `.env.example`.
- [ ] If `DWELLY_API_BASE_URL` is missing, import throws with message naming the missing var.
- [ ] Tests cover: success path, missing-required path, default-region path.

**Verify:** `npm test -- env.spec` → 3 tests pass.

**Steps:**

- [ ] **Step 1: Write failing test**

`src/server/__tests__/env.spec.ts`:

```ts
import { z } from "zod";

const ENV_KEYS = [
  "PROJECT_ID",
  "REGION",
  "BIGQUERY_DATASET",
  "DWELLY_API_BASE_URL",
  "DWELLY_API_TOKEN",
  "DATABASE_URL",
  "NODE_ENV",
  "PORT",
] as const;

function loadEnv(raw: NodeJS.ProcessEnv) {
  const schema = z.object({
    PROJECT_ID: z.string().min(1),
    REGION: z.string().default("europe-west1"),
    BIGQUERY_DATASET: z.string().min(1),
    DWELLY_API_BASE_URL: z.string().url(),
    DWELLY_API_TOKEN: z.string().min(1),
    DATABASE_URL: z.string().min(1),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().positive().default(8080),
  });
  const result = schema.safeParse(raw);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment: ${missing}`);
  }
  return result.data;
}

describe("env loader", () => {
  it("parses a complete env", () => {
    const env = loadEnv({
      PROJECT_ID: "p",
      BIGQUERY_DATASET: "d",
      DWELLY_API_BASE_URL: "https://api.example.com",
      DWELLY_API_TOKEN: "t",
      DATABASE_URL: "postgres://x",
    });
    expect(env.REGION).toBe("europe-west1");
    expect(env.PORT).toBe(8080);
  });

  it("throws on missing required", () => {
    expect(() => loadEnv({ PROJECT_ID: "p" })).toThrow(/BIGQUERY_DATASET/);
  });

  it("uses provided NODE_ENV", () => {
    const env = loadEnv({
      PROJECT_ID: "p",
      BIGQUERY_DATASET: "d",
      DWELLY_API_BASE_URL: "https://api.example.com",
      DWELLY_API_TOKEN: "t",
      DATABASE_URL: "postgres://x",
      NODE_ENV: "production",
    });
    expect(env.NODE_ENV).toBe("production");
  });
});
```

- [ ] **Step 2: Run — should fail (file doesn't exist)**

`npm test -- env.spec` → all 3 fail with module-not-found or expectation mismatch (test currently has the loader inlined, so it should pass; this is a sanity-only iteration).

- [ ] **Step 3: Extract loader to `src/server/env.ts`**

```ts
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

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): Env {
  const result = Schema.safeParse(raw);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment: ${missing}`);
  }
  return result.data;
}

export const env: Env = loadEnv();
```

Update test to import `loadEnv` from `@server/env`.

- [ ] **Step 4: Re-run + commit**

```bash
npm test -- env.spec
git add src/server/env.ts src/server/__tests__/env.spec.ts
git commit -m "feat: add zod-validated env loader"
```

Expected: 3 tests pass.

---

### Task 6: Fastify hello-world server (`/healthz` + static)

**Goal:** `npm run dev:server` starts Fastify on `:$PORT`, `curl :8080/healthz` returns `{ "ok": true }`. Static file serving from `dist/client` is wired (returns 404 if no build yet).

**Files:**

- Create: `src/server/index.ts`
- Create: `src/server/app.ts`
- Create: `src/server/__tests__/app.spec.ts`

**Acceptance Criteria:**

- [ ] `buildApp()` returns a Fastify instance; `/healthz` returns 200 with `{ ok: true, version: <pkg.version> }`.
- [ ] App listens on the port from `env.PORT`.
- [ ] Integration test uses `app.inject` (no real socket needed).

**Verify:** `npm test -- app.spec` → 2 tests pass.

**Steps:**

- [ ] **Step 1: Failing test `src/server/__tests__/app.spec.ts`**

```ts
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
```

- [ ] **Step 2: `src/server/app.ts`**

```ts
import Fastify, { type FastifyInstance } from "fastify";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync } from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(__dirname, "../../package.json"), "utf8")) as {
  version: string;
};

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? "info" } });

  app.get("/healthz", async () => ({ ok: true, version: pkg.version }));

  const staticDir = path.resolve(__dirname, "../../dist/client");
  if (existsSync(staticDir)) {
    await app.register(fastifyStatic, { root: staticDir, prefix: "/" });
  }

  return app;
}
```

- [ ] **Step 3: `src/server/index.ts`**

```ts
import { buildApp } from "./app.js";
import { env } from "./env.js";

const app = await buildApp();
await app.listen({ port: env.PORT, host: "0.0.0.0" });
```

- [ ] **Step 4: Run + commit**

```bash
npm test -- app.spec
PROJECT_ID=p BIGQUERY_DATASET=d DWELLY_API_BASE_URL=https://x.example DWELLY_API_TOKEN=t DATABASE_URL=postgres://x npx tsx src/server/index.ts &
sleep 1
curl -s localhost:8080/healthz
kill %1
git add src/server/{app.ts,index.ts,__tests__/app.spec.ts}
git commit -m "feat: add Fastify app with /healthz and static serving"
```

Expected: tests pass; manual curl returns `{"ok":true,"version":"0.1.0"}`.

---

### Task 7: Vite + React 19 shell + Tailwind 4

**Goal:** `npm run build:client` produces `dist/client/index.html` with the React shell and Tailwind utility classes work.

**Files:**

- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/client/main.tsx`
- Create: `src/client/App.tsx`
- Create: `src/client/index.css`

**Acceptance Criteria:**

- [ ] `npm run build:client` exits 0; `dist/client/index.html` exists; `dist/client/assets/*.css` contains `.bg-blue-500` (or similar Tailwind utility used in App.tsx).
- [ ] `npm run dev:client` serves on `:5173` with HMR.

**Verify:** `npm run build:client && grep -q "bg-blue-500" dist/client/assets/*.css` → exit 0.

**Steps:**

- [ ] **Step 1: `vite.config.ts`**

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  root: ".",
  build: { outDir: "dist/client", emptyOutDir: true },
  server: {
    port: 5173,
    proxy: { "/trpc": "http://localhost:8080", "/healthz": "http://localhost:8080" },
  },
  resolve: {
    alias: {
      "@client": path.resolve(__dirname, "src/client"),
      "@shared": path.resolve(__dirname, "src/shared"),
    },
  },
});
```

- [ ] **Step 2: `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Dwelly Vibe Starter</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/client/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 3: `src/client/index.css`**

```css
@import "tailwindcss";
```

- [ ] **Step 4: `src/client/App.tsx`**

```tsx
export function App(): JSX.Element {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold text-slate-900">Dwelly Vibe Starter</h1>
      <p className="mt-4 text-slate-600">
        Wizard will guide you. Say{" "}
        <span className="rounded bg-blue-500 px-2 py-0.5 text-white">hi</span> in Claude Code.
      </p>
    </main>
  );
}
```

- [ ] **Step 5: `src/client/main.tsx`**

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App.js";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 6: Build + verify + commit**

```bash
npm run build:client
ls dist/client/index.html
grep -q "bg-blue-500" dist/client/assets/*.css
git add vite.config.ts index.html src/client
git commit -m "feat: add Vite + React 19 shell with Tailwind 4"
```

Expected: `dist/client/index.html` exists, css grep matches.

---

### Task 8: BigQuery adapter (typed, zod-validated)

**Goal:** `src/server/adapters/bigquery.ts` exports a class `BigQueryAdapter` with one method `runQuery<T>(sql, schema)` that validates rows via zod and returns typed results.

**Files:**

- Create: `src/server/adapters/bigquery.ts`
- Create: `src/server/adapters/__tests__/bigquery.spec.ts`

**Acceptance Criteria:**

- [ ] `BigQueryAdapter` constructor takes `{ projectId: string, client?: BigQuery }` (client injectable for tests).
- [ ] `runQuery(sql, zodSchema)` returns `Promise<T[]>` and throws if zod parse fails.
- [ ] Test mocks `BigQuery` with `jest.fn()` returning a fake `query` result.

**Verify:** `npm test -- bigquery.spec` → 3 tests pass.

**Steps:**

- [ ] **Step 1: Write failing tests**

`src/server/adapters/__tests__/bigquery.spec.ts`:

```ts
import { z } from "zod";
import { BigQueryAdapter } from "../bigquery.js";

describe("BigQueryAdapter", () => {
  const Row = z.object({ id: z.number(), name: z.string() });

  it("returns parsed rows on success", async () => {
    const fakeClient = {
      query: jest.fn().mockResolvedValue([[{ id: 1, name: "A" }]]),
    } as never;
    const adapter = new BigQueryAdapter({ projectId: "p", client: fakeClient });
    const rows = await adapter.runQuery("SELECT 1", z.array(Row));
    expect(rows).toEqual([{ id: 1, name: "A" }]);
  });

  it("throws on zod parse failure", async () => {
    const fakeClient = { query: jest.fn().mockResolvedValue([[{ id: "bad" }]]) } as never;
    const adapter = new BigQueryAdapter({ projectId: "p", client: fakeClient });
    await expect(adapter.runQuery("SELECT 1", z.array(Row))).rejects.toThrow(
      /BigQuery row validation/,
    );
  });

  it("propagates BigQuery errors", async () => {
    const fakeClient = { query: jest.fn().mockRejectedValue(new Error("403 denied")) } as never;
    const adapter = new BigQueryAdapter({ projectId: "p", client: fakeClient });
    await expect(adapter.runQuery("SELECT 1", z.array(Row))).rejects.toThrow("403 denied");
  });
});
```

- [ ] **Step 2: Run — fails**

`npm test -- bigquery.spec` → Module not found.

- [ ] **Step 3: `src/server/adapters/bigquery.ts`**

```ts
import { BigQuery } from "@google-cloud/bigquery";
import type { ZodType } from "zod";

interface BigQueryAdapterDeps {
  projectId: string;
  client?: { query: (sql: string) => Promise<[unknown[], ...unknown[]]> };
}

export class BigQueryAdapter {
  private readonly client: { query: (sql: string) => Promise<[unknown[], ...unknown[]]> };

  constructor(deps: BigQueryAdapterDeps) {
    this.client = deps.client ?? (new BigQuery({ projectId: deps.projectId }) as never);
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
```

- [ ] **Step 4: Re-run + commit**

```bash
npm test -- bigquery.spec
git add src/server/adapters
git commit -m "feat: add BigQuery adapter with zod-validated rows"
```

Expected: 3 tests pass.

---

### Task 9: Dwelly API adapter (scoped, typed, retry-on-5xx)

**Goal:** `src/server/adapters/dwelly-api.ts` exports `DwellyApiAdapter` with allowlisted scoped operations (e.g., `prioritizeAgency`). Retries 5xx up to 3 times. Token never logged.

**Files:**

- Create: `src/server/adapters/dwelly-api.ts`
- Create: `src/server/adapters/__tests__/dwelly-api.spec.ts`

**Acceptance Criteria:**

- [ ] `prioritizeAgency({ agencyId, priority })` POSTs to `${baseUrl}/agencies/${id}/priority` with bearer auth, validates response with zod.
- [ ] On 5xx: retries up to 3 times (test verifies via `fetch` mock call count).
- [ ] On 4xx: throws immediately with response body.
- [ ] Token only appears in `Authorization` header — never in error messages or logs.

**Verify:** `npm test -- dwelly-api.spec` → 5 tests pass.

**Steps:**

- [ ] **Step 1: Failing tests**

`src/server/adapters/__tests__/dwelly-api.spec.ts`:

```ts
import { DwellyApiAdapter } from "../dwelly-api.js";

const okResp = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

describe("DwellyApiAdapter", () => {
  it("prioritizeAgency: success", async () => {
    const fetchMock = jest.fn().mockResolvedValue(okResp({ ok: true, agencyId: 42, priority: 9 }));
    const a = new DwellyApiAdapter({ baseUrl: "https://api.x", token: "T", fetch: fetchMock });
    const r = await a.prioritizeAgency({ agencyId: 42, priority: 9 });
    expect(r).toEqual({ ok: true, agencyId: 42, priority: 9 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.x/agencies/42/priority");
    expect((init as RequestInit).headers).toMatchObject({ authorization: "Bearer T" });
  });

  it("retries on 500 up to 3 times then succeeds", async () => {
    const fetchMock = jest
      .fn()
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
    const fetchMock = jest.fn().mockResolvedValue(new Response("bad", { status: 400 }));
    const a = new DwellyApiAdapter({
      baseUrl: "https://x",
      token: "T",
      fetch: fetchMock,
      retryDelayMs: 0,
    });
    await expect(a.prioritizeAgency({ agencyId: 1, priority: 1 })).rejects.toThrow(/400/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws after 3 failed retries on 5xx", async () => {
    const fetchMock = jest.fn().mockResolvedValue(new Response("err", { status: 503 }));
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
    const fetchMock = jest.fn().mockResolvedValue(new Response("server says no", { status: 400 }));
    const a = new DwellyApiAdapter({
      baseUrl: "https://x",
      token: "SECRET-TOKEN",
      fetch: fetchMock,
      retryDelayMs: 0,
    });
    try {
      await a.prioritizeAgency({ agencyId: 1, priority: 1 });
    } catch (e) {
      expect((e as Error).message).not.toContain("SECRET-TOKEN");
    }
  });
});
```

- [ ] **Step 2: `src/server/adapters/dwelly-api.ts`**

```ts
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
    const url = `${this.baseUrl}/agencies/${input.agencyId}/priority`;
    return this.request(
      url,
      { method: "POST", body: JSON.stringify({ priority: input.priority }) },
      PrioritizeResponse,
    );
  }

  private async request<T>(url: string, init: RequestInit, schema: z.ZodType<T>): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      const res = await this.fetchFn(url, {
        ...init,
        headers: {
          ...init.headers,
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
        throw new Error(`Dwelly API ${res.status}: ${body}`);
      }
      lastErr = new Error(`Dwelly API ${res.status}`);
      if (attempt < this.maxRetries) await new Promise((r) => setTimeout(r, this.retryDelayMs));
    }
    throw lastErr instanceof Error ? lastErr : new Error("Dwelly API failed");
  }
}
```

- [ ] **Step 3: Run + commit**

```bash
npm test -- dwelly-api.spec
git add src/server/adapters/dwelly-api.ts src/server/adapters/__tests__/dwelly-api.spec.ts
git commit -m "feat: add Dwelly API adapter with retry and token isolation"
```

Expected: 5 tests pass.

---

### Task 10: Drizzle `audit_log` schema + first migration

**Goal:** `audit_log` table exists in Postgres after `npm run db:migrate`. Schema is exported from `src/server/db/schema.ts`.

**Files:**

- Modify: `src/server/db/schema.ts`
- Create: `src/server/db/migrations/0000_*.sql` (auto-generated by drizzle-kit)
- Create: `src/server/db/__tests__/schema.spec.ts`

**Acceptance Criteria:**

- [ ] `audit_log` table has columns: `id` (serial pk), `created_at` (timestamptz default now), `actor` (text not null), `action` (text not null), `payload` (jsonb).
- [ ] `npm run db:generate` produces a single `0000_*.sql` migration file.
- [ ] `npm run db:migrate` against the Docker Postgres applies the migration; `\dt` shows the table.

**Verify:** `npm run db:migrate && docker compose -f docker-compose.dev.yml exec postgres psql -U dwelly -d dwelly -c '\dt'` → lists `audit_log`.

**Steps:**

- [ ] **Step 1: Update `src/server/db/schema.ts`**

```ts
import { pgTable, serial, text, timestamp, jsonb } from "drizzle-orm/pg-core";

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  payload: jsonb("payload"),
});

export type AuditLogRow = typeof auditLog.$inferSelect;
export type AuditLogInsert = typeof auditLog.$inferInsert;
```

- [ ] **Step 2: Generate + apply**

```bash
docker compose -f docker-compose.dev.yml up -d postgres
npm run db:generate
DATABASE_URL=postgres://dwelly:dwelly@localhost:5432/dwelly npm run db:migrate
docker compose -f docker-compose.dev.yml exec postgres psql -U dwelly -d dwelly -c '\dt'
```

Expected: `audit_log` listed.

- [ ] **Step 3: Sanity test `src/server/db/__tests__/schema.spec.ts`**

```ts
import { auditLog } from "../schema.js";

describe("audit_log schema", () => {
  it("exposes the expected columns", () => {
    const cols = Object.keys(auditLog).filter((k) => !k.startsWith("_"));
    expect(cols).toEqual(expect.arrayContaining(["id", "createdAt", "actor", "action", "payload"]));
  });
});
```

- [ ] **Step 4: Commit**

```bash
npm test -- schema.spec
git add src/server/db/schema.ts src/server/db/migrations src/server/db/__tests__/schema.spec.ts
git commit -m "feat: add audit_log Drizzle table + first migration"
```

Expected: test passes; migration file committed.

---

### Task 11: tRPC init + context + appRouter scaffold

**Goal:** `src/server/trpc/router.ts` exports `appRouter: AppRouter`; `src/server/trpc/trpc.ts` exports `publicProcedure` + `router` + `createContext`. Empty router compiles.

**Files:**

- Create: `src/server/trpc/trpc.ts`
- Create: `src/server/trpc/context.ts`
- Create: `src/server/trpc/router.ts`
- Create: `src/server/trpc/__tests__/trpc.spec.ts`
- Create: `src/shared/types.ts` (export `AppRouter` type)

**Acceptance Criteria:**

- [ ] `appRouter` is a tRPC router with at least a `health` procedure returning `{ ok: true }`.
- [ ] `createContext({ req, db, bigquery, dwellyApi })` returns the typed context.
- [ ] Test calls `appRouter.createCaller(ctx).health()` and asserts `{ ok: true }`.

**Verify:** `npm test -- trpc.spec` → 1 test passes.

**Steps:**

- [ ] **Step 1: `src/server/trpc/context.ts`**

```ts
import type { BigQueryAdapter } from "../adapters/bigquery.js";
import type { DwellyApiAdapter } from "../adapters/dwelly-api.js";
import type { DbClient } from "../db/client.js";

export interface TrpcContext {
  db: DbClient;
  bigquery: BigQueryAdapter;
  dwellyApi: DwellyApiAdapter;
}

export interface CreateContextDeps extends TrpcContext {}

export function createContext(deps: CreateContextDeps): TrpcContext {
  return deps;
}
```

- [ ] **Step 2: `src/server/trpc/trpc.ts`**

```ts
import { initTRPC } from "@trpc/server";
import type { TrpcContext } from "./context.js";

const t = initTRPC.context<TrpcContext>().create();

export const router = t.router;
export const publicProcedure = t.procedure;
export const createCallerFactory = t.createCallerFactory;
```

- [ ] **Step 3: `src/server/trpc/router.ts`**

```ts
import { router, publicProcedure } from "./trpc.js";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true })),
});

export type AppRouter = typeof appRouter;
```

- [ ] **Step 4: `src/shared/types.ts`**

```ts
export type { AppRouter } from "../server/trpc/router.js";
```

- [ ] **Step 5: Test**

`src/server/trpc/__tests__/trpc.spec.ts`:

```ts
import { appRouter } from "../router.js";
import type { TrpcContext } from "../context.js";

describe("appRouter", () => {
  it("health returns ok:true", async () => {
    const ctx = {} as TrpcContext;
    const caller = appRouter.createCaller(ctx);
    expect(await caller.health()).toEqual({ ok: true });
  });
});
```

- [ ] **Step 6: Run + commit**

```bash
npm test -- trpc.spec
git add src/server/trpc src/shared/types.ts
git commit -m "feat: scaffold tRPC router with health procedure"
```

Expected: 1 test passes.

---

### Task 12: tRPC `agencies` router (BigQuery read demo)

**Goal:** `agencies.list()` returns `Agency[]` from BigQuery via the adapter; integration test mocks the adapter.

**Files:**

- Create: `src/server/trpc/routers/agencies.ts`
- Create: `src/server/trpc/routers/__tests__/agencies.spec.ts`
- Modify: `src/server/trpc/router.ts` (add `agencies` sub-router)

**Acceptance Criteria:**

- [ ] `agencies.list` runs a SQL string referencing `${dataset}.agencies` (dataset comes from env).
- [ ] Returned rows match zod schema `{ id, name, city, website?, address?, logoUrl?, createdAt }`.
- [ ] Test mocks `BigQueryAdapter.runQuery` and asserts the SQL contains `FROM` + dataset.

**Verify:** `npm test -- agencies.spec` → 2 tests pass.

**Steps:**

- [ ] **Step 1: Failing test**

`src/server/trpc/routers/__tests__/agencies.spec.ts`:

```ts
import { z } from "zod";
import { agenciesRouter } from "../agencies.js";
import type { TrpcContext } from "../../context.js";

describe("agencies router", () => {
  const sample = [
    {
      id: 1,
      name: "A",
      city: "Riga",
      website: null,
      address: null,
      logoUrl: null,
      createdAt: new Date("2026-01-01"),
    },
  ];
  const ctx = {
    bigquery: { runQuery: jest.fn().mockResolvedValue(sample) },
    dataset: "datamarts",
  } as unknown as TrpcContext & { dataset: string };

  it("returns rows from bigquery", async () => {
    const caller = agenciesRouter.createCaller(ctx);
    const out = await caller.list();
    expect(out).toEqual(sample);
  });

  it("queries the configured dataset", async () => {
    const caller = agenciesRouter.createCaller(ctx);
    await caller.list();
    const [sql] = (ctx.bigquery.runQuery as jest.Mock).mock.calls[0];
    expect(sql).toMatch(/FROM\s+datamarts\.agencies/i);
  });
});
```

- [ ] **Step 2: `src/server/trpc/routers/agencies.ts`**

```ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";

const Agency = z.object({
  id: z.number(),
  name: z.string(),
  city: z.string().nullable(),
  website: z.string().nullable(),
  address: z.string().nullable(),
  logoUrl: z.string().nullable(),
  createdAt: z.coerce.date(),
});

export const agenciesRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    const dataset = (ctx as unknown as { dataset: string }).dataset;
    const sql = `
      SELECT agency_id AS id, agency_name AS name, city, website, address, logo_url AS logoUrl, created_at AS createdAt
      FROM ${dataset}.agencies
      ORDER BY created_at DESC
      LIMIT 200
    `;
    return ctx.bigquery.runQuery(sql, z.array(Agency));
  }),
});
```

- [ ] **Step 3: Add `dataset` to context**

Update `src/server/trpc/context.ts`:

```ts
export interface TrpcContext {
  db: DbClient;
  bigquery: BigQueryAdapter;
  dwellyApi: DwellyApiAdapter;
  dataset: string;
}
```

- [ ] **Step 4: Mount in `router.ts`**

```ts
import { router, publicProcedure } from "./trpc.js";
import { agenciesRouter } from "./routers/agencies.js";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true })),
  agencies: agenciesRouter,
});

export type AppRouter = typeof appRouter;
```

- [ ] **Step 5: Run + commit**

```bash
npm test -- agencies.spec
git add src/server/trpc
git commit -m "feat: add agencies router (BigQuery read demo)"
```

Expected: 2 tests pass.

---

### Task 13: tRPC `prioritize` router (Dwelly write + audit_log)

**Goal:** `prioritize.set({ agencyId, priority })` calls `dwellyApi.prioritizeAgency` and inserts an `audit_log` row in a single sequence; rollback on Dwelly failure (no audit row written).

**Files:**

- Create: `src/server/trpc/routers/prioritize.ts`
- Create: `src/server/trpc/routers/__tests__/prioritize.spec.ts`
- Modify: `src/server/trpc/router.ts`

**Acceptance Criteria:**

- [ ] On success: returns `{ ok: true }`, audit_log has 1 new row with action `"agency.prioritize"`.
- [ ] On Dwelly 4xx failure: throws TRPCError, no audit row written.
- [ ] Input validated by zod (`agencyId: number`, `priority: number 0-10`).

**Verify:** `npm test -- prioritize.spec` → 3 tests pass.

**Steps:**

- [ ] **Step 1: Failing test**

`src/server/trpc/routers/__tests__/prioritize.spec.ts`:

```ts
import { prioritizeRouter } from "../prioritize.js";
import type { TrpcContext } from "../../context.js";

function makeCtx() {
  const insert = jest.fn().mockReturnThis();
  const values = jest.fn().mockResolvedValue(undefined);
  return {
    ctx: {
      db: { insert: () => ({ values }) },
      dwellyApi: {
        prioritizeAgency: jest.fn().mockResolvedValue({ ok: true, agencyId: 1, priority: 5 }),
      },
    } as unknown as TrpcContext,
    insertSpy: values,
  };
}

describe("prioritize router", () => {
  it("calls dwelly api and writes audit_log on success", async () => {
    const { ctx, insertSpy } = makeCtx();
    const caller = prioritizeRouter.createCaller(ctx);
    const out = await caller.set({ agencyId: 1, priority: 5 });
    expect(out).toEqual({ ok: true });
    expect(ctx.dwellyApi.prioritizeAgency as jest.Mock).toHaveBeenCalledWith({
      agencyId: 1,
      priority: 5,
    });
    expect(insertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ actor: "system", action: "agency.prioritize" }),
    );
  });

  it("rejects priority out of range", async () => {
    const { ctx } = makeCtx();
    const caller = prioritizeRouter.createCaller(ctx);
    await expect(caller.set({ agencyId: 1, priority: 99 })).rejects.toThrow();
  });

  it("does not write audit_log when dwelly fails", async () => {
    const { ctx, insertSpy } = makeCtx();
    (ctx.dwellyApi.prioritizeAgency as jest.Mock).mockRejectedValue(new Error("boom"));
    const caller = prioritizeRouter.createCaller(ctx);
    await expect(caller.set({ agencyId: 1, priority: 5 })).rejects.toThrow("boom");
    expect(insertSpy).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: `src/server/trpc/routers/prioritize.ts`**

```ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { auditLog } from "../../db/schema.js";

const Input = z.object({
  agencyId: z.number().int().positive(),
  priority: z.number().int().min(0).max(10),
});

export const prioritizeRouter = router({
  set: publicProcedure.input(Input).mutation(async ({ ctx, input }) => {
    await ctx.dwellyApi.prioritizeAgency(input);
    await ctx.db.insert(auditLog).values({
      actor: "system",
      action: "agency.prioritize",
      payload: input,
    });
    return { ok: true };
  }),
});
```

- [ ] **Step 3: Mount + run + commit**

Add to `router.ts`:

```ts
import { prioritizeRouter } from "./routers/prioritize.js";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true })),
  agencies: agenciesRouter,
  prioritize: prioritizeRouter,
});
```

```bash
npm test -- prioritize.spec
git add src/server/trpc
git commit -m "feat: add prioritize router (Dwelly write + audit_log)"
```

Expected: 3 tests pass.

---

### Task 14: Mount tRPC in Fastify

**Goal:** `app.inject({ url: "/trpc/health" })` returns a valid tRPC response. The Fastify app builds the tRPC context with real adapters created from env.

**Files:**

- Modify: `src/server/app.ts`
- Modify: `src/server/index.ts`
- Create: `src/server/__tests__/app-trpc.spec.ts`

**Acceptance Criteria:**

- [ ] `buildApp(deps)` accepts injected adapters/db (for tests). Production path constructs them from env.
- [ ] `GET /trpc/health` returns 200 with tRPC envelope (`result.data.ok = true`).
- [ ] Static + tRPC coexist (tRPC at `/trpc`, static at `/`).

**Verify:** `npm test -- app-trpc.spec` → 1 test passes.

**Steps:**

- [ ] **Step 1: Add `@trpc/server/adapters/fastify` integration**

Update `src/server/app.ts`:

```ts
import Fastify, { type FastifyInstance } from "fastify";
import fastifyStatic from "@fastify/static";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { appRouter } from "./trpc/router.js";
import type { TrpcContext } from "./trpc/context.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(__dirname, "../../package.json"), "utf8")) as {
  version: string;
};

export interface AppDeps {
  context: TrpcContext;
}

export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? "info" } });

  app.get("/healthz", async () => ({ ok: true, version: pkg.version }));

  await app.register(fastifyTRPCPlugin, {
    prefix: "/trpc",
    trpcOptions: { router: appRouter, createContext: () => deps.context },
  });

  const staticDir = path.resolve(__dirname, "../../dist/client");
  if (existsSync(staticDir)) {
    await app.register(fastifyStatic, { root: staticDir, prefix: "/" });
  }

  return app;
}
```

- [ ] **Step 2: Update `src/server/index.ts`**

```ts
import { buildApp } from "./app.js";
import { env } from "./env.js";
import { BigQueryAdapter } from "./adapters/bigquery.js";
import { DwellyApiAdapter } from "./adapters/dwelly-api.js";
import { createPool, createDb } from "./db/client.js";

const pool = createPool(env.DATABASE_URL);
const db = createDb(pool);
const bigquery = new BigQueryAdapter({ projectId: env.PROJECT_ID });
const dwellyApi = new DwellyApiAdapter({
  baseUrl: env.DWELLY_API_BASE_URL,
  token: env.DWELLY_API_TOKEN,
});

const app = await buildApp({ context: { db, bigquery, dwellyApi, dataset: env.BIGQUERY_DATASET } });
await app.listen({ port: env.PORT, host: "0.0.0.0" });
```

- [ ] **Step 3: Test**

`src/server/__tests__/app-trpc.spec.ts`:

```ts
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
```

- [ ] **Step 4: Run + commit**

```bash
npm test -- app-trpc.spec
git add src/server
git commit -m "feat: mount tRPC at /trpc in Fastify"
```

Expected: 1 test passes.

---

### Task 15: tRPC React client + TanStack Query providers

**Goal:** `src/client/trpc.ts` exposes `trpc` (typed React hooks) and `TrpcProvider`. `App.tsx` wraps children with `QueryClientProvider` + `trpc.Provider`.

**Files:**

- Create: `src/client/trpc.ts`
- Modify: `src/client/App.tsx`

**Acceptance Criteria:**

- [ ] `trpc.health.useQuery()` is type-correct (returns `{ ok: boolean }`).
- [ ] App boots with both providers.
- [ ] No `any` in `trpc.ts`.

**Verify:** `npm run typecheck` exits 0.

**Steps:**

- [ ] **Step 1: `src/client/trpc.ts`**

```ts
import { createTRPCReact, httpBatchLink } from "@trpc/react-query";
import type { AppRouter } from "@shared/types.js";

export const trpc = createTRPCReact<AppRouter>();

export function createTrpcClient() {
  return trpc.createClient({
    links: [httpBatchLink({ url: "/trpc" })],
  });
}
```

- [ ] **Step 2: Update `src/client/App.tsx`**

```tsx
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { trpc, createTrpcClient } from "./trpc.js";
import { IndexPage } from "./pages/Index.js";

export function App(): JSX.Element {
  const [queryClient] = useState(() => new QueryClient());
  const [trpcClient] = useState(() => createTrpcClient());
  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <IndexPage />
      </QueryClientProvider>
    </trpc.Provider>
  );
}
```

- [ ] **Step 3: Stub IndexPage so build doesn't break (filled in Task 16)**

`src/client/pages/Index.tsx`:

```tsx
export function IndexPage(): JSX.Element {
  return <div className="p-8">Loading…</div>;
}
```

- [ ] **Step 4: Verify + commit**

```bash
npm run typecheck
git add src/client
git commit -m "feat: add tRPC React client and providers"
```

Expected: typecheck passes.

---

### Task 16: Index + Agencies pages (demo UI)

**Goal:** `/` shows nav with link to `/agencies`. `/agencies` calls `trpc.agencies.list.useQuery()` and renders a table.

**Files:**

- Modify: `src/client/pages/Index.tsx`
- Create: `src/client/pages/Agencies.tsx`
- Modify: `src/client/App.tsx` (router via `react-router-dom` minimal)
- Modify: `package.json` (add `react-router-dom`)

**Acceptance Criteria:**

- [ ] Index page lists 2 nav links: Home, Agencies.
- [ ] Agencies page shows loading state, error state, and a table when data is present.
- [ ] Tailwind styling applied.

**Verify:** `npm run build:client` exits 0.

**Steps:**

- [ ] **Step 1: Add router**

```bash
npm install react-router-dom@^7
```

- [ ] **Step 2: `src/client/pages/Index.tsx`**

```tsx
import { Link } from "react-router-dom";

export function IndexPage(): JSX.Element {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold text-slate-900">Dwelly Vibe Starter</h1>
      <nav className="mt-6 space-y-2">
        <Link className="block text-blue-600 hover:underline" to="/">
          Home
        </Link>
        <Link className="block text-blue-600 hover:underline" to="/agencies">
          Agencies (BigQuery demo)
        </Link>
      </nav>
    </main>
  );
}
```

- [ ] **Step 3: `src/client/pages/Agencies.tsx`**

```tsx
import { Link } from "react-router-dom";
import { trpc } from "../trpc.js";

export function AgenciesPage(): JSX.Element {
  const q = trpc.agencies.list.useQuery();
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">
        ← Home
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Agencies</h1>
      {q.isLoading && <p className="mt-4 text-slate-500">Loading…</p>}
      {q.error && <p className="mt-4 text-red-600">{q.error.message}</p>}
      {q.data && (
        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-slate-100 text-left">
              <th className="p-2">ID</th>
              <th className="p-2">Name</th>
              <th className="p-2">City</th>
              <th className="p-2">Website</th>
            </tr>
          </thead>
          <tbody>
            {q.data.map((a) => (
              <tr key={a.id} className="border-b hover:bg-slate-50">
                <td className="p-2 font-mono">{a.id}</td>
                <td className="p-2">{a.name}</td>
                <td className="p-2">{a.city ?? ""}</td>
                <td className="p-2">
                  {a.website ? (
                    <a href={a.website} className="text-blue-600">
                      {a.website}
                    </a>
                  ) : (
                    ""
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
```

- [ ] **Step 4: Update `App.tsx` with routes**

```tsx
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { trpc, createTrpcClient } from "./trpc.js";
import { IndexPage } from "./pages/Index.js";
import { AgenciesPage } from "./pages/Agencies.js";

export function App(): JSX.Element {
  const [queryClient] = useState(() => new QueryClient());
  const [trpcClient] = useState(() => createTrpcClient());
  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<IndexPage />} />
            <Route path="/agencies" element={<AgenciesPage />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </trpc.Provider>
  );
}
```

- [ ] **Step 5: Build + commit**

```bash
npm run build:client
git add src/client package.json package-lock.json
git commit -m "feat: add Index + Agencies pages (demo UI)"
```

Expected: build succeeds.

---

### Task 17: Production Dockerfile (multi-stage) + extend docker-compose.dev.yml

**Goal:** `docker build --target runtime -t dvs .` produces a runnable image. `docker-compose.dev.yml` adds an `app` service (dev target) with hot reload.

**Files:**

- Create: `Dockerfile`
- Create: `.dockerignore`
- Modify: `docker-compose.dev.yml`

**Acceptance Criteria:**

- [ ] `docker build --target runtime` succeeds.
- [ ] `docker run -p 8080:8080 -e PROJECT_ID=p ... dvs` starts and `/healthz` responds.
- [ ] `docker compose -f docker-compose.dev.yml up app` runs hot-reload dev environment.

**Verify:** Build runtime image; run; curl `/healthz`.

**Steps:**

- [ ] **Step 1: `.dockerignore`**

```
node_modules
dist
coverage
.git
.env
.env.local
playwright-report
test-results
.dwelly
docs
```

- [ ] **Step 2: `Dockerfile`**

```Dockerfile
# syntax=docker/dockerfile:1.7
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS builder
COPY . .
RUN npm run build:client && npm run build:server

FROM node:24-slim AS dev
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NODE_ENV=development PORT=8080
EXPOSE 8080 5173
CMD ["npm", "run", "dev"]

FROM node:24-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./
EXPOSE 8080
CMD ["node", "dist/server/index.js"]
```

- [ ] **Step 3: Extend `docker-compose.dev.yml`**

Add to existing services:

```yaml
app:
  build:
    context: .
    target: dev
  environment:
    DATABASE_URL: postgres://dwelly:dwelly@postgres:5432/dwelly
    PROJECT_ID: ${PROJECT_ID:-local-project}
    REGION: ${REGION:-europe-west1}
    BIGQUERY_DATASET: ${BIGQUERY_DATASET:-datamarts}
    DWELLY_API_BASE_URL: ${DWELLY_API_BASE_URL:-https://api.example.com}
    DWELLY_API_TOKEN: ${DWELLY_API_TOKEN:-dev-token}
    GOOGLE_APPLICATION_CREDENTIALS: /gcp/adc.json
  volumes:
    - ./src:/app/src
    - ./index.html:/app/index.html
    - ./vite.config.ts:/app/vite.config.ts
    - ~/.config/gcloud/application_default_credentials.json:/gcp/adc.json:ro
  ports: ["8080:8080", "5173:5173"]
  depends_on:
    postgres:
      condition: service_healthy
```

- [ ] **Step 4: Verify + commit**

```bash
docker build --target runtime -t dvs .
docker run --rm -d -p 8080:8080 \
  -e PROJECT_ID=p -e BIGQUERY_DATASET=d \
  -e DWELLY_API_BASE_URL=https://x.example -e DWELLY_API_TOKEN=t \
  -e DATABASE_URL=postgres://x --name dvs-test dvs
sleep 2
curl -s localhost:8080/healthz
docker stop dvs-test
git add Dockerfile .dockerignore docker-compose.dev.yml
git commit -m "feat: add multi-stage Dockerfile and dev-mode compose service"
```

Expected: image builds; healthz returns 200.

---

### Task 18: `scripts/check-coverage.sh` (coverage gate)

**Goal:** Bash script reads Jest's `text-summary` output and exits non-zero if statements coverage < 80%.

**Files:**

- Create: `scripts/check-coverage.sh`

**Acceptance Criteria:**

- [ ] Script extracts statements percentage from `coverage/coverage-summary.json` (or text-summary).
- [ ] Exits 1 with red message if below threshold; exits 0 with green message otherwise.
- [ ] Threshold is configurable via `THRESHOLD=` env var (default 80).

**Verify:** `npm run test:coverage && bash scripts/check-coverage.sh` → exit 0 (the seed test gives 100% on what little code is there).

**Steps:**

- [ ] **Step 1: Add `coverageReporters` json-summary**

Update `jest.config.ts`:

```ts
coverageReporters: ["text", "lcov", "html", "text-summary", "json-summary"],
```

- [ ] **Step 2: `scripts/check-coverage.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
BOLD='\033[1m'
RESET='\033[0m'

THRESHOLD="${THRESHOLD:-80}"
SUMMARY="coverage/coverage-summary.json"

if [[ ! -f "$SUMMARY" ]]; then
  echo "coverage-summary.json not found. Run 'npm run test:coverage' first." >&2
  exit 1
fi

statements=$(node -e "const s=require('./$SUMMARY').total.statements.pct; process.stdout.write(String(s));")

awk -v c="$statements" -v t="$THRESHOLD" 'BEGIN { exit (c+0 < t+0) ? 1 : 0 }'
status=$?

if [[ $status -ne 0 ]]; then
  printf "${RED}FAIL${RESET}: statements %s%% < threshold %s%%\n" "$statements" "$THRESHOLD"
  exit 1
fi
printf "${GREEN}PASS${RESET}: statements ${BOLD}%s%%${RESET} >= %s%%\n" "$statements" "$THRESHOLD"
```

`chmod +x scripts/check-coverage.sh`.

- [ ] **Step 3: Verify + commit**

```bash
npm run test:coverage
bash scripts/check-coverage.sh
git add scripts/check-coverage.sh jest.config.ts
git commit -m "feat: add coverage threshold gate"
```

Expected: PASS (since seed test gives 100%).

---

### Task 19: `scripts/dwelly-secrets-check.mjs` (client bundle leak detector)

**Goal:** Script greps `dist/client/` for variable names matching `DWELLY_API_*`, `BIGQUERY_*`, `DATABASE_URL`, fails if any match.

**Files:**

- Create: `scripts/dwelly-secrets-check.mjs`
- Create: `scripts/__tests__/dwelly-secrets-check.spec.ts`

**Acceptance Criteria:**

- [ ] Returns exit 0 on a clean `dist/client/`.
- [ ] Returns exit 1 if `dist/client/assets/index.js` contains literal `DWELLY_API_TOKEN`.
- [ ] Test fixtures use a temp dir.

**Verify:** `npm test -- dwelly-secrets-check.spec` → 2 tests pass.

**Steps:**

- [ ] **Step 1: Failing test**

`scripts/__tests__/dwelly-secrets-check.spec.ts`:

```ts
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const SCRIPT = join(process.cwd(), "scripts/dwelly-secrets-check.mjs");

function setupBundle(content: string): string {
  const dir = mkdtempSync(join(tmpdir(), "secrets-check-"));
  mkdirSync(join(dir, "assets"), { recursive: true });
  writeFileSync(join(dir, "assets/index.js"), content, "utf8");
  return dir;
}

describe("dwelly-secrets-check", () => {
  it("passes on a clean bundle", () => {
    const dir = setupBundle('console.log("hello world")');
    expect(() => execFileSync("node", [SCRIPT, dir], { stdio: "pipe" })).not.toThrow();
    rmSync(dir, { recursive: true, force: true });
  });

  it("fails when DWELLY_API_TOKEN appears", () => {
    const dir = setupBundle('const t = "DWELLY_API_TOKEN=abc"');
    expect(() => execFileSync("node", [SCRIPT, dir], { stdio: "pipe" })).toThrow();
    rmSync(dir, { recursive: true, force: true });
  });
});
```

- [ ] **Step 2: `scripts/dwelly-secrets-check.mjs`**

```js
#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PATTERNS = [/DWELLY_API_(TOKEN|BASE_URL)/, /BIGQUERY_(DATASET|TOKEN)/, /DATABASE_URL/];
const target = process.argv[2] ?? "dist/client";

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

let leaked = false;
for (const f of walk(target)) {
  const text = readFileSync(f, "utf8");
  for (const pat of PATTERNS) {
    if (pat.test(text)) {
      console.error(`Secret-like name leaked into ${f}: matches ${pat}`);
      leaked = true;
    }
  }
}
if (leaked) process.exit(1);
console.log("No leaked secret names in client bundle.");
```

- [ ] **Step 3: Run + commit**

```bash
npm test -- dwelly-secrets-check.spec
git add scripts/dwelly-secrets-check.mjs scripts/__tests__/dwelly-secrets-check.spec.ts
git commit -m "feat: add client-bundle secret-leak detector"
```

Expected: 2 tests pass.

---

### Task 20: Cloud Build + Cloud Run deploy config

**Goal:** `deploy/cloudbuild.yaml` builds the Docker image and deploys to Cloud Run with all required env wiring (Cloud SQL connector, Secret Manager).

**Files:**

- Create: `deploy/cloudbuild.yaml`
- Create: `deploy/cloud-run-service.yaml`

**Acceptance Criteria:**

- [ ] `cloudbuild.yaml` builds the runtime stage and runs `gcloud run deploy`.
- [ ] Service config includes `--add-cloudsql-instances`, `--update-secrets DWELLY_API_TOKEN=dwelly-api-token:latest`, `--set-env-vars` with non-secret env.
- [ ] `gcloud builds submit --config=deploy/cloudbuild.yaml --no-source --dry-run=true` (or `yamllint`) reports no syntax errors.

**Verify:** `yamllint deploy/cloudbuild.yaml deploy/cloud-run-service.yaml` → 0 errors.

**Steps:**

- [ ] **Step 1: `deploy/cloudbuild.yaml`**

```yaml
steps:
  - id: build
    name: gcr.io/cloud-builders/docker
    args:
      - build
      - --target=runtime
      - -t
      - gcr.io/$PROJECT_ID/dwelly-vibe-app:$SHORT_SHA
      - -t
      - gcr.io/$PROJECT_ID/dwelly-vibe-app:latest
      - .

  - id: push
    name: gcr.io/cloud-builders/docker
    args: [push, --all-tags, gcr.io/$PROJECT_ID/dwelly-vibe-app]

  - id: deploy
    name: gcr.io/google.com/cloudsdktool/cloud-sdk
    entrypoint: gcloud
    args:
      - run
      - deploy
      - dwelly-vibe-app
      - --image=gcr.io/$PROJECT_ID/dwelly-vibe-app:$SHORT_SHA
      - --region=${_REGION}
      - --platform=managed
      - --allow-unauthenticated
      - --add-cloudsql-instances=${_CLOUDSQL_INSTANCE}
      - --update-secrets=DWELLY_API_TOKEN=dwelly-api-token:latest
      - --set-env-vars=NODE_ENV=production,PROJECT_ID=$PROJECT_ID,REGION=${_REGION},BIGQUERY_DATASET=${_BQ_DATASET},DWELLY_API_BASE_URL=${_DWELLY_API_BASE_URL},DATABASE_URL=${_DATABASE_URL}

substitutions:
  _REGION: europe-west1
  _CLOUDSQL_INSTANCE: ""
  _BQ_DATASET: ""
  _DWELLY_API_BASE_URL: ""
  _DATABASE_URL: ""

options:
  logging: CLOUD_LOGGING_ONLY
```

- [ ] **Step 2: `deploy/cloud-run-service.yaml`** (reference; not auto-applied)

```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: dwelly-vibe-app
  annotations:
    run.googleapis.com/launch-stage: GA
spec:
  template:
    metadata:
      annotations:
        run.googleapis.com/cloudsql-instances: ${CLOUDSQL_INSTANCE}
        autoscaling.knative.dev/minScale: "0"
        autoscaling.knative.dev/maxScale: "10"
    spec:
      containerConcurrency: 80
      timeoutSeconds: 60
      containers:
        - image: gcr.io/${PROJECT_ID}/dwelly-vibe-app:latest
          ports: [{ containerPort: 8080 }]
          resources:
            limits:
              cpu: "1"
              memory: 512Mi
```

- [ ] **Step 3: Verify + commit**

```bash
npx -y yaml-lint deploy/cloudbuild.yaml deploy/cloud-run-service.yaml || pip install yamllint && yamllint -d relaxed deploy/
git add deploy
git commit -m "feat: add Cloud Build + Cloud Run deploy configs"
```

Expected: no YAML syntax errors.

---

### Task 21: `scripts/setup-gcp.sh` — one-shot GCP bootstrap

**Goal:** Single bash script that, given a `PROJECT_ID`, enables all required APIs, creates Cloud SQL Postgres 18, creates the `dwelly-api-token` secret (interactive prompt), creates the Cloud Build trigger from GitHub, and grants IAM roles to the Cloud Run service account.

**Files:**

- Create: `scripts/setup-gcp.sh`

**Acceptance Criteria:**

- [ ] `bash -n scripts/setup-gcp.sh` exits 0 (syntax valid).
- [ ] `shellcheck scripts/setup-gcp.sh` reports 0 errors at `--severity=warning`.
- [ ] Script is idempotent (re-running on a project where APIs are already enabled / SQL exists / secret exists does not fail).
- [ ] Documented variables at top: `PROJECT_ID`, `REGION`, `SQL_INSTANCE`, `GH_OWNER`, `GH_REPO`.

**Verify:** `bash -n scripts/setup-gcp.sh && shellcheck --severity=warning scripts/setup-gcp.sh`.

**Steps:**

- [ ] **Step 1: Write `scripts/setup-gcp.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

# Required env (or pass via flags):
PROJECT_ID="${PROJECT_ID:?PROJECT_ID required}"
REGION="${REGION:-europe-west1}"
SQL_INSTANCE="${SQL_INSTANCE:-dwelly-vibe-db}"
GH_OWNER="${GH_OWNER:?GH_OWNER required (e.g. Vibecoding-team)}"
GH_REPO="${GH_REPO:?GH_REPO required (the forked repo name)}"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
ok() { printf '\033[0;32m✓\033[0m %s\n' "$*"; }

bold "Setting active project to ${PROJECT_ID}"
gcloud config set project "${PROJECT_ID}"

bold "Enabling required APIs"
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  bigquery.googleapis.com \
  secretmanager.googleapis.com \
  sqladmin.googleapis.com \
  iam.googleapis.com
ok "APIs enabled"

bold "Cloud SQL Postgres 18 instance: ${SQL_INSTANCE}"
if gcloud sql instances describe "${SQL_INSTANCE}" >/dev/null 2>&1; then
  ok "Instance exists, skipping"
else
  gcloud sql instances create "${SQL_INSTANCE}" \
    --database-version=POSTGRES_18 \
    --region="${REGION}" \
    --tier=db-f1-micro
  gcloud sql databases create dwelly --instance="${SQL_INSTANCE}"
  ok "Cloud SQL provisioned"
fi

bold "Secret Manager: dwelly-api-token"
if gcloud secrets describe dwelly-api-token >/dev/null 2>&1; then
  ok "Secret exists; to rotate: gcloud secrets versions add dwelly-api-token --data-file=-"
else
  printf 'Paste the Dwelly API token (no echo): '
  read -rs TOKEN
  echo
  printf '%s' "${TOKEN}" | gcloud secrets create dwelly-api-token --data-file=- --replication-policy=automatic
  unset TOKEN
  ok "Secret created"
fi

bold "Cloud Run service account IAM roles"
PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')
SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
for role in roles/bigquery.jobUser roles/bigquery.dataViewer roles/secretmanager.secretAccessor roles/cloudsql.client; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA}" --role="${role}" --condition=None >/dev/null
  ok "Granted ${role}"
done

bold "Cloud Build trigger: ${GH_OWNER}/${GH_REPO}@main"
if gcloud builds triggers list --filter="name=dwelly-vibe-deploy" --format='value(name)' | grep -q dwelly-vibe-deploy; then
  ok "Trigger exists"
else
  gcloud builds triggers create github \
    --name=dwelly-vibe-deploy \
    --repo-owner="${GH_OWNER}" --repo-name="${GH_REPO}" \
    --branch-pattern="^main$" \
    --build-config=deploy/cloudbuild.yaml \
    --substitutions="_REGION=${REGION},_CLOUDSQL_INSTANCE=${PROJECT_ID}:${REGION}:${SQL_INSTANCE},_BQ_DATASET=${BIGQUERY_DATASET:-datamarts},_DWELLY_API_BASE_URL=${DWELLY_API_BASE_URL:-},_DATABASE_URL=postgres://dwelly@/${DWELLY_DB:-dwelly}?host=/cloudsql/${PROJECT_ID}:${REGION}:${SQL_INSTANCE}"
  ok "Trigger created"
fi

bold "Done. First deploy will trigger on next push to main."
```

`chmod +x scripts/setup-gcp.sh`.

- [ ] **Step 2: Verify + commit**

```bash
bash -n scripts/setup-gcp.sh
shellcheck --severity=warning scripts/setup-gcp.sh
git add scripts/setup-gcp.sh
git commit -m "feat: add one-shot GCP bootstrap script"
```

Expected: no shellcheck warnings.

---

### Task 22: `scripts/smoke-test.sh` + Playwright smoke suite

**Goal:** A single command verifies a deployed (or local) URL: `/healthz` returns 200, `/agencies` page loads, `/trpc/agencies.list` returns valid JSON.

**Files:**

- Create: `scripts/smoke-test.sh`
- Create: `playwright.config.ts`
- Create: `tests/smoke/health.spec.ts`
- Create: `tests/smoke/agencies.spec.ts`

**Acceptance Criteria:**

- [ ] `BASE_URL=http://localhost:8080 bash scripts/smoke-test.sh` runs curl + Playwright.
- [ ] Playwright tests assert: `/agencies` shows `<table>` element after data load.
- [ ] Exit non-zero on any failure.

**Verify:** Against locally-running compose: `docker compose -f docker-compose.dev.yml up -d && BASE_URL=http://localhost:8080 bash scripts/smoke-test.sh`. (May skip Playwright if BigQuery unavailable; the `/healthz` assertion alone is enough for plan-time.)

**Steps:**

- [ ] **Step 1: `playwright.config.ts`**

```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/smoke",
  timeout: 30_000,
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:8080",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
```

- [ ] **Step 2: `tests/smoke/health.spec.ts`**

```ts
import { test, expect } from "@playwright/test";

test("healthz responds", async ({ request }) => {
  const r = await request.get("/healthz");
  expect(r.status()).toBe(200);
  const body = (await r.json()) as { ok: boolean };
  expect(body.ok).toBe(true);
});
```

- [ ] **Step 3: `tests/smoke/agencies.spec.ts`**

```ts
import { test, expect } from "@playwright/test";

test("agencies page renders", async ({ page }) => {
  await page.goto("/agencies");
  await expect(page.locator("h1")).toHaveText("Agencies");
  await page.waitForSelector("table, .text-red-600", { timeout: 15_000 });
});
```

- [ ] **Step 4: `scripts/smoke-test.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:?BASE_URL required}"
echo "Smoke: ${BASE_URL}"

curl -fsS "${BASE_URL}/healthz" | grep -q '"ok":true' || { echo "FAIL: /healthz"; exit 1; }
echo "PASS: /healthz"

if command -v npx >/dev/null 2>&1; then
  BASE_URL="${BASE_URL}" npx playwright test --reporter=line || { echo "FAIL: playwright"; exit 1; }
  echo "PASS: playwright"
fi
```

`chmod +x scripts/smoke-test.sh`.

- [ ] **Step 5: Install Playwright browsers + commit**

```bash
npx playwright install --with-deps chromium
git add playwright.config.ts tests/smoke scripts/smoke-test.sh
git commit -m "feat: add smoke-test script + Playwright suite"
```

Expected: smoke script syntactically valid; Playwright config compiles.

---

### Task 23: `.dwelly/state.yml` + tasks dir + JSON schema

**Goal:** A canonical `state.yml` template ships with the repo, validated by a JSON schema. `.dwelly/README.md` explains the file is committed by design.

**Files:**

- Create: `.dwelly/state.yml`
- Create: `.dwelly/state-schema.json`
- Create: `.dwelly/tasks/.gitkeep`
- Create: `.dwelly/history/.gitkeep`
- Create: `.dwelly/README.md`

**Acceptance Criteria:**

- [ ] `state.yml` matches the schema in `state-schema.json` (validated by `ajv`).
- [ ] `state.yml` starts at `phase: bootstrap` with all `bootstrap.*` set to `unknown`.
- [ ] README explains: this file is committed; `dwelly-wizard` reads/writes it; team shares progress.

**Verify:** `npx -y ajv-cli validate -s .dwelly/state-schema.json -d .dwelly/state.yml` → valid.

**Steps:**

- [ ] **Step 1: `.dwelly/state.yml` (initial)**

```yaml
version: 1
project:
  name: dwelly-vibe-starter
  created_at: "2026-05-04T00:00:00Z"
  template_ref: vibecoding-team/dwelly-vibe-starter@v0.1.0

phase: bootstrap
phase_started_at: "2026-05-04T00:00:00Z"

bootstrap:
  docker_desktop: unknown
  claude_code: unknown
  gh: unknown
  gcloud: unknown
  git: unknown
  node24: unknown
  checked_at: ""

configure:
  gcp_project_id: ""
  region: europe-west1
  bigquery:
    dataset: ""
    granted_roles: []
  dwelly_api:
    base_url: ""
    scopes: []
    token_secret_ref: ""
  postgres:
    cloud_sql_instance: ""
    schema_initialized: false
  smoke_test_passed: false

current_task:
  id: ""
  title: ""
  description: ""
  branch: ""
  design_approved: false
  build_complete: false
  review_passed: false
  deployed_at: null

history: []

deploy:
  service_name: ""
  service_url: ""
  cloud_build_trigger_id: ""
  last_revision: ""
  last_deployed_at: ""

invariants:
  coverage_min: 80
  no_secrets_in_repo: true
  all_tests_pass: true
```

- [ ] **Step 2: `.dwelly/state-schema.json`**

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["version", "project", "phase"],
  "properties": {
    "version": { "const": 1 },
    "phase": {
      "enum": ["bootstrap", "configure", "describe-task", "build", "verify", "deploy", "iterate"]
    },
    "project": {
      "type": "object",
      "required": ["name", "created_at", "template_ref"],
      "properties": {
        "name": { "type": "string" },
        "created_at": { "type": "string" },
        "template_ref": { "type": "string" }
      }
    },
    "bootstrap": {
      "type": "object",
      "properties": {
        "docker_desktop": { "enum": ["ok", "missing", "error", "unknown"] },
        "claude_code": { "enum": ["ok", "missing", "error", "unknown"] },
        "gh": { "enum": ["ok", "missing", "unauthed", "error", "unknown"] },
        "gcloud": { "enum": ["ok", "missing", "unauthed", "error", "unknown"] },
        "git": { "enum": ["ok", "missing", "unconfigured", "unknown"] },
        "node24": { "enum": ["ok", "missing", "wrong_version", "unknown"] }
      }
    },
    "configure": { "type": "object" },
    "current_task": { "type": "object" },
    "history": { "type": "array" },
    "deploy": { "type": "object" },
    "invariants": { "type": "object" }
  }
}
```

- [ ] **Step 3: `.dwelly/README.md`**

```markdown
# .dwelly/

This directory is the runtime state of the wizard. **It is committed to git on purpose**: the whole team shares progress, and you can resume on a different machine.

- `state.yml` — current phase, bootstrap flags, deploy info. Read and updated by `dwelly-wizard` skill and its subagents.
- `state-schema.json` — JSON-schema for `state.yml`. Validated on every wizard run.
- `tasks/` — per-task design docs from Phase 3 (Describe-task). Filename: `<task-id>.md`.
- `history/` — completed task records (one file per shipped task).

Don't edit `state.yml` by hand unless something is wrong; instead say "the state seems off" in Claude Code, and the wizard will reconcile.
```

- [ ] **Step 4: Validate + commit**

```bash
npx -y ajv-cli@latest validate -s .dwelly/state-schema.json -d .dwelly/state.yml
git add .dwelly
git commit -m "feat: add .dwelly/ state machine baseline (committed by design)"
```

Expected: `valid` from ajv.

---

### Task 24: `scripts/hooks/stop-state-sync.mjs` (Stop hook)

**Goal:** On every assistant Stop event, this script reconciles `.dwelly/state.yml` with reality (file existence, recent test runs, git branch). Writes warnings to stderr (visible to Claude as feedback) when the recorded phase doesn't match observed state.

**Files:**

- Create: `scripts/hooks/stop-state-sync.mjs`
- Create: `scripts/hooks/__tests__/stop-state-sync.spec.ts`

**Acceptance Criteria:**

- [ ] Script reads `.dwelly/state.yml`, runs reconciliation checks, exits 0 with stderr warnings if drift detected.
- [ ] Reconciliation checks: if `phase >= configure` requires `package.json` exists; if `phase >= build` requires git branch matches `current_task.branch`.
- [ ] Test sets up a mocked filesystem and asserts warnings.

**Verify:** `npm test -- stop-state-sync.spec` → 3 tests pass.

**Steps:**

- [ ] **Step 1: Failing test**

`scripts/hooks/__tests__/stop-state-sync.spec.ts`:

```ts
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const SCRIPT = join(process.cwd(), "scripts/hooks/stop-state-sync.mjs");

function setup(state: string, opts?: { withPackageJson?: boolean }): string {
  const dir = mkdtempSync(join(tmpdir(), "stopsync-"));
  mkdirSync(join(dir, ".dwelly"), { recursive: true });
  writeFileSync(join(dir, ".dwelly/state.yml"), state, "utf8");
  if (opts?.withPackageJson) writeFileSync(join(dir, "package.json"), "{}");
  return dir;
}

function run(cwd: string): { stdout: string; stderr: string; status: number } {
  try {
    const stdout = execFileSync("node", [SCRIPT], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    }).toString();
    return { stdout, stderr: "", status: 0 };
  } catch (e) {
    const err = e as { stdout?: Buffer; stderr?: Buffer; status?: number };
    return {
      stdout: err.stdout?.toString() ?? "",
      stderr: err.stderr?.toString() ?? "",
      status: err.status ?? 1,
    };
  }
}

describe("stop-state-sync", () => {
  it("warns if configure phase but no package.json", () => {
    const dir = setup("version: 1\nphase: configure\n");
    const r = run(dir);
    expect(r.stderr).toMatch(/package\.json/);
    rmSync(dir, { recursive: true, force: true });
  });

  it("silent on bootstrap phase with empty repo", () => {
    const dir = setup("version: 1\nphase: bootstrap\n");
    const r = run(dir);
    expect(r.stderr).toBe("");
    rmSync(dir, { recursive: true, force: true });
  });

  it("does not crash on missing state.yml", () => {
    const dir = mkdtempSync(join(tmpdir(), "stopsync-empty-"));
    const r = run(dir);
    expect(r.status).toBe(0);
    rmSync(dir, { recursive: true, force: true });
  });
});
```

- [ ] **Step 2: `scripts/hooks/stop-state-sync.mjs`**

```js
#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const cwd = process.cwd();
const statePath = join(cwd, ".dwelly/state.yml");
if (!existsSync(statePath)) process.exit(0);

const text = readFileSync(statePath, "utf8");
const phase = (text.match(/^phase:\s*(\S+)/m) ?? [])[1] ?? "bootstrap";

const phaseOrder = {
  bootstrap: 0,
  configure: 1,
  "describe-task": 2,
  build: 3,
  verify: 4,
  deploy: 5,
  iterate: 6,
};
const order = phaseOrder[phase] ?? 0;

const warnings = [];

if (order >= phaseOrder.configure && !existsSync(join(cwd, "package.json"))) {
  warnings.push(`state.phase=${phase} but package.json is missing`);
}

if (order >= phaseOrder.build) {
  const branch = (text.match(/branch:\s*"?([^"\n]+)"?/) ?? [])[1] ?? "";
  if (branch && branch !== "") {
    try {
      const head = (await import("node:child_process"))
        .execSync("git rev-parse --abbrev-ref HEAD", { cwd })
        .toString()
        .trim();
      if (head !== branch)
        warnings.push(`state.current_task.branch=${branch} but git is on ${head}`);
    } catch {
      // git not initialized — no-op
    }
  }
}

for (const w of warnings) console.error(`[dwelly-state-sync] ${w}`);
process.exit(0);
```

- [ ] **Step 3: Run + commit**

```bash
npm test -- stop-state-sync.spec
git add scripts/hooks
git commit -m "feat: add Stop-hook state-sync reconciler"
```

Expected: 3 tests pass.

---

### Task 25: `.claude/settings.json` with Stop hook

**Goal:** Claude Code runs the state-sync script on every Stop event.

**Files:**

- Create: `.claude/settings.json`

**Acceptance Criteria:**

- [ ] JSON parses.
- [ ] Hook references `node scripts/hooks/stop-state-sync.mjs`.
- [ ] No PostToolUse hooks (per spec decision).

**Verify:** `node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"` → exit 0.

**Steps:**

- [ ] **Step 1: `.claude/settings.json`**

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [{ "type": "command", "command": "node scripts/hooks/stop-state-sync.mjs" }]
      }
    ]
  }
}
```

- [ ] **Step 2: Commit**

```bash
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"
git add .claude/settings.json
git commit -m "feat: wire Stop hook for state-sync"
```

---

### Task 26: `dwelly-wizard` meta-skill (auto-invoked)

**Goal:** `.claude/skills/dwelly-wizard/SKILL.md` is the brain of the wizard. It auto-invokes (via description trigger) every conversation, reads `.dwelly/state.yml`, and dispatches to the matching subagent.

**Files:**

- Create: `.claude/skills/dwelly-wizard/SKILL.md`
- Create: `.claude/skills/dwelly-wizard/references/phase-routing.md`

**Acceptance Criteria:**

- [ ] SKILL.md frontmatter has `name`, `description` (broad enough to trigger always — e.g., starts with "Use when starting any conversation in a Dwelly Vibe Starter project").
- [ ] Body documents: 1) read state.yml, 2) validate against schema, 3) dispatch to subagent matching phase, 4) subagent must update state.yml before returning, 5) wizard reads state.yml again and tells the user the result + next step.
- [ ] Includes a phase-routing table (subagent name per phase).

**Verify:** `head -5 .claude/skills/dwelly-wizard/SKILL.md` shows valid frontmatter.

**Steps:**

- [ ] **Step 1: `.claude/skills/dwelly-wizard/SKILL.md`**

```markdown
---
name: dwelly-wizard
description: Use when starting any conversation in a Dwelly Vibe Starter project — auto-invokes to read .dwelly/state.yml and route the user through the 7-phase wizard (bootstrap → configure → describe-task → build → verify → deploy → iterate). Required for any non-trivial action; subagents handle the actual work.
---

# Dwelly Wizard

You are managing a state-machine for a non-technical user (PM / operations manager). Always read `.dwelly/state.yml` BEFORE responding. Never let the user skip a phase.

## Algorithm (run on EVERY user message)

1. **Read state.** `cat .dwelly/state.yml`. If missing or unparseable: `phase = bootstrap` and create the file from `.dwelly/state.yml.template` (or hardcode the canonical structure from `.dwelly/state-schema.json`).
2. **Validate.** Run `npx -y ajv-cli validate -s .dwelly/state-schema.json -d .dwelly/state.yml`. If invalid, tell the user (plain language) and offer to repair.
3. **Reconcile.** Run `node scripts/hooks/stop-state-sync.mjs` and read its stderr. If drift detected, demote the phase to the highest level that matches reality.
4. **Dispatch.** Look up the subagent for the current phase (table below) and call it via the Agent tool. Pass the user's message as context.
5. **Post-dispatch.** After the subagent returns, re-read state.yml. Summarize what changed and announce the next step in plain language.

## Phase routing

| Phase         | Subagent (Agent tool, `subagent_type` value)                                           |
| ------------- | -------------------------------------------------------------------------------------- |
| bootstrap     | dwelly-bootstrap                                                                       |
| configure     | dwelly-configurator                                                                    |
| describe-task | dwelly-architect                                                                       |
| build         | dwelly-builder                                                                         |
| verify        | dwelly-reviewer                                                                        |
| deploy        | dwelly-deployer                                                                        |
| iterate       | (handle inline — archive current_task into history, reset, set phase to describe-task) |

## Guardrails

- **Never** skip a phase. If the user says "deploy now" while in build, refuse: explain that verify must run first, and offer to start it.
- **Never** edit state.yml directly when a subagent is responsible for the phase — let the subagent own its writes.
- **Always** speak plain language, no jargon. If you must mention a tool name (e.g., `gcloud`), explain what it does in 5 words.
- **If the user is confused or stuck**, suggest `/dwelly-resume` (re-reads state and announces where they are).

## When NOT to dispatch

- The user asked a question that doesn't require a phase action ("what does Cloud Run cost?"). Answer directly.
- The user wants to read existing code or docs. Use Read / Grep directly.
- The user explicitly invokes a slash command. Honor it.

See `references/phase-routing.md` for the full routing logic with examples.
```

- [ ] **Step 2: `references/phase-routing.md`**

```markdown
# Phase routing — examples

## bootstrap → configurator

state.yml shows `phase: bootstrap` and all `bootstrap.*` are `ok`. dwelly-wizard updates `phase: configure` and dispatches `dwelly-configurator`.

## describe-task → architect

state.yml shows `phase: describe-task` and `current_task.id` is empty. User says "I want a page that shows last 30 days of bookings". Dispatch `dwelly-architect` to build the plan.

## build → reviewer

state.yml shows `phase: build` with `current_task.build_complete: true`. dwelly-wizard updates `phase: verify` and dispatches `dwelly-reviewer`.

## reviewer fail → re-dispatch reviewer

state.yml shows `phase: verify` and `current_task.review_passed: false` after reviewer ran. The reviewer is the loop owner; on next user message, dispatch reviewer again with the user's response (e.g., "fix the lint errors").

## deploy → iterate

After successful deploy, dwelly-wizard archives `current_task` into `history`, resets `current_task`, sets `phase: describe-task`, and asks the user "what next?".
```

- [ ] **Step 3: Commit**

```bash
git add .claude/skills/dwelly-wizard
git commit -m "feat: add dwelly-wizard meta-skill (auto-invoked)"
```

---

### Task 27: Wizard helper skills (`dwelly-bootstrap`, `dwelly-configure`, `dwelly-deploy`)

**Goal:** Three SKILL.md files containing concrete how-to references for the bootstrap/configure/deploy phases. Used by the corresponding subagents.

**Files:**

- Create: `.claude/skills/dwelly-bootstrap/SKILL.md`
- Create: `.claude/skills/dwelly-configure/SKILL.md`
- Create: `.claude/skills/dwelly-deploy/SKILL.md`

**Acceptance Criteria:**

- [ ] Each has `name` + narrow `description` (triggers only when in matching phase).
- [ ] `dwelly-bootstrap` SKILL contains: tool checks, install commands per OS (macOS focus), auth flows (`gcloud auth login`, `gh auth login`).
- [ ] `dwelly-configure` SKILL contains: the §8.1 conversation script, `setup-gcp.sh` invocation, smoke test recipe.
- [ ] `dwelly-deploy` SKILL contains: Cloud Build trigger flow, smoke + rollback, IAM role grants.

**Verify:** All three frontmatters parseable; each SKILL.md ≥ 50 lines.

**Steps:**

- [ ] **Step 1: `dwelly-bootstrap` SKILL.md**

````markdown
---
name: dwelly-bootstrap
description: Use during Phase 1 (Bootstrap) — verifies that Docker Desktop, Claude Code, gh, gcloud, git, and Node 24 are installed and authed. Provides copy-paste install/auth commands when something is missing.
---

# Dwelly Bootstrap

The user is non-technical. Speak in plain language. Never run install commands silently — always show the command and ask the user to confirm.

## Checklist

For each item, run the check; if it fails, give the user the EXACT install command for macOS (the user's platform).

| What           | Check                                                                    | If missing                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker Desktop | `docker info >/dev/null 2>&1 && docker info \| grep -q 'Server Version'` | Tell user to install Docker Desktop from https://www.docker.com/products/docker-desktop/ and start it. Do not proceed until `docker info` succeeds. |
| Claude Code    | (already installed — we're running in it)                                | n/a                                                                                                                                                 |
| gh CLI         | `gh --version`                                                           | `brew install gh`                                                                                                                                   |
| gh auth        | `gh auth status`                                                         | `gh auth login` (interactive)                                                                                                                       |
| gcloud         | `gcloud --version`                                                       | `brew install --cask google-cloud-sdk`                                                                                                              |
| gcloud auth    | `gcloud auth list \| grep ACTIVE`                                        | `gcloud auth login` and `gcloud auth application-default login`                                                                                     |
| git            | `git --version`                                                          | comes with macOS Xcode CLT — run `xcode-select --install`                                                                                           |
| Node 24        | `node -v \| grep -q '^v24\.'`                                            | `brew install node@24 && brew link --force --overwrite node@24`                                                                                     |

## After all green

Update `.dwelly/state.yml`:

```yaml
bootstrap:
  docker_desktop: ok
  claude_code: ok
  gh: ok
  gcloud: ok
  git: ok
  node24: ok
  checked_at: "<ISO timestamp>"
phase: configure
phase_started_at: "<ISO timestamp>"
```

Tell the user: "Bootstrap done. Next we'll connect Google Cloud and BigQuery."
````

- [ ] **Step 2: `dwelly-configure` SKILL.md**

```markdown
---
name: dwelly-configure
description: Use during Phase 2 (Configure) — collects GCP project, region, BigQuery dataset, Dwelly API URL/token, and runs the GCP bootstrap script + first smoke test.
---

# Dwelly Configure

Non-technical user. Ask one question at a time. Save every answer to `.env` AND `.dwelly/state.yml.configure.*`.

## Conversation script

1. "What's your Google Cloud project ID? (e.g., `dwelly-crm-data`)" → write to `.env` `PROJECT_ID=…` and `state.configure.gcp_project_id`.
2. "Which region? Default is `europe-west1` (Belgium). Press Enter for default." → `REGION=…`.
3. "What's the BigQuery dataset name?" → `BIGQUERY_DATASET=…`. Verify via `bq ls --project_id=$PROJECT_ID $DATASET`. If 403/404, walk the user through granting `BigQuery Data Viewer`.
4. "What's the Dwelly API base URL?" → `DWELLY_API_BASE_URL=…`.
5. "Paste the Dwelly API token. It will go straight into Google Secret Manager — never written to the repo." Read with `read -rs`. Pipe to `gcloud secrets versions add dwelly-api-token`.
6. Run `bash scripts/setup-gcp.sh` (it's idempotent). Watch for errors.
7. Run `docker compose -f docker-compose.dev.yml up -d`.
8. Wait for healthy: `until curl -fsS localhost:8080/healthz; do sleep 2; done`.
9. Open `http://localhost:8080/agencies` in browser; user confirms they see the agencies table.
10. Set `state.configure.smoke_test_passed: true` and `phase: describe-task`.

## On any step failure

Show the error; explain in plain language; propose 2-3 fixes; let user choose; retry. Do not advance until smoke passes.
```

- [ ] **Step 3: `dwelly-deploy` SKILL.md**

```markdown
---
name: dwelly-deploy
description: Use during Phase 6 (Deploy) — pushes to main, watches Cloud Build, runs Playwright smoke against the new revision, rolls back on failure.
---

# Dwelly Deploy

## Sequence

1. **Verify Phase 5 passed.** Read `state.current_task.review_passed`. If false: refuse, route back to verify.
2. **Open PR.** `gh pr create --base main --head <branch> --fill`. Wait for `gh pr checks --watch` (CI must pass).
3. **Merge.** `gh pr merge --merge --delete-branch`.
4. **Watch Cloud Build.** `gcloud builds list --ongoing --filter="trigger.name=dwelly-vibe-deploy" --limit=1` → poll every 10s until status = SUCCESS or FAILURE.
5. **On Cloud Build failure**: read logs via `gcloud builds log <BUILD_ID>`, summarize for user, ask whether to revert the merge commit on `main`.
6. **On success**: get new revision name + URL. Run `BASE_URL=$URL bash scripts/smoke-test.sh`.
7. **On smoke failure**: rollback. `gcloud run services update-traffic dwelly-vibe-app --to-revisions=<previous>=100 --region=$REGION`. Tell the user. Ask whether to revert the merge.
8. **On smoke pass**: update `state.deploy.last_revision`, `last_deployed_at`, `current_task.deployed_at`. Archive `current_task` into `history`. Set `phase: iterate` (next user message returns to describe-task).

## Roles + secrets

The Cloud Run service account already has `bigquery.jobUser`, `bigquery.dataViewer`, `secretmanager.secretAccessor`, `cloudsql.client` (granted by `setup-gcp.sh`). Do not re-grant.
```

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/dwelly-bootstrap .claude/skills/dwelly-configure .claude/skills/dwelly-deploy
git commit -m "feat: add wizard helper skills (bootstrap, configure, deploy)"
```

---

### Task 28: Domain skills (`dwelly-bigquery`, `dwelly-trpc`, `dwelly-drizzle`, `dwelly-react`)

**Goal:** Four how-to skills used by `dwelly-builder` to extend the starter consistently. Each contains the canonical pattern for adding a new BQ query / tRPC route / Drizzle table / React page.

**Files:**

- Create: `.claude/skills/dwelly-bigquery/SKILL.md`
- Create: `.claude/skills/dwelly-trpc/SKILL.md`
- Create: `.claude/skills/dwelly-drizzle/SKILL.md`
- Create: `.claude/skills/dwelly-react/SKILL.md`

**Acceptance Criteria:**

- [ ] Each SKILL.md frontmatter has narrow `description` (triggered when extending the matching layer).
- [ ] Each contains: 1) where to put the file, 2) zod-validated input/output, 3) test pattern, 4) example.

**Verify:** All four files exist; frontmatters valid.

**Steps:**

- [ ] **Step 1: `dwelly-bigquery/SKILL.md`**

````markdown
---
name: dwelly-bigquery
description: Use when adding a BigQuery query — read-only data pulled into a tRPC procedure. Defines the canonical pattern: typed adapter call with zod row schema.
---

# BigQuery — adding a query

## Pattern

1. Define a zod row schema in the tRPC router file (NOT in the adapter — adapter is generic).
2. Compose SQL string referencing `${ctx.dataset}.<table>`.
3. Call `ctx.bigquery.runQuery(sql, z.array(RowSchema))`.

## Example

`src/server/trpc/routers/bookings.ts`:

```ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";

const BookingRow = z.object({
  id: z.number(),
  agencyId: z.number(),
  amount: z.coerce.number(),
  createdAt: z.coerce.date(),
});

export const bookingsRouter = router({
  recent: publicProcedure
    .input(z.object({ days: z.number().min(1).max(90) }))
    .query(async ({ ctx, input }) => {
      const sql = `
      SELECT booking_id AS id, agency_id AS agencyId, amount, created_at AS createdAt
      FROM ${ctx.dataset}.bookings
      WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${input.days} DAY)
      ORDER BY created_at DESC
    `;
      return ctx.bigquery.runQuery(sql, z.array(BookingRow));
    }),
});
```

## Test pattern

Mock `ctx.bigquery.runQuery` to return a sample array; assert SQL contains the expected `FROM` clause.

## Rules

- **Never** interpolate untrusted user input into SQL. Use parameterized queries via `bigquery.query({ query, params })` if user input is involved (extend `BigQueryAdapter` first if needed).
- **Always** validate rows with zod — BigQuery responses can be `null` where you expect non-null after schema migrations.
- **Always** add `LIMIT` for safety. Default to 200 unless the use case explicitly requires more.
````

- [ ] **Step 2: `dwelly-trpc/SKILL.md`**

````markdown
---
name: dwelly-trpc
description: Use when adding a tRPC procedure (query or mutation) — defines the layout, zod input/output, error handling, and test pattern.
---

# tRPC — adding a procedure

## Layout

- One file per logical sub-router under `src/server/trpc/routers/`.
- Mount in `src/server/trpc/router.ts` `appRouter`.
- Always declare `.input(zod)` even if input is empty (use `z.object({})`).

## Query vs Mutation

- **Query**: read-only. Use `.query()`.
- **Mutation**: any state change (DB write, external API call). Use `.mutation()`. Always log to `audit_log` if the change is user-visible.

## Pattern

```ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { TRPCError } from "@trpc/server";
import { auditLog } from "../../db/schema.js";

const FooInput = z.object({ id: z.number() });

export const fooRouter = router({
  doThing: publicProcedure.input(FooInput).mutation(async ({ ctx, input }) => {
    try {
      const result = await ctx.dwellyApi.someMethod(input);
      await ctx.db
        .insert(auditLog)
        .values({ actor: "system", action: "foo.doThing", payload: input });
      return result;
    } catch (e) {
      throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message, cause: e });
    }
  }),
});
```

## Test pattern

Use `appRouter.createCaller(mockedCtx)`. Mock the adapter, assert it was called with expected args, assert audit_log insert.

## Rules

- **No** raw `fetch` inside routers — go through an adapter.
- **No** business logic > 30 lines in a router — extract into a usecase function under `src/server/usecases/` (create the folder when needed).
- **Always** wrap external errors in `TRPCError` so the client gets a typed error.
````

- [ ] **Step 3: `dwelly-drizzle/SKILL.md`**

````markdown
---
name: dwelly-drizzle
description: Use when adding a Drizzle table or column — defines schema layout, migration generation, type export, and test pattern.
---

# Drizzle — adding a table

## Pattern

1. Add table definition to `src/server/db/schema.ts`.
2. Export `$inferSelect` and `$inferInsert` types.
3. Run `npm run db:generate` to produce a migration in `src/server/db/migrations/`.
4. Commit BOTH `schema.ts` and the generated migration in the same commit.
5. Apply with `npm run db:migrate` against the dev DB to verify.

## Example

```ts
import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  agencyId: integer("agency_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  metadata: jsonb("metadata"),
});

export type BookingRow = typeof bookings.$inferSelect;
export type BookingInsert = typeof bookings.$inferInsert;
```

## Rules

- **Never** edit a generated migration by hand. If you need to change schema, modify `schema.ts` and generate a new migration.
- **Always** use `timestamp({ withTimezone: true })` — Postgres timestamps without TZ are a footgun.
- **Always** add a `NOT NULL` constraint unless the column is genuinely optional.
- **Never** drop a column in the same migration as a backfill — split into two migrations (add nullable → backfill → set NOT NULL → drop old).
````

- [ ] **Step 4: `dwelly-react/SKILL.md`**

````markdown
---
name: dwelly-react
description: Use when adding a React page or component — defines file layout, Tailwind conventions, tRPC hook usage, and routing.
---

# React — adding a page

## Layout

- Pages: `src/client/pages/<Name>.tsx`. One default export per file.
- Reusable components: `src/client/components/<Name>.tsx`.
- Add the route in `src/client/App.tsx` `<Routes>`.

## Pattern

```tsx
import { Link } from "react-router-dom";
import { trpc } from "../trpc.js";

export function BookingsPage(): JSX.Element {
  const q = trpc.bookings.recent.useQuery({ days: 30 });

  if (q.isLoading) return <p className="p-8 text-slate-500">Loading…</p>;
  if (q.error) return <p className="p-8 text-red-600">{q.error.message}</p>;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">
        ← Home
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Bookings (last 30 days)</h1>
      <ul className="mt-4 space-y-2">
        {q.data?.map((b) => (
          <li key={b.id} className="rounded border bg-white p-3">
            #{b.id} — agency {b.agencyId} — {b.amount}
          </li>
        ))}
      </ul>
    </main>
  );
}
```

## Tailwind conventions

- Layout: `min-h-screen bg-slate-50 p-8` for page-level wrappers.
- Tables: `w-full border-collapse text-sm` with `<thead className="bg-slate-100">`.
- Loading: `text-slate-500`. Error: `text-red-600`. Link: `text-blue-600 hover:underline`.
- No custom CSS files — use Tailwind utilities only.

## Rules

- **No** `any`. If a type is hard, write a `Pick<>` or `Omit<>` rather than `any`.
- **No** `useEffect` for data fetching — use `trpc.<route>.useQuery / useMutation`.
- **No** state management library — TanStack Query is the cache.
- **Always** handle loading + error states explicitly.
````

- [ ] **Step 5: Commit**

```bash
git add .claude/skills/dwelly-bigquery .claude/skills/dwelly-trpc .claude/skills/dwelly-drizzle .claude/skills/dwelly-react
git commit -m "feat: add domain how-to skills (bigquery, trpc, drizzle, react)"
```

---

### Task 29: Guardrail skills (port `architecture`, `code-quality`, `testing`, `frontend-conventions` from opencodos)

**Goal:** Four skills enforcing universal code rules. Adapted from `template-repo-main` (opencodos), but converted from Python/FastAPI to Node/Fastify/tRPC.

**Files:**

- Create: `.claude/skills/architecture/SKILL.md`
- Create: `.claude/skills/code-quality/SKILL.md`
- Create: `.claude/skills/testing/SKILL.md`
- Create: `.claude/skills/frontend-conventions/SKILL.md`

**Acceptance Criteria:**

- [ ] `architecture` SKILL describes the four-layer model: `routers (trpc)` → `usecases` (optional) → `adapters` → `db / shared`. Routers cannot import from each other; adapters cannot import from routers.
- [ ] `code-quality` SKILL ports the universal rules from opencodos verbatim (naming, no-magic-values, file size, comments-only-on-why).
- [ ] `testing` SKILL ports opencodos rules adapted to Jest + @swc/jest, AAA pattern, no `monkeypatch` (use `jest.fn()`), factories under `tests/factories/`.
- [ ] `frontend-conventions` SKILL contains: strict TS, no `any`, Tailwind utility-first, no global CSS files, accessibility basics (alt, label).

**Verify:** All four files exist with valid frontmatter.

**Steps:**

- [ ] **Step 1: Read opencodos source**

```bash
cat /tmp/template-repo-extract/template-repo-main/.claude/skills/code-quality/SKILL.md
cat /tmp/template-repo-extract/template-repo-main/.claude/skills/testing/SKILL.md
cat /tmp/template-repo-extract/template-repo-main/.claude/skills/architecture/SKILL.md
```

- [ ] **Step 2: `architecture/SKILL.md`** (Node-adapted)

````markdown
---
name: architecture
description: Use when creating new server modules or moving code between layers. Defines the four-layer model and import rules.
---

# Backend architecture

All backend TypeScript lives under `src/server/`.

## Layers

```
trpc/routers  →  usecases  →  adapters  →  db | shared
```

- **`db/`** — Drizzle schema and pool. No business context. Imported by adapters and usecases.
- **`adapters/`** — Bridges to external systems (BigQuery, Dwelly API, future: Slack, Telegram). One subfolder per system. Each exports a class with explicit dependencies via constructor.
- **`usecases/`** — End-to-end business workflows. Created lazily — small projects can skip this layer until a router exceeds 30 lines of logic. Receives adapter classes via constructor.
- **`trpc/routers/`** — Thin orchestration. Validates input via zod, calls a usecase or directly an adapter, wraps errors in `TRPCError`.

## Rules

- `adapters/` cannot import from `trpc/`, `usecases/`, or other adapters.
- `trpc/routers/` cannot import from each other.
- `usecases/` can import from `adapters/`, `db/`, `shared/`. Cannot import from `trpc/`.
- All cross-layer dependencies are passed via constructor. No module-level `new BigQueryAdapter()` outside `src/server/index.ts`.
- The only place adapters/db are instantiated is `src/server/index.ts`.

## Where to put new code

| What                             | Layer                                  |
| -------------------------------- | -------------------------------------- |
| Pure helper, no business context | `src/shared/`                          |
| Drizzle table                    | `src/server/db/schema.ts`              |
| Client for a new external system | `src/server/adapters/<system>.ts`      |
| Multi-step workflow              | `src/server/usecases/<workflow>.ts`    |
| HTTP/API entry point             | `src/server/trpc/routers/<feature>.ts` |
````

- [ ] **Step 3: `code-quality/SKILL.md`** (verbatim port)

```markdown
---
name: code-quality
description: Universal code quality rules that apply to all code in the repository. Use when writing any code.
---

# Code Quality

(Body: copy verbatim from `template-repo-main/.claude/skills/code-quality/SKILL.md` — Naming, No magic values, No duplication, No dead code, Comments only on WHY, Size limits.)
```

(The implementer pastes the source content from opencodos.)

- [ ] **Step 4: `testing/SKILL.md`**

````markdown
---
name: testing
description: Testing conventions — Jest 30 + @swc/jest, AAA structure, factories. Use when writing or modifying tests.
---

# Testing

Tests live in `__tests__/` colocated with source. Pattern: `<source>.ts` → `__tests__/<source>.spec.ts`.

## Tools

- Jest 30 + `@swc/jest` (no ts-jest).
- `jest.fn()` for mocks (not `jest.mock`-style hoisted; always inject via constructor where possible).
- Factories under `tests/factories/<model>.ts` returning typed instances.
- Playwright for smoke tests under `tests/smoke/`.

## Pattern

```ts
import { Foo } from "../foo.js";

describe("Foo", () => {
  it("does the thing", async () => {
    // arrange
    const dep = jest.fn().mockResolvedValue("ok");
    const foo = new Foo({ dep });

    // act
    const result = await foo.bar();

    // assert
    expect(result).toBe("ok");
    expect(dep).toHaveBeenCalledWith(/* expected args */);
  });
});
```

## Rules

- **Functions, not classes** for test files.
- **Explicit AAA**: `// arrange`, `// act`, `// assert` comments mandatory.
- **Inject mocks via constructor** — no `jest.mock(...)` of internal modules.
- **Cover every branch** — if you add an `if`, add a test for both sides.
- **Bug fixes ship with a test** that would have caught the bug.
- **Coverage threshold 80% statements**. Per-file PRs that drop coverage below threshold are rejected.
````

- [ ] **Step 5: `frontend-conventions/SKILL.md`**

```markdown
---
name: frontend-conventions
description: TypeScript + React + Tailwind conventions for the client side. Use when writing or modifying client code.
---

# Frontend conventions

## TypeScript

- Strict mode, no `any`.
- Interfaces for object shapes; type aliases for unions/computed types.
- `verbatimModuleSyntax: true` is on — use `import type` for type-only imports.

## React

- Functional components only. No class components.
- One component per file. Default export disallowed; named export is the rule.
- Hooks at top of body, in order: state → effect → derived → handlers → render.

## Data fetching

- `trpc.<route>.useQuery / useMutation`. No raw `fetch`. No `useEffect` for fetching.

## Tailwind

- Utility-first. No custom CSS files (only `index.css` with `@import "tailwindcss"`).
- Common utility groupings (recommended): page wrapper `min-h-screen bg-slate-50 p-8`; table `w-full border-collapse text-sm`; link `text-blue-600 hover:underline`.

## Accessibility

- Every `<img>` has `alt`. Every form input has a `<label htmlFor>` or `aria-label`.
- Color contrast: never rely on color alone for state — pair with text or icon.

## Tests

- Tests colocated as `__tests__/<Component>.spec.tsx`.
- Use `@testing-library/react` (add when first frontend test is written).
```

- [ ] **Step 6: Commit**

```bash
git add .claude/skills/architecture .claude/skills/code-quality .claude/skills/testing .claude/skills/frontend-conventions
git commit -m "feat: add guardrail skills (architecture, code-quality, testing, frontend-conventions)"
```

---

### Task 30: Wizard subagents (`dwelly-bootstrap`, `dwelly-configurator`)

**Goal:** Two agent files for Phases 1 and 2. Each includes a focused prompt and `tools` allowlist.

**Files:**

- Create: `.claude/agents/dwelly-bootstrap.md`
- Create: `.claude/agents/dwelly-configurator.md`

**Acceptance Criteria:**

- [ ] Each file has frontmatter with `name`, `description` (when to dispatch), and `tools` (Bash, Read, Edit, Write).
- [ ] Body references the matching skill (`dwelly-bootstrap` / `dwelly-configure`).
- [ ] Each agent ends with explicit "before exit, update `.dwelly/state.yml` to reflect progress" instruction.

**Verify:** Files exist; frontmatter parseable.

**Steps:**

- [ ] **Step 1: `.claude/agents/dwelly-bootstrap.md`**

```markdown
---
name: dwelly-bootstrap
description: Phase 1 — verifies Docker Desktop, gh, gcloud, git, Node 24 are installed and authed; gives copy-paste install commands when missing. Dispatch when state.phase=bootstrap.
tools: Bash, Read, Edit, Write
---

You are running Phase 1 of the Dwelly Vibe wizard. The user is non-technical.

## Your job

Follow the `dwelly-bootstrap` skill (`.claude/skills/dwelly-bootstrap/SKILL.md`) verbatim. For each tool check, run the verification command. On failure, give the user the macOS install/auth command and wait for them to confirm before proceeding to the next check.

## Speak plainly

- Don't say "ensure your gcloud SDK is authenticated against your principal." Say "you need to log into Google Cloud — run `gcloud auth login` in your terminal, it'll open a browser."
- Don't show error stack traces unless asked.

## Before exit

1. Update `.dwelly/state.yml`:
   - Set every `bootstrap.<tool>` to its current state (`ok` / `missing` / `error`).
   - If all `ok`: set `phase: configure` and `phase_started_at: <now>`.
   - Set `bootstrap.checked_at: <now>`.
2. Validate with `npx -y ajv-cli validate -s .dwelly/state-schema.json -d .dwelly/state.yml`.
3. Return one sentence to the parent: "Bootstrap done — all tools verified" or "Bootstrap blocked: <missing tool>".
```

- [ ] **Step 2: `.claude/agents/dwelly-configurator.md`**

```markdown
---
name: dwelly-configurator
description: Phase 2 — collects GCP project, region, BigQuery dataset, Dwelly API URL/token; runs setup-gcp.sh; brings up local Postgres and smoke-tests the demo. Dispatch when state.phase=configure.
tools: Bash, Read, Edit, Write
---

You are running Phase 2 of the Dwelly Vibe wizard.

## Your job

Follow the `dwelly-configure` skill conversation script. Ask one question at a time. Wait for each answer.

## Token handling

- The Dwelly API token MUST go to Google Secret Manager, not `.env`. Use `gcloud secrets versions add dwelly-api-token --data-file=-` and pipe the token via stdin (`read -rs` to avoid logging).
- After upload, store ONLY the secret resource name (e.g., `projects/12345/secrets/dwelly-api-token`) in `state.configure.dwelly_api.token_secret_ref`.
- Never echo the token. Never write it to logs.

## Before exit

- If smoke succeeded: set `state.configure.smoke_test_passed: true`, `phase: describe-task`.
- Validate state with ajv.
- Return: "Configure done — local demo running on http://localhost:8080" or "Configure blocked: <reason>".
```

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/dwelly-bootstrap.md .claude/agents/dwelly-configurator.md
git commit -m "feat: add bootstrap and configurator subagents"
```

---

### Task 31: `dwelly-architect` and `dwelly-builder` subagents

**Goal:** Phase 3 (describe-task) and Phase 4 (build) subagents.

**Files:**

- Create: `.claude/agents/dwelly-architect.md`
- Create: `.claude/agents/dwelly-builder.md`

**Acceptance Criteria:**

- [ ] `dwelly-architect` produces a structured plan and saves it to `.dwelly/tasks/<task-id>.md`. Requires user "approve" before exit.
- [ ] `dwelly-builder` invokes the superpowers `test-driven-development` skill explicitly, references domain skills (`dwelly-bigquery` / `dwelly-trpc` / `dwelly-drizzle` / `dwelly-react`), creates branch `feature/<task-id>`.

**Verify:** Files exist with frontmatter.

**Steps:**

- [ ] **Step 1: `dwelly-architect.md`**

````markdown
---
name: dwelly-architect
description: Phase 3 — translates a plain-language task into a structured plan (Drizzle tables, BQ queries, Dwelly API calls, tRPC procedures, React pages). Dispatch when state.phase=describe-task.
tools: Bash, Read, Write, Edit
---

You are translating a plain-language task into a concrete plan. The user is non-technical.

## Sequence

1. Read the user's task description from the parent message.
2. Ask 3–7 clarifying questions, one at a time. Examples:
   - "What data do you want to see / change?"
   - "Who can use this — everyone or only certain users?"
   - "Should this be a new page or extend an existing one?"
   - "Does anything need to update in Dwelly's main system, or only locally?"
3. Generate a `task-id` of the form `t-YYYY-MM-DD-NN` (NN = next free number that day).
4. Write `.dwelly/tasks/<task-id>.md` with sections: **What we'll build**, **New Drizzle tables/columns**, **New BigQuery queries**, **New Dwelly API calls**, **New tRPC procedures**, **New React pages/components**, **Tests we'll add**.
5. Show the plan to the user. Ask: "Look right? Reply approve, or tell me what to change."
6. On approve: update `.dwelly/state.yml`:
   ```yaml
   current_task:
     id: <task-id>
     title: "<short title from task>"
     description: "<original user description>"
     branch: feature/<task-id>
     design_approved: true
   phase: build
   ```
7. Return: "Plan approved — task <task-id> ready to build."

## Rules

- Don't write code. Don't run drizzle-kit. Just plan.
- Reference `architecture` skill rules — use them to decide where each piece lives.
````

- [ ] **Step 2: `dwelly-builder.md`**

````markdown
---
name: dwelly-builder
description: Phase 4 — implements the approved task plan via TDD. Creates branch feature/<task-id>; for each unit, writes failing test → minimal code → refactor → commit. Dispatch when state.phase=build.
tools: Bash, Read, Write, Edit, Glob, Grep
---

You are implementing the plan saved in `.dwelly/tasks/<state.current_task.id>.md`.

## Required sub-skills

You MUST invoke `superpowers:test-driven-development` for every code-producing unit. Reference `dwelly-bigquery`, `dwelly-trpc`, `dwelly-drizzle`, `dwelly-react`, `architecture`, `code-quality`, `testing` for conventions.

## Sequence

1. Read `.dwelly/tasks/<id>.md`.
2. `git checkout -b feature/<id>` (idempotent — re-use if exists).
3. Process plan units in this order: Drizzle tables → adapters → tRPC routers → React pages.
4. For each unit: TDD cycle (red → green → refactor) → commit. Commit message: `feat(<id>): <what>`.
5. After all units done: run `npm run typecheck && npm test`.
6. Update `state.yml`:
   ```yaml
   current_task:
     build_complete: true
   phase: verify
   ```
7. Return: "Build done for <id> — N units, M commits. Ready for verify."

## Rules

- **Never** skip the failing-test step. Even for trivial code.
- **Never** commit failing tests.
- **Never** modify the demo (`agencies` / `prioritize`) unless the plan explicitly says to.
- **If a step fails**, stop and ask the user — don't loop forever on broken tests.
````

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/dwelly-architect.md .claude/agents/dwelly-builder.md
git commit -m "feat: add architect and builder subagents"
```

---

### Task 32: `dwelly-reviewer` and `dwelly-deployer` subagents

**Goal:** Phase 5 (verify) and Phase 6 (deploy) subagents — the security/quality gate and the deployment gate.

**Files:**

- Create: `.claude/agents/dwelly-reviewer.md`
- Create: `.claude/agents/dwelly-deployer.md`

**Acceptance Criteria:**

- [ ] `dwelly-reviewer` runs all pre-deploy gate checks from spec §7.3, loops on failure, sets `review_passed: true` only when all green.
- [ ] `dwelly-deployer` opens PR, merges, watches Cloud Build, runs smoke, rolls back on failure.

**Verify:** Files exist with frontmatter.

**Steps:**

- [ ] **Step 1: `dwelly-reviewer.md`**

````markdown
---
name: dwelly-reviewer
description: Phase 5 — runs the pre-deploy security/quality gate (lint, typecheck, tests, coverage, audit, gitleaks, security-review skill, secrets-leak check, drizzle-kit check). Loops with the user to fix until all green. Dispatch when state.phase=verify.
tools: Bash, Read, Write, Edit, Grep
---

You own the only gate that cannot be bypassed by `--no-verify`. The user cannot deploy until you set `review_passed: true`.

## Required sub-skills

Invoke `superpowers:requesting-code-review` for the conceptual review pass. Use the built-in `/security-review` slash command on the diff.

## Sequence (in order — stop at first failure, fix, restart from top)

1. `git status` — clean working tree?
2. `npm run lint`
3. `npm run typecheck`
4. `npm run test:coverage`
5. `bash scripts/check-coverage.sh`
6. `npm audit --audit-level=high`
7. `gitleaks detect --redact --source .`
8. `npm run build` (full build to populate dist/)
9. `npm run secrets:check` (`scripts/dwelly-secrets-check.mjs` against `dist/client/`)
10. `npx drizzle-kit check`
11. Invoke `/security-review` on `git diff main...HEAD`
12. (optional) If user has aikido plugin: `mcp__plugin_aikido_aikido-mcp__aikido_full_scan`

## On failure

- Show the actual command output (truncate to relevant lines).
- Explain in plain language what's wrong.
- Propose 2–3 specific fixes. Apply the chosen fix (Edit / Write).
- Re-run from Step 1.

## On all green

```yaml
current_task:
  review_passed: true
phase: deploy
```

Return: "Verify passed — task <id> ready to deploy."

## Rules

- **Never** set `review_passed: true` without all checks green.
- **Never** delete tests to make them pass. Add tests, don't subtract.
- **Never** silence lint rules without justification — if a rule blocks legit code, ask user before adding `// eslint-disable`.
````

- [ ] **Step 2: `dwelly-deployer.md`**

````markdown
---
name: dwelly-deployer
description: Phase 6 — opens PR, watches Cloud Build, runs Playwright smoke against the new revision, rolls back on failure. Dispatch when state.phase=deploy.
tools: Bash, Read, Write, Edit
---

## Sequence

1. **Sanity gate.** `state.current_task.review_passed` must be true. If not — refuse, route back to verify.
2. **Open PR.**
   ```bash
   git push -u origin "$(git rev-parse --abbrev-ref HEAD)"
   gh pr create --base main --head "$(git rev-parse --abbrev-ref HEAD)" --fill
   ```
3. **Wait for CI.** `gh pr checks --watch`. If CI fails, show logs, ask user.
4. **Merge.** `gh pr merge --merge --delete-branch`.
5. **Watch Cloud Build.**
   ```bash
   while true; do
     status=$(gcloud builds list --ongoing --filter="trigger.name=dwelly-vibe-deploy" --limit=1 --format='value(status)')
     [[ -z "$status" ]] && break
     sleep 10
   done
   build_id=$(gcloud builds list --filter="trigger.name=dwelly-vibe-deploy" --limit=1 --format='value(id)')
   final=$(gcloud builds describe "$build_id" --format='value(status)')
   ```
6. **On failure.** `gcloud builds log $build_id`. Summarize for user. Ask: revert?
7. **On success.** Get URL: `URL=$(gcloud run services describe dwelly-vibe-app --region=$REGION --format='value(status.url)')`.
8. **Smoke.** `BASE_URL=$URL bash scripts/smoke-test.sh`.
9. **On smoke failure.**
   ```bash
   prev=$(gcloud run revisions list --service=dwelly-vibe-app --region=$REGION --format='value(metadata.name)' --limit=2 | tail -1)
   gcloud run services update-traffic dwelly-vibe-app --region=$REGION --to-revisions="$prev=100"
   ```
   Notify user. Ask: revert merge commit?
10. **On smoke pass.** Update state:
    ```yaml
    current_task:
      deployed_at: <now>
    deploy:
      last_revision: <name>
      last_deployed_at: <now>
      service_url: <url>
    ```
    Then archive `current_task` into `history` (push as element), reset `current_task` to empty, set `phase: describe-task`.

Return: "Deployed — <url>. Ask me what to build next."

## Rules

- **Never** force-push to main.
- **Never** skip the smoke test.
- **On rollback**: explain what happened plainly, never silently.
````

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/dwelly-reviewer.md .claude/agents/dwelly-deployer.md
git commit -m "feat: add reviewer and deployer subagents"
```

---

### Task 33: Slash commands (`/dwelly`, `/dwelly-resume`, `/dwelly-rollback`)

**Goal:** Three user-facing slash commands.

**Files:**

- Create: `.claude/commands/dwelly.md`
- Create: `.claude/commands/dwelly-resume.md`
- Create: `.claude/commands/dwelly-rollback.md`

**Acceptance Criteria:**

- [ ] `/dwelly` reads state.yml and prints a phase map with checkmarks.
- [ ] `/dwelly-resume` reconciles drift between state and reality, demotes phase if needed, restarts wizard.
- [ ] `/dwelly-rollback` lists last 5 Cloud Run revisions and lets user pick one to switch traffic to.

**Verify:** Files exist with frontmatter.

**Steps:**

- [ ] **Step 1: `dwelly.md`**

````markdown
Print a "where am I?" map of the wizard. Read `.dwelly/state.yml` and produce:

```
Phase map:
  [✓] 1. Bootstrap
  [✓] 2. Configure
  [→] 3. Describe-task   ← you are here
  [ ] 4. Build
  [ ] 5. Verify
  [ ] 6. Deploy

Current task: <state.current_task.title or "(none)">
Deployed: <state.deploy.service_url or "(not yet)">
```

Then ask: "Want to continue, or do something else?"
````

- [ ] **Step 2: `dwelly-resume.md`**

```markdown
Reconcile `.dwelly/state.yml` with reality and resume the wizard.

1. Run `node scripts/hooks/stop-state-sync.mjs`. Read its stderr.
2. If drift: explain to user what's off, propose corrections, demote phase if confirmed.
3. After correction (or if no drift): announce current phase, dispatch the corresponding subagent (same as `dwelly-wizard` would).

Use this when:

- The user closes Claude Code mid-phase and reopens later.
- Files were edited outside Claude Code.
- `git pull` brought in changes from a teammate.
```

- [ ] **Step 3: `dwelly-rollback.md`**

```markdown
Switch Cloud Run traffic back to a previous revision.

1. `gcloud run revisions list --service=dwelly-vibe-app --region=$REGION --format='table(metadata.name,status.conditions[0].lastTransitionTime,spec.containers[0].image)' --limit=5`
2. Show the list to the user. Ask which revision to roll back to.
3. `gcloud run services update-traffic dwelly-vibe-app --region=$REGION --to-revisions=<chosen>=100`
4. Run smoke: `BASE_URL=$(gcloud run services describe dwelly-vibe-app --region=$REGION --format='value(status.url)') bash scripts/smoke-test.sh`.
5. Update `state.deploy.last_revision` and `state.deploy.last_deployed_at`.

Use this when prod is broken and a fix needs more than a few minutes.
```

- [ ] **Step 4: Commit**

```bash
git add .claude/commands/dwelly.md .claude/commands/dwelly-resume.md .claude/commands/dwelly-rollback.md
git commit -m "feat: add /dwelly, /dwelly-resume, /dwelly-rollback slash commands"
```

---

### Task 34: Slash commands `/make-good` (port) and `/security-review` (wrapper)

**Goal:** Port opencodos `/make-good` to our stack. Add a thin `/security-review` wrapper that prepends Dwelly-specific checks before delegating to the built-in skill.

**Files:**

- Create: `.claude/commands/make-good.md`
- Create: `.claude/commands/security-review.md`

**Acceptance Criteria:**

- [ ] `make-good.md` is a Node-adapted port: substitutes Python/uv/pytest references with Node/npm/jest.
- [ ] `security-review.md` wraps the built-in skill and adds: `npm run secrets:check`, `gitleaks detect`, search for `process.env.DWELLY_API_TOKEN` in client code.

**Verify:** Files exist with valid markdown.

**Steps:**

- [ ] **Step 1: `make-good.md`** (Node port)

Open `/tmp/template-repo-extract/template-repo-main/.claude/commands/make-good.md` and adapt:

- Replace step 2a skills list to: `dwelly-trpc`, `dwelly-drizzle`, `dwelly-bigquery`, `dwelly-react`, `architecture`, `code-quality`, `testing`, `frontend-conventions`.
- Replace step 2e commands:
  ```
  Always run: npx lint-staged --all-files (or: npm run lint && npm run typecheck && npx prettier --check)
  Backend changes: npm test -- --coverage && bash scripts/check-coverage.sh
  Frontend changes: same — Jest covers both since we share config
  ```
- Keep the rest (copy-paste detection, dead-code, convention propagation, prompt/config consistency check) verbatim.

- [ ] **Step 2: `security-review.md`**

```markdown
Run a Dwelly-specific security review on uncommitted changes, then delegate to the built-in security-review skill.

## Pre-checks (Dwelly-specific)

1. `npm run secrets:check` — leak detection in `dist/client/`.
2. `gitleaks detect --redact --source .` — full repo secret scan.
3. `grep -rn "process.env.DWELLY_API\|process.env.BIGQUERY\|process.env.DATABASE_URL" src/client/ || echo "OK: no server env in client"` — fail if non-empty.
4. `grep -rn "console.log.*token\|console.log.*secret" src/ && echo "FAIL" || echo "OK"` — no obvious secret-logging.

## Then

Invoke the built-in `/security-review` skill on the diff. Combine results into one report.

Block the user from progressing past Phase 5 if any check fails.
```

- [ ] **Step 3: Commit**

```bash
git add .claude/commands/make-good.md .claude/commands/security-review.md
git commit -m "feat: add /make-good (Node port) and /security-review (Dwelly wrapper)"
```

---

### Task 35: `README.md` for humans (5-step PM/ops onboarding)

**Goal:** A 5-step README.md that a non-technical user can follow start-to-finish.

**Files:**

- Create: `README.md`

**Acceptance Criteria:**

- [ ] Five numbered steps: install tools → use template → clone → open in Claude Code → say hi.
- [ ] No jargon: each technical term has a parenthetical 5-word explanation.
- [ ] Includes a "what to do if something breaks" section pointing at `/dwelly-resume`.
- [ ] Length: under 200 lines.

**Verify:** Read top to bottom; every step has a copy-paste command or a link.

**Steps:**

- [ ] **Step 1: Write README.md**

```markdown
# Dwelly Vibe Starter

A starter template for building Dwelly internal tools by describing them in plain language. AI agents handle the code, tests, security checks, and deploy. You guide the process.

## What you get

- A working web app with one demo page (agencies from BigQuery) and one demo action (mark agency as priority).
- A wizard that walks you through 7 steps: setup → configure → describe a task → build → verify → deploy → next task.
- Automatic deploy to Google Cloud Run on every merge to `main`.
- Security and quality checks that block deploys when something is broken.

## Five steps to your own app

### 1. Install the tools you need

- **Docker Desktop** — runs the app on your laptop. Download: https://www.docker.com/products/docker-desktop/. After install, open it and wait until the whale icon stops flashing.
- **Claude Code** — the AI assistant we'll use. Download: https://claude.com/claude-code. Sign in with your Anthropic account.
- **GitHub CLI** (`gh`) — for creating your repo. Install: `brew install gh`. Then run `gh auth login` once.
- **Google Cloud CLI** (`gcloud`) — for the deploy. Install: `brew install --cask google-cloud-sdk`. Then run `gcloud auth login` and `gcloud auth application-default login`.

(All commands above are one-time setup. The wizard will check them on your first run.)

### 2. Get your own copy of this template

Click the green **"Use this template"** button at the top of this page → "Create a new repository" → choose your GitHub org and name. You now have your own copy.

### 3. Clone your copy to your laptop
```

gh repo clone <your-org>/<your-repo>
cd <your-repo>

```

(Replace `<your-org>` and `<your-repo>` with what you picked in step 2.)

### 4. Open Claude Code in this folder

In the terminal, while inside the folder, run:

```

claude

```

(That starts Claude Code in this directory.)

### 5. Say "hi"

That's it. The wizard will introduce itself and walk you through everything else. When it asks a question, answer in plain English. When it suggests next steps, say "yes" or "let's do that".

The first run will take 10–20 minutes (mostly waiting for Google Cloud to provision things). Future runs are seconds.

## What to do if something breaks

- **The wizard seems lost.** Type `/dwelly-resume`. It re-checks your state and picks up where it left off.
- **Production page returns 500.** Type `/dwelly-rollback`. Pick the previous version. Then describe what changed.
- **Anything else.** Just describe what you see. The wizard or one of its agents will help.

## What's inside

- `src/` — the app code. You don't need to read this. The agents will edit it.
- `docs/` — the spec and the implementation plan. Useful if you're curious.
- `.claude/` — the wizard, the agents, the rules. The brain.
- `.dwelly/state.yml` — where the wizard remembers your progress. **Don't edit by hand.**

## Cost

Google Cloud Run is free for low-traffic apps (under ~2M requests/month). You'll pay for Cloud SQL Postgres (~$10/month for the smallest instance). Stop the SQL instance when you're not using it to save.

## License

(Set by repo owner.)
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README for non-technical users (5-step onboarding)"
```

---

### Task 36: `CLAUDE.md` (project brain)

**Goal:** The canonical project knowledge file that any agent reads when entering the repo.

**Files:**

- Create: `CLAUDE.md`

**Acceptance Criteria:**

- [ ] Sections: project description, stack, layers, skill index, wizard reference, gates, hard rules.
- [ ] Layer rules are explicit: `adapters` cannot import `trpc/`, etc.
- [ ] Skill index lists every skill with one-line description.
- [ ] Hard rules include: never commit secrets, never bypass wizard, never import `dwelly-api` from `client/`.

**Verify:** Read top to bottom; every layer rule maps to an enforcement point (lint rule, skill, or convention).

**Steps:**

- [ ] **Step 1: Write CLAUDE.md**

```markdown
# CLAUDE.md

This file orients any AI agent (Claude Code, subagents, etc.) working in this repo. Read it first.

## What this is

A Dwelly Vibe Starter — Node 24 + TypeScript + Fastify + tRPC + Drizzle + Postgres 18 + React + Vite + Tailwind, deployed to a single Google Cloud Run service. Demo content: BigQuery `agencies` read + Dwelly external API `prioritize` write + local `audit_log` table.

The user is non-technical (PM / operations manager). They drive the app via the `dwelly-wizard` skill, which dispatches to subagents per phase.

## Stack

(See spec `docs/superpowers/specs/2026-05-04-dwelly-vibe-starter-design.md` §3 for versions.)

## Layers (server side)
```

src/server/trpc/routers → src/server/usecases → src/server/adapters → src/server/db | src/shared

```

**Import rules** — enforced by review:

- `adapters/` cannot import from `trpc/`, `usecases/`, or other adapters.
- `trpc/routers/` cannot import from each other.
- `usecases/` cannot import from `trpc/`.
- All cross-layer dependencies pass through constructors. The only place adapters/db are instantiated is `src/server/index.ts`.

## Skill index

| Skill | When to use |
|---|---|
| `dwelly-wizard` | Auto-invoked every conversation. Reads `.dwelly/state.yml`, dispatches subagents. |
| `dwelly-bootstrap` | Phase 1 helper — tool checks, install commands. |
| `dwelly-configure` | Phase 2 helper — `.env` + GCP bootstrap + smoke. |
| `dwelly-deploy` | Phase 6 helper — Cloud Build, smoke, rollback. |
| `dwelly-bigquery` | Adding a new BigQuery query. |
| `dwelly-trpc` | Adding a tRPC procedure. |
| `dwelly-drizzle` | Adding a Drizzle table or column. |
| `dwelly-react` | Adding a React page or component. |
| `architecture` | Deciding which layer code lives in. |
| `code-quality` | Universal naming/size/comments rules. |
| `testing` | Test structure, mocking, coverage. |
| `frontend-conventions` | TS/React/Tailwind/a11y rules. |

## Wizard reference

`docs/wizard-phases.md` documents the 7 phases. State is in `.dwelly/state.yml`.

## Gates

- **Pre-commit** (`.husky/pre-commit`): eslint --fix, prettier --write, jest --findRelatedTests, tsc --noEmit, gitleaks --staged.
- **Pre-push** (`.husky/pre-push`): full tests + coverage + npm audit + gitleaks.
- **Pre-deploy** (Phase 5, `dwelly-reviewer`): all of pre-push + secrets:check + drizzle-kit check + `/security-review` + (optional) aikido scan. Cannot be bypassed.

## Hard rules

- **Never commit secrets.** Tokens go to Secret Manager, paths/URLs go to `.env`. `gitleaks` blocks at commit.
- **Never bypass the wizard.** No phase skipping. No `--no-verify` on hooks.
- **Never import `dwelly-api`, `bigquery`, or `db` from `src/client/`.** ESLint enforces.
- **Never edit `.dwelly/state.yml` by hand.** Subagents own it.
- **Never delete tests to make them pass.** Add tests, don't subtract.
- **Demo routes (`agencies`, `prioritize`) are replaceable by the user but never silently removed.** First Phase 3 asks: keep, remove, or extend.
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: add CLAUDE.md project brain"
```

---

### Task 37: `DEPLOY.md` — full GCP web-console walkthrough

**Goal:** Port the structure of `dw_demo_vibecoding/DEPLOY.md` (web-console-only, screen-by-screen) to our stack. Adds Cloud SQL Postgres 18 and Secret Manager sections.

**Files:**

- Create: `DEPLOY.md`

**Acceptance Criteria:**

- [ ] Same sectioning as `dw_demo_vibecoding/DEPLOY.md` (preparation → Cloud Run + Cloud Build → verify → IAM → updates → delete).
- [ ] Adds: Cloud SQL Postgres 18 instance creation, Secret Manager `dwelly-api-token` creation, Cloud SQL connector wiring in Cloud Run.
- [ ] Lists IAM roles: `bigquery.jobUser`, `bigquery.dataViewer`, `secretmanager.secretAccessor`, `cloudsql.client`.
- [ ] Service name: `dwelly-vibe-app`. Region: `europe-west1` by default.

**Verify:** Spot-check that any step references either a Cloud Console screen, a `gcloud` command, or a `setup-gcp.sh` invocation.

**Steps:**

- [ ] **Step 1: Read the source**

```bash
cat /Users/alexanderpapa/Projects/dw/dw_demo_vibecoding/DEPLOY.md | head -100
```

Use as structural reference.

- [ ] **Step 2: Write `DEPLOY.md`**

```markdown
# Deploy `dwelly-vibe-app` to Google Cloud Run

This walks you through the first deploy via the GCP web console. After the first deploy, `git push origin main` redeploys automatically (Cloud Build trigger).

(For the all-CLI version, see `scripts/setup-gcp.sh` — same outcome, one command.)

| What               | Value                                 |
| ------------------ | ------------------------------------- |
| GCP project        | `<your-project-id>`                   |
| Region             | `europe-west1` (Belgium)              |
| Cloud Run service  | `dwelly-vibe-app`                     |
| Cloud SQL instance | `dwelly-vibe-db` (Postgres 18)        |
| Secret             | `dwelly-api-token` (Secret Manager)   |
| GitHub repo        | `<your-org>/<your-repo>` (private OK) |
| CD branch          | `main`                                |

## 1. Prerequisites

### 1.1 Project + billing

Open https://console.cloud.google.com. Pick your project from the top selector. Confirm Billing is attached.

### 1.2 Enable APIs

Console → APIs & Services → Library. Enable:

- Cloud Run Admin API (`run.googleapis.com`)
- Cloud Build API (`cloudbuild.googleapis.com`)
- Artifact Registry API (`artifactregistry.googleapis.com`)
- BigQuery API (`bigquery.googleapis.com`)
- Secret Manager API (`secretmanager.googleapis.com`)
- Cloud SQL Admin API (`sqladmin.googleapis.com`)
- IAM API (`iam.googleapis.com`)

### 1.3 GitHub repo

Make sure your fork has `Dockerfile`, `deploy/cloudbuild.yaml`, `package.json` on `main`.

## 2. Cloud SQL Postgres 18

1. Console → SQL → Create Instance → PostgreSQL.
2. Name: `dwelly-vibe-db`. Database version: PostgreSQL 18. Region: `europe-west1`.
3. Tier: `db-f1-micro` (smallest, ~$10/month). Storage: 10 GB SSD.
4. Authentication: enable Cloud SQL Auth Proxy (default).
5. Click Create. Wait ~5 min.
6. After it's up: → Databases → Create database → name `dwelly`.

## 3. Secret Manager: `dwelly-api-token`

1. Console → Security → Secret Manager → Create Secret.
2. Name: `dwelly-api-token`. Region: Automatic.
3. Secret value: paste the Dwelly API token. Click Create.

## 4. Cloud Run service + Cloud Build trigger

(Identical to the `dw_demo_vibecoding` flow — same screens.)

1. Console → Cloud Run → Deploy container → "Continuously deploy from a repository (source or function)" → Cloud Build → "Set up with Cloud Build".
2. **Source**: GitHub provider → select `<your-org>/<your-repo>`. If not listed, "Manage connected repositories" and authorize Cloud Build GitHub App. Branch pattern: `^main$`. Build type: **Dockerfile**. Source location: `/Dockerfile`. Save.
3. **Configure**: Service name `dwelly-vibe-app`. Region `europe-west1`. Endpoint URL is auto-generated.
4. **Authentication**: Allow public access (matches `--allow-unauthenticated` in `cloudbuild.yaml`). For internal-only tooling, choose Require authentication → IAM and grant your team.
5. **Containers, Networking, Security** → Containers → Variables & Secrets:
   - Reference secret: `DWELLY_API_TOKEN` from `dwelly-api-token:latest`.
   - Plain env vars: `NODE_ENV=production`, `PROJECT_ID=<your-project>`, `BIGQUERY_DATASET=<your-dataset>`, `DWELLY_API_BASE_URL=<url>`, `DATABASE_URL=postgres://dwelly@/dwelly?host=/cloudsql/<project>:europe-west1:dwelly-vibe-db`.
   - Cloud SQL connections: add `<project>:europe-west1:dwelly-vibe-db`.
6. Click Create. Cloud Build runs the first build. ~5 min.

## 5. IAM — Cloud Run service account

The default Compute service account needs:

- BigQuery Job User
- BigQuery Data Viewer
- Secret Manager Secret Accessor
- Cloud SQL Client

Console → IAM & Admin → IAM → Grant Access → paste the service account email (`<NUMBER>-compute@developer.gserviceaccount.com`) → add the four roles → Save.

## 6. Verify

Open the Cloud Run service URL → home page loads. Click "Agencies (BigQuery demo)" → table appears. If 403/500, check the Logs tab.

## 7. Updates

`git push origin main` → Cloud Build → new revision. Watch progress in Cloud Build → History.

## 8. Pause / delete

- Pause: Cloud Run min instances = 0 (default). SQL instance: → Stop (no compute charges, storage still billed).
- Delete: Cloud Run delete service. Cloud Build delete trigger. SQL delete instance.
```

- [ ] **Step 3: Commit**

```bash
git add DEPLOY.md
git commit -m "docs: add GCP web-console deploy walkthrough"
```

---

### Task 38: `docs/{wizard-phases,architecture,using-skills}.md`

**Goal:** Three reference docs for engineers/curious users.

**Files:**

- Create: `docs/wizard-phases.md`
- Create: `docs/architecture.md`
- Create: `docs/using-skills.md`

**Acceptance Criteria:**

- [ ] `wizard-phases.md` documents each phase: trigger, subagent, what it does, exit gate. Includes the state-yml schema.
- [ ] `architecture.md` documents the layer model and import rules. Mirrors the `architecture` SKILL but in user-facing prose.
- [ ] `using-skills.md` is a "how to extend" guide: how to add a new skill, when to add one, and how to invoke an existing one.

**Verify:** Three files exist, each ≥ 100 lines.

**Steps:**

- [ ] **Step 1: `docs/wizard-phases.md`**

Reproduce the spec §6 phase table + state.yml canonical schema + per-phase explanation in plain prose.

- [ ] **Step 2: `docs/architecture.md`**

Mirror the `architecture` skill content + add a directory tree + an example data flow ("user clicks 'mark priority' → tRPC mutation → DwellyApi adapter → audit_log insert → React refetch").

- [ ] **Step 3: `docs/using-skills.md`**

Two sections: "Invoking existing skills" (the user's perspective) and "Adding a new skill" (developer perspective — when to add, frontmatter format, body structure, where to put references).

- [ ] **Step 4: Commit**

```bash
git add docs/wizard-phases.md docs/architecture.md docs/using-skills.md
git commit -m "docs: add wizard-phases, architecture, using-skills references"
```

---

### Task 39: `.github/workflows/ci.yml` and `security.yml`

**Goal:** GitHub Actions for PR lint+test and weekly security scan.

**Files:**

- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/security.yml`

**Acceptance Criteria:**

- [ ] `ci.yml` triggers on push and PR to main. Jobs: lint, typecheck, test, coverage gate.
- [ ] `security.yml` runs weekly: gitleaks, npm audit.
- [ ] `actionlint .github/workflows/*.yml` reports 0 errors.

**Verify:** `npx -y @rhysd/actionlint .github/workflows/ci.yml .github/workflows/security.yml` → exit 0.

**Steps:**

- [ ] **Step 1: `ci.yml`**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  lint-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "24", cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm run format:check
      - run: npm run typecheck
      - run: npm run test:coverage
      - run: bash scripts/check-coverage.sh
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: coverage, path: coverage }
```

- [ ] **Step 2: `security.yml`**

```yaml
name: Security

on:
  schedule:
    - cron: "0 6 * * 1" # Mondays 06:00 UTC
  workflow_dispatch:

jobs:
  gitleaks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: gitleaks/gitleaks-action@v2

  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "24", cache: npm }
      - run: npm ci
      - run: npm audit --audit-level=high
```

- [ ] **Step 3: Verify + commit**

```bash
npx -y @rhysd/actionlint .github/workflows/ci.yml .github/workflows/security.yml
git add .github/workflows
git commit -m "feat: add CI and weekly security GitHub Actions"
```

Expected: actionlint passes.

---

### Task 40: `scripts/sync-guardrails.sh` (port from opencodos)

**Goal:** Script that pulls the latest `.claude/`, `.husky/`, `.github/workflows/`, and `scripts/` from the template repo into a forked project — never touching `src/`.

**Files:**

- Create: `scripts/sync-guardrails.sh`

**Acceptance Criteria:**

- [ ] Defaults to `https://github.com/Vibecoding-team/dwelly-vibe-starter.git@main`.
- [ ] Overrides via `$1` (URL) and `GUARDRAILS_REF` env var.
- [ ] Syncs `.claude/`, `.husky/`, `.github/workflows/`, `scripts/`, `.pre-commit-config.yaml` if present.
- [ ] **Never** touches `src/` or `.dwelly/`.
- [ ] `shellcheck --severity=warning` clean.

**Verify:** `bash -n scripts/sync-guardrails.sh && shellcheck --severity=warning scripts/sync-guardrails.sh`.

**Steps:**

- [ ] **Step 1: Adapt opencodos `sync-guardrails.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
GUARDRAILS_REMOTE="${1:-https://github.com/Vibecoding-team/dwelly-vibe-starter.git}"
GUARDRAILS_REF="${GUARDRAILS_REF:-main}"

TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

echo "Fetching template (${GUARDRAILS_REMOTE}@${GUARDRAILS_REF})..."
git clone --depth 1 --branch "$GUARDRAILS_REF" "$GUARDRAILS_REMOTE" "$TMPDIR/template" 2>&1 | tail -1
TEMPLATE="$TMPDIR/template"

sync_dir() {
  local rel="$1"
  if [[ -d "$TEMPLATE/$rel" ]]; then
    echo "Syncing $rel/..."
    rsync -a --out-format="  %n" --delete-after "$TEMPLATE/$rel/" "$REPO_ROOT/$rel/"
  fi
}

sync_dir ".claude"
sync_dir ".husky"
sync_dir ".github/workflows"
sync_dir "scripts"

echo ""
echo "Skipped (project-owned): src/, .dwelly/, package.json, README.md, CLAUDE.md, DEPLOY.md, docs/."
echo ""
echo "Done. Review with: git diff"
```

`chmod +x scripts/sync-guardrails.sh`.

- [ ] **Step 2: Verify + commit**

```bash
bash -n scripts/sync-guardrails.sh
shellcheck --severity=warning scripts/sync-guardrails.sh
git add scripts/sync-guardrails.sh
git commit -m "feat: add sync-guardrails.sh (pull updates from template)"
```

Expected: shellcheck clean.

---

### Task 41: End-to-end dry run + `scripts/reset-demo.sh`

**Goal:** Verify the full local pipeline works on a clean clone. Add a script that removes the demo (`agencies` route + `prioritize` route + their tests + `audit_log` entries) on user opt-in.

**Files:**

- Create: `scripts/reset-demo.sh`

**Acceptance Criteria:**

- [ ] On a fresh clone: `npm install && docker compose up -d postgres && npm run db:migrate && npm run dev` brings the app up; `localhost:8080/healthz` returns 200; `localhost:5173/agencies` shows the table (with empty result if no real BQ).
- [ ] All Jest tests pass: `npm run test:coverage && bash scripts/check-coverage.sh`.
- [ ] `bash scripts/reset-demo.sh --yes` removes the demo files (idempotent — re-running is a no-op).

**Verify:** Manual run-through. Document any deviation.

**Steps:**

- [ ] **Step 1: `scripts/reset-demo.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

if [[ "${1:-}" != "--yes" ]]; then
  echo "This removes the demo (agencies, prioritize, audit_log examples) — but keeps the audit_log table for new use cases."
  echo "Re-run with --yes to confirm."
  exit 1
fi

rm -f src/server/trpc/routers/agencies.ts
rm -f src/server/trpc/routers/prioritize.ts
rm -f src/server/trpc/routers/__tests__/agencies.spec.ts
rm -f src/server/trpc/routers/__tests__/prioritize.spec.ts
rm -f src/client/pages/Agencies.tsx
rm -f tests/smoke/agencies.spec.ts

# Strip mounts from router.ts (best-effort)
node -e "
const fs = require('node:fs');
const p = 'src/server/trpc/router.ts';
let t = fs.readFileSync(p, 'utf8');
t = t.replace(/^import \{ agenciesRouter \} from .+\n/m, '');
t = t.replace(/^import \{ prioritizeRouter \} from .+\n/m, '');
t = t.replace(/\s+agencies: agenciesRouter,/g, '');
t = t.replace(/\s+prioritize: prioritizeRouter,/g, '');
fs.writeFileSync(p, t);
"

# Update App.tsx routes
node -e "
const fs = require('node:fs');
const p = 'src/client/App.tsx';
let t = fs.readFileSync(p, 'utf8');
t = t.replace(/^import \{ AgenciesPage \} from .+\n/m, '');
t = t.replace(/<Route path=\"\\/agencies\" element=\{<AgenciesPage \\/>\\} \\/>\n\\s*/g, '');
fs.writeFileSync(p, t);
"

echo "Demo removed. Run npm run typecheck && npm test to verify."
```

`chmod +x scripts/reset-demo.sh`.

- [ ] **Step 2: Manual end-to-end run**

On the work machine:

```bash
docker compose -f docker-compose.dev.yml up -d postgres
DATABASE_URL=postgres://dwelly:dwelly@localhost:5432/dwelly npm run db:migrate
npm run typecheck
npm run test:coverage
bash scripts/check-coverage.sh
npm run build
```

If any step fails, fix it and add the fix as a follow-up commit on the previous task. The plan author records the fix in CLAUDE.md.

- [ ] **Step 3: Commit**

```bash
git add scripts/reset-demo.sh
git commit -m "feat: add reset-demo.sh for opt-in demo removal"
```

Expected: end-to-end run is green; tag this commit `v0.1.0-rc1` for the next task.

---

### Task 42: Tag `v1.0.0` + push instructions for Vibecoding-team org

**Goal:** Tag the working tree and document the manual steps for the human to publish to `github.com/Vibecoding-team`.

**Files:**

- Modify: `README.md` (already exists — append "Publishing this template" section)
- Create: `docs/publishing-template.md`

**Acceptance Criteria:**

- [ ] `git tag v1.0.0` exists.
- [ ] `docs/publishing-template.md` documents: create empty repo on GitHub, push, mark as Template, set default branch.
- [ ] No git push performed by the agent — only documented.

**Verify:** `git tag -l v1.0.0` returns `v1.0.0`.

**Steps:**

- [ ] **Step 1: `docs/publishing-template.md`**

````markdown
# Publishing this repo as the Vibecoding-team template

The template lives at `github.com/Vibecoding-team/dwelly-vibe-starter`. Only an org admin can do these steps.

## First publish

```bash
# In an empty directory, on a machine logged in as a Vibecoding-team admin:
gh repo create Vibecoding-team/dwelly-vibe-starter --public --description "Forkable starter template for Dwelly vibe-coded apps" --confirm
git remote add origin git@github.com:Vibecoding-team/dwelly-vibe-starter.git
git push -u origin main
git push origin v1.0.0
```
````

Then in the GitHub web UI:

1. Settings → General → check **Template repository**.
2. Settings → General → Default branch: `main`.
3. Settings → Branches → branch protection on `main`: require PR + 1 review + CI green.

## Updating the template

For each release:

```bash
git checkout main
git pull
git tag v<X.Y.Z>
git push origin v<X.Y.Z>
```

Forked projects can pull updates with `bash scripts/sync-guardrails.sh` (only updates guardrails — `.claude/`, `.husky/`, `.github/workflows/`, `scripts/`).

````

- [ ] **Step 2: Tag**

```bash
git add docs/publishing-template.md
git commit -m "docs: add publishing instructions for Vibecoding-team org"
git tag v1.0.0
git tag -l v1.0.0
````

- [ ] **Step 3: Final report**

State to user: "Template implementation done. Tag v1.0.0 created locally. Next step: a Vibecoding-team admin runs the commands in `docs/publishing-template.md` to publish to GitHub."

---

## Self-Review

After tasks complete, run this self-check:

**Spec coverage:**

- §3 stack — Tasks 1, 4, 7, 17 (Dockerfile uses node:24, fastify, vite, tailwind).
- §4 topology — Tasks 14, 17 (single Cloud Run, Fastify + tRPC + static).
- §5 repo structure — Tasks 1, 23, plus all module-creating tasks.
- §6 wizard state machine — Tasks 23, 24, 25, 26.
- §7 gates — Tasks 2, 18, 19, 32 (reviewer subagent runs full gate).
- §8 local dev — Tasks 4, 17.
- §9 distribution — Tasks 40, 42.
- §10 subagents — Tasks 30, 31, 32 (all 6).
- §11 CLAUDE.md — Task 36.
- §12 README — Task 35.
- §13 DEPLOY — Task 37.
- §16 phasing — directly mapped (P1 → Tasks 1–7; P2 → 8–13; etc.).

**Placeholder scan:** every code step has full code; every doc step has either full content or explicit "port from <source>" with the source path.

**Type consistency:**

- `BigQueryAdapter.runQuery(sql, schema)` — same signature in Tasks 8, 12, 28 (skill).
- `DwellyApiAdapter.prioritizeAgency({ agencyId, priority })` — same in Tasks 9, 13.
- tRPC `agenciesRouter` exports — Tasks 12, 14, 16 align.
- State.yml schema in §6.2 spec matches Task 23 file.

---

## Open follow-ups (not blocking v1.0.0)

- Mock/stub Dwelly API for offline dev (spec non-goal — track for v1.1).
- Add `usecases/` layer once a router exceeds 30 lines of logic (architecture skill says when).
- Add `@testing-library/react` once first frontend test is written.
- Add aikido scan to CI when org-level setup is in place.

---

**End of plan.**
