import { mockApiEnabled } from './mock-backend';

/** Owner-requestable kinds — matches 3pillars `POST /api/v1/admin/tasks/request/`. */
export type OwnerAdminTaskKind =
  | 'custom_domain_dns'
  | 'news_setup'
  | 'custom'
  | 'site_reset';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export type RequestOwnerAdminTaskInput = {
  accessToken: string;
  companyId: string;
  kind: OwnerAdminTaskKind;
  title?: string;
  description?: string;
  metadata?: Record<string, unknown>;
};

export type RequestOwnerAdminTaskResult = {
  ok: boolean;
  created: boolean;
  taskId?: string;
};

/**
 * Request platform admin help. Backend is idempotent (201 created / 200 duplicate).
 * Vercel/Yoco/PayFast setup tasks are auto-created on site-builder registration — do not duplicate those.
 */
export async function requestOwnerAdminTask(
  input: RequestOwnerAdminTaskInput
): Promise<RequestOwnerAdminTaskResult> {
  if (mockApiEnabled()) {
    return {
      ok: true,
      created: true,
      taskId: `mock-admin-task-${input.kind}`,
    };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/v1/admin/tasks/request/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${input.accessToken}`,
        'X-Company-Id': input.companyId,
      },
      body: JSON.stringify({
        kind: input.kind,
        title: input.title,
        description: input.description,
        metadata: input.metadata,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      task?: { id?: string };
      created?: boolean;
      error?: string;
    };
    if (!res.ok) {
      return { ok: false, created: false };
    }
    const created = res.status === 201 || data.created === true;
    return {
      ok: true,
      created,
      taskId: data.task?.id,
    };
  } catch {
    return { ok: false, created: false };
  }
}

export function paymentPreferenceTaskTitle(choice: 'yoco' | 'payfast' | 'both'): string {
  if (choice === 'both') return 'Owner payment preference: Yoco and PayFast';
  if (choice === 'yoco') return 'Owner payment preference: Yoco first';
  return 'Owner payment preference: PayFast first';
}

export function paymentMerchantSetupTaskDescription(
  provider: 'yoco' | 'payfast' | 'both'
): string {
  const intro =
    'The owner chose online card payments. They must create and verify their own merchant account and add gateway keys on this deployment (or via 3pillars integration settings). Until then, checkout falls back to WhatsApp/email enquiries.';
  if (provider === 'both') {
    return `${intro} Providers: Yoco and PayFast.`;
  }
  return `${intro} Provider: ${provider === 'yoco' ? 'Yoco' : 'PayFast'}.`;
}

export function finishPaymentProviderTaskTitle(provider: 'yoco' | 'payfast'): string {
  return `Finish setting up ${provider === 'yoco' ? 'Yoco' : 'PayFast'} merchant keys`;
}