import { cache } from "react";
import { prisma } from "@/lib/prisma";

// Placeholder until Auth.js: the dashboard reads the seeded demo user's data.
const DEMO_USER_EMAIL = "demo@devstash.io";

// cache() dedupes the lookup across every component in one request
export const getCurrentUserId = cache(async (): Promise<string> => {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: { id: true },
  });

  if (!user) {
    throw new Error(`Demo user ${DEMO_USER_EMAIL} not found. Run \`npx prisma db seed\`.`);
  }

  return user.id;
});
