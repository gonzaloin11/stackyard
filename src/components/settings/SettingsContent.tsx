import { redirect } from "next/navigation";
import { BillingCard } from "@/components/settings/BillingCard";
import { ChangePasswordCard } from "@/components/settings/ChangePasswordCard";
import { DeleteAccountCard } from "@/components/settings/DeleteAccountCard";
import { EditorPreferencesCard } from "@/components/settings/EditorPreferencesCard";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getBillingUser, getProfileUser } from "@/lib/db/users";
import { requireSessionUserId, signInPath } from "@/lib/session";
import type { SearchParams } from "@/types/routing";

interface SettingsContentProps {
  // The page's searchParams, for the Billing card's Checkout notice
  searchParams: SearchParams;
}

// Reads the session cookie, so it renders at request time inside the page's <Suspense>.
// Holds the editor preferences (every account, the demo one included), billing (every account but
// the demo one) and the account actions: change password (credentials accounts only) and delete account.
export async function SettingsContent({ searchParams }: SettingsContentProps) {
  const userId = await requireSessionUserId("/settings");

  const [user, billingUser, itemStats, collectionStats] = await Promise.all([
    getProfileUser(userId),
    getBillingUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
  ]);
  // The session outlived the account (deleted elsewhere)
  if (!user || !billingUser) redirect(signInPath("/settings"));

  if (user.isDemo) {
    return (
      <>
        <EditorPreferencesCard />
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          This is the shared demo account: it can&apos;t subscribe, its password can&apos;t be changed and it
          can&apos;t be deleted.
        </p>
      </>
    );
  }

  return (
    <>
      <EditorPreferencesCard />
      <BillingCard
        user={billingUser}
        items={itemStats.items}
        collections={collectionStats.collections}
        searchParams={searchParams}
      />
      {/* GitHub-only accounts have no password to change */}
      {user.hasPassword && <ChangePasswordCard />}
      <DeleteAccountCard
        items={itemStats.items}
        collections={collectionStats.collections}
        hasPassword={user.hasPassword}
      />
    </>
  );
}
