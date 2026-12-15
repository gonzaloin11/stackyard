import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { FILE_LIST_CLASS } from "@/components/items/FileItems";
import { ITEM_GRID_CLASS, TypeItems } from "@/components/items/TypeItems";
import { ITEM_TYPE_META, typeFromRouteSegment, type SystemTypeSlug } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

interface ItemsByTypeContentProps {
  params: Promise<{ type: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the route param, so it renders inside the page's <Suspense>: awaiting params above the
// boundary would pull URL data into the shell that every /items link shares for instant navigation.
// ?page is read further down, inside the list's own <Suspense>, so the heading doesn't wait on it.
export async function ItemsByTypeContent({ params, searchParams }: ItemsByTypeContentProps) {
  const segment = (await params).type;
  const type = typeFromRouteSegment(segment);
  if (!type) notFound();

  const { label, icon: Icon, textClass } = ITEM_TYPE_META[type];

  return (
    <>
      <h1 className="flex items-center gap-2 text-2xl font-semibold">
        <Icon aria-hidden className={cn("size-6", textClass)} />
        {label}
      </h1>

      <Suspense fallback={null}>
        <RequireSession callbackUrl={`/items/${segment}`} />
      </Suspense>

      <Suspense fallback={<ItemGridSkeleton type={type} />}>
        <TypeItems type={type} searchParams={searchParams} path={`/items/${segment}`} />
      </Suspense>
    </>
  );
}

interface ItemGridSkeletonProps {
  type?: SystemTypeSlug;
}

// Image cards are a 16:9 thumbnail plus a title row, so their placeholders are taller; files are
// a list of rows
export function ItemGridSkeleton({ type }: ItemGridSkeletonProps) {
  if (type === "file") {
    return <CardGridSkeleton count={6} className={FILE_LIST_CLASS} cardClassName="h-16 rounded-none" />;
  }

  const cardClassName = type === "image" ? "aspect-[16/12] rounded-xl" : "h-32 rounded-xl";
  return <CardGridSkeleton count={6} className={ITEM_GRID_CLASS} cardClassName={cardClassName} />;
}
