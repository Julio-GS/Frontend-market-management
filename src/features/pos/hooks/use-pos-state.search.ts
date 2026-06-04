export function shouldClearSearch(query: string): boolean {
  return query.trim().length === 0;
}

export function buildSearchErrorMessages(messages: string[]): string[] {
  return messages.slice(0, 2);
}
