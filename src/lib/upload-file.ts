import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { checkFile, type FileItemType } from "@/lib/files";

// Browser side of an upload: asks POST /api/upload for a signed URL, then PUTs the file
// straight to R2 with XMLHttpRequest, which (unlike fetch) reports upload progress.

const UPLOAD_FAILED = "Upload failed. Try again.";

const STATUS_ERRORS: Record<number, string> = {
  401: SIGNED_OUT_MESSAGE,
};

// A finished upload, ready to save with an item
export interface UploadedFile {
  key: string;
  name: string;
  size: number;
  mimeType: string;
}

// The message is safe to show the user
export class UploadError extends Error {}

interface UploadTicket {
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
}

interface UploadTicketResponse {
  success: boolean;
  data: UploadTicket | null;
  error: string | null;
}

interface UploadOptions {
  // 0 to 1
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

// Rejects with an UploadError for anything the user should see, or an AbortError once `signal` aborts
export async function uploadFile(type: FileItemType, file: File, options: UploadOptions = {}): Promise<UploadedFile> {
  const check = checkFile(type, file);
  if (!check.ok) throw new UploadError(check.error);

  const ticket = await requestUploadTicket(type, file, options.signal);
  await putFile(ticket, file, options);
  return { key: ticket.key, name: file.name, size: file.size, mimeType: check.mimeType };
}

async function requestUploadTicket(type: FileItemType, file: File, signal?: AbortSignal): Promise<UploadTicket> {
  let response: Response;
  try {
    response = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, fileName: file.name, fileSize: file.size }),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new UploadError(UPLOAD_FAILED);
  }

  const body = (await response.json().catch(() => null)) as UploadTicketResponse | null;
  if (!response.ok || !body?.success || !body.data) {
    // 400 and 429 carry a message written for the user
    throw new UploadError(STATUS_ERRORS[response.status] ?? body?.error ?? UPLOAD_FAILED);
  }
  return body.data;
}

function putFile(ticket: UploadTicket, file: File, { onProgress, signal }: UploadOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();

    request.open("PUT", ticket.uploadUrl);
    // Signed into the URL: R2 refuses the upload unless they match exactly
    for (const [name, value] of Object.entries(ticket.headers)) request.setRequestHeader(name, value);

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    request.onload = () => {
      signal?.removeEventListener("abort", abort);
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new UploadError(UPLOAD_FAILED));
    };
    request.onerror = () => {
      signal?.removeEventListener("abort", abort);
      reject(new UploadError(UPLOAD_FAILED));
    };
    request.onabort = () => reject(new DOMException("The upload was cancelled", "AbortError"));

    if (signal?.aborted) {
      reject(new DOMException("The upload was cancelled", "AbortError"));
      return;
    }
    signal?.addEventListener("abort", abort, { once: true });
    request.send(file);
  });
}
