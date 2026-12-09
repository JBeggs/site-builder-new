import os from 'os';
import path from 'path';

const VERCEL_TMP_SUBDIR = process.env.VERCEL_WRITABLE_SUBDIR?.trim() || 'site-builder-writable';

/**
 * Root directory for server-side file writes (usage JSON, draft cache, brand images, logs).
 * On Vercel the deployment filesystem is read-only except `/tmp`.
 */
export function serverWritableRoot(): string {
  const override =
    process.env.SERVER_WRITABLE_ROOT?.trim() || process.env.SB_WRITABLE_ROOT?.trim();
  if (override) return override;
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), VERCEL_TMP_SUBDIR);
  }
  return process.cwd();
}

export function serverWritablePath(...segments: string[]): string {
  return path.join(serverWritableRoot(), ...segments);
}

export function serverRunsOnVercel(): boolean {
  return Boolean(process.env.VERCEL);
}

/** For tests: writable stores must not resolve under cwd on Vercel. */
export function serverWritablePathMustNotUseCwd(resolved: string): boolean {
  if (!serverRunsOnVercel()) return true;
  const cwd = path.resolve(process.cwd());
  const abs = path.resolve(resolved);
  return abs !== cwd && !abs.startsWith(`${cwd}${path.sep}`);
}