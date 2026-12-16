"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
}

const REVEAL_OPTIONS: IntersectionObserverInit = { threshold: 0.15, rootMargin: "0px 0px -40px 0px" };

// Fades its children in the first time they scroll into view. Sets data-visible, so children can
// animate with group-data-visible/reveal. Without JavaScript or with reduced motion, content shows at once.
export function Reveal({ children, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsVisible(true);
      observer.disconnect();
    }, REVEAL_OPTIONS);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={isVisible || undefined}
      className={cn(
        "group/reveal transition duration-700 ease-out-expo",
        isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        "noscript:translate-y-0 noscript:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none",
        className
      )}
    >
      {children}
    </div>
  );
}
