import {
  Code,
  File,
  Image,
  Link,
  Sparkles,
  StickyNote,
  Terminal,
  type LucideIcon,
} from "lucide-react";

export const SYSTEM_TYPE_SLUGS = [
  "snippet",
  "prompt",
  "command",
  "note",
  "link",
  "file",
  "image",
] as const;

export type SystemTypeSlug = (typeof SYSTEM_TYPE_SLUGS)[number];

export function isSystemTypeSlug(name: string): name is SystemTypeSlug {
  return (SYSTEM_TYPE_SLUGS as readonly string[]).includes(name);
}

export interface ItemTypeMeta {
  label: string;
  icon: LucideIcon;
  // Literal class names so Tailwind picks up the @theme type colors
  textClass: string;
  ringClass: string;
  route: string;
}

export const ITEM_TYPE_META: Record<SystemTypeSlug, ItemTypeMeta> = {
  snippet: { label: "Snippets", icon: Code, textClass: "text-snippet", ringClass: "ring-snippet/60", route: "/items/snippets" },
  prompt: { label: "Prompts", icon: Sparkles, textClass: "text-prompt", ringClass: "ring-prompt/60", route: "/items/prompts" },
  command: { label: "Commands", icon: Terminal, textClass: "text-command", ringClass: "ring-command/60", route: "/items/commands" },
  note: { label: "Notes", icon: StickyNote, textClass: "text-note", ringClass: "ring-note/60", route: "/items/notes" },
  link: { label: "Links", icon: Link, textClass: "text-link", ringClass: "ring-link/60", route: "/items/links" },
  file: { label: "Files", icon: File, textClass: "text-file", ringClass: "ring-file/60", route: "/items/files" },
  image: { label: "Images", icon: Image, textClass: "text-image", ringClass: "ring-image/60", route: "/items/images" },
};
