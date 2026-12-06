import { loadSiteConfigFromDisk } from './load-site-config';
import { PublishAuthError, type PublishCompany } from './publish-auth';

export async function assertCanMutateSite(request: Request): Promise<{
  isFirstSetup: boolean;
  owner?: { companyId: string; accessToken: string; company: PublishCompany };
}> {
  const config = await loadSiteConfigFromDisk();
  const secret = process.env.ONBOARDING_SECRET;
  const providedSecret = request.headers.get('x-onboarding-secret');

  if (!config) {
    if (secret && providedSecret !== secret) {
      throw new PublishAuthError('Invalid onboarding secret', 403);
    }
    return { isFirstSetup: true };
  }

  try {
    const { assertCanPublish } = await import('./publish-auth');
    const owner = await assertCanPublish(request);
    if (owner.companyId !== config.companyId) {
      throw new PublishAuthError('Only the site owner can update this deployment', 403);
    }
    return { isFirstSetup: false, owner };
  } catch (err) {
    if (secret && providedSecret === secret) {
      return { isFirstSetup: false };
    }
    throw err;
  }
}