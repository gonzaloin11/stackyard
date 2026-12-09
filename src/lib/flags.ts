// Server-only feature flags, read from the environment on every call so a redeploy
// with a new value takes effect without a code change.

// On unless EMAIL_VERIFICATION_ENABLED is exactly "false": a missing or mistyped
// value keeps verification on rather than silently skipping it.
export function isEmailVerificationEnabled(): boolean {
  return process.env.EMAIL_VERIFICATION_ENABLED !== "false";
}
