import type { PriceLabel } from "@/lib/constants/home";

interface PlanPriceProps {
  price: PriceLabel;
}

// A plan's price line ("$8 / month") and the note under it. No directive: it renders on the
// server in the Free plan and inside the client ProPrice for Pro.
export function PlanPrice({ price }: PlanPriceProps) {
  return (
    <>
      <p className="mt-4 mb-1.5 flex items-baseline gap-2">
        <span className="text-5xl leading-none font-bold tracking-tighter tabular-nums">{price.amount}</span>
        <span className="text-[0.92rem] text-muted-foreground">{price.per}</span>
      </p>
      <p className="mb-6 min-h-[1.6em] text-[0.88rem] text-muted-foreground">{price.note}</p>
    </>
  );
}
