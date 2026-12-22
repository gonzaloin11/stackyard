import { describe, expect, it } from "vitest";
import { z } from "zod";
import { IDLE_ACTION_STATE, actionFailure, firstIssueMessage } from "@/lib/action-state";

describe("IDLE_ACTION_STATE", () => {
  it("is the state of a form nothing was submitted from: no data and no error", () => {
    expect(IDLE_ACTION_STATE).toEqual({ success: false, data: null, error: null });
  });
});

describe("actionFailure", () => {
  it("builds a failure with no data", () => {
    expect(actionFailure("Couldn't save. Try again.")).toEqual({
      success: false,
      data: null,
      error: "Couldn't save. Try again.",
    });
  });

  it("adds the extra fields", () => {
    expect(actionFailure("This item no longer exists.", { notFound: true, fieldErrors: null })).toEqual({
      success: false,
      data: null,
      error: "This item no longer exists.",
      notFound: true,
      fieldErrors: null,
    });
  });
});

describe("firstIssueMessage", () => {
  it("returns the first issue's message", () => {
    const parsed = z
      .object({ title: z.string().min(1, "Title is required"), url: z.url("Enter a valid URL") })
      .safeParse({ title: "", url: "nope" });

    expect(parsed.success).toBe(false);
    expect(firstIssueMessage(parsed.error!, "Check the highlighted fields")).toBe("Title is required");
  });

  it("returns the fallback when there is no issue", () => {
    expect(firstIssueMessage(new z.ZodError([]), "Check the highlighted fields")).toBe("Check the highlighted fields");
  });
});
