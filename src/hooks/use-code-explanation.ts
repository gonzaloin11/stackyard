"use client";

import { useState } from "react";
import { explainCode } from "@/actions/ai";
import { useServerAction } from "@/hooks/use-server-action";

export type CodeView = "code" | "explain";

// An AI explanation of a saved item's code, kept only in this component: each request asks again
// and nothing is saved. A new explanation switches the view to it.
export function useCodeExplanation(itemId: string | undefined) {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [view, setView] = useState<CodeView>("code");
  const [isPending, run] = useServerAction();

  function explain() {
    if (!itemId) return;
    run(() => explainCode(itemId), {
      failedMessage: "Couldn't explain this code. Try again.",
      onSuccess: ({ data }) => {
        if (!data) return;
        setExplanation(data);
        setView("explain");
      },
    });
  }

  return { explanation, view, setView, isPending, explain };
}
