import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UploadError, uploadFile } from "@/lib/upload-file";

const TICKET = {
  key: "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf",
  uploadUrl: "https://r2.example/put?sig=abc",
  headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment" },
};

// Stands in for XMLHttpRequest: records the request, and each test decides how it ends
class FakeXhr {
  static last: FakeXhr | null = null;
  method = "";
  url = "";
  headers: Record<string, string> = {};
  body: unknown = null;
  status = 0;
  upload: { onprogress: ((event: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = {
    onprogress: null,
  };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  abort = vi.fn(() => this.onabort?.());

  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(body: unknown) {
    this.body = body;
  }
  finish(status: number) {
    this.status = status;
    this.onload?.();
  }
}

function pdf(size = 2048) {
  return new File([new Uint8Array(size)], "Report.pdf", { type: "" });
}

function ticketResponse(status = 200, body: unknown = { success: true, data: TICKET, error: null }) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

// Lets the ticket fetch resolve so the PUT starts
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("uploadFile", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    FakeXhr.last = null;
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    // A fresh Response per call: a body can only be read once
    fetchMock.mockImplementation(async () => ticketResponse());
  });

  afterEach(() => vi.unstubAllGlobals());

  it("asks for a ticket, PUTs the file with the signed headers and returns the upload", async () => {
    const onProgress = vi.fn();
    const file = pdf();

    const promise = uploadFile("file", file, { onProgress });
    await flush();
    const xhr = FakeXhr.last!;
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 1024, total: 2048 });
    xhr.finish(200);

    await expect(promise).resolves.toEqual({ key: TICKET.key, name: "Report.pdf", size: 2048, mimeType: "application/pdf" });
    expect(fetchMock).toHaveBeenCalledWith("/api/upload", expect.objectContaining({ method: "POST" }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ type: "file", fileName: "Report.pdf", fileSize: 2048 });
    expect(xhr.method).toBe("PUT");
    expect(xhr.url).toBe(TICKET.uploadUrl);
    expect(xhr.headers).toEqual(TICKET.headers);
    expect(xhr.body).toBe(file);
    expect(onProgress).toHaveBeenCalledWith(0.5);
  });

  it("rejects a file that breaks the rules without contacting the server", async () => {
    await expect(uploadFile("image", pdf())).rejects.toThrow(UploadError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the server's message for a refused ticket", async () => {
    fetchMock.mockResolvedValue(ticketResponse(429, { success: false, data: null, error: "Too many attempts. Please try again in 3 minutes." }));

    await expect(uploadFile("file", pdf())).rejects.toThrow("Too many attempts. Please try again in 3 minutes.");
  });

  it("asks to sign in again on 401", async () => {
    fetchMock.mockResolvedValue(ticketResponse(401, { success: false, data: null, error: "Unauthorized" }));

    await expect(uploadFile("file", pdf())).rejects.toThrow("Your session has ended. Sign in again.");
  });

  it("gives a generic message when the ticket request fails or answers garbage", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(uploadFile("file", pdf())).rejects.toThrow("Upload failed. Try again.");

    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }));
    await expect(uploadFile("file", pdf())).rejects.toThrow("Upload failed. Try again.");
  });

  it("fails when R2 refuses the PUT or the network drops", async () => {
    const refused = uploadFile("file", pdf());
    await flush();
    FakeXhr.last!.finish(403);
    await expect(refused).rejects.toThrow("Upload failed. Try again.");

    const dropped = uploadFile("file", pdf());
    await flush();
    FakeXhr.last!.onerror?.();
    await expect(dropped).rejects.toThrow("Upload failed. Try again.");
  });

  it("aborts the PUT when the signal aborts", async () => {
    const controller = new AbortController();
    const promise = uploadFile("file", pdf(), { signal: controller.signal });
    await flush();

    controller.abort();

    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(FakeXhr.last!.abort).toHaveBeenCalled();
  });

  it("rethrows the abort when the signal aborts during the ticket request", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException("Aborted", "AbortError"));
    });

    await expect(uploadFile("file", pdf(), { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(FakeXhr.last).toBeNull();
  });
});
