import { describe, expect, it } from "vitest";
import { errorIdFor, fieldIds } from "@/lib/field-ids";

describe("fieldIds", () => {
  it("derives the label, error, hint and value ids from the field id", () => {
    expect(fieldIds("item-title")).toEqual({
      labelId: "item-title-label",
      errorId: "item-title-error",
      hintId: "item-title-hint",
      valueId: "item-title-value",
    });
  });
});

describe("errorIdFor", () => {
  it("returns the error id when there is an error", () => {
    expect(errorIdFor("new-item-url", "URL is required")).toBe("new-item-url-error");
  });

  it("returns undefined without an error", () => {
    expect(errorIdFor("new-item-url", undefined)).toBeUndefined();
    expect(errorIdFor("new-item-url", "")).toBeUndefined();
  });
});
