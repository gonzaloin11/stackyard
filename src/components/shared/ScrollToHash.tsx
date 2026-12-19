"use client";

import { useEffect } from "react";

interface ScrollToHashProps {
  id: string;
}

// Scrolls its section into view when the URL's hash names it. A full load does this itself, but on
// a client navigation (an Upgrade toast, the homepage's Go Pro) the section streams in after Next
// has looked for the hash, inside the app's scrolling <main>.
export function ScrollToHash({ id }: ScrollToHashProps) {
  useEffect(() => {
    if (window.location.hash === `#${id}`) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [id]);
  return null;
}
