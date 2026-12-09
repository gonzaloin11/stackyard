import { auth } from "@/auth";
import { UserMenu } from "@/components/layout/UserMenu";

// Reads the session cookie, so it renders at request time inside <Suspense>
export async function SidebarUser() {
  const session = await auth();
  if (!session?.user) return null;

  const { name, email, image } = session.user;
  return <UserMenu name={name ?? null} email={email ?? null} image={image ?? null} />;
}
