import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { CardHeading } from "@/components/shared/CardHeading";
import { Card, CardContent } from "@/components/ui/card";

// Change password, for accounts that sign in with one
export function ChangePasswordCard() {
  return (
    <Card>
      <CardHeading title="Change password" description="Use 8 to 72 characters." />
      <CardContent>
        <ChangePasswordForm />
      </CardContent>
    </Card>
  );
}
