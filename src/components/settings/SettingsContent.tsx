import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getProfileUser } from "@/lib/db/users";
import { getSession } from "@/lib/session";

const SIGN_IN_TO_SETTINGS = "/sign-in?callbackUrl=%2Fsettings";

// Reads the session cookie, so it renders at request time inside the page's <Suspense>.
// Holds the account actions: change password (credentials accounts only) and delete account.
export async function SettingsContent() {
  const session = await getSession();
  const userId = session?.user?.id;
  // The proxy already redirects signed-out requests; this covers a session without an id
  if (!userId) redirect(SIGN_IN_TO_SETTINGS);

  const [user, itemStats, collectionStats] = await Promise.all([
    getProfileUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
  ]);
  // The session outlived the account (deleted elsewhere)
  if (!user) redirect(SIGN_IN_TO_SETTINGS);

  if (user.isDemo) {
    return (
      <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
        This is the shared demo account: its password can&apos;t be changed and it can&apos;t be deleted.
      </p>
    );
  }

  return (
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
  );
}
