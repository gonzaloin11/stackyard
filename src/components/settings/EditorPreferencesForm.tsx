"use client";

import { useEditorPreferences, useSaveEditorPreferences } from "@/components/settings/EditorPreferencesProvider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  EDITOR_THEME_LABELS,
  type EditorPreferences,
} from "@/lib/constants/editor-preferences";

interface SelectOption<T> {
  value: T;
  label: string;
}

const FONT_SIZE_OPTIONS = EDITOR_FONT_SIZES.map((size) => ({ value: size, label: `${size} px` }));
const TAB_SIZE_OPTIONS = EDITOR_TAB_SIZES.map((size) => ({ value: size, label: `${size} spaces` }));
const THEME_OPTIONS = EDITOR_THEMES.map((theme) => ({ value: theme, label: EDITOR_THEME_LABELS[theme] }));

const ROW_CLASS = "flex items-center justify-between gap-4 py-3";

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

interface PreferenceSelectProps<T extends string | number> {
  id: string;
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
}

function PreferenceSelect<T extends string | number>({ id, label, value, options, onChange }: PreferenceSelectProps<T>) {
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;

  return (
    <div className={ROW_CLASS}>
      <span id={labelId} className="text-sm font-medium">
        {label}
      </span>
      <Select
        value={value}
        items={options}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        {/* The label and the chosen value, so screen readers hear both */}
        <SelectTrigger id={id} aria-labelledby={`${labelId} ${valueId}`} className="w-36">
          <SelectValue id={valueId} />
        </SelectTrigger>
        <SelectContent aria-labelledby={labelId}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface PreferenceSwitchProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

// The whole row is the switch's label, so clicking the text toggles it too. The name is the label
// alone; the description is read after it.
function PreferenceSwitch({ id, label, description, checked, onChange }: PreferenceSwitchProps) {
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;

  return (
    <label className={ROW_CLASS}>
      <span className="grid gap-0.5">
        <span id={labelId} className="text-sm font-medium">
          {label}
        </span>
        <span id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </span>
      </span>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
      />
    </label>
  );
}

// Same rows and heights as the form, so the card doesn't jump when the settings arrive
export function EditorPreferencesSkeleton() {
  return (
    <div className="divide-y divide-border" aria-busy="true">
      <span className="sr-only">Loading editor preferences</span>
      {["font", "tab", "theme"].map((row) => (
        <div key={row} className={ROW_CLASS}>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-36" />
        </div>
      ))}
      {["wrap", "minimap"].map((row) => (
        <div key={row} className={ROW_CLASS}>
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-[18.4px] w-8 rounded-full" />
        </div>
      ))}
    </div>
  );
}
