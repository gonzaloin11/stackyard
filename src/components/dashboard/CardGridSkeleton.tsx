import { Skeleton } from "@/components/ui/skeleton";

interface CardGridSkeletonProps {
  count: number;
  // Grid classes, so the skeleton matches the layout it stands in for
  className: string;
  cardClassName: string;
}

export function CardGridSkeleton({ count, className, cardClassName }: CardGridSkeletonProps) {
  return (
    <div aria-hidden className={className}>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={cardClassName} />
      ))}
    </div>
  );
}
