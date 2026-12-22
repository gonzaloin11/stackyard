import { Upload } from "lucide-react";
import { fileRulesHint, type FileItemType } from "@/lib/files";
import { cn } from "@/lib/utils";

interface FileDropZoneProps {
  // The hidden file input this label opens; it is FileUpload's previous sibling (`peer`)
  inputId: string;
  type: FileItemType;
  prompt: string;
  isDragging: boolean;
  isInvalid: boolean;
  disabled: boolean;
}

// The empty state of FileUpload: a dashed box that opens the file picker, with the size and type rules
export function FileDropZone({ inputId, type, prompt, isDragging, isInvalid, disabled }: FileDropZoneProps) {
  return (
    <label
      htmlFor={inputId}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-center transition-colors duration-150 hover:bg-muted/40 peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50",
        isDragging && "border-ring bg-muted/60",
        isInvalid && "border-destructive",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <Upload aria-hidden className="size-5 text-muted-foreground" />
      <span className="text-sm font-medium">{prompt}</span>
      <span className="text-xs text-muted-foreground">{fileRulesHint(type)}</span>
    </label>
  );
}
