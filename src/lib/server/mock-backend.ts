import { randomUUID } from 'crypto';
import { BackendApiError } from './backend-api-error';
import type { CheckoutPayload, ContactLead, StoreCart, StoreOrder } from '@/lib/store/cart-types';
import type { CompanyAiUsage } from './ai-usage-types';
import { DEFAULT_AI_PLAN_ID } from '@/config/ai-allowances';

const mockCompany = {
  id: '00000000-0000-4000-8000-000000000101',
  slug: 'demo-bakery',
  name: 'Sunrise Bakery',
  email: 'hello@sunrisebakery.test',
  phone: '+27 21 555 0101',
  description: 'Fresh bread and pastries baked daily.',
  brand_color: '#D97706',
  logo_url: 'https://placehold.co/200x200/png?text=SB',
  address_street: '12 Main Road',
  address_city: 'Cape Town',
  address_country: 'ZA',
};

let mockProducts: {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  image: string;
  category: string;
  status: 'active';
  in_stock: boolean;
  featured: boolean;
}[] = [];

let categoryId = '00000000-0000-4000-8000-000000000201';
const registeredEmails = new Set<string>();

let mockCart: StoreCart = {
  lines: [],
  subtotal: '0.00',
  shipping: '0.00',
  total: '0.00',
  currency: 'ZAR',
};

let mockOrders: StoreOrder[] = [];
let mockLeads: ContactLead[] = [];
let mockAiUsage: Record<string, CompanyAiUsage> = {};

type MockCustomer = {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  isStoreOwner: boolean;
};

const mockCustomers = new Map<string, MockCustomer>();
const mockCustomerTokens = new Map<string, string>();

export function mockApiEnabled(): boolean {
  return process.env.MOCK_API === 'true' || process.env.NEXT_PUBLIC_MOCK_API === 'true';
}

function scenario(): string {
  return process.env.MOCK_AUTH_SCENARIO || 'happy';
}

