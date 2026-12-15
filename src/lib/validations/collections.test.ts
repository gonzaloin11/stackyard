import { describe, expect, it } from "vitest";
import { COLLECTION_LIMITS, createCollectionSchema } from "@/lib/validations/collections";

function messageFor(input: Record<string, unknown>): string | undefined {
  const result = createCollectionSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("createCollectionSchema", () => {
  it("accepts a name and a description", () => {
    expect(createCollectionSchema.parse({ name: "React Patterns", description: "Hooks and components" })).toEqual({
      name: "React Patterns",
      description: "Hooks and components",
    });
  });

  it("trims the name and the description", () => {
    expect(createCollectionSchema.parse({ name: "  React  ", description: " Hooks " })).toEqual({
      name: "React",
      description: "Hooks",
    });
  });

  it("turns a blank or missing description into null", () => {
    expect(createCollectionSchema.parse({ name: "React", description: "   " }).description).toBeNull();
    expect(createCollectionSchema.parse({ name: "React" }).description).toBeNull();
    expect(createCollectionSchema.parse({ name: "React", description: null }).description).toBeNull();
  });

  it("requires a name", () => {
    expect(messageFor({ name: "   " })).toBe("Name is required");
    expect(messageFor({})).toBeDefined();
  });

  it("rejects a name over the limit", () => {
    expect(messageFor({ name: "a".repeat(COLLECTION_LIMITS.name + 1) })).toBe(
      `Name must be ${COLLECTION_LIMITS.name} characters or fewer`,
    );
    expect(messageFor({ name: "a".repeat(COLLECTION_LIMITS.name) })).toBeUndefined();
  });

  it("rejects a description over the limit", () => {
    expect(messageFor({ name: "React", description: "a".repeat(COLLECTION_LIMITS.description + 1) })).toBe(
      `Description must be ${COLLECTION_LIMITS.description} characters or fewer`,
    );
  });

  it("rejects values that aren't strings", () => {
    expect(messageFor({ name: 42 })).toBeDefined();
    expect(messageFor({ name: "React", description: 42 })).toBeDefined();
  });
});
