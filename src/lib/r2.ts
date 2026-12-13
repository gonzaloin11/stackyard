import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Cloudflare R2 through its S3 API. The bucket is private: browsers upload with a short-lived
// presigned PUT and download through a short-lived presigned GET, never a public URL.

const UPLOAD_URL_TTL_SECONDS = 5 * 60;
const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;
const DELETE_CONCURRENCY = 10;

interface R2 {
  client: S3Client;
  bucket: string;
}

let r2: R2 | undefined;

function getR2(): R2 {
  if (r2) return r2;

  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("R2 is not configured: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET_NAME");
  }

  r2 = {
    client: new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      // Recent SDK versions add a CRC32 checksum to every PUT, which R2 rejects on presigned
      // uploads (SignatureDoesNotMatch). Only send checksums when an operation requires them.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    }),
    bucket,
  };
  return r2;
}

export interface UploadTarget {
  url: string;
  // Signed into the URL: the browser must send exactly these headers with the PUT. Content-Length
  // is signed too, but the browser sets it from the file itself.
  headers: Record<string, string>;
}

interface UploadObject {
  key: string;
  contentType: string;
  contentDisposition: string;
  // Exact size in bytes, already checked against the type's limit
  contentLength: number;
}

export async function createUploadUrl({ key, contentType, contentDisposition, contentLength }: UploadObject): Promise<UploadTarget> {
  const { client, bucket } = getR2();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    // Stored with the object, so every download (and a URL opened directly) saves the file
    // instead of rendering it: an SVG can't run its scripts in a tab
    ContentDisposition: contentDisposition,
    ContentLength: contentLength,
  });
  // Type and length signed, so R2 refuses a PUT of another size or type than the one checked
  // here; the presigner leaves content-type unsigned unless asked
  const url = await getSignedUrl(client, command, {
    expiresIn: UPLOAD_URL_TTL_SECONDS,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
  return { url, headers: { "Content-Type": contentType, "Content-Disposition": contentDisposition } };
}

export async function createDownloadUrl(key: string): Promise<string> {
  const { client, bucket } = getR2();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
    expiresIn: DOWNLOAD_URL_TTL_SECONDS,
  });
}

export interface StoredObject {
  size: number;
  contentType: string | null;
}

// The object's size and type as R2 stored them; null when there is no object at that key
export async function headFile(key: string): Promise<StoredObject | null> {
  const { client, bucket } = getR2();
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
  } catch (error) {
    if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) return null;
    throw error;
  }
}

export async function deleteFile(key: string): Promise<void> {
  const { client, bucket } = getR2();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

// For cleanup after the database change already happened: a failure leaves an orphaned object,
// which is logged rather than reported to the user
export async function deleteFileQuietly(key: string): Promise<void> {
  try {
    await deleteFile(key);
  } catch (error) {
    console.error(`Deleting file ${key} from R2 failed`, error);
  }
}

// Deletes every object whose key starts with the prefix; returns how many were deleted. One
// DeleteObject per key, a few at a time: the batch DeleteObjects call requires a checksum
// header whose R2 support is undocumented, and a user holds few files.
export async function deleteFilesWithPrefix(prefix: string): Promise<number> {
  const { client, bucket } = getR2();
  let deleted = 0;
  let continuationToken: string | undefined;

  do {
    const page = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: continuationToken }),
    );
    const keys = (page.Contents ?? []).flatMap((object) => (object.Key ? [object.Key] : []));
    for (let start = 0; start < keys.length; start += DELETE_CONCURRENCY) {
      const batch = keys.slice(start, start + DELETE_CONCURRENCY);
      await Promise.all(batch.map((key) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))));
      deleted += batch.length;
    }
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);

  return deleted;
}
