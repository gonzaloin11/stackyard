import { Bookmark, FileText } from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";
import type { ChaosToolMark } from "@/lib/constants/home";

// Drawings that hint at the tools in the homepage's chaos box without copying their logos: each
// keeps one recognisable cue (a boxed N, a cat's ears, a channel hash, an editor's chevron) in
// soft Tailwind colors, never the brand's own shape or colors.

interface MarkProps {
  className?: string;
}

// Shared outline style for the line-drawn marks
const LINE_PROPS = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function NotionMark({ className }: MarkProps) {
  // A page block with a plain N and a hint of depth on two sides
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...LINE_PROPS} className={cn(className, "text-neutral-100")}>
      <rect x={3.5} y={3} width={15} height={16} rx={2.5} />
      <path d="M6.5 21.5h12a2.5 2.5 0 0 0 2.5-2.5V6.5" className="opacity-50" />
      <path strokeWidth={1.8} d="M8 15V7l6 8V7" />
    </svg>
  );
}

function GitHubMark({ className }: MarkProps) {
  // A cat's head outline: ears and a round face, nothing more
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...LINE_PROPS} className={cn(className, "text-neutral-200")}>
      <path d="M6.6 9.6 6.2 4.6l4 2.3a7.6 7.6 0 0 1 3.6 0l4-2.3-.4 5A6.8 6.8 0 0 1 19 13.6c0 3.6-3.1 6.4-7 6.4s-7-2.8-7-6.4c0-1.5.6-2.9 1.6-4Z" />
      <path d="M9.5 13.2v.6M14.5 13.2v.6" strokeWidth={1.8} />
    </svg>
  );
}

function SlackMark({ className }: MarkProps) {
  // A chat bubble around a channel hash, one soft color per bar
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...LINE_PROPS} className={cn(className, "text-neutral-300")}>
      <path d="M5 3.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z" />
      <g strokeWidth={1.8}>
        <path d="M10.2 6.8 9.4 13.6" className="text-sky-300" />
        <path d="M14.6 6.8l-.8 6.8" className="text-emerald-300" />
        <path d="M7.6 8.9h9" className="text-amber-300" />
        <path d="M7.2 11.5h9" className="text-rose-300" />
      </g>
    </svg>
  );
}

function VSCodeMark({ className }: MarkProps) {
  // An editor window with a chevron and a bar
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...LINE_PROPS} className={cn(className, "text-sky-400")}>
      <rect x={3} y={3.5} width={18} height={17} rx={3} />
      <path strokeWidth={1.9} d="m13 8.5-4 3.5 4 3.5M16.5 7v10" />
    </svg>
  );
}

function TerminalMark({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <rect x={2.5} y={3.5} width={19} height={17} rx={3} fill="#0a0a0a" stroke="#52525b" strokeWidth={1} />
      <path d="m7 9.5 3 2.5-3 2.5M12 15.5h5" fill="none" stroke="#e5e5e5" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BrowserTabsMark({ className }: MarkProps) {
  // A window with a strip of crowded tabs
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x={2.5} y={4} width={19} height={16} rx={2} />
      <path d="M2.5 8.5h19" />
      <path d="M4.5 8.5V6.6c0-.5.3-.8.8-.8h3c.5 0 .8.3.8.8v1.9M9.1 8.5V6.6c0-.5.3-.8.8-.8h3c.5 0 .8.3.8.8v1.9M13.7 8.5V6.6c0-.5.3-.8.8-.8h3c.5 0 .8.3.8.8v1.9" />
    </svg>
  );
}

function TextFileMark({ className }: MarkProps) {
  return <FileText aria-hidden strokeWidth={1.5} className={className} />;
}

function BookmarksMark({ className }: MarkProps) {
  return <Bookmark aria-hidden strokeWidth={1.5} className={className} />;
}

export const TOOL_MARKS: Record<ChaosToolMark, ComponentType<MarkProps>> = {
  notion: NotionMark,
  github: GitHubMark,
  slack: SlackMark,
  vscode: VSCodeMark,
  tabs: BrowserTabsMark,
  terminal: TerminalMark,
  textFile: TextFileMark,
  bookmarks: BookmarksMark,
};
