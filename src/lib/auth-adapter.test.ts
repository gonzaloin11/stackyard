import type { Adapter, AdapterUser } from "next-auth/adapters";
import { describe, expect, it, vi } from "vitest";
import { withLowercaseEmail } from "@/lib/auth-adapter";

const githubProfile: AdapterUser = {
  id: "ignored-by-prisma",
  email: "Foo.Bar@Example.COM",
  emailVerified: null,
  name: "Foo Bar",
  image: "https://avatars.githubusercontent.com/u/1",
};

function fakeAdapter() {
  return {
    createUser: vi.fn(async (user: AdapterUser) => user),
    getUserByEmail: vi.fn(async () => null),
    getUser: vi.fn(async () => null),
  } satisfies Adapter;
}

describe("withLowercaseEmail", () => {
  it("lowercases the email when creating a user and keeps the other fields", async () => {
    const base = fakeAdapter();

    await withLowercaseEmail(base).createUser?.(githubProfile);

    expect(base.createUser).toHaveBeenCalledWith({ ...githubProfile, email: "foo.bar@example.com" });
  });

  it("does not mutate the profile it receives", async () => {
    const profile = { ...githubProfile };

    await withLowercaseEmail(fakeAdapter()).createUser?.(profile);

    expect(profile.email).toBe("Foo.Bar@Example.COM");
  });

  it("lowercases the email when looking a user up", async () => {
    const base = fakeAdapter();

    await withLowercaseEmail(base).getUserByEmail?.("Foo.Bar@Example.COM");

    expect(base.getUserByEmail).toHaveBeenCalledWith("foo.bar@example.com");
  });

  it("passes other adapter methods through unchanged", () => {
    const base = fakeAdapter();

    expect(withLowercaseEmail(base).getUser).toBe(base.getUser);
  });

  it("leaves methods the base adapter lacks undefined", () => {
    const wrapped = withLowercaseEmail({ getUser: vi.fn() });

    expect(wrapped.createUser).toBeUndefined();
    expect(wrapped.getUserByEmail).toBeUndefined();
  });
});
