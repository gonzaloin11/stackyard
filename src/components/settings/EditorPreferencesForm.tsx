"use client";

import { useEditorPreferences, useSaveEditorPreferences } from "@/components/settings/EditorPreferencesProvider";
import { PreferenceSelect } from "@/components/settings/PreferenceSelect";
import { PreferenceSwitch } from "@/components/settings/PreferenceSwitch";
import {
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  EDITOR_THEME_LABELS,
  type EditorPreferences,
} from "@/lib/constants/editor-preferences";

const FONT_SIZE_OPTIONS = EDITOR_FONT_SIZES.map((size) => ({ value: size, label: `${size} px` }));
const TAB_SIZE_OPTIONS = EDITOR_TAB_SIZES.map((size) => ({ value: size, label: `${size} spaces` }));
const THEME_OPTIONS = EDITOR_THEMES.map((theme) => ({ value: theme, label: EDITOR_THEME_LABELS[theme] }));

// The code editor settings on /settings. Each change applies to every editor at once and saves
// in the background (no Save button); the provider shows the toast. Read inside <Suspense>.
export function EditorPreferencesForm() {
  const preferences = useEditorPreferences();
  const save = useSaveEditorPreferences();

  function change<K extends keyof EditorPreferences>(key: K, value: EditorPreferences[K]) {
    if (preferences[key] === value) return;
    void save({ ...preferences, [key]: value }, preferences);
  }

  return (
    <div className="divide-y divide-border">
      <PreferenceSelect
        id="editor-font-size"
        label="Font size"
        value={preferences.fontSize}
        options={FONT_SIZE_OPTIONS}
        onChange={(value) => change("fontSize", value)}
      />
      <PreferenceSelect
        id="editor-tab-size"
        label="Tab size"
        value={preferences.tabSize}
        options={TAB_SIZE_OPTIONS}
        onChange={(value) => change("tabSize", value)}
      />
      <PreferenceSelect
        id="editor-theme"
        label="Theme"
        value={preferences.theme}
        options={THEME_OPTIONS}
        onChange={(value) => change("theme", value)}
      />
      <PreferenceSwitch
        id="editor-word-wrap"
        label="Word wrap"
        description="Wrap long lines instead of scrolling sideways."
        checked={preferences.wordWrap}
        onChange={(checked) => change("wordWrap", checked)}
      />
      <PreferenceSwitch
        id="editor-minimap"
        label="Minimap"
        description="Show a small overview of the code beside it."
        checked={preferences.minimap}
        onChange={(checked) => change("minimap", checked)}
      />
    </div>
  );
}
