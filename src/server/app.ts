import Fastify, { type FastifyInstance } from "fastify";
import fastifyStatic from "@fastify/static";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { appRouter } from "./trpc/router.js";
import type { TrpcContext } from "./trpc/context.js";

// Resolve paths relative to this source file (works in ESM and under @swc/jest)
const _thisDir = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(_thisDir, "../../package.json"), "utf8")) as {
  version: string;
};

export interface AppDeps {
  context: TrpcContext;
}

export async function buildApp(deps?: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: process.env["LOG_LEVEL"] ?? "info" } });

  app.get("/healthz", () => ({ ok: true, version: pkg.version }));

  if (deps) {
    await app.register(fastifyTRPCPlugin, {
      prefix: "/trpc",
      trpcOptions: { router: appRouter, createContext: () => deps.context },
    });
  }

  const staticDir = path.resolve(_thisDir, "../../dist/client");
  if (existsSync(staticDir)) {
    await app.register(fastifyStatic, { root: staticDir, prefix: "/" });
  }

  return app;
}
