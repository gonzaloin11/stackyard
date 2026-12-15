import { defaultFilter } from "cmdk";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import type { SearchItem } from "@/types/items";

export interface RankedResult<T> {
  result: T;
  score: number;
}

// What a result can be found by. Only the title is required (a collection has nothing else).
export interface SearchFields {
  title: string;
  tags?: string[];
  type?: string;
  preview?: string | null;
}

// How well one query word matches, best first. A word must hit one of these or the result is out.
const SCORE = {
  titleStart: 1,
  titleWordStart: 0.9,
  titleContains: 0.8,
  tagStart: 0.7,
  tagContainsOrTypeStart: 0.6,
  previewWordStart: 0.5,
  titleTypo: 0.3,
} as const;

// The typo fallback: cmdk's fuzzy score on the title alone, for words long enough to carry a typo.
// 0.08 keeps "dockr" for "Docker" (0.15) and drops letters scattered through a title ("test" in
// "Context provider and compound components" scores 0.017).
const TYPO_MIN_LENGTH = 4;
const TYPO_MIN_SCORE = 0.08;

// A word starts at the beginning, after a character that isn't a letter or digit, or at a
// camelCase hump ("useDebounce" has words at "use" and "Debounce")
function isWordStart(text: string, index: number): boolean {
  if (index === 0) return true;
  const previous = text[index - 1];
  if (!/[\p{L}\p{N}]/u.test(previous)) return true;
  return /\p{Ll}/u.test(previous) && /\p{Lu}/u.test(text[index]);
}

function hasWordStartingWith(text: string, word: string): boolean {
  const lower = text.toLowerCase();
  for (let index = lower.indexOf(word); index !== -1; index = lower.indexOf(word, index + 1)) {
    if (isWordStart(text, index)) return true;
  }
  return false;
}

// The best score one lowercase query word gets in the fields, 0 when it matches none of them
function wordScore(word: string, fields: SearchFields): number {
  const title = fields.title.toLowerCase();
  if (title.startsWith(word)) return SCORE.titleStart;
  if (hasWordStartingWith(fields.title, word)) return SCORE.titleWordStart;
  if (title.includes(word)) return SCORE.titleContains;

  const tags = (fields.tags ?? []).map((tag) => tag.toLowerCase());
  if (tags.some((tag) => tag.startsWith(word))) return SCORE.tagStart;
  if (tags.some((tag) => tag.includes(word))) return SCORE.tagContainsOrTypeStart;
  if (fields.type?.toLowerCase().startsWith(word)) return SCORE.tagContainsOrTypeStart;

  if (fields.preview && hasWordStartingWith(fields.preview, word)) return SCORE.previewWordStart;

  if (word.length >= TYPO_MIN_LENGTH && defaultFilter(fields.title, word) >= TYPO_MIN_SCORE) return SCORE.titleTypo;
  return 0;
}

// How well a search matches a result, 0 for no match. Each word of the search is matched on its
// own, in any order ("soft reset" finds "git reset --soft"); every word must match, and the score
// is their average.
export function searchScore(search: string, fields: SearchFields): number {
  const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;

  let total = 0;
  for (const word of words) {
    const score = wordScore(word, fields);
    if (score === 0) return 0;
    total += score;
  }
  return total / words.length;
}

// The palette ranks its own results: cmdk 1.1.1 sorts items inside a group but never moves the
// groups, so a collection matching exactly would stay below every weak item match. Returns the
// matches best first (ties keep the given order); an empty search keeps every result, in order.
export function rankResults<T>(results: T[], search: string, fieldsOf: (result: T) => SearchFields): RankedResult<T>[] {
  if (!search.trim()) return results.map((result) => ({ result, score: 1 }));

  return results
    .map((result, index) => ({ result, index, score: searchScore(search, fieldsOf(result)) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ result, score }) => ({ result, score }));
}

// What an item is found by: its title, tags, type name and preview
export function itemSearchFields(item: SearchItem): SearchFields {
  return {
    title: item.title,
    tags: item.tags,
    type: item.type ? ITEM_TYPE_META[item.type].singularLabel : "Item",
    preview: item.preview,
  };
}
