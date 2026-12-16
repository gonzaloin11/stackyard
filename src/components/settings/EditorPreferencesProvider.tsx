"use client";

import { createContext, use, useContext, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { updateEditorPreferences } from "@/actions/settings";
import type { EditorPreferences } from "@/lib/constants/editor-preferences";

interface EditorPreferencesContextValue {
  // Started by AppShell without awaiting; resolves to the saved settings or the defaults
  saved: Promise<EditorPreferences>;
  // Set by a change on /settings, so every editor follows it before the save answers
  current: EditorPreferences | null;
  save: (next: EditorPreferences, previous: EditorPreferences) => Promise<void>;
}

const EditorPreferencesContext = createContext<EditorPreferencesContextValue | null>(null);

// One toast that each save replaces, instead of a stack while clicking through options
const SAVE_TOAST_ID = "editor-preferences";
const SAVE_FAILED = "Couldn't save your editor preferences. Try again.";

function useEditorPreferencesContext(): EditorPreferencesContextValue {
  const value = useContext(EditorPreferencesContext);
  if (!value) throw new Error("Editor preferences must be used inside EditorPreferencesProvider");
  return value;
}

// The user's code editor settings. Suspends until AppShell's query answers, so read it inside <Suspense>.
export function useEditorPreferences(): EditorPreferences {
  const { saved, current } = useEditorPreferencesContext();
  return current ?? use(saved);
}

// Applies new settings at once and saves them in the background
export function useSaveEditorPreferences(): EditorPreferencesContextValue["save"] {
  return useEditorPreferencesContext().save;
}

interface EditorPreferencesProviderProps {
  preferences: Promise<EditorPreferences>;
  children: ReactNode;
}

// Shares the code editor settings with every CodeEditor and the settings form. It lives in AppShell,
// which stays mounted between pages, so a change on /settings reaches editors opened afterwards.
export function EditorPreferencesProvider({ preferences, children }: EditorPreferencesProviderProps) {
  const [current, setCurrent] = useState<EditorPreferences | null>(null);
  // What the database holds as far as this tab knows; a failed save goes back to it
  const lastSavedRef = useRef<EditorPreferences | null>(null);
  // Only the newest save reports: an older answer must not undo a newer choice
  const latestSaveRef = useRef(0);

  async function save(next: EditorPreferences, previous: EditorPreferences) {
    lastSavedRef.current ??= previous;
    const saveId = ++latestSaveRef.current;
    setCurrent(next);

    let error: string | null = null;
    try {
      const result = await updateEditorPreferences(next);
      if (result.success && result.data) lastSavedRef.current = result.data;
      else error = result.error ?? SAVE_FAILED;
    } catch (cause) {
      // The request itself failed (offline, server unreachable)
      console.error("Saving the editor preferences failed", cause);
      error = SAVE_FAILED;
    }

    if (saveId !== latestSaveRef.current) return;
    if (error) {
      setCurrent(lastSavedRef.current);
      toast.error(error, { id: SAVE_TOAST_ID });
    } else {
      toast.success("Editor preferences saved", { id: SAVE_TOAST_ID });
    }
  }

  return (
    <EditorPreferencesContext value={{ saved: preferences, current, save }}>{children}</EditorPreferencesContext>
  );
}
