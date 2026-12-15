import type { SystemTypeSlug } from "@/lib/constants/item-types";

// Shared by the browser and the server: the upload form checks a file before asking for an
// upload URL, and the server checks it again before signing one.

export const FILE_ITEM_TYPES = ["file", "image"] as const satisfies readonly SystemTypeSlug[];

export type FileItemType = (typeof FILE_ITEM_TYPES)[number];

export function isFileItemType(type: string | null): type is FileItemType {
  return type !== null && (FILE_ITEM_TYPES as readonly string[]).includes(type);
}

export const FILE_NAME_MAX_LENGTH = 255;

const MB = 1024 * 1024;

interface FileRules {
  maxBytes: number;
  // Extension (lowercase, no dot) -> the MIME type stored for it. The browser's own type is
  // ignored: it is often empty or wrong for .md, .yaml, .toml, .ini and .csv.
  extensions: Record<string, string>;
}

export const FILE_RULES: Record<FileItemType, FileRules> = {
  image: {
    maxBytes: 5 * MB,
    extensions: {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
    },
  },
  file: {
    maxBytes: 10 * MB,
    extensions: {
      pdf: "application/pdf",
      txt: "text/plain",
      md: "text/markdown",
      json: "application/json",
      yaml: "application/x-yaml",
      yml: "application/x-yaml",
      xml: "application/xml",
      csv: "text/csv",
      toml: "application/toml",
      ini: "text/plain",
    },
  },
};

// The route that serves a file or image item's file (a redirect to a short-lived R2 URL)
export function itemFileUrl(itemId: string): string {
  return `/api/items/${encodeURIComponent(itemId)}/file`;
}

// "Report.Final.PDF" -> "pdf"; "" when the name has no extension
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

// ".png,.jpg,..." for the file input's accept attribute
export function acceptAttribute(type: FileItemType): string {
  return Object.keys(FILE_RULES[type].extensions)
    .map((extension) => `.${extension}`)
    .join(",");
}

// "PNG, JPG, JPEG, GIF, WEBP or SVG up to 5 MB"
export function fileRulesHint(type: FileItemType): string {
  const names = Object.keys(FILE_RULES[type].extensions).map((extension) => extension.toUpperCase());
  const list = `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
  return `${list} up to ${formatFileSize(FILE_RULES[type].maxBytes)}`;
}

export type FileCheck = { ok: true; mimeType: string } | { ok: false; error: string };

// Whether a file may be uploaded as this type, and the MIME type it is stored with
export function checkFile(type: FileItemType, file: { name: string; size: number }): FileCheck {
  const rules = FILE_RULES[type];
  const mimeType = rules.extensions[fileExtension(file.name)];
  const label = type === "image" ? "Images" : "Files";

  if (!file.name.trim() || file.name.length > FILE_NAME_MAX_LENGTH) {
    return { ok: false, error: `File names must be 1 to ${FILE_NAME_MAX_LENGTH} characters` };
  }
  if (!mimeType) return { ok: false, error: `Use one of these types: ${fileRulesHint(type)}` };
  if (!Number.isInteger(file.size) || file.size <= 0) return { ok: false, error: "The file is empty" };
  if (file.size > rules.maxBytes) {
    return { ok: false, error: `${label} must be ${formatFileSize(rules.maxBytes)} or smaller` };
  }
  return { ok: true, mimeType };
}

// 512 -> "512 B", 1536 -> "1.5 KB", 5242880 -> "5 MB"
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${Number(value.toFixed(1))} ${units[unit]}`;
}

// A Content-Disposition value that makes browsers download the file under its original name.
// `filename` is an ASCII fallback; `filename*` carries the real name for browsers that read it.
export function attachmentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

// "notes.config.yaml" -> "notes.config": the name without its last extension
export function fileBaseName(name: string): string {
  const extension = fileExtension(name);
  return extension ? name.slice(0, -(extension.length + 1)) : name;
}

// "Mon Rapport (1).pdf" -> "Mon-Rapport-1.pdf": safe in an object key and a URL path
export function sanitizeFileName(name: string): string {
  const extension = fileExtension(name);
  const base = fileBaseName(name)
    .normalize("NFKD")
    // "é" decomposes to "e" plus a combining accent; drop the accent rather than dash it
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
  return extension ? `${base || "file"}.${extension}` : base || "file";
}
