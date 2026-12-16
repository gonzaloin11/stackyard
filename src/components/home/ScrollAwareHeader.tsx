"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD_PX = 12;

interface ScrollAwareHeaderProps {
  children: ReactNode;
}

// The homepage's fixed header: see-through at the top, opaque with a border once the page scrolls
export function ScrollAwareHeader({ children }: ScrollAwareHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-250",
        isScrolled
          ? "border-border bg-background/90 backdrop-blur-md"
          : "border-transparent bg-background/35 backdrop-blur-sm"
      )}
    >
      {children}
    </header>
  );
}
