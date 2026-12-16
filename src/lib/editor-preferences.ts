import { unstable_rethrow } from "next/navigation";
import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/constants/editor-preferences";
import { getEditorPreferences } from "@/lib/db/users";
import { getSession } from "@/lib/session";

// The code editor settings, which AppShell sends to the client as a promise. It never redirects or
// rejects: a redirect or error inside a promise read with use() would reach every code editor as a
// crash. Signed-out requests and failed queries get the defaults, so the editor always renders.
export async function loadEditorPreferences(): Promise<EditorPreferences> {
  try {
    const session = await getSession();
    const userId = session?.user?.id;
    return userId ? await getEditorPreferences(userId) : DEFAULT_EDITOR_PREFERENCES;
  } catch (error) {
    // Next's own control-flow errors (a prerender bail-out) must not be swallowed here
    unstable_rethrow(error);
    console.error("Loading the editor preferences failed", error);
    return DEFAULT_EDITOR_PREFERENCES;
  }
}
