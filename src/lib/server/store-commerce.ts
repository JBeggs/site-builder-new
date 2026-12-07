import { createHash } from 'crypto';
import { cookies } from 'next/headers';
import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { customerRegister } from './customer-store-auth';
import { BackendApiError } from './backend-api-error';
import type {
  CartLine,
  CheckoutPayload,
  ContactLead,
  StoreCart,
  StoreOrder,
} from '@/lib/store/cart-types';
import {
  mergeCommerceSettings,
  type CommerceSettings,
} from '@/lib/site-config-commerce';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

const SESSION_COOKIE = 'store_backend_session';

function money(sum: number): string {
  return sum.toFixed(2);
}

function cartFromLines(lines: CartLine[], shipping = 0): StoreCart {
  const sub = lines.reduce((acc, l) => acc + parseFloat(l.price) * l.quantity, 0);
  const ship = shipping;
  return {
    lines,
    subtotal: money(sub),
    shipping: money(ship),
    total: money(sub + ship),
    currency: 'ZAR',
  };
}

async function backendFetch(
  path: string,
  init: RequestInit & { companyId: string; forwardCookie?: string }
): Promise<{ res: Response; setCookie?: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Company-Id': init.companyId,
    ...(init.headers as Record<string, string>),
  };
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });
  const setCookie = res.headers.get('set-cookie') || undefined;
  return { res, setCookie };
}

/** Real backend cart requires authenticated company member or upcoming public guest API — see docs/BACKEND_COMMERCE.md */
export async function backendCartEnabled(): Promise<boolean> {
  return (
    !mockApiEnabled() &&
    process.env.STORE_USE_BACKEND_CART === 'true'
  );
}

export async function getCommerceSettings(): Promise<CommerceSettings> {
  const config = await loadSiteConfigFromDisk();
  return mergeCommerceSettings(config?.commerce);
}

export async function readCart(cookieStore = cookies()): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storeGetCart();
  }
  const raw = (await cookieStore).get('store_cart')?.value;
  if (!raw) return cartFromLines([]);
  try {
    const lines = JSON.parse(raw) as CartLine[];
    const settings = await getCommerceSettings();
    const shipping = settings.flatRateShippingZar || 0;
    return cartFromLines(lines, shipping);
  } catch {
    return cartFromLines([]);
  }
}

