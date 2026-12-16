import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
}

// The DevStash wordmark: three stacked bars (the stash) and the name, linking to the top of /
export function Logo({ className }: LogoProps) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 text-lg font-bold tracking-tight", className)}>
      <span aria-hidden className="grid w-[1.15rem] gap-0.5">
        <span className="h-1 w-[70%] rounded-xs bg-snippet" />
        <span className="h-1 rounded-xs bg-blue-400" />
        <span className="h-1 w-[85%] rounded-xs bg-blue-700" />
      </span>
      DevStash
    </Link>
  );
}
