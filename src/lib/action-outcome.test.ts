import { describe, expect, it } from "vitest";
import { classifyActionResult } from "@/lib/action-outcome";

describe("classifyActionResult", () => {
  it("classifies a success", () => {
    expect(classifyActionResult({ success: true, notFound: false, upgradeRequired: false })).toBe("success");
  });

  it("classifies a plain failure as an error", () => {
    expect(classifyActionResult({ success: false, notFound: false, upgradeRequired: false })).toBe("error");
  });

  it("classifies a plan refusal as an upgrade", () => {
    expect(classifyActionResult({ success: false, upgradeRequired: true })).toBe("upgrade");
  });

  it("classifies a missing row as not found", () => {
    expect(classifyActionResult({ success: false, notFound: true })).toBe("notFound");
  });

  it("puts not found before an upgrade", () => {
    expect(classifyActionResult({ success: false, notFound: true, upgradeRequired: true })).toBe("notFound");
  });

  it("reads a result without the optional flags", () => {
    expect(classifyActionResult({ success: false })).toBe("error");
    expect(classifyActionResult({ success: true })).toBe("success");
  });
});
