export function ownerFetchErrorMessage(status: number, path: string, body: unknown): string {
  const data = body as { error?: string } | null;
  if (typeof data?.error === 'string' && data.error.startsWith('Backend returned ')) {
    return data.error;
  }
  return `Backend returned ${status} for ${path}.`;
}

export async function parseOwnerFetchError(
  res: Response,
  path: string
): Promise<{ error: string; status: number }> {
  const data = await res.json().catch(() => ({}));
  return { error: ownerFetchErrorMessage(res.status, path, data), status: res.status };
}