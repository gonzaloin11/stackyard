import { redirect } from "next/navigation";
import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { ProfileStats } from "@/components/profile/ProfileStats";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemCountsByType, getItemStats } from "@/lib/db/items";
import { getProfileUser } from "@/lib/db/users";
import { getSession } from "@/lib/session";

const SIGN_IN_TO_PROFILE = "/sign-in?callbackUrl=%2Fprofile";

// Reads the session cookie, so it renders at request time inside the page's <Suspense>.
// Unlike the dashboard, it shows the signed-in user's own account, not the demo user's.
// The account actions (change password, delete account) live on /settings.
export async function ProfileContent() {
  const session = await getSession();
  const userId = session?.user?.id;
  // The proxy already redirects signed-out requests; this covers a session without an id
  if (!userId) redirect(SIGN_IN_TO_PROFILE);

  const [user, itemStats, collectionStats, typeCounts] = await Promise.all([
    getProfileUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
    getItemCountsByType(userId),
  ]);
  // The session outlived the account (deleted elsewhere)
  if (!user) redirect(SIGN_IN_TO_PROFILE);

  return (
    <>
      <ProfileInfo user={user} />
      <ProfileStats items={itemStats.items} collections={collectionStats.collections} typeCounts={typeCounts} />
    </>
  );
}
