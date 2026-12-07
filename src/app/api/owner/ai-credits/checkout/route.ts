import { NextResponse } from 'next/server';
import { getCreditPack } from '@/config/ai-allowances';
import { addCredits } from '@/lib/server/ai-usage-store';
import { buildPayfastForm } from '@/lib/server/store-commerce';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { aiUsageBackendEnabled, backendAiCreditsCheckout } from '@/lib/server/ai-usage-backend';
import { ownerAiAuth } from '@/lib/server/ai-usage-guard';
import { randomUUID } from 'crypto';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await request.json()) as {
      packId: string;
      paymentMethod?: 'payfast' | 'yoco' | 'cash';
    };
    const pack = getCreditPack(body.packId);
    if (!pack) {
      return NextResponse.json({ error: 'Unknown credit pack' }, { status: 400 });
    }
    const paymentMethod = body.paymentMethod || 'cash';
    const auth = ownerAiAuth(owner);
    const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      const result = await backendAiCreditsCheckout(auth, {
        packId: pack.id,
        paymentMethod,
        successUrl: `${origin}/owner?credits=success`,
        cancelUrl: `${origin}/owner?credits=cancel`,
      });
      return NextResponse.json(result);
    }

    const orderStub = {
      id: randomUUID(),
      orderNumber: `AI-CREDIT-${pack.id}`,
      status: 'pending',
      paymentStatus: 'pending',
      paymentMethod,
      total: pack.priceZar.toFixed(2),
      customerEmail: owner.companyId,
      customerName: 'Store owner',
      createdAt: new Date().toISOString(),
      deliveryMethod: 'collect' as const,
    };

    if (mockApiEnabled() || paymentMethod === 'cash') {
      await addCredits(owner.companyId, pack.credits);
      return NextResponse.json({
        completed: true,
        creditsAdded: pack.credits,
        message: `Added ${pack.credits} credits (mock/cash).`,
      });
    }

    if (paymentMethod === 'payfast') {
      const payfastForm = buildPayfastForm(orderStub, `${pack.label} top-up`);
      return NextResponse.json({
        completed: false,
        packId: pack.id,
        payfastForm,
        pendingCredits: pack.credits,
      });
    }

    return NextResponse.json({
      completed: false,
      packId: pack.id,
      yocoCheckoutUrl: `https://c.yoco.com/checkout/credits/${pack.id}`,
      pendingCredits: pack.credits,
      message: 'Complete payment to add credits.',
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout failed' },
      { status: 500 }
    );
  }
}