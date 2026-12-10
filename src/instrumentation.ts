export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { assertVercelAiUsageBackend } = await import('./lib/server/serverless-persistence');
    assertVercelAiUsageBackend();
  }
}
