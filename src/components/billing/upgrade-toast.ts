import { toast } from "sonner";
import { BILLING_HREF } from "@/lib/constants/billing";

// A plan limit refused the create: the message with an Upgrade button to the Billing card
export function showUpgradeToast(message: string, navigate: (href: string) => void): void {
  toast.error(message, { action: { label: "Upgrade", onClick: () => navigate(BILLING_HREF) } });
}
