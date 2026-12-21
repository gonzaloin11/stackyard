import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/constants/editor-preferences";
import { getEditorPreferences } from "@/lib/db/users";
import { loadForSession } from "@/lib/session-loader";

// The code editor settings, which AppShell sends to the client as a promise. It never redirects or
// rejects: a redirect or error inside a promise read with use() would reach every code editor as a
// crash. Signed-out requests and failed queries get the defaults, so the editor always renders.
export async function loadEditorPreferences(): Promise<EditorPreferences> {
  return loadForSession(
    "Loading the editor preferences",
    { signedOut: DEFAULT_EDITOR_PREFERENCES, failed: DEFAULT_EDITOR_PREFERENCES },
    (user) => getEditorPreferences(user.id),
  );
}
