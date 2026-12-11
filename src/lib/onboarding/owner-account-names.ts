export function parseOwnerAccountNames(
  raw: string
): { firstName: string; lastName: string } | null {
  const normalized = raw.trim().replace(/\s+/g, ' ');
  if (normalized.length < 3) return null;
  const space = normalized.indexOf(' ');
  if (space <= 0) return null;
  const firstName = normalized.slice(0, space).trim();
  const lastName = normalized.slice(space + 1).trim();
  if (!firstName || !lastName) return null;
  return { firstName, lastName };
}