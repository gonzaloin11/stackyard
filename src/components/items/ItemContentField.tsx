import { CODE_EDITOR_KEYBOARD_HINT, CodeEditor } from "@/components/items/CodeEditor";
import { ItemFormField } from "@/components/items/ItemFormField";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { errorIdFor, fieldIds } from "@/lib/field-ids";
import { ITEM_LIMITS } from "@/lib/validations/items";

interface ItemContentFieldProps {
  // The field id; the label, error and hint hang off it
  id: string;
  // Snippets and commands (types with a language) get the code editor, notes and prompts Markdown
  isCode: boolean;
  value: string;
  language: string;
  error?: string;
  onChange: (content: string) => void;
}

// The item forms' Content field, in the editor that fits the type
export function ItemContentField({ id, isCode, value, language, error, onChange }: ItemContentFieldProps) {
  const errorId = errorIdFor(id, error);
  const { labelId, hintId } = fieldIds(id);

  return (
    <ItemFormField id={id} label="Content" hint={isCode ? CODE_EDITOR_KEYBOARD_HINT : undefined} error={error}>
      {isCode ? (
        <CodeEditor
          value={value}
          language={language}
          onChange={onChange}
          maxLength={ITEM_LIMITS.content}
          ariaLabel="Content"
          labelId={labelId}
          describedById={errorId ?? hintId}
          isInvalid={Boolean(error)}
        />
      ) : (
        <MarkdownEditor
          id={id}
          value={value}
          onChange={onChange}
          maxLength={ITEM_LIMITS.content}
          ariaLabel="Content"
          describedById={errorId}
          isInvalid={Boolean(error)}
        />
      )}
    </ItemFormField>
  );
}
