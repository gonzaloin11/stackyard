import { UserAvatar } from "@/components/shared/UserAvatar";
import { Card } from "@/components/ui/card";
import type { ProfileUser } from "@/lib/db/users";

interface ProfileInfoProps {
  user: ProfileUser;
}

// Fixed to UTC, so the date doesn't depend on where the server runs
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export function ProfileInfo({ user }: ProfileInfoProps) {
  const { name, email, image, createdAt } = user;

  return (
    <Card className="flex-row items-center gap-4 px-4">
      <UserAvatar name={name} email={email} image={image} className="size-16 text-xl" />
      <div className="grid min-w-0 gap-0.5">
        <p className="truncate text-lg font-medium">{name ?? email}</p>
        {name && <p className="truncate text-muted-foreground">{email}</p>}
        <p className="text-xs text-muted-foreground">
          Member since <time dateTime={createdAt.toISOString()}>{DATE_FORMAT.format(createdAt)}</time>
        </p>
      </div>
    </Card>
  );
}
