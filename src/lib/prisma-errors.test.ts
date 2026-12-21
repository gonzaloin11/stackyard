import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { isUniqueViolation } from "@/lib/prisma-errors";

// The P2002 Prisma 7.10.1 with @prisma/adapter-pg raises: the index name, no field list
function uniqueViolation(table: string, index: string) {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "7.10.1",
    meta: {
      modelName: "Item",
      driverAdapterError: {
        name: "DriverAdapterError",
        cause: {
          originalCode: "23505",
          kind: "UniqueConstraintViolation",
          constraint: { index },
          table,
        },
      },
    },
  });
}

describe("isUniqueViolation", () => {
  it("matches a P2002 on the field's unique index", () => {
    expect(isUniqueViolation(uniqueViolation("items", "items_fileKey_key"), "fileKey")).toBe(true);
  });

  it("doesn't match a P2002 on another field", () => {
    expect(isUniqueViolation(uniqueViolation("tags", "tags_userId_name_key"), "fileKey")).toBe(false);
  });

  it("matches a P2002 that lists its fields", () => {
    const error = new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
      code: "P2002",
      clientVersion: "7.10.1",
      meta: { target: ["fileKey"] },
    });

    expect(isUniqueViolation(error, "fileKey")).toBe(true);
    expect(isUniqueViolation(error, "email")).toBe(false);
  });

  it("matches any P2002 without a field argument", () => {
    expect(isUniqueViolation(uniqueViolation("collections", "collections_userId_name_key"))).toBe(true);
  });

  it("doesn't match a P2002 without details when a field is asked for", () => {
    const error = new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
      code: "P2002",
      clientVersion: "7.10.1",
    });

    expect(isUniqueViolation(error, "fileKey")).toBe(false);
  });

  it.each([
    ["another Prisma error", new Prisma.PrismaClientKnownRequestError("Not found", { code: "P2025", clientVersion: "7.10.1" })],
    ["a plain error", new Error("P2002")],
    ["a non-error value", { code: "P2002" }],
  ])("doesn't match %s", (_case, error) => {
    expect(isUniqueViolation(error)).toBe(false);
  });
});
