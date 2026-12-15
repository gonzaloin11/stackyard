import type { SystemTypeSlug } from "@/lib/constants/item-types";

export interface ItemEditFields {
  content: boolean;
  language: boolean;
  url: boolean;
  // An uploaded file (file and image items), replaceable with a new upload
  file: boolean;
}

const CONTENT_TYPES: readonly SystemTypeSlug[] = ["snippet", "prompt", "command", "note"];
const LANGUAGE_TYPES: readonly SystemTypeSlug[] = ["snippet", "command"];

// Which type-specific fields an item of this type can edit. Title, description and tags are
// always editable. Custom types (null) get none until they can declare their own.
export function itemEditFields(type: SystemTypeSlug | null): ItemEditFields {
  return {
    content: type !== null && CONTENT_TYPES.includes(type),
    language: type !== null && LANGUAGE_TYPES.includes(type),
    url: type === "link",
    file: type === "file" || type === "image",
  };
}

// "react, hooks , ,react" -> ["react", "hooks"]: trimmed, empty entries dropped, duplicates removed
export function parseTagInput(input: string): string[] {
  const tags = input
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  return [...new Set(tags)];
}

// The edit form's inputs, all plain strings; tags as typed, comma-separated
export interface ItemFormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  tags: string;
}

interface EditableItem {
  title: string;
  description: string | null;
  content: string | null;
  language: string | null;
  url: string | null;
  tags: string[];
}

export function itemFormValues(item: EditableItem): ItemFormValues {
  return {
    title: item.title,
    description: item.description ?? "",
    content: item.content ?? "",
    language: item.language ?? "",
    url: item.url ?? "",
    tags: item.tags.join(", "),
  };
}

// The values with the fields this type hides blanked, so text typed under another type
// (a URL before switching to Snippet) doesn't count
export function visibleFormValues(values: ItemFormValues, fields: ItemEditFields): ItemFormValues {
  return {
    ...values,
    content: fields.content ? values.content : "",
    language: fields.language ? values.language : "",
    url: fields.url ? values.url : "",
  };
}

// What the create and edit forms send, apart from the type and the upload: title, description and
// tags always, plus only the fields this type shows, so text typed under another type is left behind
export interface ItemPayload {
  title: string;
  description: string;
  tags: string[];
  content?: string;
  language?: string;
  url?: string;
}

export function itemPayload(values: ItemFormValues, fields: ItemEditFields): ItemPayload {
  return {
    title: values.title,
    description: values.description,
    tags: parseTagInput(values.tags),
    ...(fields.content && { content: values.content }),
    ...(fields.language && { language: values.language }),
    ...(fields.url && { url: values.url }),
  };
}

// True when saving would change something. Tags compare as parsed lists, so retyping
// "a, b" as "a,b" is not a change.
export function hasFormChanges(values: ItemFormValues, initial: ItemFormValues): boolean {
  const textChanged = (["title", "description", "content", "language", "url"] as const).some(
    (field) => values[field] !== initial[field],
  );
  if (textChanged) return true;

  const tags = parseTagInput(values.tags);
  const initialTags = parseTagInput(initial.tags);
  return tags.length !== initialTags.length || tags.some((tag, index) => tag !== initialTags[index]);
}

// True when two id lists hold the same ids, in any order: the edit form's collections
// are a set, so unticking and ticking one again is not a change
export function sameIdSet(ids: string[], otherIds: string[]): boolean {
  const set = new Set(ids);
  const otherSet = new Set(otherIds);
  return set.size === otherSet.size && [...set].every((id) => otherSet.has(id));
}

// What Copy copies, on item cards and in the drawer alike: the content when not empty, else the URL
export function itemCopyText(item: { content: string | null; url: string | null }): string | null {
  return item.content || item.url || null;
}

export const SEARCH_PREVIEW_LENGTH = 100;

// The command palette's one-line preview: the content, else the URL, else the file name, with
// whitespace collapsed and cut to SEARCH_PREVIEW_LENGTH characters plus an ellipsis
export function itemSearchPreview(item: {
  content: string | null;
  url: string | null;
  fileName: string | null;
}): string | null {
  const source = item.content?.trim() || item.url || item.fileName;
  if (!source) return null;

  // Collapsing whitespace only shortens the text, so a head a few times the length is enough,
  // even for content of 100,000 characters
  const collapsed = source.slice(0, SEARCH_PREVIEW_LENGTH * 4).replace(/\s+/g, " ").trim();
  // By code point, so an emoji at the cut isn't split in half
  const characters = Array.from(collapsed);
  if (characters.length <= SEARCH_PREVIEW_LENGTH) return collapsed;
  return `${characters.slice(0, SEARCH_PREVIEW_LENGTH).join("").trimEnd()}…`;
}
