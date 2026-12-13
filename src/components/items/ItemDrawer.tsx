"use client";

import { Download, File } from "lucide-react";
import { useState } from "react";
import { CodeEditor } from "@/components/items/CodeEditor";
import { FilePreview } from "@/components/items/FilePreview";
import { ItemDrawerActions } from "@/components/items/ItemDrawerActions";
import { BadgeList, DateCard, DrawerSection } from "@/components/items/ItemDrawerParts";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import type { ItemDetail, ItemSummary } from "@/lib/db/items";
import type { ItemDetailState } from "@/lib/fetch-item-detail";
import { itemFileUrl } from "@/lib/files";
import { itemEditFields } from "@/lib/item-fields";
import { safeExternalUrl } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

interface ItemDrawerProps {
  // Card data, shown at once while the detail loads
  summary: ItemSummary;
  detail: ItemDetailState;
  onRetry: () => void;
  onSaved: (item: ItemDetail) => void;
  onDeleted: (id: string) => void;
  onDirtyChange: (isDirty: boolean) => void;
}

export function ItemDrawer({ summary, detail, onRetry, onSaved, onDeleted, onDirtyChange }: ItemDrawerProps) {
  const [isEditing, setIsEditing] = useState(false);
  // After leaving edit mode, focus goes back to the Edit button instead of the page
  const [hasEdited, setHasEdited] = useState(false);
  const item = detail.status === "loaded" ? detail.item : null;
  const view = item ?? summary;
  // Custom types have no icon or color yet: they fall back to a neutral look
  const meta = view.type ? ITEM_TYPE_META[view.type] : undefined;
  const Icon = meta?.icon ?? File;

  return (
    <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
      <SheetHeader className="gap-2 border-b border-border p-6 pr-12">
        <p className={cn("flex items-center gap-1.5 text-xs font-medium", meta?.textClass ?? "text-muted-foreground")}>
          <Icon aria-hidden className="size-3.5" />
          {meta?.singularLabel ?? "Item"}
        </p>
        <SheetTitle className="text-xl font-semibold break-words">{view.title}</SheetTitle>
        {view.description && <SheetDescription>{view.description}</SheetDescription>}
      </SheetHeader>

      {isEditing && item ? (
        <ItemEditForm
          item={item}
          onCancel={() => {
            setIsEditing(false);
            setHasEdited(true);
            onDirtyChange(false);
          }}
          onSaved={(saved) => {
            setIsEditing(false);
            setHasEdited(true);
            onSaved(saved);
          }}
          onDirtyChange={onDirtyChange}
        />
      ) : (
        <>
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {detail.status === "loading" && <ItemDetailSkeleton />}
            {detail.status === "error" && <ItemDetailError message={detail.message} onRetry={onRetry} />}
            {item && <ItemDetailBody item={item} />}
          </div>

          <ItemDrawerActions
            key={summary.id}
            item={item}
            onEdit={() => setIsEditing(true)}
            onDeleted={onDeleted}
            focusEdit={hasEdited}
          />
        </>
      )}
    </SheetContent>
  );
}

function ItemDetailBody({ item }: { item: ItemDetail }) {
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
            <CodeEditor value={code} language={item.language} readOnly ariaLabel="Content" />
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

  if (!item.fileName) {
    return (
      <DrawerSection title={isImage ? "Image" : "File"}>
        <p className="text-sm text-muted-foreground">No file.</p>
      </DrawerSection>
    );
  }

  return (
    <DrawerSection title={isImage ? "Image" : "File"}>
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
      <pre className={cn(boxClass, "max-h-96 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap break-words")}>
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

function ItemDetailSkeleton() {
  return (
    <div aria-hidden className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-5 w-40" />
      </div>
    </div>
  );
}

function ItemDetailError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-border p-4 text-sm">
      <p>{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
