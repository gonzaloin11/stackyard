import type { ReactNode } from "react";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface CardHeadingProps {
  title: ReactNode;
  description?: ReactNode;
  // h1 when the card is the page's only heading (the auth pages)
  as?: "h1" | "h2";
}

// A card's header: its title as a real heading, and an optional description. The heading sits
// inside CardTitle, which has no render prop.
export function CardHeading({ title, description, as: Heading = "h2" }: CardHeadingProps) {
  return (
    <CardHeader>
      <CardTitle>
        <Heading>{title}</Heading>
      </CardTitle>
      {description && <CardDescription>{description}</CardDescription>}
    </CardHeader>
  );
}
