import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { parseSiteConfig } from '@/lib/site-config-schema';
import type { AiPlanId } from '@/config/ai-allowances';
import {
  applyFeatureConsentToConfigFields,
  featureConsentWithSiteDefaults,
} from '@/lib/commerce/feature-consent';
import { commerceSettingsForBillingPlan } from '@/lib/commerce/plan-commerce';
import { providersNeedingMerchantSetup } from '@/lib/commerce/payment-provider-credentials';
import {
  finishPaymentProviderTaskTitle,
  paymentMerchantSetupTaskDescription,
  requestOwnerAdminTask,
} from '@/lib/server/admin-task-request';
import { tryMockOwnerContext } from '@/lib/server/publish-auth';

const CONFIG_PATH = path.join(process.cwd(), 'site-config.json');

export async function GET() {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf8');
    const config = parseSiteConfig(JSON.parse(raw));
    const billingPlanId = (config.billingPlanId || 'free') as AiPlanId;
    return NextResponse.json({
      commerce: config.commerce,
      seo: config.seo,
      analytics: config.analytics,
      integrations: config.integrations,
      featureConsent: featureConsentWithSiteDefaults(config.featureConsent, {
        billingPlanId,
        siteMode: config.siteMode,
      }),
      billingPlanId: config.billingPlanId,
      siteMode: config.siteMode ?? 'commerce',
    });
  } catch {
    return NextResponse.json({ error: 'Config not found' }, { status: 404 });
  }
}

export async function PATCH(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = (await request.json()) as {
    commerce?: Record<string, unknown>;
    seo?: Record<string, unknown>;
    analytics?: Record<string, unknown>;
    integrations?: Record<string, unknown>;
    featureConsent?: Record<string, boolean | undefined>;
  };
  try {
    const raw = await readFile(CONFIG_PATH, 'utf8');
    const json = JSON.parse(raw) as Record<string, unknown>;
    const parsed = parseSiteConfig(json);
    const planId = (parsed.billingPlanId || 'free') as AiPlanId;
  if (body.featureConsent) {
      const applied = applyFeatureConsentToConfigFields(planId, body.featureConsent, {
        commerce: (json.commerce as object) || parsed.commerce,
        integrations: (json.integrations as object) || parsed.integrations,
      });
      json.featureConsent = applied.featureConsent;
      json.commerce = applied.commerce;
      json.integrations = applied.integrations;
    }
    if (body.commerce) json.commerce = { ...(json.commerce as object), ...body.commerce };
    if (body.seo) json.seo = { ...(json.seo as object), ...body.seo };
    if (body.analytics) json.analytics = { ...(json.analytics as object), ...body.analytics };
    if (body.integrations && !body.featureConsent) {
      json.integrations = { ...(json.integrations as object), ...body.integrations };
    }
    json.version = Date.now();
    const savedConfig = parseSiteConfig(json);
    await writeFile(CONFIG_PATH, JSON.stringify(json, null, 2) + '\n', 'utf8');

    const companyId = request.headers.get('x-company-id');
    const mock = await tryMockOwnerContext(request);
    const accessToken =
      mock?.accessToken ||
      (auth.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : '');
    const taskCompanyId = mock?.companyId || companyId;
    if (taskCompanyId && accessToken) {
      const planId = (savedConfig.billingPlanId || 'free') as AiPlanId;
      const commerce = commerceSettingsForBillingPlan(
        planId,
        savedConfig.commerce,
        savedConfig.featureConsent,
        savedConfig.siteMode
      );
      const pending = providersNeedingMerchantSetup(
        commerce.paymentProviders,
        commerce.onlineCheckoutEnabled
      );
      for (const provider of pending) {
        await requestOwnerAdminTask({
          accessToken,
          companyId: taskCompanyId,
          kind: 'custom',
          title: finishPaymentProviderTaskTitle(provider),
          description: paymentMerchantSetupTaskDescription(provider),
        });
      }
    }

    return NextResponse.json({ ok: true, version: json.version });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Save failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}