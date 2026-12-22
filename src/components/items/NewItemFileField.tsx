import { ProFeatureGate } from "@/components/billing/ProFeatureGate";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { errorIdFor } from "@/lib/field-ids";
import type { FileItemType } from "@/lib/files";
import type { UploadedFile } from "@/lib/upload-file";

const FIELD_ID = "new-item-file";

interface NewItemFileFieldProps {
  type: FileItemType;
  upload: UploadedFile | null;
  error?: string;
  disabled: boolean;
  onChange: (file: UploadedFile | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
}

// New item's File or Image field. Free users can't get an upload URL, so they see the upgrade note instead.
export function NewItemFileField({ type, upload, error, disabled, onChange, onUploadingChange }: NewItemFileFieldProps) {
  return (
    <ProFeatureGate message="Files and images are a Pro feature.">
      <ItemFormField id={FIELD_ID} label={ITEM_TYPE_META[type].singularLabel} error={error}>
        <FileUpload
          // Switching between File and Image starts a new upload
          key={type}
          id={FIELD_ID}
          type={type}
          value={upload}
          onChange={onChange}
          onUploadingChange={onUploadingChange}
          disabled={disabled}
          describedById={errorIdFor(FIELD_ID, error)}
          isInvalid={Boolean(error)}
        />
      </ItemFormField>
    </ProFeatureGate>
  );
}
