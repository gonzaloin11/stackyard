import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { ContentType } from "../src/generated/prisma/enums";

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

async function main() {
  console.log("Seeding system item types...");

  for (const { id, ...data } of SYSTEM_TYPES) {
    await prisma.itemType.upsert({
      where: { id },
      update: data,
      create: { id, ...data, isSystem: true },
    });
  }

  console.log(`Seeded ${SYSTEM_TYPES.length} system item types.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
