import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createUploadUrl: vi.fn(),
  buildFileKey: vi.fn(),
  checkRateLimit: vi.fn(),
  assertProAccess: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/r2", () => ({ createUploadUrl: mocks.createUploadUrl }));
vi.mock("@/lib/uploads", () => ({ buildFileKey: mocks.buildFileKey }));
vi.mock("@/lib/db/usage-limits", () => ({ assertProAccess: mocks.assertProAccess }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { POST } from "@/app/api/upload/route";
import { PlanLimitError } from "@/lib/usage-limits";

const SESSION = { user: { id: "user_1" } };
const KEY = "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf";
const TARGET = { url: "https://r2.example/put", headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment" } };

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 29, reset: 0 });
    mocks.buildFileKey.mockReturnValue(KEY);
    mocks.createUploadUrl.mockResolvedValue(TARGET);
    mocks.assertProAccess.mockResolvedValue(undefined);
  });

  it("answers 403 with the files message for a user without Pro access, signing nothing", async () => {
    const limit = new PlanLimitError("files");
    mocks.assertProAccess.mockRejectedValue(limit);

    const response = await post({ type: "image", fileName: "shot.png", fileSize: 2048 });

    expect(response.status).toBe(403);
    expect((await response.json()).error).toBe(limit.message);
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1");
    expect(mocks.createUploadUrl).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("checks Pro access only after the rate limit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 60_000 });

    const response = await post({ type: "file", fileName: "Report.pdf", fileSize: 2048 });

    expect(response.status).toBe(429);
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
  });

  it("signs an upload for the user's file with its stored type and a download disposition", async () => {
    const response = await post({ type: "file", fileName: "Report.pdf", fileSize: 2048 });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { key: KEY, uploadUrl: TARGET.url, headers: TARGET.headers },
      error: null,
    });
    expect(mocks.buildFileKey).toHaveBeenCalledWith("user_1", "Report.pdf");
    expect(mocks.createUploadUrl).toHaveBeenCalledWith({
      key: KEY,
      contentType: "application/pdf",
      contentDisposition: `attachment; filename="Report.pdf"; filename*=UTF-8''Report.pdf`,
      contentLength: 2048,
    });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("upload", "user_1");
  });

  it("answers 401 without a session", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await post({ type: "file", fileName: "Report.pdf", fileSize: 2048 });

    expect(response.status).toBe(401);
    expect(mocks.createUploadUrl).not.toHaveBeenCalled();
  });

  it("answers 400 for a body that isn't JSON", async () => {
    const response = await post("not json");

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Request body must be JSON");
  });

  it("answers 400 for a type that takes no upload", async () => {
    const response = await post({ type: "snippet", fileName: "a.txt", fileSize: 10 });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Choose a file or image");
  });

  it("answers 400 with the rule a file breaks, before signing anything", async () => {
    const tooBig = await post({ type: "image", fileName: "photo.png", fileSize: 6 * 1024 * 1024 });
    const wrongType = await post({ type: "image", fileName: "doc.pdf", fileSize: 10 });

    expect(tooBig.status).toBe(400);
    expect((await tooBig.json()).error).toBe("Images must be 5 MB or smaller");
    expect(wrongType.status).toBe(400);
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.createUploadUrl).not.toHaveBeenCalled();
  });

  it("answers 429 with Retry-After when the user uploads too often", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 120_000 });

    const response = await post({ type: "file", fileName: "Report.pdf", fileSize: 2048 });

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toMatch(/^\d+$/);
    expect(mocks.createUploadUrl).not.toHaveBeenCalled();
  });

  it("logs and answers 500 when signing fails", async () => {
    mocks.createUploadUrl.mockRejectedValue(new Error("R2 is not configured"));

    const response = await post({ type: "file", fileName: "Report.pdf", fileSize: 2048 });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Couldn't start the upload. Try again." });
    expect(console.error).toHaveBeenCalledWith("Signing the upload failed", expect.any(Error));
  });
});
