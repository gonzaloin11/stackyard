import { useSyncExternalStore } from "react";

// The platform never changes while the page is open
function subscribe(): () => void {
  return () => {};
}

function getSnapshot(): boolean {
  // userAgentData is Chromium only; navigator.platform is deprecated but still everywhere else
  const { userAgentData } = navigator as Navigator & { userAgentData?: { platform: string } };
  return /mac|iphone|ipad/i.test(userAgentData?.platform ?? navigator.platform);
}

// null on the server and while hydrating, so a shortcut hint never renders the wrong key first
function getServerSnapshot(): null {
  return null;
}

// Whether the browser runs on an Apple platform, where shortcuts use ⌘ instead of Ctrl
export function useIsMac(): boolean | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
