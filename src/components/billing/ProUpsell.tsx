import Link from "next/link";
import { Sparkles } from "lucide-react";
import { UPGRADE_HREF } from "@/lib/constants/billing";
import type { FileItemType } from "@/lib/files";

const COPY: Record<FileItemType, string> = {
  file: "Your saved files stay available. Upgrade to Pro to upload more.",
  image: "Your saved images stay available. Upgrade to Pro to upload more.",
};

interface ProUpsellProps {
  type: FileItemType;
}

// A one-line note above the saved files or images of a user without Pro access (downgraded from
// Pro). Users with nothing saved go to /upgrade instead. A hint only: createItem and /api/upload
// refuse uploads on the server anyway.
export function ProUpsell({ type }: ProUpsellProps) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Sparkles aria-hidden className="size-4 shrink-0" />
      <span>
        {COPY[type]}{" "}
        <Link href={UPGRADE_HREF} className="font-medium text-foreground underline underline-offset-4">
          See Pro
        </Link>
      </span>
    </p>
  );
}
