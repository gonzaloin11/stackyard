import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ send: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.send };
  },
}));

const RECIPIENT = "test@test.com";
const URL = "http://localhost:3000/api/auth/verify-email?token=abc";

// The module caches its client, so each test imports a fresh copy
async function loadEmail() {
  vi.resetModules();
  return import("@/lib/email");
}

describe("sendVerificationEmail", () => {
  beforeEach(() => {
    mocks.send.mockReset().mockResolvedValue({ data: { id: "email_1" }, error: null });
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends the link in both the text and HTML bodies from the default sender", async () => {
    const { sendVerificationEmail } = await loadEmail();

    await sendVerificationEmail(RECIPIENT, URL);

    const message = mocks.send.mock.calls[0][0];
    expect(message).toMatchObject({ from: "Stackyard <noreply@stackyard.tools>", to: RECIPIENT });
    expect(message.text).toContain(URL);
    expect(message.html).toContain(`href="${URL}"`);
  });

  it("uses EMAIL_FROM when set", async () => {
    vi.stubEnv("EMAIL_FROM", "Stackyard <hello@devstash.io>");
    const { sendVerificationEmail } = await loadEmail();

    await sendVerificationEmail(RECIPIENT, URL);

    expect(mocks.send.mock.calls[0][0].from).toBe("Stackyard <hello@devstash.io>");
  });

  it("throws when Resend returns an error", async () => {
    mocks.send.mockResolvedValue({ data: null, error: { name: "validation_error", message: "bad from" } });
    const { sendVerificationEmail } = await loadEmail();

    await expect(sendVerificationEmail(RECIPIENT, URL)).rejects.toThrow("validation_error: bad from");
  });

  it("throws without an API key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const { sendVerificationEmail } = await loadEmail();

    await expect(sendVerificationEmail(RECIPIENT, URL)).rejects.toThrow("RESEND_API_KEY is not set");
    expect(mocks.send).not.toHaveBeenCalled();
  });
});

describe("sendPasswordResetEmail", () => {
  const RESET_URL = "http://localhost:3000/reset-password?token=abc";

  beforeEach(() => {
    mocks.send.mockReset().mockResolvedValue({ data: { id: "email_2" }, error: null });
    vi.stubEnv("RESEND_API_KEY", "re_test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends the reset link in both bodies and says it expires in 1 hour", async () => {
    const { sendPasswordResetEmail } = await loadEmail();

    await sendPasswordResetEmail(RECIPIENT, RESET_URL);

    const message = mocks.send.mock.calls[0][0];
    expect(message).toMatchObject({ to: RECIPIENT, subject: "Reset your Stackyard password" });
    expect(message.text).toContain(RESET_URL);
    expect(message.text).toContain("1 hour");
    expect(message.html).toContain(`href="${RESET_URL}"`);
  });
});
