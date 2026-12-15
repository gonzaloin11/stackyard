import { describe, expect, it, vi } from "vitest";
import { pageHref, pageLinks, paginate, parsePageParam, totalPages } from "@/lib/pagination";

describe("parsePageParam", () => {
  it("reads a whole page number", () => {
    expect(parsePageParam("3")).toBe(3);
  });

  it("reads the first value when the param repeats", () => {
    expect(parsePageParam(["2", "5"])).toBe(2);
  });

  it.each([undefined, "", "abc", "-2", "1.5", "2e3", " 2", "0"])("treats %j as page 1", (value) => {
    expect(parsePageParam(value)).toBe(1);
  });

  it("treats a number too large to be exact as past the last page", () => {
    expect(parsePageParam("99999999999999999999")).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe("totalPages", () => {
  it("rounds up to whole pages", () => {
    expect(totalPages(21, 21)).toBe(1);
    expect(totalPages(22, 21)).toBe(2);
    expect(totalPages(43, 21)).toBe(3);
  });

  it("gives an empty list one page", () => {
    expect(totalPages(0, 21)).toBe(1);
  });
});

describe("paginate", () => {
  it("loads page 1 with the count and takes one page of rows", async () => {
    const count = vi.fn().mockResolvedValue(45);
    const fetchPage = vi.fn().mockResolvedValue(["a", "b"]);

    const page = await paginate(1, 21, count, fetchPage);

    expect(fetchPage).toHaveBeenCalledWith(0, 21);
    expect(page).toEqual({ items: ["a", "b"], page: 1, totalPages: 3, total: 45 });
  });

  it("starts page 1's rows before the count answers", async () => {
    let answerCount: (total: number) => void = () => {};
    const count = vi.fn(() => new Promise<number>((resolve) => (answerCount = resolve)));
    const fetchPage = vi.fn().mockResolvedValue([]);

    const pending = paginate(1, 21, count, fetchPage);
    expect(fetchPage).toHaveBeenCalledTimes(1);

    answerCount(0);
    await expect(pending).resolves.toEqual({ items: [], page: 1, totalPages: 1, total: 0 });
  });

  it("skips the rows of the pages before a later page", async () => {
    const fetchPage = vi.fn().mockResolvedValue(["x"]);

    const page = await paginate(2, 21, async () => 45, fetchPage);

    expect(fetchPage).toHaveBeenCalledWith(21, 21);
    expect(page).toMatchObject({ page: 2, totalPages: 3 });
  });

  it("shows the last page for a page past the end", async () => {
    const fetchPage = vi.fn().mockResolvedValue(["last"]);

    const page = await paginate(9, 21, async () => 45, fetchPage);

    expect(fetchPage).toHaveBeenCalledWith(42, 21);
    expect(page).toEqual({ items: ["last"], page: 3, totalPages: 3, total: 45 });
  });

  it("shows page 1 for a later page of an empty list", async () => {
    const fetchPage = vi.fn().mockResolvedValue([]);

    const page = await paginate(4, 21, async () => 0, fetchPage);

    expect(fetchPage).toHaveBeenCalledWith(0, 21);
    expect(page).toMatchObject({ page: 1, totalPages: 1, total: 0 });
  });

  it("lets a database error through", async () => {
    const count = vi.fn().mockRejectedValue(new Error("connection lost"));

    await expect(paginate(2, 21, count, vi.fn())).rejects.toThrow("connection lost");
  });
});

describe("pageLinks", () => {
  it("links every page when there are 7 or fewer", () => {
    expect(pageLinks(1, 1)).toEqual([1]);
    expect(pageLinks(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the first five pages together near the start", () => {
    expect(pageLinks(1, 10)).toEqual([1, 2, 3, 4, 5, "gap", 10]);
    expect(pageLinks(4, 10)).toEqual([1, 2, 3, 4, 5, "gap", 10]);
  });

  it("keeps the last five pages together near the end", () => {
    expect(pageLinks(7, 10)).toEqual([1, "gap", 6, 7, 8, 9, 10]);
    expect(pageLinks(10, 10)).toEqual([1, "gap", 6, 7, 8, 9, 10]);
  });

  it("shows the current page with its neighbours in the middle", () => {
    expect(pageLinks(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
  });
});

describe("pageHref", () => {
  it("links page 1 to the list's own path", () => {
    expect(pageHref("/items/snippets", 1)).toBe("/items/snippets");
  });

  it("adds the page to later pages", () => {
    expect(pageHref("/collections/col_1", 3)).toBe("/collections/col_1?page=3");
  });
});
