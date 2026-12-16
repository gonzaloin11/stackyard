import { z } from "zod";
import {
  DEFAULT_EDITOR_PREFERENCES,
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  type EditorPreferences,
} from "@/lib/constants/editor-preferences";

const fontSizeSchema = z.literal(EDITOR_FONT_SIZES, { error: "Pick a font size from the list" });
const tabSizeSchema = z.literal(EDITOR_TAB_SIZES, { error: "Pick a tab size from the list" });
const themeSchema = z.enum(EDITOR_THEMES, { error: "Pick a theme from the list" });

// What the settings form sends: every field, each one of the listed values
export const editorPreferencesSchema = z.object({
  fontSize: fontSizeSchema,
  tabSize: tabSizeSchema,
  wordWrap: z.boolean({ error: "Word wrap must be on or off" }),
  minimap: z.boolean({ error: "Minimap must be on or off" }),
  theme: themeSchema,
});

// The stored JSON can be null (never saved), from an older version or hand-edited: each missing or
// invalid field falls back to its default, and anything but an object gives all the defaults
const storedEditorPreferencesSchema = z
  .object({
    fontSize: fontSizeSchema.catch(DEFAULT_EDITOR_PREFERENCES.fontSize),
    tabSize: tabSizeSchema.catch(DEFAULT_EDITOR_PREFERENCES.tabSize),
    wordWrap: z.boolean().catch(DEFAULT_EDITOR_PREFERENCES.wordWrap),
    minimap: z.boolean().catch(DEFAULT_EDITOR_PREFERENCES.minimap),
    theme: themeSchema.catch(DEFAULT_EDITOR_PREFERENCES.theme),
  })
  .catch(DEFAULT_EDITOR_PREFERENCES);

export function parseEditorPreferences(value: unknown): EditorPreferences {
  return storedEditorPreferencesSchema.parse(value);
}
