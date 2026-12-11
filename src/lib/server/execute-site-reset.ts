import { writeFile } from 'fs/promises';
import path from 'path';
import { loadBakedSiteConfigFromDisk } from './load-site-config';
import { clearOnboardingDraft } from './onboarding-draft-store';
import {
  isGithubRepoConfigured,
  mockPublishFiles,
  publishFilesToMainRepo,
} from './github-single-repo';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { serverDeleteProduct, serverListProducts } from './backend-server';
import { saveOwnerOverlayToBackend } from './backend-site-settings';
import type { SiteResetTask } from './site-reset-tasks';
import { mockMarkSiteResetApplied } from './site-reset-tasks';

export async function executeApprovedSiteReset(params: {
  accessToken: string;
  companyId: string;
  task: SiteResetTask;
}): Promise<'executed' | 'already_done' | 'skipped'> {
  if (params.task.metadata.reset_applied) {
    return 'already_done';
  }

  const config = await loadBakedSiteConfigFromDisk();
  if (!config) {
    return 'skipped';
  }

  const stub = {
    version: 1,
    configured: false,
    companyId: config.companyId,
    companySlug: config.companySlug,
    billingPlanId: config.billingPlanId ?? 'free',
    name: config.name,
    layout: config.layout,
    brandColor: config.brandColor,
    logoUrl: config.logoUrl,
    description: config.description,
    productRefs: [],
  };
  const configJson = JSON.stringify(stub, null, 2) + '\n';
  await clearOnboardingDraft('');

  if (params.task.metadata.remove_products) {
    const products = await serverListProducts(params.accessToken, params.companyId);
    for (const p of products) {
      await serverDeleteProduct(params.accessToken, params.companyId, p.id);
    }
    if (mockApiEnabled()) {
      mockBackend.clearAllProducts();
    }
  }

  if (!isGithubRepoConfigured()) {
    console.error('[site-reset] GITHUB_REPO not configured — cannot commit reset site-config');
    return 'skipped';
  }

  if (mockApiEnabled()) {
    const configPath = path.join(process.cwd(), 'site-config.json');
    await writeFile(configPath, configJson, 'utf8');
    await mockPublishFiles();
  } else {
    await publishFilesToMainRepo({
      message: 'chore: paid site reset — return to onboarding',
      files: [{ path: 'site-config.json', content: configJson }],
    });
  }

  await saveOwnerOverlayToBackend({
    accessToken: params.accessToken,
    companyId: params.companyId,
    overlay: {},
  });

  console.info('[site-reset] executed task', params.task.id);
  if (mockApiEnabled()) {
    mockMarkSiteResetApplied(params.task.id);
  }

  return 'executed';
}