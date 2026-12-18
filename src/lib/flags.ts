// Server-only feature flags, read from the environment on every call so a redeploy
// with a new value takes effect without a code change.

// On unless EMAIL_VERIFICATION_ENABLED is exactly "false": a missing or mistyped
// value keeps verification on rather than silently skipping it.
export function isEmailVerificationEnabled(): boolean {
  return process.env.EMAIL_VERIFICATION_ENABLED !== "false";
}

// On unless FEATURE_GATING_ENABLED is exactly "false": a missing or mistyped value keeps the
// free-tier limits and Pro checks on rather than giving everything away.
export function isFeatureGatingEnabled(): boolean {
  return process.env.FEATURE_GATING_ENABLED !== "false";
}
