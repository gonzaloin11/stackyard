import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  headFile: vi.fn(),
  deleteFileQuietly: vi.fn(),
}));

vi.mock("@/lib/r2", () => ({ headFile: mocks.headFile, deleteFileQuietly: mocks.deleteFileQuietly }));

import { buildFileKey, isUserFileKey, userFilePrefix, verifyUploadedFile } from "@/lib/uploads";

const KEY = "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf";

describe("buildFileKey", () => {
  it("prefixes the user id and a uuid to a sanitized name", () => {
    const key = buildFileKey("user_1", "My Report (final).pdf");

    expect(key).toMatch(/^user_1\/[0-9a-f-]{36}-My-Report-final\.pdf$/);
    expect(isUserFileKey("user_1", key)).toBe(true);
  });

  it("gives every upload its own key", () => {
    expect(buildFileKey("user_1", "a.png")).not.toBe(buildFileKey("user_1", "a.png"));
  });
});

describe("isUserFileKey", () => {
  it("accepts the user's own generated keys only", () => {
    expect(isUserFileKey("user_1", KEY)).toBe(true);
    expect(isUserFileKey("user_2", KEY)).toBe(false);
    expect(isUserFileKey("user", KEY)).toBe(false);
    expect(isUserFileKey("user_1", "user_1/../user_2/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-a.pdf")).toBe(false);
    expect(isUserFileKey("user_1", "user_1/report.pdf")).toBe(false);
  });

  it("uses the same prefix as account cleanup", () => {
    expect(KEY.startsWith(userFilePrefix("user_1"))).toBe(true);
  });
});

describe("verifyUploadedFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.headFile.mockResolvedValue({ size: 2048, contentType: "application/pdf" });
  });

  it("returns the stored size and the type for the name when the object fits the rules", async () => {
    const result = await verifyUploadedFile("user_1", "file", KEY, "Report.pdf");

    expect(result).toEqual({ ok: true, file: { key: KEY, name: "Report.pdf", size: 2048, mimeType: "application/pdf" } });
    expect(mocks.headFile).toHaveBeenCalledWith(KEY);
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("refuses another user's key without looking it up or deleting it", async () => {
    const result = await verifyUploadedFile("user_2", "file", KEY, "Report.pdf");

    expect(result).toEqual({ ok: false, error: "Upload the file again." });
    expect(mocks.headFile).not.toHaveBeenCalled();
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("refuses a name whose type the item can't hold", async () => {
    const result = await verifyUploadedFile("user_1", "image", KEY, "Report.pdf");

    expect(result.ok).toBe(false);
    expect(mocks.headFile).not.toHaveBeenCalled();
  });

  it("refuses a name whose extension differs from the key's", async () => {
    const result = await verifyUploadedFile("user_1", "file", KEY, "Report.txt");

    expect(result).toEqual({ ok: false, error: "Upload the file again." });
    expect(mocks.headFile).not.toHaveBeenCalled();
  });

  it("asks for a new upload when nothing was stored", async () => {
    mocks.headFile.mockResolvedValue(null);

    const result = await verifyUploadedFile("user_1", "file", KEY, "Report.pdf");

    expect(result).toEqual({ ok: false, error: "The upload didn't finish. Upload the file again." });
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("deletes an object over the size limit and says why", async () => {
    mocks.headFile.mockResolvedValue({ size: 10 * 1024 * 1024 + 1, contentType: "application/pdf" });

    const result = await verifyUploadedFile("user_1", "file", KEY, "Report.pdf");

    expect(result).toEqual({ ok: false, error: "Files must be 10 MB or smaller" });
    expect(mocks.deleteFileQuietly).toHaveBeenCalledWith(KEY);
  });

  it("deletes an empty object", async () => {
    mocks.headFile.mockResolvedValue({ size: 0, contentType: "application/pdf" });

    const result = await verifyUploadedFile("user_1", "file", KEY, "Report.pdf");

    expect(result).toEqual({ ok: false, error: "The file is empty" });
    expect(mocks.deleteFileQuietly).toHaveBeenCalledWith(KEY);
  });

  it("deletes an object stored with another type", async () => {
    mocks.headFile.mockResolvedValue({ size: 2048, contentType: "text/html" });

    const result = await verifyUploadedFile("user_1", "file", KEY, "Report.pdf");

    expect(result).toEqual({ ok: false, error: "Upload the file again." });
    expect(mocks.deleteFileQuietly).toHaveBeenCalledWith(KEY);
  });

  it("lets an R2 error reach the caller", async () => {
    mocks.headFile.mockRejectedValue(new Error("R2 unreachable"));

    await expect(verifyUploadedFile("user_1", "file", KEY, "Report.pdf")).rejects.toThrow("R2 unreachable");
  });
});
