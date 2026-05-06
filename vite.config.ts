import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const _dir = path.dirname(fileURLToPath(import.meta.url));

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
      "@client": path.resolve(_dir, "src/client"),
      "@shared": path.resolve(_dir, "src/shared"),
    },
  },
});
