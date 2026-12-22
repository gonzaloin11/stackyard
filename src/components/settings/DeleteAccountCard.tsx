import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
import { CardHeading } from "@/components/shared/CardHeading";
import { Card, CardContent } from "@/components/ui/card";

interface DeleteAccountCardProps {
  // What the account holds, named in the confirmation
  items: number;
  collections: number;
  // Credentials accounts confirm with their password, GitHub-only ones with their email
  hasPassword: boolean;
}

export function DeleteAccountCard({ items, collections, hasPassword }: DeleteAccountCardProps) {
  return (
    <Card className="ring-destructive/30">
      <CardHeading
        title="Delete account"
        description="Permanently deletes your account and everything in it: items, collections and tags."
      />
      <CardContent className="grid">
        <DeleteAccountDialog items={items} collections={collections} hasPassword={hasPassword} />
      </CardContent>
    </Card>
  );
}
