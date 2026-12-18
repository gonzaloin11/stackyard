import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { describe, expect, it } from "vitest";
import authConfig from "@/auth.config";

const BASE_SESSION = {
  user: { name: "Test", email: "a@test.com", image: null },
  expires: "2027-01-18T00:00:00.000Z",
} as unknown as Session;

function sessionFor(token: JWT): Session {
  const callback = authConfig.callbacks.session as unknown as (params: { session: Session; token: JWT }) => Session;
  return callback({ session: BASE_SESSION, token });
}

describe("auth.config session callback", () => {
  it("copies the user id and isPro from the token", () => {
    const session = sessionFor({ sub: "user_1", isPro: true });

    expect(session.user).toEqual({ ...BASE_SESSION.user, id: "user_1", isPro: true });
  });

  it("treats a token without isPro as Free", () => {
    expect(sessionFor({ sub: "user_1" }).user.isPro).toBe(false);
  });

  it("returns the session unchanged without a subject", () => {
    expect(sessionFor({ isPro: true })).toBe(BASE_SESSION);
  });
});
