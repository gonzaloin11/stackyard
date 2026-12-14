import { File, FileBraces, FileCode, FileCog, FileSpreadsheet, FileText } from "lucide-react";
import { describe, expect, it } from "vitest";
import { fileIcon } from "@/lib/file-icons";
import { FILE_RULES } from "@/lib/files";

describe("fileIcon", () => {
  it("picks an icon by extension, ignoring case", () => {
    expect(fileIcon("report.PDF")).toBe(FileText);
    expect(fileIcon("notes.md")).toBe(FileText);
    expect(fileIcon("package.json")).toBe(FileBraces);
    expect(fileIcon("feed.xml")).toBe(FileCode);
    expect(fileIcon("config.yaml")).toBe(FileCog);
    expect(fileIcon("data.csv")).toBe(FileSpreadsheet);
  });

  it("gives every allowed file extension its own icon", () => {
    for (const extension of Object.keys(FILE_RULES.file.extensions)) {
      expect(fileIcon(`file.${extension}`), extension).not.toBe(File);
    }
  });

  it("falls back to the plain file icon", () => {
    expect(fileIcon("archive.zip")).toBe(File);
    expect(fileIcon("Makefile")).toBe(File);
    expect(fileIcon(null)).toBe(File);
  });
});
