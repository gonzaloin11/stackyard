import { ProTypeTag } from "@/components/billing/ProTypeTag";
import { CREATABLE_TYPE_SLUGS, ITEM_TYPE_META, type CreatableTypeSlug } from "@/lib/constants/item-types";

interface ItemTypePickerProps {
  value: CreatableTypeSlug;
  onChange: (type: CreatableTypeSlug) => void;
  disabled?: boolean;
}

// Native radios styled as pills, so arrow keys and screen readers work without extra code
export function ItemTypePicker({ value, onChange, disabled = false }: ItemTypePickerProps) {
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-2 text-sm font-medium">Type</legend>
      <div className="flex flex-wrap gap-2">
        {CREATABLE_TYPE_SLUGS.map((slug) => {
          const { icon: Icon, singularLabel, textClass, proOnly } = ITEM_TYPE_META[slug];
          return (
            <label
              key={slug}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-sm transition-colors hover:bg-muted has-checked:border-ring has-checked:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50"
            >
              <input
                type="radio"
                name="new-item-type"
                value={slug}
                checked={value === slug}
                onChange={() => onChange(slug)}
                className="sr-only"
              />
              <Icon aria-hidden className={`size-4 ${textClass}`} />
              {singularLabel}
              {proOnly && <ProTypeTag />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