export async function writeCart(lines: CartLine[], cookieStore = cookies()) {
  const settings = await getCommerceSettings();
  const cart = cartFromLines(lines, settings.flatRateShippingZar || 0);
  if (mockApiEnabled()) {
    mockBackend.storeSetCart(cart);
    return cart;
  }
  (await cookieStore).set('store_cart', JSON.stringify(lines), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
  return cart;
}

export async function syncCartToBackend(lines: CartLine[], companyId: string): Promise<void> {
  if (!(await backendCartEnabled())) return;
  const jar = (await cookies()).get(SESSION_COOKIE)?.value;
  for (const line of lines) {
    const { res, setCookie } = await backendFetch('/v1/carts/me/items/', {
      method: 'POST',
      companyId,
      body: JSON.stringify({ product_id: line.productId, quantity: line.quantity }),
      headers: jar ? { Cookie: jar } : {},
    });
    if (setCookie) {
      (await cookies()).set(SESSION_COOKIE, setCookie.split(';')[0], {
        httpOnly: true,
        path: '/',
        sameSite: 'none',
        secure: true,
      });
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new BackendApiError({
        status: res.status,
        code: 'CART_SYNC_FAILED',
        userMessage:
          typeof body?.error?.message === 'string'
            ? body.error.message
            : 'Could not sync cart with backend (public cart API may be required).',
      });
    }
  }
}

export async function createOrder(
  payload: CheckoutPayload,
  opts?: { accessToken?: string }
): Promise<{
  order: StoreOrder;
  yocoCheckoutUrl?: string;
  payfastForm?: Record<string, string>;
  customerSession?: Awaited<ReturnType<typeof customerRegister>>;
}> {
  const config = await loadSiteConfigFromDisk();
  if (!config) throw new Error('Site not configured');
  const settings = mergeCommerceSettings(config.commerce);
  const cart = await readCart();
  if (cart.lines.length === 0) throw new Error('Cart is empty');

  let accessToken = opts?.accessToken;
  let customerSession: Awaited<ReturnType<typeof customerRegister>> | undefined;
  if (payload.createAccount && payload.accountPassword) {
    customerSession = await customerRegister({
      email: payload.customer.email,
      password: payload.accountPassword,
      firstName: payload.customer.firstName,
      lastName: payload.customer.lastName,
      phone: payload.customer.phone || '+27000000000',
    });
    accessToken = customerSession.access;
  }

  const shipping =
    payload.deliveryMethod === 'collect' ? 0 : settings.flatRateShippingZar || 0;

  if (mockApiEnabled()) {
    const result = mockBackend.storeCreateOrder({
      ...payload,
      cart,
      shippingZar: shipping,
    });
    await writeCart([]);
    return { ...result, customerSession };
  }

  if (await backendCartEnabled()) {
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const body = {
      customer: {
        firstName: payload.customer.firstName,
        lastName: payload.customer.lastName,
        email: payload.customer.email,
        phone: payload.customer.phone,
      },
      shipping_address: {
        street_address: payload.shippingAddress.street,
        local_area: payload.shippingAddress.suburb,
        city: payload.shippingAddress.city,
        code: payload.shippingAddress.postalCode,
        province: payload.shippingAddress.province,
        country: payload.shippingAddress.country,
      },
      delivery_method: payload.deliveryMethod === 'collect' ? 'collect' : 'standard',
      payment_method: payload.paymentMethod === 'payfast' ? 'cash' : payload.paymentMethod,
      notes: payload.notes,
      supplier_delivery: shipping,
      courier_guy_shipping: 0,
    };
    const { res } = await backendFetch('/v1/orders/create-from-cart/', {
      method: 'POST',
      companyId: config.companyId,
      body: JSON.stringify(body),
      headers,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new BackendApiError({
        status: res.status,
        code: data?.error?.code || 'ORDER_FAILED',
        userMessage: data?.error?.message || 'Order creation failed',
      });
    }
    const orderRow = (data.data || data) as {
      id: string;
      order_number: string;
      status: string;
      payment_status: string;
      payment_method: string;
      total: string;
      customer_email: string;
      created_at: string;
    };
    const order: StoreOrder = {
      id: orderRow.id,
      orderNumber: orderRow.order_number,
      status: orderRow.status,
      paymentStatus: orderRow.payment_status,
      paymentMethod: payload.paymentMethod,
      total: orderRow.total,
      customerEmail: orderRow.customer_email,
      customerName: `${payload.customer.firstName} ${payload.customer.lastName}`,
      createdAt: orderRow.created_at,
      deliveryMethod: payload.deliveryMethod,
    };
    await writeCart([]);
    if (payload.paymentMethod === 'yoco') {
      const yoco = await startYocoCheckout(order.id, config.companyId, accessToken);
      return { order, yocoCheckoutUrl: yoco.redirectUrl, customerSession };
    }
    if (payload.paymentMethod === 'payfast') {
      const form = buildPayfastForm(order, config.name);
      return { order, payfastForm: form, customerSession };
    }
    return { order, customerSession };
  }

  throw new BackendApiError({
    status: 503,
    code: 'STORE_BACKEND_CART_DISABLED',
    userMessage:
      'Live checkout requires STORE_USE_BACKEND_CART=true after 3pillars enables public guest cart. Use MOCK_API for local demos.',
  });
}

async function startYocoCheckout(
  orderId: string,
  companyId: string,
  accessToken?: string
): Promise<{ redirectUrl?: string }> {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const { res } = await backendFetch(`/v1/yoco/orders/${orderId}/yoco-checkout/`, {
    method: 'POST',
    companyId,
    headers,
    body: JSON.stringify({
      successUrl: `${origin}/checkout/success`,
      cancelUrl: `${origin}/checkout`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new BackendApiError({
      status: res.status,
      code: 'YOCO_CHECKOUT_FAILED',
      userMessage: data?.error?.message || 'Yoco checkout unavailable (guest checkout may need a public API).',
    });
  }
  const redirectUrl =
    data?.data?.redirectUrl || data?.data?.checkoutUrl || data?.redirectUrl;
  return { redirectUrl };
}

export function buildPayfastForm(
  order: StoreOrder,
  itemName: string
): Record<string, string> {
  const merchantId = process.env.PAYFAST_MERCHANT_ID || '';
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY || '';
  const passphrase = process.env.PAYFAST_PASSPHRASE || '';
  const sandbox = process.env.PAYFAST_SANDBOX !== 'false';
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  if (!merchantId || !merchantKey) {
    throw new Error('PayFast merchant credentials are not configured on the server');
  }

  const fields: Record<string, string> = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    return_url: `${origin}/checkout/success?order=${order.orderNumber}`,
    cancel_url: `${origin}/checkout`,
    notify_url: `${origin}/api/store/payfast/notify`,
    name_first: order.customerName.split(' ')[0] || 'Customer',
    name_last: order.customerName.split(' ').slice(1).join(' ') || 'Customer',
    email_address: order.customerEmail,
    m_payment_id: order.id,
    amount: order.total,
    item_name: `${itemName} order ${order.orderNumber}`,
  };

  const signature = payfastSignature(fields, passphrase);
  return {
    ...fields,
    signature,
    ...(sandbox ? { 'testing': '1' } : {}),
  };
}

export function payfastSignature(data: Record<string, string>, passphrase: string): string {
  const pairs = Object.keys(data)
    .filter((k) => k !== 'signature' && data[k] !== '')
    .sort()
    .map((k) => `${k}=${encodeURIComponent(data[k]).replace(/%20/g, '+')}`);
  let query = pairs.join('&');
  if (passphrase) query += `&passphrase=${encodeURIComponent(passphrase).replace(/%20/g, '+')}`;
  return createHash('md5').update(query).digest('hex');
}

export async function submitContactLead(payload: Record<string, string>): Promise<{ id: string }> {
  const config = await loadSiteConfigFromDisk();
  if (!config) throw new Error('Site not configured');
  if (mockApiEnabled()) {
    return mockBackend.storeSubmitContact(payload);
  }
  const res = await fetch(
    `${API_BASE_URL}/v1/forms/public/${config.companySlug}/contact/submit/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, source: 'site-builder' }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new BackendApiError({
      status: res.status,
      code: 'CONTACT_FAILED',
      userMessage: typeof data?.detail === 'string' ? data.detail : 'Contact submission failed',
    });
  }
  return { id: data.id };
}

export async function listOwnerOrders(
  accessToken: string,
  companyId: string
): Promise<StoreOrder[]> {
  if (mockApiEnabled()) return mockBackend.storeListOrders();
  const res = await fetch(`${API_BASE_URL}/v1/orders/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new BackendApiError({
      status: res.status,
      code: 'ORDERS_LIST_FAILED',
      userMessage: data?.error?.message || 'Failed to load orders',
    });
  }
  const rows = (data.data || data.results || data) as Array<{
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    payment_method: string;
    total: string;
    customer_email: string;
    customer_first_name?: string;
    customer_last_name?: string;
    created_at: string;
    delivery_method?: string;
  }>;
  const list = Array.isArray(rows) ? rows : [];
  return list.map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: (o.payment_method as StoreOrder['paymentMethod']) || 'cash',
    total: o.total,
    customerEmail: o.customer_email,
    customerName: [o.customer_first_name, o.customer_last_name].filter(Boolean).join(' ') || o.customer_email,
    createdAt: o.created_at,
    deliveryMethod: o.delivery_method === 'collect' ? 'collect' : 'standard',
  }));
}

export async function listOwnerLeads(
  accessToken: string,
  companyId: string
): Promise<ContactLead[]> {
  if (mockApiEnabled()) return mockBackend.storeListLeads();
  const res = await fetch(`${API_BASE_URL}/v1/form-submissions/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new BackendApiError({
      status: res.status,
      code: 'LEADS_LIST_FAILED',
      userMessage: data?.error?.message || 'Failed to load leads',
    });
  }
  const rows = (data.data || data.results || data) as Array<{
    id: string;
    created_at: string;
    payload: Record<string, string>;
    source?: string;
  }>;
  const list = Array.isArray(rows) ? rows : [];
  return list.map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    payload: r.payload || {},
    source: r.source,
  }));
}

export async function quoteCourierGuy(payload: {
  postalCode: string;
  city: string;
}): Promise<{ enabled: boolean; rate?: string; message?: string }> {
  const settings = await getCommerceSettings();
  if (!settings.courierGuyRates) {
    return { enabled: false, message: 'Courier Guy rates are disabled in owner settings.' };
  }
  if (mockApiEnabled()) {
    return { enabled: true, rate: '89.00' };
  }
  void payload;
  return {
    enabled: true,
    message:
      'Courier Guy quoting requires an authenticated backend cart session — enable when public guest cart ships.',
  };
}