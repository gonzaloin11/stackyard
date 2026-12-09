// Deletes every user except the demo user, with all their content: items, collections,
// tags, custom item types, OAuth accounts, sessions and verification tokens.
// The demo user, their content and the system item types are kept.
//
// Dry run (lists what would be deleted, changes nothing):
//   npx tsx scripts/delete-non-demo-users.ts
// Delete:
//   npx tsx scripts/delete-non-demo-users.ts --yes
//
// Targets DIRECT_URL from .env (the development branch). Check the host it prints before using --yes.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEMO_USER } from "../prisma/seed-data";

const connectionString = process.env.DIRECT_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL is not set. Copy .env.example to .env and fill it in.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const isConfirmed = process.argv.includes("--yes");

async function main() {
  console.log(`Database host: ${new URL(connectionString!).host}`);

  // Without the demo user, "everyone but demo" is everyone: likely the wrong database
  const demo = await prisma.user.findUnique({ where: { email: DEMO_USER.email }, select: { id: true } });
  if (!demo) throw new Error(`Demo user ${DEMO_USER.email} not found. Nothing deleted.`);

  const users = await prisma.user.findMany({
    where: { id: { not: demo.id } },
    select: {
      id: true,
      email: true,
      _count: { select: { items: true, collections: true, tags: true, itemTypes: true, accounts: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  if (users.length === 0) {
    console.log("No users besides the demo user. Nothing to delete.");
    return;
  }

  console.log(`\nUsers to delete (${users.length}):`);
  console.table(users.map(({ email, _count }) => ({ email, ..._count })));

  if (!isConfirmed) {
    console.log("\nDry run: nothing deleted. Re-run with --yes to delete these users and their content.");
    return;
  }

  const userIds = users.map(({ id }) => id);
  const emails = users.map(({ email }) => email);

  const [tokens, items, deletedUsers] = await prisma.$transaction([
    // Tokens link to users by email, not by foreign key. Covers plain and prefixed identifiers.
    prisma.verificationToken.deleteMany({
      where: { OR: emails.flatMap((email) => [{ identifier: email }, { identifier: { endsWith: `:${email}` } }]) },
    }),
    // Items first: Item -> ItemType is onDelete: Restrict, so a user's custom types can't be
    // removed by the user cascade while their items still point at them
    prisma.item.deleteMany({ where: { userId: { in: userIds } } }),
    // Cascades to accounts, sessions, collections, tags and custom item types
    prisma.user.deleteMany({ where: { id: { in: userIds } } }),
  ]);

  console.log(
    `\nDeleted ${deletedUsers.count} users, ${items.count} items and ${tokens.count} verification tokens.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Delete failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
