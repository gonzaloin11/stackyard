import { FilePreview } from "@/components/items/FilePreview";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { errorIdFor } from "@/lib/field-ids";
import { isFileItemType, itemFileUrl } from "@/lib/files";
import type { UploadedFile } from "@/lib/upload-file";
import type { ItemDetail } from "@/types/items";

const FIELD_ID = "item-file";

interface ItemFileReplaceFieldProps {
  item: ItemDetail;
  // A new upload that replaces the item's file on Save
  replacement: UploadedFile | null;
  isUploading: boolean;
  error?: string;
  disabled: boolean;
  onChange: (file: UploadedFile | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
}

// The edit form's File or Image field: the current file until a replacement starts uploading, and
// an upload that takes over only on Save
export function ItemFileReplaceField({
  item,
  replacement,
  isUploading,
  error,
  disabled,
  onChange,
  onUploadingChange,
}: ItemFileReplaceFieldProps) {
  if (!isFileItemType(item.type)) return null;

  return (
    <ItemFormField id={FIELD_ID} label={ITEM_TYPE_META[item.type].singularLabel} error={error}>
      <div className="space-y-2">
        {!replacement && !isUploading && item.fileName && (
          <FilePreview
            name={item.fileName}
            size={item.fileSize}
            mimeType={item.mimeType}
            imageSrc={item.type === "image" ? itemFileUrl(item.id) : null}
          />
        )}
        <FileUpload
          id={FIELD_ID}
          type={item.type}
          value={replacement}
          onChange={onChange}
          onUploadingChange={onUploadingChange}
          prompt={item.fileName ? "Drag a new file here to replace it, or browse" : undefined}
          disabled={disabled}
          describedById={errorIdFor(FIELD_ID, error)}
          isInvalid={Boolean(error)}
        />
      </div>
    </ItemFormField>
  );
}
