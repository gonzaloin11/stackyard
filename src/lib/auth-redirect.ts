export const DEFAULT_SIGN_IN_REDIRECT = "/dashboard";

// Only same-origin paths: "//evil.com" and "/\evil.com" are protocol-relative URLs in browsers
export function safeCallbackUrl(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return DEFAULT_SIGN_IN_REDIRECT;
  if (value.startsWith("//") || value.startsWith("/\\")) return DEFAULT_SIGN_IN_REDIRECT;
  return value;
}
