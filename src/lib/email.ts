import { Resend } from "resend";

// Resend's shared test sender: delivers only to the Resend account owner's address.
// Set EMAIL_FROM to an address on a verified domain to send to anyone.
const DEFAULT_FROM = "Stackyard <onboarding@resend.dev>";

interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

let client: Resend | null = null;

// Created on first send so importing this module never needs the key (e.g. during the build)
function getClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");
  client ??= new Resend(apiKey);
  return client;
}

// Resend returns failures instead of throwing; this throws so callers can't miss one
export async function sendEmail(message: EmailMessage): Promise<void> {
  const { error } = await getClient().emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_FROM,
    ...message,
  });
  if (error) throw new Error(`Resend rejected the email: ${error.name}: ${error.message}`);
}

export async function sendVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Verify your Stackyard email",
    text: `Confirm your email address to finish creating your Stackyard account:\n\n${verifyUrl}\n\nThe link expires in 24 hours. If you didn't create an account, ignore this email.`,
    html: `<p>Confirm your email address to finish creating your Stackyard account.</p>
<p><a href="${verifyUrl}">Verify email</a></p>
<p>The link expires in 24 hours. If you didn't create an account, ignore this email.</p>`,
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Reset your Stackyard password",
    text: `Someone asked to reset the password for your Stackyard account. Choose a new password here:\n\n${resetUrl}\n\nThe link expires in 1 hour and works once. If you didn't ask for this, ignore this email; your password stays the same.`,
    html: `<p>Someone asked to reset the password for your Stackyard account.</p>
<p><a href="${resetUrl}">Choose a new password</a></p>
<p>The link expires in 1 hour and works once. If you didn't ask for this, ignore this email; your password stays the same.</p>`,
  });
}
