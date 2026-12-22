"use client";

import { ROW_CLASS } from "@/components/settings/preference-row";
import { Switch } from "@/components/ui/switch";

interface PreferenceSwitchProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

// The whole row is the switch's label, so clicking the text toggles it too. The name is the label
// alone; the description is read after it.
export function PreferenceSwitch({ id, label, description, checked, onChange }: PreferenceSwitchProps) {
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
