import { Button } from "@/components/ui/button";

interface UploadProgressProps {
  fileName: string;
  // 0 to 1
  progress: number;
  onCancel: () => void;
}

export function UploadProgress({ fileName, progress, onCancel }: UploadProgressProps) {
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
