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

// Types the "New item" dialog can create: every system type, files and images through an upload
export const CREATABLE_TYPE_SLUGS = ["snippet", "prompt", "command", "note", "link", "file", "image"] as const satisfies readonly SystemTypeSlug[];

export type CreatableTypeSlug = (typeof CREATABLE_TYPE_SLUGS)[number];

export function isSystemTypeSlug(name: string): name is SystemTypeSlug {
  return (SYSTEM_TYPE_SLUGS as readonly string[]).includes(name);
}

export interface ItemTypeMeta {
  label: string;
  // One item of this type, for type tags
  singularLabel: string;
  icon: LucideIcon;
  // Literal class names so Tailwind picks up the @theme type colors
  textClass: string;
  ringClass: string;
  borderClass: string;
  bgClass: string;
  route: string;
  proOnly: boolean;
}

export const ITEM_TYPE_META: Record<SystemTypeSlug, ItemTypeMeta> = {
  snippet: { label: "Snippets", singularLabel: "Snippet", icon: Code, textClass: "text-snippet", ringClass: "ring-snippet/60", borderClass: "border-l-snippet", bgClass: "bg-snippet", route: "/items/snippets", proOnly: false },
  prompt: { label: "Prompts", singularLabel: "Prompt", icon: Sparkles, textClass: "text-prompt", ringClass: "ring-prompt/60", borderClass: "border-l-prompt", bgClass: "bg-prompt", route: "/items/prompts", proOnly: false },
  command: { label: "Commands", singularLabel: "Command", icon: Terminal, textClass: "text-command", ringClass: "ring-command/60", borderClass: "border-l-command", bgClass: "bg-command", route: "/items/commands", proOnly: false },
  note: { label: "Notes", singularLabel: "Note", icon: StickyNote, textClass: "text-note", ringClass: "ring-note/60", borderClass: "border-l-note", bgClass: "bg-note", route: "/items/notes", proOnly: false },
  link: { label: "Links", singularLabel: "Link", icon: Link, textClass: "text-link", ringClass: "ring-link/60", borderClass: "border-l-link", bgClass: "bg-link", route: "/items/links", proOnly: false },
  file: { label: "Files", singularLabel: "File", icon: File, textClass: "text-file", ringClass: "ring-file/60", borderClass: "border-l-file", bgClass: "bg-file", route: "/items/files", proOnly: true },
  image: { label: "Images", singularLabel: "Image", icon: Image, textClass: "text-image", ringClass: "ring-image/60", borderClass: "border-l-image", bgClass: "bg-image", route: "/items/images", proOnly: true },
};

const ITEMS_ROUTE_PREFIX = "/items/";

// The [type] segment of /items/[type] is the plural route slug ("snippets"), not the type name
export const ITEM_TYPE_ROUTE_SEGMENTS = SYSTEM_TYPE_SLUGS.map((slug) =>
  ITEM_TYPE_META[slug].route.slice(ITEMS_ROUTE_PREFIX.length)
);

export function typeFromRouteSegment(segment: string): SystemTypeSlug | null {
  return SYSTEM_TYPE_SLUGS.find((slug) => ITEM_TYPE_META[slug].route === ITEMS_ROUTE_PREFIX + segment) ?? null;
}
