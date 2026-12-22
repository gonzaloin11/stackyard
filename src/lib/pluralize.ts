// "1 item", "3 items"; a custom plural for words that don't just take an "s"
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
