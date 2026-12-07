import { mockApiEnabled } from './mock-backend';

/** Request backend admin task to configure Yoco/PayFast after signup (no keys in onboarding chat). */
export async function requestMerchantSetupTask(params: {
  accessToken: string;
  companyId: string;
  choice: 'yoco' | 'payfast' | 'both';
  companyName?: string;
}): Promise<{ ok: boolean; taskId?: string }> {
  if (mockApiEnabled()) {
    return { ok: true, taskId: `mock-merchant-${params.choice}` };
  }
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
  try {
    const res = await fetch(`${API_BASE_URL}/v1/admin-tasks/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.accessToken}`,
        'X-Company-Id': params.companyId,
      },
      body: JSON.stringify({
        kind: 'merchant_payment_setup',
        provider_choice: params.choice,
        note: `Configure ${params.choice} for ${params.companyName || 'tenant'} after Start plan signup.`,
      }),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { id?: string };
    return { ok: true, taskId: data.id };
  } catch {
    return { ok: false };
  }
}