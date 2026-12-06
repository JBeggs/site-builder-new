import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { commitSiteConfigToRepo, provisionBackendFromOnboarding } from '@/lib/server/site-publish';
import { parseSiteConfig } from '@/lib/site-config-schema';
import { buildSiteConfig } from '@/lib/site-config';
import {
  serverCreateCategory,
  serverCreateProduct,
  serverGetCompany,
  serverPatchCompany,
} from '@/lib/server/backend-server';

export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    await assertCanMutateSite(request);
    const body = (await request.json()) as {
      state: OnboardingState;
      accessToken?: string;
      companyId?: string;
    };
    if (!body.state?.companyName) {
      return NextResponse.json({ error: 'Incomplete onboarding state' }, { status: 400 });
    }

    const state = {
      ...body.state,
      accessToken: body.accessToken || body.state.accessToken,
      backendCompanyId: body.companyId || body.state.backendCompanyId,
    };

    const provisioned = await provisionBackendFromOnboarding(state);
    const publish = await commitSiteConfigToRepo({
      state,
      ...provisioned,
    });

    return NextResponse.json({
      success: true,
      configVersion: publish.configVersion,
      commitSha: publish.commitSha,
      steps: publish.steps,
      tokens: { access: provisioned.accessToken },
      companyId: provisioned.companyId,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const e = err as Error & { code?: string };
    if (e.code === 'email_not_verified' || e.message === 'email_not_verified') {
      return NextResponse.json(
        {
          error:
            'Please verify your email from the message we sent, then return here and sign in to continue.',
          code: 'email_not_verified',
        },
        { status: 403 }
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Confirm failed' },
      { status: 500 }
    );
  }
}

/** Owner re-publish after edits */
export async function PATCH(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const body = (await request.json()) as { state: OnboardingState };
    const company = await serverGetCompany(owner.accessToken, owner.companyId);
    await serverPatchCompany(owner.accessToken, owner.companyId, {
      name: body.state.companyName,
      description: body.state.description,
      email: body.state.contactEmail,
      phone: body.state.contactPhone,
      brand_color: body.state.brandColor,
      address_street: body.state.addressLine,
    });

    const category = await serverCreateCategory(owner.accessToken, owner.companyId, 'Shop');
    const productRefs: { id: string; slug: string }[] = [];
    for (const p of body.state.products) {
      const created = await serverCreateProduct(owner.accessToken, owner.companyId, {
        name: p.name,
        description: p.description,
        price: p.price,
        image: 'https://placehold.co/800x800/png?text=Product',
        category: category.id,
      });
      productRefs.push({ id: created.id, slug: created.slug });
    }

    const config = buildSiteConfig({
      company,
      layout: body.state.layout || 'modern',
      brandColor: body.state.brandColor || '#2563EB',
      secondaryColor: body.state.secondaryColor,
      about: body.state.aboutContent,
      social: body.state.social,
      productRefs,
      categoryId: category.id,
    });
    parseSiteConfig(config);

    const { commitSiteConfigToRepo } = await import('@/lib/server/site-publish');
    const publish = await commitSiteConfigToRepo({
      state: body.state,
      accessToken: owner.accessToken,
      companyId: owner.companyId,
      company,
      categoryId: category.id,
      productRefs,
    });
    return NextResponse.json({ success: true, ...publish });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}