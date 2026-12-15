import { prisma } from "@/lib/prisma";
import { generateToken, hashToken } from "@/lib/tokens";

interface TokenTiming {
  ttlMs: number;
  cooldownMs: number;
}

// Replaces any earlier token for this identifier, so only the newest link works. Returns null when a
// token was issued less than a cooldown ago. Serializable, so two requests at once can't both pass
// the cooldown check and leave two live tokens: Postgres aborts one of them instead, and the error
// reaches the caller.
export async function issueTokenWithCooldown(
  identifier: string,
  { ttlMs, cooldownMs }: TokenTiming,
): Promise<string | null> {
  const token = generateToken();

  const isIssued = await prisma.$transaction(
    async (tx) => {
      const latest = await tx.verificationToken.findFirst({
        where: { identifier },
        select: { expires: true },
        orderBy: { expires: "desc" },
      });
      // A token's creation time is its expiry minus the TTL
      if (latest && latest.expires.getTime() - ttlMs > Date.now() - cooldownMs) return false;

      await tx.verificationToken.deleteMany({ where: { identifier } });
      await tx.verificationToken.create({
        data: { identifier, token: hashToken(token), expires: new Date(Date.now() + ttlMs) },
      });
      return true;
    },
    { isolationLevel: "Serializable" },
  );
  return isIssued ? token : null;
}
