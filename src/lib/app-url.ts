const DEV_APP_URL = "http://localhost:3000";

// Base URL for links that leave the app, such as the ones in emails. Never derived
// from the request's Host header, which the client controls.
export function getAppUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL;
  if (url) return url.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("NEXT_PUBLIC_APP_URL is not set");
  return DEV_APP_URL;
}
