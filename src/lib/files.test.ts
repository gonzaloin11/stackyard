import { describe, expect, it } from "vitest";
import {
  acceptAttribute,
  attachmentDisposition,
  checkFile,
  fileBaseName,
  fileExtension,
  fileRulesHint,
  formatFileSize,
  isFileItemType,
  itemFileUrl,
  sanitizeFileName,
} from "@/lib/files";

const MB = 1024 * 1024;

describe("isFileItemType", () => {
  it("accepts file and image only", () => {
    expect(isFileItemType("file")).toBe(true);
    expect(isFileItemType("image")).toBe(true);
    expect(isFileItemType("snippet")).toBe(false);
    expect(isFileItemType(null)).toBe(false);
  });
});

describe("fileExtension", () => {
  it("returns the last extension in lowercase", () => {
    expect(fileExtension("Report.Final.PDF")).toBe("pdf");
    expect(fileExtension("config.yml")).toBe("yml");
  });

  it("returns an empty string without an extension or for a dotfile", () => {
    expect(fileExtension("Makefile")).toBe("");
    expect(fileExtension(".env")).toBe("");
  });
});

describe("fileBaseName", () => {
  it("drops only the last extension, whatever its case", () => {
    expect(fileBaseName("notes.config.yaml")).toBe("notes.config");
    expect(fileBaseName("Report.PDF")).toBe("Report");
  });

  it("keeps names without an extension, and dotfiles, whole", () => {
    expect(fileBaseName("Makefile")).toBe("Makefile");
    expect(fileBaseName(".env")).toBe(".env");
  });
});

describe("checkFile", () => {
  it("maps each image extension in the spec to its MIME type", () => {
    const expected = {
      "a.png": "image/png",
      "a.jpg": "image/jpeg",
      "a.JPEG": "image/jpeg",
      "a.gif": "image/gif",
      "a.webp": "image/webp",
      "a.svg": "image/svg+xml",
    };
    for (const [name, mimeType] of Object.entries(expected)) {
      expect(checkFile("image", { name, size: 100 })).toEqual({ ok: true, mimeType });
    }
  });

  it("maps each file extension in the spec to its MIME type", () => {
    const expected = {
      "a.pdf": "application/pdf",
      "a.txt": "text/plain",
      "a.md": "text/markdown",
      "a.json": "application/json",
      "a.yaml": "application/x-yaml",
      "a.yml": "application/x-yaml",
      "a.xml": "application/xml",
      "a.csv": "text/csv",
      "a.toml": "application/toml",
      "a.ini": "text/plain",
    };
    for (const [name, mimeType] of Object.entries(expected)) {
      expect(checkFile("file", { name, size: 100 })).toEqual({ ok: true, mimeType });
    }
  });

  it("refuses extensions that belong to the other type or to neither", () => {
    expect(checkFile("image", { name: "a.pdf", size: 100 }).ok).toBe(false);
    expect(checkFile("file", { name: "a.png", size: 100 }).ok).toBe(false);
    expect(checkFile("file", { name: "run.exe", size: 100 })).toEqual({
      ok: false,
      error: "Use one of these types: PDF, TXT, MD, JSON, YAML, YML, XML, CSV, TOML or INI up to 10 MB",
    });
    expect(checkFile("file", { name: "README", size: 100 }).ok).toBe(false);
  });

  it("allows images up to 5 MB and files up to 10 MB", () => {
    expect(checkFile("image", { name: "a.png", size: 5 * MB }).ok).toBe(true);
    expect(checkFile("image", { name: "a.png", size: 5 * MB + 1 })).toEqual({ ok: false, error: "Images must be 5 MB or smaller" });
    expect(checkFile("file", { name: "a.pdf", size: 10 * MB }).ok).toBe(true);
    expect(checkFile("file", { name: "a.pdf", size: 10 * MB + 1 })).toEqual({ ok: false, error: "Files must be 10 MB or smaller" });
  });

  it("refuses an empty file or a size that isn't a whole number", () => {
    expect(checkFile("file", { name: "a.txt", size: 0 })).toEqual({ ok: false, error: "The file is empty" });
    expect(checkFile("file", { name: "a.txt", size: 1.5 }).ok).toBe(false);
  });

  it("refuses a blank or overlong name", () => {
    expect(checkFile("file", { name: "  ", size: 10 }).ok).toBe(false);
    expect(checkFile("file", { name: `${"a".repeat(252)}.txt`, size: 10 }).ok).toBe(false);
  });
});

describe("acceptAttribute and fileRulesHint", () => {
  it("lists the image extensions for the file input and the hint", () => {
    expect(acceptAttribute("image")).toBe(".png,.jpg,.jpeg,.gif,.webp,.svg");
    expect(fileRulesHint("image")).toBe("PNG, JPG, JPEG, GIF, WEBP or SVG up to 5 MB");
  });
});

describe("formatFileSize", () => {
  it("formats bytes, kilobytes and megabytes", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(5 * MB)).toBe("5 MB");
    expect(formatFileSize(2.25 * 1024 * MB)).toBe("2.3 GB");
  });
});

describe("attachmentDisposition", () => {
  it("keeps an ASCII name in both parameters", () => {
    expect(attachmentDisposition("report.pdf")).toBe(`attachment; filename="report.pdf"; filename*=UTF-8''report.pdf`);
  });

  it("replaces quotes and non-ASCII characters in the fallback and encodes the real name", () => {
    expect(attachmentDisposition('Café "v2" (1).pdf')).toBe(
      `attachment; filename="Caf_ _v2_ (1).pdf"; filename*=UTF-8''Caf%C3%A9%20%22v2%22%20%281%29.pdf`,
    );
  });
});

describe("sanitizeFileName", () => {
  it("keeps letters, digits, dots, dashes and underscores", () => {
    expect(sanitizeFileName("Mon Rapport (1).pdf")).toBe("Mon-Rapport-1.pdf");
    expect(sanitizeFileName("Café_notes.md")).toBe("Cafe_notes.md");
  });

  it("strips path characters and falls back to 'file'", () => {
    expect(sanitizeFileName("../../etc/passwd.txt")).toBe("etc-passwd.txt");
    expect(sanitizeFileName("日本.png")).toBe("file.png");
    expect(sanitizeFileName("???")).toBe("file");
  });

  it("caps the base name at 80 characters", () => {
    expect(sanitizeFileName(`${"a".repeat(200)}.json`)).toBe(`${"a".repeat(80)}.json`);
  });
});

describe("itemFileUrl", () => {
  it("builds the item's file route", () => {
    expect(itemFileUrl("item_1")).toBe("/api/items/item_1/file");
  });
});
