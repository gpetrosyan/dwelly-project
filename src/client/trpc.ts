import { createTRPCReact, httpBatchLink } from "@trpc/react-query";
import type { AppRouter } from "@shared/types.js";

export const trpc = createTRPCReact<AppRouter>();

export function createTrpcClient(): ReturnType<typeof trpc.createClient> {
  return trpc.createClient({
    links: [httpBatchLink({ url: "/trpc" })],
  });
}
