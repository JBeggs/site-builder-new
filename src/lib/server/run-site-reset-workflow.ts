import { loadBakedSiteConfigFromDisk } from './load-site-config';
import { clearOnboardingDraft } from './onboarding-draft-store';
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
import { publishSiteResetConfigToRepository } from './site-reset-publish';

const SIDE_EFFECTS_DONE_STEPS: SiteResetProgressStep[] = [
  'publishing',
  'waiting_vercel',
  'complete',
];

function sideEffectsRecorded(step: SiteResetProgressStep): boolean {
  return SIDE_EFFECTS_DONE_STEPS.includes(step);
}

async function failSiteReset(
  companyId: string,
  taskId: string,
  removeProducts: boolean,
  userMessage: string,
  debugMessage?: string
): Promise<never> {
  await setSiteResetProgressStep(companyId, {
    taskId,
    step: 'failed',
    removeProducts,
    error: userMessage,
  });
  throw new SiteResetExecutionError(userMessage, debugMessage);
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
    await failSiteReset(
      params.companyId,
      params.task.id,
      removeProducts,
      claim.error
    );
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
      await failSiteReset(
        params.companyId,
        task.id,
        removeProducts,
        'Your site configuration is missing on the server, so the reset cannot run. Contact support.'
      );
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
      companyId: config!.companyId,
      companySlug: config!.companySlug,
      billingPlanId: config!.billingPlanId ?? 'free',
      name: config!.name,
      layout: config!.layout,
      brandColor: config!.brandColor,
      logoUrl: config!.logoUrl,
      description: config!.description,
      productRefs: [],
    };
    const configJson = JSON.stringify(stub, null, 2) + '\n';

    await setSiteResetProgressStep(params.companyId, {
      taskId: task.id,
      step: 'publishing',
      removeProducts,
    });

    let publishResult;
    try {
      publishResult = await publishSiteResetConfigToRepository(configJson);
    } catch (err) {
      if (err instanceof SiteResetExecutionError) {
        await setSiteResetProgressStep(params.companyId, {
          taskId: task.id,
          step: 'failed',
          removeProducts,
          error: err.userMessage,
        });
        throw err;
      }
      const debug = err instanceof Error ? err.message : String(err);
      await failSiteReset(
        params.companyId,
        task.id,
        removeProducts,
        'Publishing the reset failed. Try again in a few minutes.',
        debug
      );
    }

    await saveOwnerOverlayToBackend({
      accessToken: params.accessToken,
      companyId: params.companyId,
      overlay: {},
    });

    await setSiteResetProgressStep(params.companyId, {
      taskId: task.id,
      step: 'waiting_vercel',
      removeProducts,
      publishCommitSha: publishResult.mergedSha,
      waitingVercelSince: Date.now(),
    });
  } else if (progress?.publishCommitSha) {
    await setSiteResetProgressStep(params.companyId, {
      taskId: task.id,
      step: progress.step === 'complete' ? 'complete' : 'waiting_vercel',
      removeProducts,
      publishCommitSha: progress.publishCommitSha,
      waitingVercelSince: progress.waitingVercelSince ?? Date.now(),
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

  return 'waiting_vercel';
}