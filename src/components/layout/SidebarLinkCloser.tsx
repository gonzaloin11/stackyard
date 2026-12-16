"use client";

import type { MouseEvent, ReactNode } from "react";
import { useSidebar } from "@/components/ui/sidebar";

interface SidebarLinkCloserProps {
  children: ReactNode;
}

// Below lg the sidebar is a drawer over the page; following any link in it (the user menu's portal
// included, since React events bubble through portals) closes the drawer so the new page shows
export function SidebarLinkCloser({ children }: SidebarLinkCloserProps) {
  const { setOpenMobile } = useSidebar();

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest("a[href]")) setOpenMobile(false);
  }

  // display: contents keeps the sidebar's flex column intact
  return (
    <div className="contents" onClick={handleClick}>
      {children}
    </div>
  );
}
