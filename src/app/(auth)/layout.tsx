import type { ReactNode } from "react";
import { HomeNav } from "@/components/home/HomeNav";

// The homepage nav is fixed and 64 px tall, so the top padding keeps the card clear of it
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <HomeNav />
      <main className="flex min-h-dvh flex-col items-center justify-center p-6 pt-22">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </>
  );
}
