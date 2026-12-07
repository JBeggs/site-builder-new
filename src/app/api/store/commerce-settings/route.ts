import { NextResponse } from 'next/server';
import { getCommerceSettings } from '@/lib/server/store-commerce';

export async function GET() {
  const settings = await getCommerceSettings();
  return NextResponse.json({
    paymentProviders: settings.paymentProviders,
    flatRateShippingZar: settings.flatRateShippingZar,
    collectionEnabled: settings.collectionEnabled,
    courierGuyRates: settings.courierGuyRates,
  });
}