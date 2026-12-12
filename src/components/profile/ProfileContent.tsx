import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/profile/ChangePasswordForm";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";
import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { ProfileStats } from "@/components/profile/ProfileStats";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemCountsByType, getItemStats } from "@/lib/db/items";
import { getProfileUser } from "@/lib/db/users";
import { getSession } from "@/lib/session";

const SIGN_IN_TO_PROFILE = "/sign-in?callbackUrl=%2Fprofile";

// Reads the session cookie, so it renders at request time inside the page's <Suspense>.
// Unlike the dashboard, it shows the signed-in user's own account, not the demo user's.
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

      {user.isDemo ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          This is the shared demo account: its password can&apos;t be changed and it can&apos;t be deleted.
        </p>
      ) : (
        <>
          {/* GitHub-only accounts have no password to change */}
          {user.hasPassword && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2>Change password</h2>
                </CardTitle>
                <CardDescription>Use 8 to 72 characters.</CardDescription>
              </CardHeader>
              <CardContent>
                <ChangePasswordForm />
              </CardContent>
            </Card>
          )}
          <Card className="ring-destructive/30">
            <CardHeader>
              <CardTitle>
                <h2>Delete account</h2>
              </CardTitle>
              <CardDescription>
                Permanently deletes your account and everything in it: items, collections and tags.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid">
              <DeleteAccountDialog
                items={itemStats.items}
                collections={collectionStats.collections}
                hasPassword={user.hasPassword}
              />
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
