import type { Adapter } from "next-auth/adapters";

// Auth.js hands the OAuth profile email to the adapter unchanged, while credentials
// store emails lowercase. Lowercasing here keeps one account per address across providers.
export function withLowercaseEmail(adapter: Adapter): Adapter {
  const { createUser, getUserByEmail } = adapter;

  return {
    ...adapter,
    createUser: createUser && ((user) => createUser({ ...user, email: user.email.toLowerCase() })),
    getUserByEmail: getUserByEmail && ((email) => getUserByEmail(email.toLowerCase())),
  };
}
