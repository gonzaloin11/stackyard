import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { ITEM_GRID_CLASS, TypeItems } from "@/components/items/TypeItems";
import { ITEM_TYPE_META, typeFromRouteSegment } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

interface ItemsByTypeContentProps {
  params: Promise<{ type: string }>;
}

// Reads the route param, so it renders inside the page's <Suspense>: awaiting params above the
// boundary would pull URL data into the shell that every /items link shares for instant navigation
export async function ItemsByTypeContent({ params }: ItemsByTypeContentProps) {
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

      <Suspense fallback={<ItemGridSkeleton />}>
        <TypeItems type={type} />
      </Suspense>
    </>
  );
}

export function ItemGridSkeleton() {
  return <CardGridSkeleton count={4} className={ITEM_GRID_CLASS} cardClassName="h-32 rounded-xl" />;
}
