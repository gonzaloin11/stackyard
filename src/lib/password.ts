import bcrypt from "bcryptjs";

// Same cost as the seed's demo user
const BCRYPT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}
