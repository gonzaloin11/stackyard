import type { ReactNode } from "react";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
      <span className="text-xl font-semibold tracking-tight">devstash</span>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