export const mockBackend = {
  async register(input?: { email?: string }) {
    const email = input?.email || 'owner@example.com';
    if (
      scenario() === 'duplicate' ||
      scenario() === 'wrong_password_existing' ||
      registeredEmails.has(email)
    ) {
      throw new BackendApiError({
        status: 400,
        code: 'registration_failed',
        userMessage: 'Username already exists',
      });
    }
    if (scenario() === 'pending_approval') {
      registeredEmails.add(email);
      return {
        message: 'Registered (mock) — pending approval',
        user: { id: 1, email, is_owner: true },
        company: mockCompany,
        email_verification_required: false,
        pending_approval: true,
      };
    }
    if (scenario() === 'verify_required') {
      registeredEmails.add(email);
      return {
        message: 'Registered (mock) — verify email',
        user: { id: 1, email, is_owner: true },
        company: mockCompany,
        email_verification_required: true,
        pending_approval: false,
      };
    }
    registeredEmails.add(email);
    const autoApprove = Boolean(process.env.SITE_BUILDER_REGISTRATION_SECRET);
    return {
      message: 'Registered (mock)',
      user: { id: 1, email, is_owner: true },
      company: mockCompany,
      email_verification_required: !autoApprove,
      pending_approval: false,
      access: autoApprove ? 'mock-access' : undefined,
      refresh: autoApprove ? 'mock-refresh' : undefined,
    };
  },
  checkRegistrationEmail(email: string) {
    if (
      registeredEmails.has(email) ||
      scenario() === 'wrong_password_existing' ||
      scenario() === 'duplicate'
    ) {
      return { registered: true, status: 'existing_can_link' };
    }
    return { registered: false, status: 'available' };
  },
  async login(email: string) {
    if (scenario() === 'verify_required' || registeredEmails.has(email)) {
      throw new BackendApiError({
        status: 403,
        code: 'email_not_verified',
        userMessage: 'Please verify your email before signing in.',
      });
    }
    if (scenario() === 'wrong_password' || scenario() === 'wrong_password_existing') {
      throw new BackendApiError({
        status: 401,
        code: 'invalid_credentials',
        userMessage: 'Invalid username or password',
      });
    }
    return {
      access: 'mock-access',
      refresh: 'mock-refresh',
      user: { id: 1, email, is_owner: true },
      company: { id: mockCompany.id, slug: mockCompany.slug },
    };
  },
  async getCompany() {
    return mockCompany;
  },
  async patchCompany(patch: Record<string, unknown>) {
    Object.assign(mockCompany, patch);
    return mockCompany;
  },
  async createCategory(name: string) {
    categoryId = randomUUID();
    return { id: categoryId, slug: name.toLowerCase().replace(/\s+/g, '-'), name };
  },
  async patchProduct(
    productId: string,
    patch: Partial<{ name: string; description: string; price: string }>
  ) {
    const product = mockProducts.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    Object.assign(product, patch);
    return product;
  },
  async createProduct(data: {
    name: string;
    description: string;
    price: string;
    image: string;
    category: string;
  }) {
    const id = randomUUID();
    const product = {
      id,
      slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: data.name,
      description: data.description,
      price: data.price,
      image: data.image || 'https://placehold.co/600x600/png?text=Product',
      category: data.category,
      status: 'active' as const,
      in_stock: true,
      featured: false,
    };
    mockProducts.push(product);
    return product;
  },
  async publicProducts(slug: string) {
    if (slug !== mockCompany.slug) return [];
    return mockProducts;
  },
  async publicCategories(slug: string) {
    if (slug !== mockCompany.slug) return [];
    return [{ id: categoryId, slug: 'shop', name: 'Shop' }];
  },
  articles: [] as {
    id: string;
    slug: string;
    title: string;
    excerpt?: string;
    content: string;
    status: string;
  }[],

  async createArticle(body: {
    title: string;
    content: string;
    excerpt?: string;
    status: string;
  }) {
    const row = {
      id: randomUUID(),
      slug: body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: body.title,
      excerpt: body.excerpt,
      content: body.content,
      status: body.status,
    };
    this.articles.push(row);
    return row;
  },

  listArticles() {
    return this.articles.filter((a) => a.status === 'published');
  },

  resetForTests() {
    mockProducts = [];
    registeredEmails.clear();
    this.articles = [];
    mockCart = { lines: [], subtotal: '0.00', shipping: '0.00', total: '0.00', currency: 'ZAR' };
    mockOrders = [];
    mockLeads = [];
    mockAiUsage = {};
  },

  aiUsageStore() {
    return mockAiUsage;
  },

  aiUsageReplace(data: Record<string, CompanyAiUsage>) {
    mockAiUsage = data;
  },

  /** QA / screenshots */
  aiUsageSeed(companyId: string, patch: Partial<CompanyAiUsage>) {
    const periodKey = `${new Date().getUTCFullYear()}-${String(new Date().getUTCMonth() + 1).padStart(2, '0')}`;
    const prev = mockAiUsage[companyId];
    mockAiUsage[companyId] = {
      companyId,
      planId: prev?.planId ?? DEFAULT_AI_PLAN_ID,
      periodKey: prev?.periodKey ?? periodKey,
      monthlyUsed: prev?.monthlyUsed ?? 0,
      creditBalance: prev?.creditBalance ?? 0,
      ...patch,
    };
    return mockAiUsage[companyId];
  },

  storeGetCart() {
    return mockCart;
  },

  storeSetCart(cart: StoreCart) {
    mockCart = cart;
    return mockCart;
  },

  customerRegister(input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    companyId: string;
    companySlug: string;
  }) {
    const existing = [...mockCustomers.values()].find((c) => c.email === input.email);
    if (existing && existing.password !== input.password) {
      throw new Error('Incorrect password for existing account');
    }
    const customer =
      existing ||
      ({
        id: randomUUID(),
        email: input.email,
        password: input.password,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        isStoreOwner: false,
      } satisfies MockCustomer);
    if (!existing) mockCustomers.set(customer.id, customer);
    const access = `mock-customer-${customer.id}`;
    const refresh = `mock-customer-refresh-${customer.id}`;
    mockCustomerTokens.set(access, customer.id);
    return {
      access,
      refresh,
      companyId: input.companyId,
      companySlug: input.companySlug,
      profile: {
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        isStoreOwner: customer.isStoreOwner,
      },
    };
  },

  customerLogin(input: {
    email: string;
    password: string;
    companyId: string;
    companySlug: string;
  }) {
    const customer = [...mockCustomers.values()].find((c) => c.email === input.email);
    if (!customer || customer.password !== input.password) {
      throw new Error('Invalid email or password');
    }
    const access = `mock-customer-${customer.id}`;
    const refresh = `mock-customer-refresh-${customer.id}`;
    mockCustomerTokens.set(access, customer.id);
    return {
      access,
      refresh,
      companyId: input.companyId,
      companySlug: input.companySlug,
      profile: {
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        isStoreOwner: customer.isStoreOwner,
      },
    };
  },

  customerOrders(accessToken: string) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) return [];
    const customer = mockCustomers.get(customerId);
    if (!customer) return [];
    return mockOrders.filter((o) => o.customerEmail === customer.email);
  },

  storeCreateOrder(input: CheckoutPayload & { cart: StoreCart; shippingZar: number; customerUserId?: string }) {
    const id = randomUUID();
    const order: StoreOrder = {
      id,
      orderNumber: `MOCK-${1000 + mockOrders.length + 1}`,
      status: input.paymentMethod === 'cash' ? 'paid' : 'pending',
      paymentStatus: input.paymentMethod === 'cash' ? 'completed' : 'pending',
      paymentMethod: input.paymentMethod,
      total: input.cart.total,
      customerEmail: input.customer.email,
      customerName: `${input.customer.firstName} ${input.customer.lastName}`,
      createdAt: new Date().toISOString(),
      deliveryMethod: input.deliveryMethod,
    };
    mockOrders.unshift(order);
    const result: {
      order: StoreOrder;
      yocoCheckoutUrl?: string;
      payfastForm?: Record<string, string>;
    } = { order };
    if (input.paymentMethod === 'yoco') {
      result.yocoCheckoutUrl = `https://c.yoco.com/checkout/mock/${order.id}`;
    }
    if (input.paymentMethod === 'payfast') {
      result.payfastForm = {
        merchant_id: process.env.PAYFAST_MERCHANT_ID || '10000100',
        merchant_key: process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a',
        amount: order.total,
        item_name: `Mock order ${order.orderNumber}`,
        return_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/checkout/success`,
        notify_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/store/payfast/notify`,
        m_payment_id: order.id,
        email_address: order.customerEmail,
        name_first: input.customer.firstName,
        name_last: input.customer.lastName,
        signature: 'mock-signature',
      };
    }
    mockCart = { lines: [], subtotal: '0.00', shipping: '0.00', total: '0.00', currency: 'ZAR' };
    return result;
  },

  storeListOrders() {
    return mockOrders;
  },

  storeMarkOrderPaid(orderId: string) {
    const order = mockOrders.find((o) => o.id === orderId);
    if (order) {
      order.status = 'paid';
      order.paymentStatus = 'completed';
    }
  },

  storeSubmitContact(payload: Record<string, string>) {
    const id = randomUUID();
    mockLeads.unshift({
      id,
      createdAt: new Date().toISOString(),
      payload,
      source: 'site-builder',
    });
    return { id };
  },

  storeListLeads() {
    return mockLeads;
  },

  storeNewsletterSubscribe(email: string) {
    if (!registeredEmails.has(email)) registeredEmails.add(email);
  },

  storeAnalyticsStats() {
    return {
      visits7d: 128,
      orders7d: mockOrders.filter((o) => Date.now() - Date.parse(o.createdAt) < 7 * 86400000)
        .length,
      leads7d: mockLeads.length,
    };
  },
};