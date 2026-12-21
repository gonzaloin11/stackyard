import Link from "next/link";
import { Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { BILLING_HREF } from "@/lib/constants/billing";
import { FILE_RULES, formatFileSize, type FileItemType } from "@/lib/files";

const COPY: Record<FileItemType, { title: string; body: string; kept: string }> = {
  file: {
    title: "Files are a Pro feature",
    body: `Upload PDFs, Markdown, JSON, YAML and other docs up to ${formatFileSize(FILE_RULES.file.maxBytes)} each.`,
    kept: "Your saved files stay available.",
  },
  image: {
    title: "Images are a Pro feature",
    body: `Upload screenshots, diagrams and other images up to ${formatFileSize(FILE_RULES.image.maxBytes)} each.`,
    kept: "Your saved images stay available.",
  },
};

interface ProUpsellProps {
  type: FileItemType;
  // A downgraded user keeps what they saved: the prompt then sits above their list
  hasItems: boolean;
}

// Upgrade prompt on /items/files and /items/images for users without Pro access. A hint only:
// createItem and /api/upload refuse uploads on the server anyway.
export function ProUpsell({ type, hasItems }: ProUpsellProps) {
  const { title, body, kept } = COPY[type];

  return (
    <section
      aria-labelledby={`pro-upsell-${type}`}
      className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-6 text-center"
    >
      <Sparkles aria-hidden className="size-5 text-muted-foreground" />
      <div className="space-y-1">
        <h2 id={`pro-upsell-${type}`} className="text-sm font-medium">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">
          {body}
          {hasItems && ` ${kept}`}
        </p>
      </div>
      <Link href={BILLING_HREF} className={buttonVariants({ size: "sm" })}>
        Upgrade to Pro
      </Link>
    </section>
  );
}
