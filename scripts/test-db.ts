// Read-only check that the app can reach the database.
// Run with: npx tsx scripts/test-db.ts
// dotenv must load first: plain Node and tsx don't read .env on their own.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

// Same pooled URL and adapter the app uses in src/lib/prisma.ts
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const [{ version }] = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
  console.log(`Connected: ${version.split(",")[0]}`);

  const [users, itemTypes, items, collections, tags] = await Promise.all([
    prisma.user.count(),
    prisma.itemType.count(),
    prisma.item.count(),
    prisma.collection.count(),
    prisma.tag.count(),
  ]);
  console.table({ users, itemTypes, items, collections, tags });

  const systemTypes = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: { name: true, icon: true, color: true, contentType: true },
    orderBy: { name: "asc" },
  });
  console.log(`System item types: ${systemTypes.length}/7`);
  console.table(systemTypes);

  if (systemTypes.length !== 7) {
    throw new Error("Expected 7 system item types. Run `npx prisma db seed`.");
  }

  console.log("Database test passed.");
}

main()
  .catch((error: unknown) => {
    console.error("Database test failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
