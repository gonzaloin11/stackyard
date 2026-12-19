import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BillingCard } from "@/components/settings/BillingCard";
import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
import { EditorPreferencesForm, EditorPreferencesSkeleton } from "@/components/settings/EditorPreferencesForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getBillingUser, getProfileUser } from "@/lib/db/users";
import { getSession } from "@/lib/session";

const SIGN_IN_TO_SETTINGS = "/sign-in?callbackUrl=%2Fsettings";

interface SettingsContentProps {
  // The page's searchParams, for the Billing card's Checkout notice
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the session cookie, so it renders at request time inside the page's <Suspense>.
// Holds the editor preferences (every account, the demo one included), billing (every account but
// the demo one) and the account actions: change password (credentials accounts only) and delete account.
export async function SettingsContent({ searchParams }: SettingsContentProps) {
  const session = await getSession();
  const userId = session?.user?.id;
  // The proxy already redirects signed-out requests; this covers a session without an id
  if (!userId) redirect(SIGN_IN_TO_SETTINGS);

  const [user, billingUser, itemStats, collectionStats] = await Promise.all([
    getProfileUser(userId),
    getBillingUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
  ]);
  // The session outlived the account (deleted elsewhere)
  if (!user || !billingUser) redirect(SIGN_IN_TO_SETTINGS);

  const editorPreferences = (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Editor preferences</h2>
        </CardTitle>
        <CardDescription>How code snippets and commands look. Changes save automatically.</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Reads AppShell's streamed preferences, the same ones every code editor uses */}
        <Suspense fallback={<EditorPreferencesSkeleton />}>
          <EditorPreferencesForm />
        </Suspense>
      </CardContent>
    </Card>
  );

  if (user.isDemo) {
    return (
      <>
        {editorPreferences}
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          This is the shared demo account: it can&apos;t subscribe, its password can&apos;t be changed and it
          can&apos;t be deleted.
        </p>
      </>
    );
  }

  return (
    <>
      {editorPreferences}
      <BillingCard
        user={billingUser}
        items={itemStats.items}
        collections={collectionStats.collections}
        searchParams={searchParams}
      />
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
