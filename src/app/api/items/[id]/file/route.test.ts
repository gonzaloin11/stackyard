import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getItemFile: vi.fn(),
  createDownloadUrl: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ getItemFile: mocks.getItemFile }));
vi.mock("@/lib/r2", () => ({ createDownloadUrl: mocks.createDownloadUrl }));

import { GET } from "@/app/api/items/[id]/file/route";

const SESSION = { user: { id: "user_1" } };
const KEY = "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf";
const SIGNED_URL = "https://acct.r2.cloudflarestorage.com/devstash/user_1/report.pdf?X-Amz-Signature=abc";

function get(id: string) {
  return GET(new Request(`http://localhost/api/items/${id}/file`), { params: Promise.resolve({ id }) });
}

describe("GET /api/items/[id]/file", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.getItemFile.mockResolvedValue({ type: "file", fileKey: KEY });
    mocks.createDownloadUrl.mockResolvedValue(SIGNED_URL);
  });

  it("redirects the owner to a signed URL that is never cached", async () => {
    const response = await get("item_1");

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe(SIGNED_URL);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.getItemFile).toHaveBeenCalledWith("user_1", "item_1");
    expect(mocks.createDownloadUrl).toHaveBeenCalledWith(KEY);
  });

  it("answers 401 without a session and never queries", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await get("item_1");

    expect(response.status).toBe(401);
    expect(mocks.getItemFile).not.toHaveBeenCalled();
  });

  it("answers 404 for a malformed id without querying", async () => {
    const response = await get("..%2Fetc");

    expect(response.status).toBe(404);
    expect(mocks.getItemFile).not.toHaveBeenCalled();
  });

  it("answers 404 when the item is missing or another user's", async () => {
    mocks.getItemFile.mockResolvedValue(null);

    const response = await get("item_2");

    expect(response.status).toBe(404);
    expect(mocks.createDownloadUrl).not.toHaveBeenCalled();
  });

  it("answers 404 when the item has no file", async () => {
    mocks.getItemFile.mockResolvedValue({ type: "snippet", fileKey: null });

    const response = await get("item_1");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ success: false, data: null, error: "File not found" });
  });

  it("logs and answers 500 when signing fails", async () => {
    mocks.createDownloadUrl.mockRejectedValue(new Error("R2 unreachable"));

    const response = await get("item_1");

    expect(response.status).toBe(500);
    expect(console.error).toHaveBeenCalledWith("Loading the file failed", expect.any(Error));
  });
});
