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
  route: string;
}

export const ITEM_TYPE_META: Record<SystemTypeSlug, ItemTypeMeta> = {
  snippet: { label: "Snippets", icon: Code, textClass: "text-snippet", route: "/items/snippets" },
  prompt: { label: "Prompts", icon: Sparkles, textClass: "text-prompt", route: "/items/prompts" },
  command: { label: "Commands", icon: Terminal, textClass: "text-command", route: "/items/commands" },
  note: { label: "Notes", icon: StickyNote, textClass: "text-note", route: "/items/notes" },
  link: { label: "Links", icon: Link, textClass: "text-link", route: "/items/links" },
  file: { label: "Files", icon: File, textClass: "text-file", route: "/items/files" },
  image: { label: "Images", icon: Image, textClass: "text-image", route: "/items/images" },
};
