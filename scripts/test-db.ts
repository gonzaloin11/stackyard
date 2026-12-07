// Read-only check that the app can reach the database and the seed data is in place.
// Run with: npx tsx scripts/test-db.ts
// dotenv must load first: plain Node and tsx don't read .env on their own.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { compare } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { COLLECTIONS, DEMO_USER } from "../prisma/seed-data";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

// Same pooled URL and adapter the app uses in src/lib/prisma.ts
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const SEED_HINT = "Run `npx prisma db seed`.";
const PREVIEW_LENGTH = 48;

function preview(text: string) {
  const firstLine = text.split("\n")[0];
  const isCut = firstLine.length > PREVIEW_LENGTH || text.includes("\n");
  return isCut ? `${firstLine.slice(0, PREVIEW_LENGTH)}…` : firstLine;
}

async function checkSystemTypes() {
  const systemTypes = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: { name: true, icon: true, color: true, contentType: true },
    orderBy: { name: "asc" },
  });
  console.log(`System item types: ${systemTypes.length}/7`);
  console.table(systemTypes);

  if (systemTypes.length !== 7) {
    throw new Error(`Expected 7 system item types. ${SEED_HINT}`);
  }
}

async function checkDemoUser() {
  const user = await prisma.user.findUnique({ where: { email: DEMO_USER.email } });
  if (!user) {
    throw new Error(`Demo user ${DEMO_USER.email} not found. ${SEED_HINT}`);
  }

  const passwordMatches = user.password !== null && (await compare(DEMO_USER.password, user.password));
  console.log("\nDemo user");
  console.table({
    email: user.email,
    name: user.name,
    isPro: user.isPro,
    emailVerified: user.emailVerified?.toISOString() ?? null,
    passwordMatches,
  });

  if (!passwordMatches) throw new Error("Demo user password hash does not match the seed password.");
  if (!user.emailVerified) throw new Error("Demo user has no emailVerified date.");
  return user.id;
}

async function checkDemoCollections(userId: string) {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      items: {
        orderBy: { item: { createdAt: "asc" } },
        include: { item: { include: { itemType: { select: { name: true } } } } },
      },
    },
  });

  for (const expected of COLLECTIONS) {
    const collection = collections.find(({ name }) => name === expected.name);
    if (!collection) throw new Error(`Collection "${expected.name}" not found. ${SEED_HINT}`);

    const items = collection.items.map(({ item }) => ({
      type: item.itemType.name,
      title: item.title,
      language: item.language,
      value: item.url ?? preview(item.content ?? ""),
    }));
    console.log(`\n${collection.name} — ${collection.description} (${items.length} items)`);
    console.table(items);

    const expectedTypes = expected.items.map(({ type }) => type).sort().join(",");
    const actualTypes = items.map(({ type }) => type).sort().join(",");
    if (expectedTypes !== actualTypes) {
      throw new Error(`"${expected.name}" has types [${actualTypes}], expected [${expectedTypes}].`);
    }
    const missingValue = collection.items.find(({ item }) => !(item.url ?? item.content));
    if (missingValue) throw new Error(`"${missingValue.item.title}" has no content or url.`);
  }
}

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

  await checkSystemTypes();
  const userId = await checkDemoUser();
  await checkDemoCollections(userId);

  console.log("\nDatabase test passed.");
}

main()
  .catch((error: unknown) => {
    console.error("Database test failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
