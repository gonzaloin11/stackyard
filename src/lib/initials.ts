const MAX_INITIALS = 2;

// "Brad Traversy" -> "BT"; falls back to the email's first letter, then "?"
export function getInitials(name?: string | null, email?: string | null): string {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length > 0) {
    return words
      .slice(0, MAX_INITIALS)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  }

  const emailInitial = email?.trim()[0];
  return emailInitial ? emailInitial.toUpperCase() : "?";
}
