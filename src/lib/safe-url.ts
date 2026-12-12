const LINKABLE_PROTOCOLS = new Set(["http:", "https:"]);

// A stored URL is user input: only http(s) URLs become links, so a "javascript:" or "data:"
// value can never run as a link. Anything else is shown as plain text.
export function safeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    return LINKABLE_PROTOCOLS.has(new URL(url).protocol) ? url : null;
  } catch {
    return null;
  }
}
