import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  // Each command records its name and input, so tests can check what was sent
  const command = (name: string) =>
    class {
      readonly name = name;
      constructor(readonly input: Record<string, unknown>) {}
    };

  class S3ServiceException extends Error {
    constructor(readonly $metadata: { httpStatusCode?: number }) {
      super("S3 error");
    }
  }

  return {
    send: vi.fn(),
    clientConfig: vi.fn(),
    getSignedUrl: vi.fn(),
    S3ServiceException,
    command,
  };
});

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    constructor(config: unknown) {
      mocks.clientConfig(config);
    }
    send = mocks.send;
  },
  S3ServiceException: mocks.S3ServiceException,
  PutObjectCommand: mocks.command("PutObject"),
  GetObjectCommand: mocks.command("GetObject"),
  HeadObjectCommand: mocks.command("HeadObject"),
  DeleteObjectCommand: mocks.command("DeleteObject"),
  ListObjectsV2Command: mocks.command("ListObjectsV2"),
}));
vi.mock("@aws-sdk/s3-request-presigner", () => ({ getSignedUrl: mocks.getSignedUrl }));

const ENV = {
  R2_ACCOUNT_ID: "acct",
  R2_ACCESS_KEY_ID: "key-id",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_BUCKET_NAME: "devstash",
};

// Fresh module per test: the client is created once and cached
async function loadModule() {
  vi.resetModules();
  return import("@/lib/r2");
}

describe("r2", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
    mocks.getSignedUrl.mockResolvedValue("https://signed.example/url");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("throws a clear error when a variable is missing", async () => {
    vi.stubEnv("R2_BUCKET_NAME", "");
    const { createDownloadUrl } = await loadModule();

    await expect(createDownloadUrl("k")).rejects.toThrow("R2 is not configured");
  });

  it("points the client at the account's R2 endpoint, with checksums only when required", async () => {
    const { createDownloadUrl } = await loadModule();

    await createDownloadUrl("k");

    expect(mocks.clientConfig).toHaveBeenCalledWith({
      region: "auto",
      endpoint: "https://acct.r2.cloudflarestorage.com",
      credentials: { accessKeyId: "key-id", secretAccessKey: "secret" },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  });

  it("signs a 5-minute upload bound to its type, disposition and size", async () => {
    const { createUploadUrl } = await loadModule();

    const target = await createUploadUrl({
      key: "user_1/a.pdf",
      contentType: "application/pdf",
      contentDisposition: "attachment",
      contentLength: 2048,
    });

    expect(target).toEqual({
      url: "https://signed.example/url",
      headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment" },
    });
    const [, command, options] = mocks.getSignedUrl.mock.calls[0];
    expect(command).toMatchObject({
      name: "PutObject",
      input: {
        Bucket: "devstash",
        Key: "user_1/a.pdf",
        ContentType: "application/pdf",
        ContentDisposition: "attachment",
        ContentLength: 2048,
      },
    });
    expect(options).toEqual({ expiresIn: 300, signableHeaders: new Set(["content-type", "content-length"]) });
  });

  it("signs a 5-minute download", async () => {
    const { createDownloadUrl } = await loadModule();

    await expect(createDownloadUrl("user_1/a.pdf")).resolves.toBe("https://signed.example/url");
    const [, command, options] = mocks.getSignedUrl.mock.calls[0];
    expect(command).toMatchObject({ name: "GetObject", input: { Bucket: "devstash", Key: "user_1/a.pdf" } });
    expect(options).toEqual({ expiresIn: 300 });
  });

  describe("headFile", () => {
    it("returns the stored size and type", async () => {
      mocks.send.mockResolvedValue({ ContentLength: 2048, ContentType: "application/pdf" });
      const { headFile } = await loadModule();

      await expect(headFile("k")).resolves.toEqual({ size: 2048, contentType: "application/pdf" });
      expect(mocks.send.mock.calls[0][0]).toMatchObject({ name: "HeadObject", input: { Bucket: "devstash", Key: "k" } });
    });

    it("returns null for a missing object", async () => {
      mocks.send.mockRejectedValue(new mocks.S3ServiceException({ httpStatusCode: 404 }));
      const { headFile } = await loadModule();

      await expect(headFile("k")).resolves.toBeNull();
    });

    it("rethrows other errors", async () => {
      mocks.send.mockRejectedValue(new mocks.S3ServiceException({ httpStatusCode: 500 }));
      const { headFile } = await loadModule();

      await expect(headFile("k")).rejects.toThrow("S3 error");
    });
  });

  describe("deleteFileQuietly", () => {
    it("deletes the object", async () => {
      mocks.send.mockResolvedValue({});
      const { deleteFileQuietly } = await loadModule();

      await deleteFileQuietly("k");

      expect(mocks.send.mock.calls[0][0]).toMatchObject({ name: "DeleteObject", input: { Bucket: "devstash", Key: "k" } });
    });

    it("logs instead of throwing when R2 fails", async () => {
      mocks.send.mockRejectedValue(new Error("R2 unreachable"));
      const { deleteFileQuietly } = await loadModule();

      await expect(deleteFileQuietly("k")).resolves.toBeUndefined();
      expect(console.error).toHaveBeenCalledWith("Deleting file k from R2 failed", expect.any(Error));
    });
  });

  describe("deleteFilesWithPrefix", () => {
    it("lists every page under the prefix and deletes each object", async () => {
      mocks.send.mockImplementation(async (command: { name: string; input: Record<string, unknown> }) => {
        if (command.name !== "ListObjectsV2") return {};
        return command.input.ContinuationToken
          ? { Contents: [{ Key: "user_1/c" }], IsTruncated: false }
          : { Contents: [{ Key: "user_1/a" }, { Key: "user_1/b" }, {}], IsTruncated: true, NextContinuationToken: "next" };
      });
      const { deleteFilesWithPrefix } = await loadModule();

      await expect(deleteFilesWithPrefix("user_1/")).resolves.toBe(3);

      const sent = mocks.send.mock.calls.map(([command]) => command);
      expect(sent.filter((command) => command.name === "ListObjectsV2").map((command) => command.input)).toEqual([
        { Bucket: "devstash", Prefix: "user_1/", ContinuationToken: undefined },
        { Bucket: "devstash", Prefix: "user_1/", ContinuationToken: "next" },
      ]);
      expect(sent.filter((command) => command.name === "DeleteObject").map((command) => command.input.Key)).toEqual([
        "user_1/a",
        "user_1/b",
        "user_1/c",
      ]);
    });

    it("deletes nothing when the prefix is empty of objects", async () => {
      mocks.send.mockResolvedValue({ IsTruncated: false });
      const { deleteFilesWithPrefix } = await loadModule();

      await expect(deleteFilesWithPrefix("user_1/")).resolves.toBe(0);
      expect(mocks.send).toHaveBeenCalledTimes(1);
    });
  });
});
