// Prisma 7 does not load .env on its own, so dotenv must be imported first.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Prisma 7 does not run this on migrate dev; run `npx prisma db seed`
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // The CLI (migrate) needs Neon's direct, unpooled URL. Prisma 7 has no
    // directUrl option, so it goes in url. The app uses the pooled DATABASE_URL.
    url: process.env["DIRECT_URL"],
  },
});
