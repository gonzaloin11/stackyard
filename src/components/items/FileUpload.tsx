"use client";

import { Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { discardUpload } from "@/actions/items";
import { FilePreview } from "@/components/items/FilePreview";
import { Button } from "@/components/ui/button";
import { acceptAttribute, fileRulesHint, type FileItemType } from "@/lib/files";
import { UploadError, uploadFile, type UploadedFile } from "@/lib/upload-file";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  // The hidden file input's id, so the field label opens the file picker
  id: string;
  type: FileItemType;
  // The finished upload not yet saved with an item; null before one
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
  // Drop zone text; defaults to choosing a first file
  prompt?: string;
  disabled?: boolean;
  describedById?: string;
  isInvalid?: boolean;
}

type UploadState = { status: "idle" } | { status: "uploading"; fileName: string; progress: number } | { status: "error"; message: string };

// Drag-and-drop or browse, then an upload straight to R2 with a progress bar, then a preview.
// The upload belongs to no item until the form saves, so a replaced or removed one is discarded,
// and so is the last one when the form goes away; the server never deletes a key an item uses.
export function FileUpload({
  id,
  type,
  value,
  onChange,
  onUploadingChange,
  prompt = "Drag a file here, or browse",
  disabled = false,
  describedById,
  isInvalid = false,
}: FileUploadProps) {
  const [state, setState] = useState<UploadState>({ status: "idle" });
  const [isDragging, setIsDragging] = useState(false);
  // Read by screen readers when an upload starts, finishes or is cancelled
  const [announcement, setAnnouncement] = useState("");
  // An object URL of the picked image, so the preview shows without downloading it again
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  // Read by the unmount cleanup, which would otherwise see the first render's values
  const latestRef = useRef({ key: value?.key ?? null, previewUrl });

  useEffect(() => {
    latestRef.current = { key: value?.key ?? null, previewUrl };
  }, [value, previewUrl]);

  useEffect(
    () => () => {
      requestRef.current?.abort();
      const { key, previewUrl: url } = latestRef.current;
      if (url) URL.revokeObjectURL(url);
      if (key) void discardUpload(key);
    },
    [],
  );

  const isUploading = state.status === "uploading";

  function replacePreview(next: string | null) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(next);
  }

  // Picking or dropping a file while another uploads cancels that upload and starts this one
  async function startUpload(file: File) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const previous = value;

    setState({ status: "uploading", fileName: file.name, progress: 0 });
    setAnnouncement(`Uploading ${file.name}`);
    onUploadingChange(true);

    try {
      const uploaded = await uploadFile(type, file, {
        signal: controller.signal,
        onProgress: (progress) => setState({ status: "uploading", fileName: file.name, progress }),
      });
      if (previous) void discardUpload(previous.key);
      replacePreview(type === "image" ? URL.createObjectURL(file) : null);
      setState({ status: "idle" });
      setAnnouncement(`${file.name} uploaded`);
      onChange(uploaded);
    } catch (error) {
      // A newer upload replaced this one: its own state stands
      if (requestRef.current !== controller) return;
      if (controller.signal.aborted) {
        setState({ status: "idle" });
        setAnnouncement("Upload cancelled");
        return;
      }
      setState({ status: "error", message: error instanceof UploadError ? error.message : "Upload failed. Try again." });
      setAnnouncement("");
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        onUploadingChange(false);
      }
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so picking the same file again still fires a change
    event.target.value = "";
    if (file) void startUpload(file);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files[0];
    if (file) void startUpload(file);
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  }

  // Leaving for a child (the icon, the text) is not leaving the drop zone
  function handleDragLeave(event: DragEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  }

  function handleRemove() {
    if (value) void discardUpload(value.key);
    replacePreview(null);
    setState({ status: "idle" });
    setAnnouncement("File removed");
    onChange(null);
    inputRef.current?.focus();
  }

  return (
    <div className="space-y-2" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
      {/* Mounted in every state, so keyboard focus never drops to the page while the view changes */}
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={acceptAttribute(type)}
        onChange={handleInputChange}
        disabled={disabled}
        aria-describedby={describedById}
        aria-invalid={isInvalid}
        className="peer sr-only"
      />
      <span role="status" className="sr-only">
        {announcement}
      </span>
      {isUploading ? (
        <UploadProgress fileName={state.fileName} progress={state.progress} onCancel={() => requestRef.current?.abort()} />
      ) : value ? (
        <FilePreview
          name={value.name}
          size={value.size}
          mimeType={value.mimeType}
          imageSrc={previewUrl}
          className={cn(isDragging && "ring-2 ring-ring/50")}
          actions={
            <>
              <Button type="button" variant="ghost" size="xs" onClick={() => inputRef.current?.click()} disabled={disabled}>
                Replace
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" onClick={handleRemove} disabled={disabled} aria-label="Remove file">
                <X aria-hidden />
              </Button>
            </>
          }
        />
      ) : (
        <label
          htmlFor={id}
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
      )}
      {state.status === "error" && (
        <p role="alert" className="text-xs text-destructive">
          {state.message}
        </p>
      )}
    </div>
  );
}

interface UploadProgressProps {
  fileName: string;
  // 0 to 1
  progress: number;
  onCancel: () => void;
}

function UploadProgress({ fileName, progress, onCancel }: UploadProgressProps) {
  const percent = Math.round(progress * 100);
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate">{fileName}</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{percent}%</span>
      </div>
      <progress
        value={percent}
        max={100}
        aria-label={`Uploading ${fileName}`}
        className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-150"
      />
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="xs" onClick={onCancel}>
          Cancel upload
        </Button>
      </div>
    </div>
  );
}
