import { randomUUID } from 'crypto';
import { mockApiEnabled } from './mock-backend';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';
import { requestOwnerAdminTask } from './admin-task-request';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export type SiteResetTaskStatus = 'open' | 'in_progress' | 'done';

export type SiteResetTask = {
  id: string;
  kind: 'site_reset';
  status: SiteResetTaskStatus;
  metadata: {
    fee_zar: number;
    remove_products?: boolean;
    company_slug?: string;
    github_repo?: string;
    approved?: boolean;
    reset_applied?: boolean;
  };
  created_at?: string;
};

type MockRow = SiteResetTask & { companyId: string };

const mockSiteResetTasks: MockRow[] = [];

export function mockSiteResetTasksForTests() {
  return mockSiteResetTasks;
}

export function mockApproveSiteReset(companyId: string) {
  const row = [...mockSiteResetTasks]
    .reverse()
    .find((t) => t.companyId === companyId && t.kind === 'site_reset');
  if (row) {
    row.status = 'done';
    row.metadata.approved = true;
  }
  return row;
}

export function mockMarkSiteResetApplied(taskId: string) {
  const row = mockSiteResetTasks.find((t) => t.id === taskId);
  if (row) row.metadata.reset_applied = true;
}

async function fetchOwnerSiteResetTask(
  accessToken: string,
  companyId: string
): Promise<SiteResetTask | null> {
  if (mockApiEnabled()) {
    const row = [...mockSiteResetTasks]
      .reverse()
      .find((t) => t.companyId === companyId && t.kind === 'site_reset');
    return row ? { ...row } : null;
  }
  try {
    const res = await fetch(
      `${API_BASE_URL}/v1/admin/tasks/owner/?kind=site_reset`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Company-Id': companyId,
        },
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { task?: SiteResetTask } | SiteResetTask;
    if (data && typeof data === 'object' && 'task' in data && data.task) return data.task;
    if (data && 'id' in data) return data as SiteResetTask;
    return null;
  } catch {
    return null;
  }
}

export async function getSiteResetTask(
  accessToken: string,
  companyId: string
): Promise<SiteResetTask | null> {
  return fetchOwnerSiteResetTask(accessToken, companyId);
}

export async function requestSiteResetTask(params: {
  accessToken: string;
  companyId: string;
  removeProducts: boolean;
  companySlug?: string;
  githubRepo?: string;
}): Promise<{ ok: boolean; created: boolean; task?: SiteResetTask }> {
  const metadata = {
    fee_zar: SITE_RESET_FEE_ZAR,
    remove_products: params.removeProducts,
    company_slug: params.companySlug,
    github_repo: params.githubRepo,
  };

  if (mockApiEnabled()) {
    const existing = [...mockSiteResetTasks]
      .reverse()
      .find(
        (t) =>
          t.companyId === params.companyId &&
          t.kind === 'site_reset' &&
          t.status !== 'done'
      );
    if (existing) {
      return { ok: true, created: false, task: { ...existing } };
    }
    const task: MockRow = {
      id: randomUUID(),
      companyId: params.companyId,
      kind: 'site_reset',
      status: 'open',
      metadata,
    };
    mockSiteResetTasks.push(task);
    return { ok: true, created: true, task: { ...task } };
  }

  const result = await requestOwnerAdminTask({
    accessToken: params.accessToken,
    companyId: params.companyId,
    kind: 'site_reset',
    title: `Paid site reset — R${SITE_RESET_FEE_ZAR}`,
    description: 'Owner requested a once-off site design/setup reset after launch.',
    metadata,
  });
  if (!result.ok) return { ok: false, created: false };
  const task = await fetchOwnerSiteResetTask(params.accessToken, params.companyId);
  return { ok: true, created: result.created, task: task ?? undefined };
}

export function isSiteResetApproved(task: SiteResetTask | null): boolean {
  if (!task) return false;
  if (task.metadata.reset_applied) return false;
  return task.status === 'done' && task.metadata.approved === true;
}

export function isSiteResetPending(task: SiteResetTask | null): boolean {
  if (!task) return false;
  if (task.metadata.reset_applied) return false;
  return task.status === 'open' || task.status === 'in_progress';
}