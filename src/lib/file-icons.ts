import { File, FileBraces, FileCode, FileCog, FileSpreadsheet, FileText, type LucideIcon } from "lucide-react";
import { fileExtension } from "@/lib/files";

// Extension (lowercase, no dot) -> the icon a file row shows. Covers every extension a file item
// may have (FILE_RULES.file); anything else falls back to the plain file icon.
const FILE_ICONS: Record<string, LucideIcon> = {
  pdf: FileText,
  txt: FileText,
  md: FileText,
  json: FileBraces,
  xml: FileCode,
  yaml: FileCog,
  yml: FileCog,
  toml: FileCog,
  ini: FileCog,
  csv: FileSpreadsheet,
};

// "report.PDF" -> FileText; "notes" or null -> File
export function fileIcon(fileName: string | null): LucideIcon {
  return (fileName && FILE_ICONS[fileExtension(fileName)]) || File;
}
