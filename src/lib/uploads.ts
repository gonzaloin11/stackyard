import { randomUUID } from "node:crypto";
import type { ItemFile } from "@/lib/db/items";
import { checkFile, fileExtension, FILE_RULES, sanitizeFileName, type FileItemType } from "@/lib/files";
import { deleteFileQuietly, headFile } from "@/lib/r2";

// Every object key starts with its owner's id, so a key alone shows whose file it is
export function userFilePrefix(userId: string): string {
  return `${userId}/`;
}

// "<userId>/<uuid>-<safe name>": generated on the server, never taken from the client
export function buildFileKey(userId: string, fileName: string): string {
  return `${userFilePrefix(userId)}${randomUUID()}-${sanitizeFileName(fileName)}`;
}

const KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[A-Za-z0-9._-]{1,90}$/;

// A key this user's upload route could have generated
export function isUserFileKey(userId: string, key: string): boolean {
  const prefix = userFilePrefix(userId);
  return key.startsWith(prefix) && KEY_PATTERN.test(key.slice(prefix.length));
}

const UPLOAD_AGAIN = "Upload the file again.";

export type VerifiedUpload = { ok: true; file: ItemFile } | { ok: false; error: string };

// Checks an uploaded object before an item points at it. A presigned PUT can't limit the size,
// so the object R2 stored is compared with the rules; one that breaks them is deleted. The name
// is only for display, but its extension must match the key's.
export async function verifyUploadedFile(
  userId: string,
  type: FileItemType,
  key: string,
  fileName: string,
): Promise<VerifiedUpload> {
  if (!isUserFileKey(userId, key)) return { ok: false, error: UPLOAD_AGAIN };

  const check = checkFile(type, { name: fileName, size: 1 });
  if (!check.ok) return { ok: false, error: check.error };
  if (fileExtension(key) !== fileExtension(fileName)) return { ok: false, error: UPLOAD_AGAIN };

  const stored = await headFile(key);
  if (!stored) return { ok: false, error: "The upload didn't finish. Upload the file again." };

  const maxBytes = FILE_RULES[type].maxBytes;
  if (stored.size <= 0 || stored.size > maxBytes || stored.contentType !== check.mimeType) {
    await deleteFileQuietly(key);
    const sizeCheck = checkFile(type, { name: fileName, size: stored.size });
    return { ok: false, error: sizeCheck.ok ? UPLOAD_AGAIN : sizeCheck.error };
  }

  return { ok: true, file: { key, name: fileName, size: stored.size, mimeType: check.mimeType } };
}
