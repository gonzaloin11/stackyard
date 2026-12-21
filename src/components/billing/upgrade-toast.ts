import { toast } from "sonner";
import { UPGRADE_HREF } from "@/lib/constants/billing";

// A plan limit refused the create: the message with an Upgrade button to the upgrade page
export function showUpgradeToast(message: string, navigate: (href: string) => void): void {
  toast.error(message, { action: { label: "Upgrade", onClick: () => navigate(UPGRADE_HREF) } });
}
