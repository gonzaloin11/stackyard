import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    environment: "node",
    // Server actions, utilities and route handlers only; components (.tsx) are not unit tested
    include: ["src/**/*.test.ts"],
    // next-auth imports "next/server" without an extension, which Node's ESM resolver rejects
    server: { deps: { inline: ["next-auth"] } },
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/app/api/**/*.ts", "src/actions/**/*.ts"],
      exclude: ["src/lib/mock-data.ts"],
    },
  },
});
