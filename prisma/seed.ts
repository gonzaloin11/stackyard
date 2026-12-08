import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { ContentType } from "../src/generated/prisma/enums";
import { BCRYPT_ROUNDS, COLLECTIONS, DEMO_USER, type SeedTypeName } from "./seed-data";

const connectionString = process.env.DIRECT_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL is not set");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// Fixed ids make the seed idempotent. Upserting on the compound
// (name, userId) key with userId = null does not work reliably.
const SYSTEM_TYPES = [
  { id: "sys_snippet", name: "snippet", icon: "Code", color: "#3b82f6", contentType: ContentType.TEXT },
  { id: "sys_prompt", name: "prompt", icon: "Sparkles", color: "#8b5cf6", contentType: ContentType.TEXT },
  { id: "sys_command", name: "command", icon: "Terminal", color: "#f97316", contentType: ContentType.TEXT },
  { id: "sys_note", name: "note", icon: "StickyNote", color: "#fde047", contentType: ContentType.TEXT },
  { id: "sys_link", name: "link", icon: "Link", color: "#10b981", contentType: ContentType.URL },
  { id: "sys_file", name: "file", icon: "File", color: "#6b7280", contentType: ContentType.FILE },
  { id: "sys_image", name: "image", icon: "Image", color: "#ec4899", contentType: ContentType.FILE },
] as const;

const TYPE_IDS = Object.fromEntries(SYSTEM_TYPES.map(({ id, name }) => [name, id])) as Record<
  SeedTypeName,
  string
>;

// Interactive transactions default to 5s; Neon round trips need more.
const TRANSACTION_TIMEOUT_MS = 30_000;

const MS_PER_HOUR = 60 * 60 * 1000;

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * MS_PER_HOUR);
}

async function seedSystemTypes() {
  for (const { id, ...data } of SYSTEM_TYPES) {
    await prisma.itemType.upsert({
      where: { id },
      update: data,
      create: { id, ...data, isSystem: true },
    });
  }

  console.log(`Seeded ${SYSTEM_TYPES.length} system item types.`);
}

async function seedDemoUser() {
  const password = await hash(DEMO_USER.password, BCRYPT_ROUNDS);
  const { email, name, isPro } = DEMO_USER;

  const user = await prisma.user.upsert({
    where: { email },
    update: { name, password, isPro },
    create: { email, name, password, isPro, emailVerified: new Date() },
  });

  console.log(`Seeded demo user ${user.email}.`);
  return user.id;
}

// Items have no natural unique key, so the demo user's items are deleted
// and recreated on every run. Deleting an item cascades to ItemCollection.
async function seedCollections(userId: string) {
  await prisma.$transaction(
    async (tx) => {
      await tx.item.deleteMany({ where: { userId } });

      for (const { name, description, items } of COLLECTIONS) {
        const collection = await tx.collection.upsert({
          where: { userId_name: { userId, name } },
          update: { description },
          create: { userId, name, description },
        });

        for (const { type, tags = [], lastUsedHoursAgo, ...item } of items) {
          await tx.item.create({
            data: {
              ...item,
              userId,
              itemTypeId: TYPE_IDS[type],
              lastUsedAt: lastUsedHoursAgo === undefined ? null : hoursAgo(lastUsedHoursAgo),
              collections: { create: { collectionId: collection.id } },
              // Tags belong to the user and survive re-runs, so connect or create by name
              tags: {
                connectOrCreate: tags.map((name) => ({
                  where: { userId_name: { userId, name } },
                  create: { userId, name },
                })),
              },
            },
          });
        }
      }
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  );

  const itemCount = COLLECTIONS.reduce((total, { items }) => total + items.length, 0);
  console.log(`Seeded ${COLLECTIONS.length} collections with ${itemCount} items.`);
}

async function main() {
  await seedSystemTypes();
  const userId = await seedDemoUser();
  await seedCollections(userId);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
