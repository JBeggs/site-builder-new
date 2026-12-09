import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { loadSiteConfigFromDisk } from './load-site-config';
import { clearOnboardingDraft } from './onboarding-draft-store';
import {
  isGithubRepoConfigured,
  mockPublishFiles,
  publishFilesToMainRepo,
} from './github-single-repo';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { serverDeleteProduct, serverListProducts } from './backend-server';
import type { SiteResetTask } from './site-reset-tasks';
import { mockMarkSiteResetApplied } from './site-reset-tasks';

const CONFIG_PATH = path.join(process.cwd(), 'site-config.json');
const LOG_DIR = path.join(process.cwd(), 'data');
const LOG_PATH = path.join(LOG_DIR, 'site-reset-log.json');

type ResetLog = { executedTaskIds: string[] };

async function readLog(): Promise<ResetLog> {
  try {
    const raw = await readFile(LOG_PATH, 'utf8');
    return JSON.parse(raw) as ResetLog;
  } catch {
    return { executedTaskIds: [] };
  }
}

async function appendLog(taskId: string) {
  const log = await readLog();
  if (!log.executedTaskIds.includes(taskId)) {
    log.executedTaskIds.push(taskId);
  }
  await mkdir(LOG_DIR, { recursive: true });
  await writeFile(LOG_PATH, JSON.stringify(log, null, 2) + '\n', 'utf8');
  console.info('[site-reset] executed task', taskId);
}

export async function executeApprovedSiteReset(params: {
  accessToken: string;
  companyId: string;
  task: SiteResetTask;
}): Promise<'executed' | 'already_done' | 'skipped'> {
  const log = await readLog();
  if (log.executedTaskIds.includes(params.task.id) || params.task.metadata.reset_applied) {
    return 'already_done';
  }

  const config = await loadSiteConfigFromDisk();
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
  const draftJson = '{}\n';

  await writeFile(CONFIG_PATH, configJson, 'utf8');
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

  if (isGithubRepoConfigured()) {
    if (mockApiEnabled()) {
      await mockPublishFiles();
    } else {
      await publishFilesToMainRepo({
        message: 'chore: paid site reset — return to onboarding',
        files: [
          { path: 'site-config.json', content: configJson },
          { path: 'onboarding-draft.json', content: draftJson },
        ],
      });
    }
  }

  await appendLog(params.task.id);
  if (mockApiEnabled()) {
    mockMarkSiteResetApplied(params.task.id);
  }

  return 'executed';
}