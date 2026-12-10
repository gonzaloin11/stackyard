import { z } from "zod";

// bcrypt only hashes the first 72 bytes of a password
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

// Trim and lowercase before the format check so " A@B.co " matches the stored "a@b.co"
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Invalid email address"));

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`);

const PASSWORDS_MATCH = {
  message: "Passwords do not match",
  path: ["confirmPassword"],
};

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(PASSWORD_MAX),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, PASSWORDS_MATCH);

export type RegisterInput = z.infer<typeof registerSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(PASSWORD_MAX),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, PASSWORDS_MATCH)
  .refine((data) => data.password !== data.currentPassword, {
    message: "New password must be different from the current one",
    path: ["password"],
  });

// The server picks which field it checks from the stored account: the current password for
// credentials accounts, the typed account email for GitHub-only ones
export const deleteAccountSchema = z
  .object({
    password: z.string().max(PASSWORD_MAX).optional(),
    // Not format-checked: anything that isn't the account email is simply a mismatch
    email: z.string().trim().toLowerCase().max(254).optional(),
  })
  .refine((data) => Boolean(data.password || data.email), {
    message: "Enter your password or email to confirm",
  });

export type DeleteAccountConfirmation = z.infer<typeof deleteAccountSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, PASSWORDS_MATCH);
