import { NextResponse } from "next/server";
import { rateLimitMessage, retryAfterSeconds } from "@/lib/rate-limit";

// A route handler's failure in the { success, data, error } shape the app's clients read
export function errorResponse(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ success: false, data: null, error }, { status, headers });
}

// 429 with the "try again in X" message and a Retry-After header, for a failed rate-limit check
export function rateLimitedResponse(reset: number) {
  return errorResponse(rateLimitMessage(reset), 429, { "Retry-After": String(retryAfterSeconds(reset)) });
}
