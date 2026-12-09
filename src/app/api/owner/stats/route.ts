import { NextResponse } from 'next/server';
import { normalizeGa4MeasurementId } from '@/lib/analytics/ga-measurement-id';
import { backendHttpErrorMessage } from '@/lib/server/backend-http';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { ownerSevenDayCounts } from '@/lib/server/owner-seven-day-stats';
import { listOwnerLeads, listOwnerOrders } from '@/lib/server/store-commerce';
import { PublishAuthError, tryMockOwnerContext } from '@/lib/server/publish-auth';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';

export async function GET(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    const gaMeasurementId =
      normalizeGa4MeasurementId(config?.analytics?.googleAnalyticsMeasurementId) ?? null;

    const mock = await tryMockOwnerContext(request);
    let accessToken: string;
    let companyId: string;
    if (mock) {
      accessToken = mock.accessToken;
      companyId = mock.companyId;
    } else {
      const { owner } = await assertCanMutateSite(request);
      if (!owner) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      accessToken = owner.accessToken;
      companyId = owner.companyId;
    }

    if (mockApiEnabled()) {
      const mockStats = mockBackend.storeAnalyticsStats();
      return NextResponse.json({
        orders7d: mockStats.orders7d,
        leads7d: mockStats.leads7d,
        gaMeasurementId,
      });
    }

    const [orders, leads] = await Promise.all([
      listOwnerOrders(accessToken, companyId),
      listOwnerLeads(accessToken, companyId),
    ]);
    const { orders7d, leads7d } = ownerSevenDayCounts(orders, leads);

    return NextResponse.json({ orders7d, leads7d, gaMeasurementId });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof BackendApiError) {
      const path = err.upstream?.path || '/v1/orders/';
      const message = backendHttpErrorMessage(err.status, path);
      return NextResponse.json({ error: message }, { status: err.status >= 400 ? err.status : 502 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Stats unavailable' },
      { status: 502 }
    );
  }
}