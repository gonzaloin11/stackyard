import { Suspense } from "react";
import { EditorPreferencesForm } from "@/components/settings/EditorPreferencesForm";
import { EditorPreferencesSkeleton } from "@/components/settings/EditorPreferencesSkeleton";
import { CardHeading } from "@/components/shared/CardHeading";
import { Card, CardContent } from "@/components/ui/card";

// The code editor settings, on /settings for every account, the demo one included
export function EditorPreferencesCard() {
  return (
    <Card>
      <CardHeading
        title="Editor preferences"
        description="How code snippets and commands look. Changes save automatically."
      />
      <CardContent>
        {/* Reads AppShell's streamed preferences, the same ones every code editor uses */}
        <Suspense fallback={<EditorPreferencesSkeleton />}>
          <EditorPreferencesForm />
        </Suspense>
      </CardContent>
    </Card>
  );
}
