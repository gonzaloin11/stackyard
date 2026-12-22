import { Download, File } from "lucide-react";
import { CodeEditor } from "@/components/items/CodeEditor";
import { FilePreview } from "@/components/items/FilePreview";
import { BadgeList, DateCard, DrawerSection } from "@/components/items/ItemDrawerParts";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { PromptContent } from "@/components/items/PromptContent";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { itemFileUrl } from "@/lib/files";
import { itemEditFields } from "@/lib/item-fields";
import { safeExternalUrl } from "@/lib/safe-url";
import { cn } from "@/lib/utils";
import type { ItemDetail } from "@/types/items";

interface ItemDetailBodyProps {
  item: ItemDetail;
  // An AI-optimized prompt the user accepted was saved
  onSaved: (item: ItemDetail) => void;
}

// The item drawer's view mode once the item has loaded: its content or file, dates,
// collections and tags
export function ItemDetailBody({ item, onSaved }: ItemDetailBodyProps) {
  const fields = itemEditFields(item.type);
  // Snippets and commands show their code in the editor, whose header carries the language;
  // notes and prompts show their Markdown rendered
  const code = fields.language ? item.content : null;
  const markdown = fields.content && !fields.language ? item.content : null;

  return (
    <>
      {fields.file ? (
        <ItemFileSection item={item} />
      ) : (
        <DrawerSection
          title="Content"
          aside={!code && item.language && <Badge variant="outline">{item.language}</Badge>}
        >
          {code ? (
            <CodeEditor
              // A new item or a saved edit starts without the old explanation
              key={`${item.id}:${item.updatedAt.getTime()}`}
              value={code}
              language={item.language}
              readOnly
              ariaLabel="Content"
              explainItemId={item.id}
            />
          ) : markdown && item.type === "prompt" ? (
            <PromptContent
              // Another item starts without the old suggestion; an accepted one clears itself
              key={item.id}
              item={item}
              content={markdown}
              onSaved={onSaved}
            />
          ) : markdown ? (
            <MarkdownEditor value={markdown} readOnly ariaLabel="Content" />
          ) : (
            <ItemContent item={item} />
          )}
        </DrawerSection>
      )}

      <dl className="grid grid-cols-2 gap-3">
        <DateCard label="Last used" date={item.lastUsedAt} />
        <DateCard label="Updated" date={item.updatedAt} />
      </dl>

      <DrawerSection title="Collections">
        <BadgeList names={item.collections.map((collection) => collection.name)} empty="Not in any collection." />
      </DrawerSection>

      <DrawerSection title="Tags">
        <BadgeList names={item.tags} empty="No tags." />
      </DrawerSection>
    </>
  );
}

// A file or image item: the image itself (images only), the file's details and a Download link.
// The link goes through the item's file route, which checks ownership and redirects to a
// short-lived R2 URL whose stored Content-Disposition saves the file under its original name.
function ItemFileSection({ item }: { item: ItemDetail }) {
  const isImage = item.type === "image";
  const label = ITEM_TYPE_META[isImage ? "image" : "file"].singularLabel;

  if (!item.fileName) {
    return (
      <DrawerSection title={label}>
        <p className="text-sm text-muted-foreground">No file.</p>
      </DrawerSection>
    );
  }

  return (
    <DrawerSection title={label}>
      <FilePreview
        name={item.fileName}
        size={item.fileSize}
        mimeType={item.mimeType}
        imageSrc={isImage ? itemFileUrl(item.id) : null}
        actions={
          <a href={itemFileUrl(item.id)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Download aria-hidden />
            Download
          </a>
        }
      />
    </DrawerSection>
  );
}

// Plain text only: React escapes it, so user content never renders as HTML
function ItemContent({ item }: { item: ItemDetail }) {
  const boxClass = "rounded-lg border border-border bg-muted/40 p-4";

  if (item.content) {
    return (
      <pre className={cn(boxClass, "max-h-96 overflow-auto font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words")}>
        {item.content}
      </pre>
    );
  }

  if (item.url) {
    const href = safeExternalUrl(item.url);
    return (
      <p className={cn(boxClass, "text-sm break-all")}>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-link underline-offset-4 hover:underline">
            {item.url}
          </a>
        ) : (
          item.url
        )}
      </p>
    );
  }

  if (item.fileName) {
    return (
      <p className={cn(boxClass, "flex items-center gap-2 text-sm")}>
        <File aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{item.fileName}</span>
      </p>
    );
  }

  return <p className="text-sm text-muted-foreground">No content.</p>;
}
