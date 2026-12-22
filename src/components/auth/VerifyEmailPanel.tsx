import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { CardHeading } from "@/components/shared/CardHeading";
import { CardContent } from "@/components/ui/card";
import { isEmailVerificationEnabled } from "@/lib/flags";
import { emailSchema } from "@/lib/validations/auth";
import type { SearchParams } from "@/types/routing";

interface VerifyEmailPanelProps {
  searchParams: SearchParams;
}

interface PanelCopy {
  title: string;
  description: string;
}

// Keyed by the ?error= value, set by RegisterForm and /api/auth/verify-email
const ERROR_COPY: Record<string, PanelCopy> = {
  send_failed: {
    title: "Verify your email",
    description: "Your account was created, but we couldn't send the verification email. Send it again below.",
  },
  expired: {
    title: "Link expired",
    description: "This verification link has expired. Send yourself a new one below.",
  },
  invalid: {
    title: "Link not valid",
    description:
      "This link is invalid or was already used. If your email is verified, sign in. Otherwise, send a new link.",
  },
  failed: {
    title: "Verification failed",
    description: "Something went wrong while verifying your email. Open the link again or send a new one.",
  },
};

function sentCopy(email: string | null): PanelCopy {
  const recipient = email ? `to ${email}` : "to your email";
  return {
    title: "Check your email",
    description: `We sent a verification link ${recipient}. Click it to activate your account. The link expires in 24 hours.`,
  };
}

const VERIFICATION_OFF_COPY: PanelCopy = {
  title: "Verification not required",
  description: "Email verification is turned off. Sign in with your email and password.",
};

// Reads the query string, so it renders at request time inside the page's <Suspense>
export async function VerifyEmailPanel({ searchParams }: VerifyEmailPanelProps) {
  const { email, error } = await searchParams;
  if (!isEmailVerificationEnabled()) {
    return (
      <CardHeading
        title={VERIFICATION_OFF_COPY.title}
        description={VERIFICATION_OFF_COPY.description}
        as="h1"
      />
    );
  }

  const parsedEmail = emailSchema.safeParse(email);
  const validEmail = parsedEmail.success ? parsedEmail.data : null;
  const copy = (typeof error === "string" && ERROR_COPY[error]) || sentCopy(validEmail);

  return (
    <>
      <CardHeading title={copy.title} description={copy.description} as="h1" />
      <CardContent>
        <ResendVerificationForm defaultEmail={validEmail ?? ""} />
      </CardContent>
    </>
  );
}
