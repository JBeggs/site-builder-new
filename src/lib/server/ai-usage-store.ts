import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';
import {
  DEFAULT_AI_PLAN_ID,
  type AiPlanId,
  planMonthlyLimit,
} from '@/config/ai-allowances';
import { mockApiEnabled, mockBackend } from './mock-backend';

export type CompanyAiUsage = {
  companyId: string;
  planId: AiPlanId;
  /** YYYY-MM */
  periodKey: string;
  monthlyUsed: number;
  creditBalance: number;
};

const DATA_DIR = path.join(process.cwd(), 'data');
const USAGE_FILE = path.join(DATA_DIR, 'ai-usage.json');

function currentPeriodKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function normalizeUsage(raw: CompanyAiUsage): CompanyAiUsage {
  const periodKey = currentPeriodKey();
  const planId = raw.planId || DEFAULT_AI_PLAN_ID;
  if (raw.periodKey !== periodKey) {
    return {
      companyId: raw.companyId,
      planId,
      periodKey,
      monthlyUsed: 0,
      creditBalance: raw.creditBalance || 0,
    };
  }
  return {
    companyId: raw.companyId,
    planId,
    periodKey: raw.periodKey,
    monthlyUsed: raw.monthlyUsed || 0,
    creditBalance: raw.creditBalance || 0,
  };
}

async function readAll(): Promise<Record<string, CompanyAiUsage>> {
  if (mockApiEnabled()) {
    return mockBackend.aiUsageStore();
  }
  try {
    const raw = await readFile(USAGE_FILE, 'utf8');
    return JSON.parse(raw) as Record<string, CompanyAiUsage>;
  } catch {
    return {};
  }
}

async function writeAll(data: Record<string, CompanyAiUsage>): Promise<void> {
  if (mockApiEnabled()) {
    mockBackend.aiUsageReplace(data);
    return;
  }
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(USAGE_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export async function getCompanyAiUsage(companyId: string): Promise<CompanyAiUsage> {
  const all = await readAll();
  const existing = all[companyId];
  const base: CompanyAiUsage = existing
    ? normalizeUsage(existing)
    : {
        companyId,
        planId: DEFAULT_AI_PLAN_ID,
        periodKey: currentPeriodKey(),
        monthlyUsed: 0,
        creditBalance: 0,
      };
  if (!existing || existing.periodKey !== base.periodKey) {
    all[companyId] = base;
    await writeAll(all);
  }
  return base;
}

export async function saveCompanyAiUsage(usage: CompanyAiUsage): Promise<void> {
  const all = await readAll();
  all[usage.companyId] = normalizeUsage(usage);
  await writeAll(all);
}

/** Onboarding before company exists — keyed by opaque session id (cookie). */
export async function getSessionAiUsage(sessionKey: string): Promise<CompanyAiUsage> {
  return getCompanyAiUsage(`session:${sessionKey}`);
}

export function aiUsageStatus(usage: CompanyAiUsage) {
  const limit = planMonthlyLimit(usage.planId);
  const monthlyRemaining = Math.max(0, limit - usage.monthlyUsed);
  const totalRemaining = monthlyRemaining + usage.creditBalance;
  return {
    planId: usage.planId,
    monthlyLimit: limit,
    monthlyUsed: usage.monthlyUsed,
    monthlyRemaining,
    creditBalance: usage.creditBalance,
    totalRemaining,
    canConsume: totalRemaining > 0,
    periodKey: usage.periodKey,
  };
}

export async function consumeOneAiEdit(companyId: string): Promise<CompanyAiUsage> {
  const usage = await getCompanyAiUsage(companyId);
  const status = aiUsageStatus(usage);
  if (!status.canConsume) {
    throw new AiAllowanceExceededError(status);
  }
  if (status.monthlyRemaining > 0) {
    usage.monthlyUsed += 1;
  } else {
    usage.creditBalance = Math.max(0, usage.creditBalance - 1);
  }
  await saveCompanyAiUsage(usage);
  return usage;
}

export async function addCredits(companyId: string, credits: number): Promise<CompanyAiUsage> {
  const usage = await getCompanyAiUsage(companyId);
  usage.creditBalance += credits;
  await saveCompanyAiUsage(usage);
  return usage;
}

export class AiAllowanceExceededError extends Error {
  readonly code = 'AI_ALLOWANCE_EXCEEDED';
  readonly status: ReturnType<typeof aiUsageStatus>;

  constructor(status: ReturnType<typeof aiUsageStatus>) {
    super('AI monthly allowance and credits are used up.');
    this.name = 'AiAllowanceExceededError';
    this.status = status;
  }
}

export function allowanceExceededBody(status: ReturnType<typeof aiUsageStatus>) {
  return {
    error: 'AI monthly allowance and credits are used up.',
    code: 'AI_ALLOWANCE_EXCEEDED',
    usage: status,
    upgradeHint:
      'Upgrade your plan (Start R99, Grow R249, Business R449) or buy a credit pack to continue.',
  };
}