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
import { markSiteResetApplied, type SiteResetTask } from './site-reset-tasks';
import { SiteResetExecutionError } from './site-reset-execution-error';
import {
  readSiteResetProgress,
  setSiteResetProgressStep,
  type SiteResetProgressStep,
} from './site-reset-progress';

const SIDE_EFFECTS_DONE_STEPS: SiteResetProgressStep[] = [
  'publishing',
  'waiting_vercel',
  'complete',
];

function sideEffectsRecorded(step: SiteResetProgressStep): boolean {
  return SIDE_EFFECTS_DONE_STEPS.includes(step);
}

export async function runSiteResetWorkflow(params: {
  accessToken: string;
  companyId: string;
  task: SiteResetTask;
}): Promise<'waiting_vercel' | 'complete'> {
  const removeProducts = Boolean(params.task.metadata.remove_products);

  await setSiteResetProgressStep(params.companyId, {
    taskId: params.task.id,
    step: 'claiming',
    removeProducts,
  });

  const claim = await markSiteResetApplied(params.accessToken, params.companyId);
  if (!claim.ok) {
    await setSiteResetProgressStep(params.companyId, {
      taskId: params.task.id,
      step: 'failed',
      removeProducts,
      error: claim.error,
    });
    throw new SiteResetExecutionError(claim.error);
  }

  const task = claim.task;
  const progress = await readSiteResetProgress(params.companyId);
  const effectsAlreadyDone =
    claim.alreadyApplied ||
    Boolean(
      progress &&
        progress.taskId === task.id &&
        sideEffectsRecorded(progress.step)
    );

  if (!effectsAlreadyDone) {
    const config = await loadBakedSiteConfigFromDisk();
    if (!config) {
      const message = 'Baked site-config is missing — cannot run paid site reset.';
      await setSiteResetProgressStep(params.companyId, {
        taskId: task.id,
        step: 'failed',
        removeProducts,
        error: message,
      });
      throw new SiteResetExecutionError(message);
    }

    if (removeProducts) {
      await setSiteResetProgressStep(params.companyId, {
        taskId: task.id,
        step: 'removing_products',
        removeProducts,
      });
      const products = await serverListProducts(params.accessToken, params.companyId);
      for (const p of products) {
        await serverDeleteProduct(params.accessToken, params.companyId, p.id);
      }
      if (mockApiEnabled()) {
        mockBackend.clearAllProducts();
      }
    }

    await setSiteResetProgressStep(params.companyId, {
      taskId: task.id,
      step: 'clearing_setup',
      removeProducts,
    });
    await clearOnboardingDraft('');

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

    if (!isGithubRepoConfigured()) {
      const message =
        'GITHUB_REPO is not configured on this deployment — cannot publish reset site-config.';
      await setSiteResetProgressStep(params.companyId, {
        taskId: task.id,
        step: 'failed',
        removeProducts,
        error: message,
      });
      throw new SiteResetExecutionError(message);
    }

    await setSiteResetProgressStep(params.companyId, {
      taskId: task.id,
      step: 'publishing',
      removeProducts,
    });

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
  }

  const configured = Boolean(await loadBakedSiteConfigFromDisk());
  if (!configured) {
    await setSiteResetProgressStep(params.companyId, {
      taskId: task.id,
      step: 'complete',
      removeProducts,
    });
    return 'complete';
  }

  await setSiteResetProgressStep(params.companyId, {
    taskId: task.id,
    step: 'waiting_vercel',
    removeProducts,
  });
  return 'waiting_vercel';
}