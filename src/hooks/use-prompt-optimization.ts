"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { applyOptimizedPrompt, optimizePrompt } from "@/actions/ai";
import { useServerAction } from "@/hooks/use-server-action";
import type { ItemDetail } from "@/types/items";

export const PROMPT_ALREADY_GOOD = "This prompt already looks good.";

export interface PromptSuggestion {
  // New for each answer, so a second Optimize remounts the suggestion (focus moves to it again)
  id: number;
  prompt: string;
  changes: string[];
  // The updatedAt of the prompt the user was looking at, which the save must still match
  basedOn: Date;
}

// An AI rewrite of a saved prompt, kept only in this component until the user decides. Accepting
// saves only the content, and only if the prompt wasn't edited since; keeping the original drops it.
export function usePromptOptimization(item: ItemDetail, onSaved: (item: ItemDetail) => void) {
  const router = useRouter();
  const [suggestion, setSuggestion] = useState<PromptSuggestion | null>(null);
  const [isOptimizing, runOptimize] = useServerAction();
  const [isSaving, runSave] = useServerAction();
  const answerCount = useRef(0);
  // An answer that arrives after the drawer moved on (Edit, another item) is dropped, toast included
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  function optimize() {
    const basedOn = item.updatedAt;
    runOptimize(() => optimizePrompt(item.id), {
      failedMessage: "Couldn't optimize this prompt. Try again.",
      onSuccess: ({ data }) => {
        if (!data || !isMounted.current) return;
        if (!data.prompt) {
          setSuggestion(null);
          toast.success(PROMPT_ALREADY_GOOD);
          return;
        }
        answerCount.current += 1;
        setSuggestion({ id: answerCount.current, prompt: data.prompt, changes: data.changes, basedOn });
      },
    });
  }

  function accept() {
    if (!suggestion) return;
    const { prompt, basedOn } = suggestion;
    runSave(() => applyOptimizedPrompt({ itemId: item.id, content: prompt, expectedUpdatedAt: basedOn }), {
      failedMessage: "Couldn't save the prompt. Try again.",
      onSuccess: ({ data }) => {
        if (!data) return;
        setSuggestion(null);
        toast.success("Prompt updated");
        onSaved(data);
        router.refresh();
      },
    });
  }

  function dismiss() {
    setSuggestion(null);
  }

  return { suggestion, isOptimizing, isSaving, optimize, accept, dismiss };
}
